// Stima locale di dove integrare un'idea (contratto P1 §8.2). Modulo isomorfo e deterministico, senza modelli.
import type { Citta, PianoCitta, Progetto } from "./types";
import { normalizzaTesto } from "./monumenti";
import { prossimoIdMilestone, rigaMilestone, risolviPalazzo } from "./contesto";

export const STOPWORDS_IT: ReadonlySet<string> = new Set([
  // articoli e preposizioni (anche articolate)
  "il", "lo", "la", "gli", "le", "uno", "una", "del", "dello", "della", "dei", "degli", "delle",
  "al", "allo", "alla", "ai", "agli", "alle", "dal", "dallo", "dalla", "dai", "dagli", "dalle",
  "nel", "nello", "nella", "nei", "negli", "nelle", "sul", "sullo", "sulla", "sui", "sugli", "sulle",
  "con", "per", "tra", "fra", "senza", "verso", "dopo", "prima", "sopra", "sotto", "dentro", "fuori",
  // congiunzioni, pronomi, avverbi comuni
  "che", "chi", "cui", "non", "come", "anche", "quando", "dove", "perche", "pero", "oppure", "mentre", "quindi",
  "piu", "meno", "molto", "poco", "tutto", "tutti", "tutte", "ogni", "questo", "questa", "questi", "queste",
  "quello", "quella", "quelli", "quelle", "suo", "sua", "suoi", "sue", "mio", "mia", "miei", "mie", "tuo", "tua",
  "loro", "nostro", "nostra", "vostro", "vostra", "gia", "ancora", "solo", "sempre", "mai", "cosa", "cose",
  // verbi e parole generiche delle idee
  "fare", "faccio", "fatto", "aggiungere", "aggiungi", "creare", "crea", "mettere", "usare", "avere", "essere",
  "deve", "devo", "serve", "servono", "vorrei", "voglio", "potrebbe", "nuovo", "nuova", "nuovi", "nuove", "idea", "idee",
  // inglese frequente nei nomi di file
  "the", "and", "for", "with", "from", "into", "index", "src", "lib",
]);

export interface StimaIdea {
  palazzo: string | null;
  punteggio: number;
  milestone: string | null /* id */ | "nuova";
  mvp: boolean;
  file: string[];
  motivo: string;
  riga: string | null;
}

/** normalizzaTesto, poi parole di almeno 3 caratteri non presenti in STOPWORDS_IT, senza ripetizioni. */
function token(s: string): Set<string> {
  return new Set(normalizzaTesto(s).split(" ").filter((w) => w.length >= 3 && !STOPWORDS_IT.has(w)));
}

/** Basename di un percorso diviso in parole leggibili (camelCase, "-", "_", "."), senza estensione. */
function baseLeggibile(p: string): string {
  const base = String(p ?? "").replace(/\\/g, "/").split("/").pop() ?? "";
  const punto = base.lastIndexOf(".");
  const senzaExt = punto > 0 ? base.slice(0, punto) : base;
  return senzaExt.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[-_.]+/g, " ");
}

function comuni(a: Set<string>, b: Set<string>): string[] {
  const out: string[] = [];
  a.forEach((w) => { if (b.has(w)) out.push(w); });
  return out;
}

function unisci(...insiemi: Set<string>[]): Set<string> {
  const out = new Set<string>();
  for (const s of insiemi) s.forEach((w) => out.add(w));
  return out;
}

export function stimaIdea(testo: string, c: Citta): StimaIdea {
  const t = token(testo);
  const visibili = c.progetti.filter((p) => !p.nascosto);

  // ---------- palazzo ----------
  let scelto: Progetto | null = null;
  let parolePalazzo: string[] = [];
  for (const p of visibili) {
    const tp = unisci(token(p.nome), token(p.breve ?? ""), ...(p.fonti ?? []).map((f) => token(baseLeggibile(f))),
      ...(p.analisi?.etichette ?? []).map(token));
    const w = comuni(t, tp);
    const migliore = !scelto ? w.length > 0
      : w.length > parolePalazzo.length
        || (w.length === parolePalazzo.length && (p.livello > scelto.livello || (p.livello === scelto.livello && p.id < scelto.id)));
    if (w.length > 0 && migliore) { scelto = p; parolePalazzo = w; }
  }
  const palazzo = scelto?.id ?? null;

  // ---------- milestone ----------
  const dati = c.contesto?.dati ?? null;
  const valido = !!dati?.valido;
  let milestone: StimaIdea["milestone"] = null;
  let paroleMilestone: string[] = [];
  if (valido && dati) {
    let best = 0;
    let bestId: string | null = null;
    for (const m of dati.milestone) {
      if (m.fatta) continue;
      const w = comuni(t, unisci(token(m.titolo), token(m.criterio)));
      const bonus = palazzo && m.palazzo && risolviPalazzo(m.palazzo, c.progetti) === palazzo ? 2 : 0;
      const s = w.length + bonus;
      if (s > best) { best = s; bestId = m.id; paroleMilestone = w; }
    }
    milestone = best >= 1 && bestId ? bestId : "nuova";
  }

  // ---------- MVP ----------
  const inMvp = valido && dati ? comuni(t, unisci(...dati.mvp.map(token))).length : 0;
  const fuori = valido && dati ? comuni(t, unisci(...dati.fuoriMvp.map(token))).length : 0;
  const mvp = fuori > inMvp ? false : milestone !== null && milestone !== "nuova" ? true : inMvp > 0;

  // ---------- file ----------
  const file = scelto
    ? (scelto.fonti ?? [])
      .map((f, i) => ({ f, i, k: comuni(t, token(baseLeggibile(f))).length }))
      .sort((a, b) => b.k - a.k || a.i - b.i)
      .slice(0, 5)
      .map((x) => x.f)
    : [];

  // ---------- motivo e riga ----------
  const parole = Array.from(new Set([...parolePalazzo, ...paroleMilestone]));
  const motivo = parole.length ? `Parole in comune: ${parole.join(", ")}` : "Nessuna parola in comune con i palazzi o le milestone.";
  const riga = milestone === "nuova" && valido
    ? rigaMilestone(prossimoIdMilestone(dati), testo.trim().slice(0, 80), "da definire", palazzo ?? undefined)
    : null;

  return { palazzo, punteggio: parolePalazzo.length, milestone, mvp, file, motivo, riga };
}

// ---------- idea dentro un palazzo noto (Focus Graphify §5, C7.1–C7.2) ----------
export interface CollocazioneIdea {
  collocazione: "passo" | "nuovo" | "mvp" | "dopo";
  passo: string | null; // PassoPiano.id quando collocazione = "passo"
  motivo: string;
  riga: string; // riga copiabile per CONTESTO.md
  file: string[];
}

/** Dove va un'idea nel piano del palazzo già scelto: passo esistente, nuovo passo, MVP o dopo. Deterministica. */
export function collocaIdea(testo: string, c: Citta, palazzoId: string, piano: PianoCitta): CollocazioneIdea {
  const t = token(testo);
  const p = c.progetti.find((x) => x.id === palazzoId);
  const pp = piano.palazzi[palazzoId];
  const passi = pp?.passi ?? [];
  const nome = p?.nome ?? palazzoId;
  const dati = c.contesto?.dati ?? null;
  const titolo = String(testo ?? "").replace(/[\r\n]+/g, " ").trim().slice(0, 80);
  const riga = rigaMilestone(prossimoIdMilestone(dati?.valido ? dati : null), titolo, "da definire", nome);
  const principali = p?.analisi?.segnali?.principali?.slice(0, 5) ?? (p?.fonti ?? []).slice(0, 5);

  let best: { id: string; parole: string[]; file: string[] } | null = null;
  for (const s of passi) {
    const w = comuni(t, unisci(token(s.testo), ...s.file.map((f) => token(baseLeggibile(f)))));
    if (w.length >= 2 && (!best || w.length > best.parole.length)) best = { id: s.id, parole: w, file: s.file };
  }
  if (best) {
    return { collocazione: "passo", passo: best.id, motivo: `Parole in comune con un passo aperto: ${best.parole.join(", ")}`, riga, file: best.file.slice(0, 5) };
  }
  const mvp = p?.analisi?.mvp === true;
  if (mvp && !passi.length) return { collocazione: "mvp", passo: null, motivo: "Palazzo MVP senza passi aperti: l'idea completa l'MVP.", riga, file: principali };
  if (mvp) return { collocazione: "nuovo", passo: null, motivo: "Palazzo MVP: l'idea diventa un nuovo passo del piano.", riga, file: principali };
  return { collocazione: "dopo", passo: null, motivo: "Palazzo fuori MVP: l'idea va dopo l'MVP.", riga, file: principali };
}
