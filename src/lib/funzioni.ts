// Flag delle funzioni (D1). Il codice delle funzioni spente resta, ma non si raggiunge.
import type { Citta, TipoCitta } from "./types";

export const FUNZIONI = { documenti: false, attivita: false, obsidian: false } as const;

export function tipoAttivo(t: TipoCitta): boolean {
  if (t === "progetto") return true;
  return FUNZIONI[t];
}

export function cittaInPausa(c: Pick<Citta, "tipo">): boolean {
  return c.tipo !== undefined && !tipoAttivo(c.tipo);
}

export const MESSAGGIO_SOLO_CODICE = "Nessun file di codice: per ora AIdeaCity lavora solo con progetti di codice.";
