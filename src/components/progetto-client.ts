// Chiamate del browser alle route "Nuova città", "Aggiorna dalla cartella", contesto e vista del grafo.
// Nessun import server. L'AI è disattivata: nessuna chiamata a Claude.
import type { CodiceErrore } from "@/lib/progetto";
import type { ContestoCitta, LavoroCitta, Proposta, TipoCitta } from "@/lib/types";

// ---------- stato dell'app (/api/stato) ----------
export interface StatoApp {
  cartelleLocali: boolean;
  graphify: { disponibile: boolean; versione?: string; verificata?: boolean; motivo?: string };
}

export const STATO_SPENTO: StatoApp = { cartelleLocali: false, graphify: { disponibile: false } };

export async function leggiStato(): Promise<StatoApp> {
  try {
    const j = await (await fetch("/api/stato")).json();
    const g = j?.graphify ?? {};
    return {
      cartelleLocali: !!j?.cartelleLocali,
      graphify: {
        disponibile: !!g.disponibile,
        ...(typeof g.versione === "string" ? { versione: g.versione } : {}),
        ...(typeof g.verificata === "boolean" ? { verificata: g.verificata } : {}),
        ...(typeof g.motivo === "string" ? { motivo: g.motivo } : {}),
      },
    };
  } catch {
    return STATO_SPENTO;
  }
}

export const NOMI_TIPO: Record<TipoCitta, string> = { progetto: "Progetto di codice", documenti: "Documenti o wiki", attivita: "Attività" };

/** Perché non si può leggere una cartella; null se tutto è pronto. Graphify serve solo per i progetti di codice. */
export function motivoBlocco(s: StatoApp, tipo?: TipoCitta): string | null {
  if (!s.cartelleLocali) {
    return `Funziona solo con l'app avviata sul tuo computer (npm run dev).${s.graphify.motivo ? ` ${s.graphify.motivo}` : ""}`;
  }
  if (tipo === "progetto" && !s.graphify.disponibile) return "Per un progetto di codice serve Graphify, che non è installato o non è nel PATH.";
  return null;
}

// ---------- risposte ----------
export interface EsitoVerifica {
  percorso: string; // percorso reale (realpath)
  nome: string;
  origine: "cartella" | "file";
  fileCodice: number;
  fileDocumento: number;
  tipoProposto: TipoCitta;
  gitignore: boolean;
  graphifyOut: boolean;
  contesto: { file: string; presente: boolean };
  avvisi: string[];
}

export interface EsitoAggiorna { proposta: Proposta; invariato: boolean; avvisi: string[]; durataMs: number }
export interface EsitoContesto { contesto: ContestoCitta; prompt: string; firma: string; lavoro?: LavoroCitta }
export interface SintesiGrafoVista {
  file: Record<string, { nodi: number; grado: number; simboli: string[] }>;
  archi: [string, string, number][];
  nodi: number;
  link: number;
}
export interface PalazzoGrafo { id: string; nome: string; colore: string; fonti: string[] }
export interface EsitoVista { url: string; aggiornato: string; byte: number; sintesi?: SintesiGrafoVista; layout?: { calcolato: boolean; ms: number } }

export class ErroreRichiesta extends Error {
  readonly status: number;
  readonly codice?: CodiceErrore;
  readonly cartelle?: string[];
  constructor(messaggio: string, status: number, codice?: CodiceErrore, cartelle?: string[]) {
    super(messaggio);
    this.name = "ErroreRichiesta";
    this.status = status;
    this.codice = codice;
    this.cartelle = cartelle;
  }
}

/** Messaggio da mostrare per un errore (C2.3): per Graphify si dice cosa fare, senza percorsi assoluti. */
export function messaggioErrore(e: unknown, base = "Operazione non riuscita."): string {
  if (e instanceof ErroreRichiesta) {
    if (e.codice === "graphify-assente") return "Installa Graphify e riavvia l'app.";
    if (e.codice === "graphify-errore") return "Graphify si è fermato: riprova o guarda il log del server.";
  }
  return (e as Error)?.message || base;
}

/** true se la richiesta è stata interrotta da "Annulla". */
export function annullata(e: unknown): boolean {
  return (e instanceof Error && e.name === "AbortError") || (e instanceof ErroreRichiesta && e.codice === "annullato");
}

async function invia<T>(url: string, corpo: unknown, signal: AbortSignal): Promise<T> {
  let r: Response;
  try {
    r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo), signal });
  } catch (e) {
    if (annullata(e)) throw e;
    throw new ErroreRichiesta("Il server dell'app non risponde: controlla che sia ancora avviato.", 0);
  }
  let j: unknown = null;
  try { j = await r.json(); } catch { /* corpo non JSON */ }
  const o = (j && typeof j === "object" ? j : {}) as { errore?: unknown; codice?: unknown; cartelle?: unknown };
  if (!r.ok) {
    const cartelle = Array.isArray(o.cartelle) ? o.cartelle.filter((x): x is string => typeof x === "string") : undefined;
    throw new ErroreRichiesta(
      typeof o.errore === "string" && o.errore ? o.errore : `Richiesta non riuscita (errore ${r.status}).`,
      r.status,
      typeof o.codice === "string" ? (o.codice as CodiceErrore) : undefined,
      cartelle,
    );
  }
  if (!j || typeof j !== "object") throw new ErroreRichiesta("Risposta del server non valida.", r.status);
  return j as T;
}

export const verificaOrigine = (percorso: string, tipo: TipoCitta | undefined, signal: AbortSignal) =>
  invia<EsitoVerifica>("/api/progetto/verifica", tipo ? { percorso, tipo } : { percorso }, signal);

/** Costruisce il grafo e rilegge la cartella: la proposta ha tipo, contesto, prompt, origine.grafo e origine.firma. */
export const aggiornaOrigine = (percorso: string, tipo: TipoCitta, improntaGrafo: string | undefined, signal: AbortSignal) =>
  invia<EsitoAggiorna>("/api/progetto/aggiorna", improntaGrafo ? { percorso, tipo, improntaGrafo } : { percorso, tipo }, signal);

export const leggiContestoRemoto = (percorso: string, tipo: TipoCitta, signal: AbortSignal) =>
  invia<EsitoContesto>("/api/progetto/contesto", { percorso, tipo }, signal);

export const apriVistaGrafo = (percorso: string, tipo: TipoCitta, signal: AbortSignal, palazzi?: PalazzoGrafo[]) =>
  invia<EsitoVista>("/api/progetto/grafo/html", { percorso, tipo, ...(palazzi ? { palazzi } : {}) }, signal);

export const esportaObsidian = (percorso: string, tipo: TipoCitta, signal: AbortSignal) =>
  invia<{ cartella: string }>("/api/progetto/grafo/obsidian", { percorso, tipo }, signal);

/** Cartella che contiene il file di contesto: la cartella stessa, o quella del file .md collegato. */
export function cartellaDi(o: { tipo?: "cartella" | "file"; percorso: string }): string {
  if (o.tipo !== "file") return o.percorso;
  const i = Math.max(o.percorso.lastIndexOf("/"), o.percorso.lastIndexOf("\\"));
  return i > 0 ? o.percorso.slice(0, i) : o.percorso;
}

/** Download di testo o byte nel browser (piano-gantt.json, tabella .md, ZIP dell'agente). */
export function scaricaFile(nome: string, contenuto: Uint8Array | string, tipo: string): void {
  const parte: BlobPart = typeof contenuto === "string" ? contenuto : new Uint8Array(contenuto);
  const url = URL.createObjectURL(new Blob([parte], { type: tipo }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Copia negli appunti; restituisce il messaggio da mostrare. */
/** Copia negli appunti; false se la clipboard manca, rifiuta o non risponde entro 2 s (permesso sospeso). */
export async function copiaNegliAppunti(testo: string): Promise<boolean> {
  try {
    if (!navigator.clipboard?.writeText) return false;
    const tempo = new Promise<never>((_, no) => setTimeout(() => no(new Error("tempo")), 2000));
    await Promise.race([navigator.clipboard.writeText(testo), tempo]);
    return true;
  } catch { return false; }
}
export async function copiaTesto(testo: string, ok = "Copiato."): Promise<string> {
  return (await copiaNegliAppunti(testo)) ? ok : "Non riesco a copiare: seleziona il testo e copialo a mano.";
}
