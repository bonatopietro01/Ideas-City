// Errori delle route "collega una cartella di progetto" (§2.6 del contratto). Solo server.
// Risposta d'errore: { errore: string; codice: CodiceErrore } più eventuali campi extra
// (per esempio `cartelle` per "esclusioni-mancanti", `stderr` per "graphify-errore").
import { NextResponse } from "next/server";
import type { z } from "zod";
import type { CodiceErrore } from "@/lib/progetto";
import { tipoAttivo } from "@/lib/funzioni";
import type { TipoCitta } from "@/lib/types";

// 499 = richiesta chiusa dal client (convenzione nginx): la risposta di solito non arriva a nessuno.
export const STATUS_ERRORE: Record<CodiceErrore, number> = {
  "non-locale": 403,
  "percorso-non-valido": 400,
  "percorso-vietato": 403,
  "non-trovato": 404,
  "non-directory": 400,
  "senza-codice": 422,
  "esclusioni-mancanti": 422,
  "graphify-assente": 503,
  occupato: 409,
  timeout: 504,
  annullato: 499,
  "graphify-errore": 500,
  "grafo-non-valido": 502,
  "grafo-troppo-grande": 413,
  "grafo-cambiato": 409,
  "ai-non-disponibile": 503,
  // Second brain (contratto P1 §5.2; i codici sono aggiunti a CodiceErrore da P2a)
  "tipo-non-supportato": 415,
  "senza-documenti": 422,
  "senza-contenuto": 422,
  "ai-disattivata": 410,
  "grafo-assente": 404,
  "vista-scaduta": 404,
  "in-pausa": 410,
};

export class ErroreProgetto extends Error {
  readonly codice: CodiceErrore;
  readonly status: number;
  readonly extra?: Record<string, unknown>;

  constructor(codice: CodiceErrore, messaggio: string, extra?: Record<string, unknown>) {
    super(messaggio);
    this.name = "ErroreProgetto";
    this.codice = codice;
    this.status = STATUS_ERRORE[codice];
    this.extra = extra;
  }
}

/** true se l'errore viene da un AbortSignal (fetch, execFile, SDK). */
export function erroreAnnullamento(e: unknown): boolean {
  return e instanceof Error && (e.name === "AbortError" || (e as { code?: unknown }).code === "ABORT_ERR");
}

/** Lancia "annullato" se il segnale è già stato interrotto. */
export function controllaAnnullato(signal?: AbortSignal): void {
  if (signal?.aborted) throw new ErroreProgetto("annullato", "Operazione annullata.");
}

export function rispostaErrore(e: unknown): NextResponse {
  if (e instanceof ErroreProgetto) {
    return NextResponse.json({ ...(e.extra ?? {}), errore: e.message, codice: e.codice }, { status: e.status });
  }
  if (erroreAnnullamento(e)) {
    return NextResponse.json({ errore: "Operazione annullata.", codice: "annullato" satisfies CodiceErrore }, { status: 499 });
  }
  console.error("[progetto] errore inatteso:", e instanceof Error ? e.message : e);
  return NextResponse.json({ errore: "Errore interno del server." }, { status: 500 });
}

/**
 * Legge e valida il corpo JSON di una richiesta. Corpo assente, non JSON o non conforme
 * allo schema: ErroreProgetto "percorso-non-valido" (400).
 */
export async function leggiRichiesta<S extends z.ZodType>(req: Request, schema: S): Promise<z.infer<S>> {
  let corpo: unknown;
  try {
    corpo = await req.json();
  } catch {
    throw new ErroreProgetto("percorso-non-valido", "Richiesta non valida: serve un corpo JSON.");
  }
  const r = schema.safeParse(corpo);
  if (!r.success) throw new ErroreProgetto("percorso-non-valido", "Richiesta non valida: controlla il percorso indicato.");
  return r.data;
}

/** Flag delle funzioni (D1): lancia "in-pausa" (410) se il tipo di città è spento. */
export function controllaTipoAttivo(tipo: TipoCitta | undefined): void {
  if (tipo !== undefined && !tipoAttivo(tipo)) {
    throw new ErroreProgetto("in-pausa", `Le città di tipo «${tipo}» sono in pausa: per ora AIdeaCity lavora solo con progetti di codice.`);
  }
}
