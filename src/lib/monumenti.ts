// Monumenti delle città "attivita" (contratto P1 §6.1, D7). Modulo isomorfo e deterministico.
import type { Citta, MonumentoProgetto, Progetto } from "./types";

export type ModelloMonumento =
  | "stadio" | "campo-tennis" | "campo-basket" | "campo-volley" | "piscina" | "bici" | "pista-atletica"
  | "montagna-bandiera" | "onda-tavola" | "strumento" | "libro" | "pentola" | "manubrio" | "obelisco";

export interface VoceMonumento {
  id: string;
  paroleChiave: readonly string[];
  modello: ModelloMonumento;
  etichetta: string;
}

// Ordine = priorità: vince la prima voce con una parola chiave presente (dalla più specifica alla più generica).
// Per estendere: aggiungere una voce prima delle più generiche; se il modello è nuovo, estendere ModelloMonumento
// (TypeScript obbliga poi ad aggiungere il costruttore in MODELLI_MONUMENTO di monumenti-scene.ts).
export const TABELLA_MONUMENTI: readonly VoceMonumento[] = [
  { id: "stadio", modello: "stadio", etichetta: "Stadio", paroleChiave: ["calcio", "calcetto", "futsal", "football", "pallone"] },
  { id: "campo-tennis", modello: "campo-tennis", etichetta: "Campo da tennis", paroleChiave: ["tennis", "padel"] },
  { id: "campo-basket", modello: "campo-basket", etichetta: "Campo da basket", paroleChiave: ["basket", "pallacanestro"] },
  { id: "campo-volley", modello: "campo-volley", etichetta: "Campo da pallavolo", paroleChiave: ["pallavolo", "volley"] },
  { id: "piscina", modello: "piscina", etichetta: "Piscina", paroleChiave: ["nuoto", "nuotare", "piscina"] },
  { id: "bici", modello: "bici", etichetta: "Bicicletta", paroleChiave: ["bici", "bicicletta", "biciclette", "bike", "ciclismo", "mtb"] },
  { id: "pista-atletica", modello: "pista-atletica", etichetta: "Pista di atletica", paroleChiave: ["corsa", "corsetta", "jogging", "running", "maratona", "atletica"] },
  { id: "montagna-bandiera", modello: "montagna-bandiera", etichetta: "Montagna con bandiera", paroleChiave: ["trekking", "montagna", "escursione"] },
  { id: "onda-tavola", modello: "onda-tavola", etichetta: "Onda e tavola", paroleChiave: ["surf", "mare", "vela"] },
  { id: "strumento", modello: "strumento", etichetta: "Strumento musicale", paroleChiave: ["chitarra", "musica", "pianoforte"] },
  { id: "libro", modello: "libro", etichetta: "Libro", paroleChiave: ["lettura", "libri", "libro", "leggere", "diario"] },
  { id: "pentola", modello: "pentola", etichetta: "Pentola", paroleChiave: ["cucina", "ricette", "ricetta"] },
  { id: "manubrio", modello: "manubrio", etichetta: "Manubrio", paroleChiave: ["palestra", "pesi", "fitness", "allenamento pesi"] },
];

export const VOCE_RIPIEGO: VoceMonumento = { id: "generico", paroleChiave: [], modello: "obelisco", etichetta: "Obelisco" };

export const MODELLI_NOTI: ReadonlySet<ModelloMonumento> = new Set<ModelloMonumento>([
  ...TABELLA_MONUMENTI.map((v) => v.modello),
  VOCE_RIPIEGO.modello,
]);

// RegExp costruita a runtime: \p{M} con flag "u" non è accettata letteralmente dal target ES2017.
const SEGNI = new RegExp("\\p{M}", "gu");

/** NFD, senza segni diacritici, minuscolo, ogni sequenza non [a-z0-9] → spazio, trim. */
export function normalizzaTesto(s: string): string {
  return String(s ?? "")
    .normalize("NFD")
    .replace(SEGNI, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// Parole chiave pre-normalizzate (una parola chiave di più parole = sequenza consecutiva).
const CHIAVI: readonly { voce: VoceMonumento; parole: string[][] }[] = TABELLA_MONUMENTI.map((voce) => ({
  voce,
  parole: voce.paroleChiave.map((k) => normalizzaTesto(k).split(" ").filter(Boolean)).filter((p) => p.length > 0),
}));

function contieneSequenza(parole: string[], seq: string[]): boolean {
  for (let i = 0; i + seq.length <= parole.length; i++) {
    let ok = true;
    for (let j = 0; j < seq.length; j++) if (parole[i + j] !== seq[j]) { ok = false; break; }
    if (ok) return true;
  }
  return false;
}

/** Scorre i testi in ordine; per ciascuno restituisce la prima voce della tabella che corrisponde. */
export function monumentoPer(testi: readonly string[]): VoceMonumento {
  for (const t of testi) {
    const parole = normalizzaTesto(t).split(" ").filter(Boolean);
    if (!parole.length) continue;
    for (const { voce, parole: chiavi } of CHIAVI) {
      if (chiavi.some((seq) => contieneSequenza(parole, seq))) return voce;
    }
  }
  return VOCE_RIPIEGO;
}

export function monumentoDi(
  p: Pick<Progetto, "nome" | "breve" | "analisi">,
  c: Pick<Citta, "nome" | "ambito">,
): MonumentoProgetto {
  // Regola: il match parte dai testi del palazzo (nome, poi etichette). Nome e ambito della città valgono
  // solo se il palazzo non ha un nome proprio (stringa vuota dopo normalizzazione): così il nome di una città
  // (es. "diario") non assegna il proprio monumento a ogni voce senza corrispondenza, che resta VOCE_RIPIEGO.
  const haNome = normalizzaTesto(p.nome ?? "").length > 0;
  const testi = [p.nome, ...(p.analisi?.etichette ?? [])];
  const v = monumentoPer(haNome ? testi : [...testi, c.nome, c.ambito]);
  return { voce: v.id, modello: v.modello, etichetta: v.etichetta };
}

export const SCALA_MIN = 1, SCALA_MAX = 1.8, PASSO_SCALA = 0.1;

/** k = contestoValido ? fatte : min(voci, 8); scala = min(SCALA_MAX, SCALA_MIN + PASSO_SCALA * k). */
export function scalaMonumento(fatte: number, voci: number, contestoValido: boolean): number {
  const n = (x: number) => (Number.isFinite(x) && x > 0 ? Math.floor(x) : 0);
  const k = contestoValido ? n(fatte) : Math.min(n(voci), 8);
  return Math.min(SCALA_MAX, Math.round((SCALA_MIN + PASSO_SCALA * k) * 1000) / 1000);
}
