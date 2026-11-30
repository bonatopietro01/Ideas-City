// Piano di sviluppo della città (contratto Focus Graphify §5–§6). Modulo isomorfo, puro e deterministico:
// nessun modello, nessun I/O. Calcola livelli effettivi, passi, ordine di lavoro, impalcature e piani (D5–D7).
import type {
  Citta, ContestoLetto, Livello, LivelloPalazzo, OriginePasso, PassoPiano, PianoCitta, PianoPalazzo, Progetto,
  SegnaliEdificio, StatoDeploy, StatoPalazzo,
} from "./types";
import { LIVELLI } from "./types";
import { cittaInPausa } from "./funzioni";
import { livelloCitta, livelloDaContesto, livelloDaSegnali } from "./livello";
import { milestoneAttiva, percorsoSicuro, risolviPalazzo } from "./contesto";
import { normTestoTappa } from "./mondo";

export const MAX_PASSI = 8, MAX_FILE_PASSO = 5, MAX_TESTO_PASSO = 140;
export const PIANI_MIN = 2, PIANI_MAX = 12;
export const FRASE_PAUSA = "Città in pausa: livello e piano valgono solo per i progetti di codice";

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const taglia = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
const fileOk = (xs: readonly string[] | undefined) => (xs ?? []).filter(percorsoSicuro).slice(0, MAX_FILE_PASSO);

/** Soglia test di D3: almeno un quarto dei file, minimo 1. */
export const sogliaTest = (F: number) => Math.max(1, Math.ceil(F * 0.25));

/** Contesto valido della città, altrimenti null. */
function contestoValido(c: Citta): ContestoLetto | null {
  const d = c.contesto?.dati ?? null;
  return d?.valido ? d : null;
}

/** Un'idea è "nel contesto" se titolo o criterio di una milestone del palazzo contengono i suoi primi 40 caratteri normalizzati. */
export function ideaNelContesto(testo: string, palazzoId: string, c: Citta): boolean {
  const d = contestoValido(c);
  if (!d) return false;
  const chiave = normTestoTappa(testo).slice(0, 40).trim();
  if (!chiave) return false;
  return d.milestone.some((m) => !!m.palazzo && risolviPalazzo(m.palazzo, c.progetti) === palazzoId
    && (normTestoTappa(m.titolo).includes(chiave) || normTestoTappa(m.criterio).includes(chiave)));
}

/** Misura di grandezza per D7: nodi del grafo, poi file di codice, poi fonti (città salvate prima di P2). */
export function misuraPalazzo(p: Progetto): number {
  const s = p.analisi?.segnali;
  const m = s ? (s.nodi > 0 ? s.nodi : s.file) : (p.fonti ?? []).length;
  return Number.isFinite(m) && m > 0 ? m : 0;
}

/** Piani previsti e fatti (D7), dato il massimo M della città. */
export function pianiPalazzo(m: number, M: number, effettivo: Livello): { previsti: number; fatti: number } {
  if (!(m > 0) || !(M > 0)) return { previsti: 0, fatti: 0 };
  const previsti = clamp(2 + Math.round((10 * Math.sqrt(m)) / Math.sqrt(M)), PIANI_MIN, PIANI_MAX);
  const fatti = clamp(Math.round((previsti * effettivo) / 5), effettivo >= 1 ? 1 : 0, previsti);
  return { previsti, fatti };
}

function deployDi(c: Citta, p?: Progetto): StatoDeploy {
  return p?.analisi?.deploy ?? c.origine?.deploy ?? "non-determinabile";
}

/** Livello stimato, da contesto ed effettivo di un palazzo (D3, C3.3, C3.4). */
export function livelloPalazzo(p: Progetto, c: Citta, conteggi?: { aperte: number; fatte: number }): LivelloPalazzo {
  const s = p.analisi?.segnali;
  const deploy = deployDi(c, p);
  let stima: Livello, motivo: string;
  if (s) ({ livello: stima, motivo } = livelloDaSegnali(s, deploy));
  else { stima = p.livello; motivo = "stima precedente: aggiorna dalla cartella"; }
  const contesto = contestoValido(c) ? livelloDaContesto(conteggi, deploy) : null;
  const utente = p.livelloUtente;
  const fonte: LivelloPalazzo["fonte"] = utente !== undefined ? "utente" : contesto !== null ? "contesto" : "stima";
  const effettivo = (utente ?? contesto ?? stima) as Livello;
  return { stima, contesto, effettivo, motivo, fonte };
}

function statoPalazzo(passi: PassoPiano[], effettivo: Livello): StatoPalazzo {
  if (passi.some((x) => x.stato === "chiarire")) return "da-chiarire";
  if (!passi.length && effettivo >= 4) return "fatto";
  if (effettivo >= 2 || passi.some((x) => x.stato === "parziale")) return "in-corso";
  return "da-fare";
}

/** Passi 1–6 di C5.1 (il deploy si aggiunge dopo l'ordine). */
function passiPalazzo(p: Progetto, c: Citta): PassoPiano[] {
  const s: SegnaliEdificio | undefined = p.analisi?.segnali;
  const principali = fileOk(s?.principali);
  const contatori: Partial<Record<OriginePasso, number>> = {};
  const out: PassoPiano[] = [];
  const aggiungi = (origine: OriginePasso, testo: string, stato: PassoPiano["stato"], file: readonly string[] | undefined, idea?: string, milestone?: string) => {
    const i = contatori[origine] ?? 0;
    contatori[origine] = i + 1;
    const f = fileOk(file);
    const passo: PassoPiano = {
      id: `${p.id}:${origine}:${i}`, palazzo: p.id, testo: taglia(testo.replace(/[\r\n]+/g, " ").trim() || "Passo senza titolo", MAX_TESTO_PASSO),
      stato, origine, file: f.length ? f : principali,
    };
    if (idea) passo.idea = idea;
    if (milestone) passo.milestone = milestone;
    out.push(passo);
  };

  // 1. milestone aperte del palazzo
  const d = contestoValido(c);
  if (d) {
    const attiva = milestoneAttiva(d);
    for (const m of d.milestone) {
      if (m.fatta || !m.palazzo || risolviPalazzo(m.palazzo, c.progetti) !== p.id) continue;
      aggiungi("milestone", m.titolo, attiva?.id === m.id ? "parziale" : "dafare", undefined, undefined, m.id);
    }
  }
  if (s) {
    // 2. non implementato / stub
    if (s.ni > 0) aggiungi("non-implementato", "Completa i punti non implementati", "dafare", s.incompleti);
    else if (s.stub > 0) aggiungi("stub", "Sostituisci i testi segnaposto", "dafare", s.incompleti);
    // 3. TODO
    if (s.todo > 0) aggiungi("todo", `Chiudi i ${s.todo} TODO aperti`, "dafare", s.conTodo);
    // 4. test
    if (s.file > 0 && s.coperti < sogliaTest(s.file)) aggiungi("test", "Aggiungi test ai file principali", "dafare", s.senzaTest);
  }
  // 5. isolato
  const legato = (p.relazioni ?? []).some((r) => r.peso > 0) || (p.collegamenti ?? []).length > 0;
  if (!legato) aggiungi("isolato", "Chiarisci come si collega al resto del progetto", "chiarire", principali);
  // 6. idee integrate non ancora nel contesto
  for (const idea of p.idee ?? []) {
    if (idea.usata || !idea.integrazione || ideaNelContesto(idea.testo, p.id, c)) continue;
    aggiungi("idea", idea.testo, "chiarire", idea.integrazione.file, idea.id);
  }
  return out.slice(0, MAX_PASSI);
}

function impalcature(passi: PassoPiano[], milestoneAperte: number | null): PianoPalazzo["impalcature"] {
  const n = milestoneAperte !== null && milestoneAperte > 0 ? milestoneAperte : passi.length;
  return { piani: clamp(n, 0, 3) as 0 | 1 | 2 | 3, rossa: passi.some((x) => x.stato === "chiarire") };
}

function vuoto(frase: string): PianoCitta {
  return { palazzi: {}, ordine: [], adesso: null, livello: 0, frase };
}

/** Piano completo della città: puro e deterministico (stessi dati → stesso JSON). */
export function pianoCitta(c: Citta): PianoCitta {
  if (cittaInPausa(c)) return vuoto(FRASE_PAUSA);
  const visibili = (c.progetti ?? []).filter((p) => !p.nascosto);
  const deployCitta = deployDi(c);
  if (!visibili.length) return vuoto(`${LIVELLI[0].nome}: nessun palazzo nella città`);

  // conteggi delle milestone per palazzo (C3.3, C6.3)
  const d = contestoValido(c);
  const conteggi: Record<string, { aperte: number; fatte: number }> = {};
  if (d) for (const m of d.milestone) {
    const id = m.palazzo ? risolviPalazzo(m.palazzo, c.progetti) : null;
    if (!id) continue;
    const v = (conteggi[id] ??= { aperte: 0, fatte: 0 });
    if (m.fatta) v.fatte++; else v.aperte++;
  }

  const M = Math.max(0, ...visibili.filter((p) => !p.monumento).map(misuraPalazzo));
  const palazzi: Record<string, PianoPalazzo> = {};
  for (const p of visibili) {
    const livello = livelloPalazzo(p, c, conteggi[p.id]);
    const passi = passiPalazzo(p, c);
    palazzi[p.id] = {
      livello, stato: statoPalazzo(passi, livello.effettivo), passi,
      impalcature: impalcature(passi, d && conteggi[p.id] ? conteggi[p.id].aperte : null),
      piani: pianiPalazzo(misuraPalazzo(p), M, livello.effettivo),
    };
  }

  // ordine di lavoro (C5.2)
  const gruppo = (p: Progetto) => (palazzi[p.id].passi.length ? (p.analisi?.mvp ? 0 : 1) : 2);
  const ordinati = [...visibili].sort((a, b) =>
    gruppo(a) - gruppo(b)
    || palazzi[a.id].livello.effettivo - palazzi[b.id].livello.effettivo
    || (b.analisi?.segnali?.grado ?? 0) - (a.analisi?.segnali?.grado ?? 0)
    || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const ordine = ordinati.map((p) => p.id);
  let adesso = ordinati.find((p) => gruppo(p) < 2)?.id ?? null;

  // 7. deploy: solo sul primo palazzo, se non c'è altro lavoro aperto
  if (deployCitta !== "si" && adesso === null) {
    const primo = palazzi[ordine[0]];
    if (primo.passi.length < MAX_PASSI) {
      const file = fileOk(ordinati[0].analisi?.segnali?.principali);
      primo.passi.push({ id: `${ordine[0]}:deploy:0`, palazzo: ordine[0], testo: "Configura e verifica il deploy", stato: "dafare", origine: "deploy", file });
      primo.stato = statoPalazzo(primo.passi, primo.livello.effettivo);
      primo.impalcature = impalcature(primo.passi, d && conteggi[ordine[0]] ? conteggi[ordine[0]].aperte : null);
      adesso = ordine[0];
    }
  }

  // R14 (contratto contesto-gantt §1.5): un palazzo completato non ha piani da implementare né impalcature.
  for (const id of ordine) {
    const pp = palazzi[id];
    if (pp.stato === "fatto") pp.piani = { previsti: pp.piani.previsti, fatti: pp.piani.previsti };
  }

  // livello della città e frase (D4, C3.2)
  const liv = livelloCitta(visibili.map((p) => ({ livello: palazzi[p.id].livello.effettivo, mvp: p.analisi?.mvp === true })), deployCitta);
  const k = visibili.filter((p) => palazzi[p.id].livello.stima >= 1).length;
  const t = visibili.filter((p) => (p.analisi?.segnali?.coperti ?? 0) > 0).length;
  const frase = `${LIVELLI[liv].nome}: ${k} palazzi su ${visibili.length} hanno codice, ${t} hanno test, ${deployCitta === "si" ? "deploy rilevato" : "nessun deploy"}`;

  return { palazzi, ordine, adesso, livello: liv, frase };
}
