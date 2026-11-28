// Chiamate del browser alle route "collega una cartella di progetto" e consenso per cartella.
// Usato da CollegaProgetto (collega, rianalizza, proponi idee). Nessun import server.
import type { CodiceErrore, RiassuntoGrafo, StatoEdificioIdee } from "@/lib/progetto";
import { hash36 } from "@/lib/rianalisi";
import type { Citta, IdeaProposta, Proposta } from "@/lib/types";

// ---------- stato dell'app (/api/stato) ----------
export interface StatoApp {
  ai: boolean;
  cartelleLocali: boolean;
  graphify: { disponibile: boolean; versione?: string; verificata?: boolean; motivo?: string };
}

export const STATO_SPENTO: StatoApp = { ai: false, cartelleLocali: false, graphify: { disponibile: false } };

export async function leggiStato(): Promise<StatoApp> {
  try {
    const j = await (await fetch("/api/stato")).json();
    const g = j?.graphify ?? {};
    return {
      ai: !!j?.ai,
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

/** Perché non si può collegare una cartella; null se tutto è pronto. */
export function motivoBlocco(s: StatoApp): string | null {
  if (!s.cartelleLocali) {
    return `Collegare una cartella funziona solo con l'app avviata in locale (npm run dev).${s.graphify.motivo ? ` ${s.graphify.motivo}` : ""}`;
  }
  if (!s.ai) return "Serve Claude: aggiungi ANTHROPIC_API_KEY in .env.local e riavvia l'app.";
  if (!s.graphify.disponibile) return "Graphify non è installato o non è nel PATH.";
  return null;
}

// ---------- risposte ----------
export interface EsitoVerifica {
  percorso: string; // percorso reale (realpath)
  nome: string;
  fileCodice: number;
  gitignore: boolean;
  graphifyOut: boolean;
  avvisi: string[];
}

export interface InvioClaude { file: number; relazioni: number; caratteri: number; readme: boolean; pacchetto: boolean; estratti: number }

export interface EsitoGrafo {
  impronta: string;
  riassunto: RiassuntoGrafo;
  invio: InvioClaude;
  durataMs: number;
}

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

export const verificaCartella = (percorso: string, signal: AbortSignal) =>
  invia<EsitoVerifica>("/api/progetto/verifica", { percorso }, signal);

export const costruisciGrafo = (percorso: string, signal: AbortSignal) =>
  invia<EsitoGrafo>("/api/progetto/grafo", { percorso }, signal);

export const analizzaProgetto = (percorso: string, impronta: string, signal: AbortSignal) =>
  invia<Proposta>("/api/progetto/analizza", { percorso, impronta }, signal);

export async function proponiIdee(percorso: string, impronta: string, citta: Citta, signal: AbortSignal): Promise<IdeaProposta[]> {
  const j = await invia<{ idee?: IdeaProposta[] }>("/api/progetto/idee", { percorso, impronta, cittaId: citta.id, edifici: statoEdifici(citta) }, signal);
  return Array.isArray(j.idee) ? j.idee : [];
}

/** Stato compatto della città per la fase idee (forma di StatoEdificioIdee, al massimo 60 edifici). */
export function statoEdifici(c: Citta): StatoEdificioIdee[] {
  return c.progetti.slice(0, 60).map((p) => ({
    id: p.id,
    nome: p.nome,
    breve: p.breve,
    livello: p.livello,
    fonti: p.fonti,
    tappe: p.tappe.map((t) => ({ t: t.t, s: t.s })),
    lacune: p.lacune.map((l) => ({ tipo: l.tipo, testo: l.testo })),
    idee: p.idee.filter((i) => !i.usata).map((i) => i.testo),
  }));
}

// ---------- consenso alla prima analisi di una cartella (D8) ----------
// Chiave separata dal Mondo: non finisce nei file esportati.
const CHIAVE_CONFERME = "aideacity:cartelle-confermate";
const chiaveCartella = (percorso: string) => hash36(percorso.toLowerCase());

function leggiConferme(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(CHIAVE_CONFERME) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export const cartellaConfermata = (percorso: string): boolean => leggiConferme().includes(chiaveCartella(percorso));

export function confermaCartella(percorso: string): void {
  const k = chiaveCartella(percorso);
  const v = leggiConferme();
  if (v.includes(k)) return;
  try { localStorage.setItem(CHIAVE_CONFERME, JSON.stringify([...v, k])); } catch { /* storage non disponibile: si richiederà di nuovo */ }
}
