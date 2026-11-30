// File di lavoro dell'agente (contratto contesto-gantt §3.2, §3.3, §4.3): PROGRESSO.md e piano-gantt.json.
// Modulo puro e isomorfo: legge testi già caricati, non scrive file e non esegue nulla di quanto legge.
import type {
  Citta, CodiceErroreLavoro, ErroreLavoro, FileLavoro, Gantt, PianoCitta, PianoGanttLetto, ProgressoLetto, StatoVoce, VoceGantt,
} from "./types";
import { STATI_VOCE } from "./types";
import { contieneSegreto } from "./progetto";
import { percorsoSicuro } from "./contesto";

export const NOME_PROGRESSO = "PROGRESSO.md", NOME_PIANO_GANTT = "piano-gantt.json";
export const MAX_BYTES_PROGRESSO = 16_384, MAX_BYTES_PIANO_GANTT = 262_144;
export const MAX_RIGHE_PROGRESSO = 80, MAX_VOCI_PIANO_LETTE = 500;

const AVVISI = new Set<CodiceErroreLavoro>(["riga-ignorata", "file-lungo", "voce-sconosciuta", "stato-non-valido"]);
function err(codice: CodiceErroreLavoro, riga: number, messaggio: string): ErroreLavoro {
  return { riga, codice, gravita: AVVISI.has(codice) ? "avviso" : "errore", messaggio };
}

function lunghezzaUtf8(s: string): number {
  if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(s).length;
  return unescape(encodeURIComponent(s)).length;
}
const unaRiga = (s: string) => String(s ?? "").replace(/[\r\n]+/g, " ").trim();

// ---------- PROGRESSO.md (§3.2) ----------
type ChiaveProgresso = "milestone attiva" | "voce in corso" | "prossimo passo" | "ultimo checkpoint" | "bloccanti";
const TITOLI_P: Record<ChiaveProgresso, string> = {
  "milestone attiva": "Milestone attiva", "voce in corso": "Voce in corso", "prossimo passo": "Prossimo passo",
  "ultimo checkpoint": "Ultimo checkpoint", bloccanti: "Bloccanti",
};
const OBBLIGATORIE_P: readonly ChiaveProgresso[] = ["prossimo passo", "ultimo checkpoint"];
const RE_SEZIONE = /^##\s+(.+?)\s*$/;
const RE_VOCE_ELENCO = /^\s*[-*]\s+(.+)$/;
const RE_ID_MILESTONE = /^M[1-9]\d{0,2}\b/;
const RE_ID_VOCE = /^[a-z]:[\w:.-]{1,200}/;
const RE_DATA = /^\d{4}-\d{2}-\d{2}/;

function progressoVuoto(): ProgressoLetto {
  return { formato: 1, milestone: null, voce: null, prossimo: "", checkpoint: { data: null, testo: "" }, bloccanti: [], errori: [], valido: false };
}

/** Progresso per un file che non c'è: un solo errore file-assente. */
export function progressoAssente(): ProgressoLetto {
  const out = progressoVuoto();
  out.errori.push(err("file-assente", 0, `Il file ${NOME_PROGRESSO} non c'è ancora.`));
  return out;
}

/** Lettore puro di PROGRESSO.md. Restituisce sempre le parti valide. */
export function leggiProgresso(testo: string): ProgressoLetto {
  const out = progressoVuoto();
  const errori = out.errori;
  const sorgente = String(testo ?? "").replace(/^﻿/, "");
  if (lunghezzaUtf8(sorgente) > MAX_BYTES_PROGRESSO) {
    errori.push(err("troppo-grande", 0, "Il file supera 16 KB: accorcialo."));
    return out;
  }
  const righe = sorgente.split(/\r?\n/);
  const totale = righe.length && righe[righe.length - 1] === "" ? righe.length - 1 : righe.length;
  if (totale > MAX_RIGHE_PROGRESSO) {
    errori.push(err("file-lungo", 0, `Il file ha ${totale} righe. Il progresso guarda avanti: la storia è in git.`));
  }

  let inizio = 0;
  if (righe[0] !== "---") {
    errori.push(err("frontmatter-assente", 1, "Riga 1: il file deve iniziare con una riga '---'."));
  } else {
    let chiusura = -1;
    for (let i = 1; i < Math.min(righe.length, 30); i++) if (righe[i] === "---") { chiusura = i; break; }
    if (chiusura < 0) {
      errori.push(err("frontmatter-assente", 0, "Il frontmatter non è chiuso da una riga '---'."));
      inizio = 1;
    } else {
      inizio = chiusura + 1;
      const valori = new Map<string, string>();
      for (let i = 1; i < chiusura; i++) {
        const m = /^([a-z]+):\s*(.*)$/.exec(righe[i]);
        if (m && !valori.has(m[1])) valori.set(m[1], m[2].trim().replace(/^["']|["']$/g, ""));
      }
      if (valori.get("aideacity") !== "1" || valori.get("file") !== "progresso") {
        errori.push(err("versione-non-supportata", 1, "Il frontmatter deve contenere 'aideacity: 1' e 'file: progresso'."));
      }
    }
  }

  const sezioni = new Map<ChiaveProgresso, { riga: number; righe: { n: number; t: string }[] }>();
  let corrente: { riga: number; righe: { n: number; t: string }[] } | null = null;
  for (let i = inizio; i < righe.length; i++) {
    const s = RE_SEZIONE.exec(righe[i]);
    if (s) {
      const k = s[1].normalize("NFC").trim().toLowerCase() as ChiaveProgresso;
      if (k in TITOLI_P && !sezioni.has(k)) { corrente = { riga: i + 1, righe: [] }; sezioni.set(k, corrente); }
      else corrente = null;
      continue;
    }
    if (corrente) corrente.righe.push({ n: i + 1, t: righe[i] });
  }
  for (const k of OBBLIGATORIE_P) {
    if (!sezioni.has(k)) errori.push(err("sezione-mancante", 0, `Manca la sezione '## ${TITOLI_P[k]}'.`));
  }
  const testoDi = (k: ChiaveProgresso, obbligatoria: boolean): string => {
    const sez = sezioni.get(k);
    if (!sez) return "";
    const t = sez.righe.map((x) => x.t.trimEnd()).join("\n").trim();
    if (!t && obbligatoria) errori.push(err("sezione-vuota", sez.riga, `Riga ${sez.riga}: la sezione '## ${TITOLI_P[k]}' è vuota.`));
    return t;
  };

  const ms = unaRiga(testoDi("milestone attiva", false).split("\n")[0] ?? "");
  const mm = RE_ID_MILESTONE.exec(ms);
  out.milestone = mm ? mm[0] : null;
  const vc = unaRiga(testoDi("voce in corso", false).split("\n")[0] ?? "");
  const mv = RE_ID_VOCE.exec(vc);
  out.voce = mv ? mv[0] : null;
  out.prossimo = unaRiga(testoDi("prossimo passo", true)).slice(0, 500);
  const cp = unaRiga(testoDi("ultimo checkpoint", true));
  const md = RE_DATA.exec(cp);
  out.checkpoint = { data: md ? md[0] : null, testo: cp.slice(0, 300) };
  const sb = sezioni.get("bloccanti");
  if (sb) {
    for (const { n, t } of sb.righe) {
      if (!t.trim()) continue;
      const m = RE_VOCE_ELENCO.exec(t);
      if (m && m[1].trim()) { if (out.bloccanti.length < 10) out.bloccanti.push(m[1].trim().slice(0, 200)); }
      else errori.push(err("riga-ignorata", n, `Riga ${n}: riga non riconosciuta, ignorata.`));
    }
  }
  out.valido = !errori.some((e) => e.gravita === "errore");
  return out;
}

// ---------- piano-gantt.json (§3.3) ----------
function pianoVuoto(): PianoGanttLetto { return { formato: 1, stati: [], errori: [], valido: false }; }

export function pianoGanttAssente(): PianoGanttLetto {
  const out = pianoVuoto();
  out.errori.push(err("file-assente", 0, `Il file ${NOME_PIANO_GANTT} non c'è ancora.`));
  return out;
}

/** Legge solo id e stato delle voci: la fonte di verità del piano è l'app. */
export function leggiPianoGantt(testo: string): PianoGanttLetto {
  const out = pianoVuoto();
  const sorgente = String(testo ?? "").replace(/^﻿/, "");
  if (lunghezzaUtf8(sorgente) > MAX_BYTES_PIANO_GANTT) {
    out.errori.push(err("troppo-grande", 0, "Il file supera 256 KB."));
    return out;
  }
  let obj: unknown;
  try { obj = JSON.parse(sorgente); } catch {
    out.errori.push(err("json-non-valido", 0, "Il file non è un JSON valido."));
    return out;
  }
  const o = obj as Record<string, unknown> | null;
  if (!o || typeof o !== "object" || Array.isArray(o) || o.aideacity !== "piano-gantt" || o.formato !== 1) {
    out.errori.push(err("formato-non-valido", 0, "Il file non è un piano-gantt di AIdeaCity (formato 1)."));
    return out;
  }
  if (!Array.isArray(o.voci) || o.voci.length > MAX_VOCI_PIANO_LETTE) {
    out.errori.push(err("troppe-voci", 0, "'voci' deve essere un elenco di al massimo 500 voci."));
    return out;
  }
  const visti = new Set<string>();
  o.voci.forEach((v, i) => {
    const x = v as Record<string, unknown> | null;
    const id = x && typeof x === "object" ? x.id : undefined;
    if (typeof id !== "string" || id.length < 1 || id.length > 200 || visti.has(id)) return;
    const stato = x!.stato;
    if (typeof stato !== "string" || !(STATI_VOCE as readonly string[]).includes(stato)) {
      out.errori.push(err("stato-non-valido", 0, `Voce ${i + 1} (${id.slice(0, 60)}): stato non valido, ignorata.`));
      return;
    }
    visti.add(id);
    out.stati.push({ id, stato: stato as StatoVoce });
  });
  out.valido = !out.errori.some((e) => e.gravita === "errore");
  return out;
}

// ---------- date ----------
/** YYYY-MM-DD + n giorni (UTC, deterministico). */
export function piuGiorni(data: string, n: number): string {
  const [a, m, g] = data.split("-").map((x) => parseInt(x, 10));
  const d = new Date(Date.UTC(a, (m || 1) - 1, g || 1));
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Voci in ordine di export: madri per ordine, ciascuna seguita dalle sue figlie per ordine; poi le orfane. */
export function vociOrdinate(g: Gantt, filtro: (v: VoceGantt) => boolean = () => true): VoceGantt[] {
  const per = (a: VoceGantt, b: VoceGantt) => a.ordine - b.ordine || a.inizio - b.inizio || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  const voci = g.voci.filter(filtro);
  const madri = voci.filter((v) => !v.madre).sort(per);
  const out: VoceGantt[] = [];
  const messi = new Set<string>();
  for (const m of madri) {
    out.push(m); messi.add(m.id);
    for (const f of voci.filter((v) => v.madre === m.id).sort(per)) { out.push(f); messi.add(f.id); }
  }
  for (const v of voci.filter((x) => !messi.has(x.id)).sort(per)) out.push(v);
  return out;
}

/** File di una voce: unione dei file dei passi del palazzo (o del solo passo), poi segnali.principali; max 5, filtrati. */
export function fileVoce(c: Citta, piano: PianoCitta, v: VoceGantt, max = 5): string[] {
  const pal = v.origine.palazzo;
  if (!pal) return [];
  const pp = piano.palazzi[pal];
  const out: string[] = [];
  const add = (f: string) => { if (out.length < max && !out.includes(f) && percorsoSicuro(f)) out.push(unaRiga(f)); };
  if (pp) {
    const passi = v.origine.tipo === "passo" ? pp.passi.filter((p) => chiaveDi(p) === v.origine.chiave) : pp.passi;
    for (const p of passi) for (const f of p.file) add(f);
  }
  const prog = c.progetti.find((p) => p.id === pal);
  for (const f of prog?.analisi?.segnali?.principali ?? []) add(f);
  return out;
}
// Copia locale di chiavePasso (gantt.ts la riesporta) per non creare import circolari.
function chiaveDi(x: { origine: string; milestone?: string; idea?: string }): string {
  if (x.origine === "milestone") return `m-${x.milestone}`;
  if (x.origine === "idea") return `i-${x.idea}`;
  return x.origine;
}
export { chiaveDi as chiavePassoBase };

const testoSicuro = (s: string, max: number) => { const t = unaRiga(s).slice(0, max); return contieneSegreto(t) ? "" : t; };

/** piano-gantt.json deterministico (§3.3). Esclude le proposte; nessun percorso assoluto. */
export function serializzaPianoGantt(c: Citta, piano: PianoCitta, g: Gantt, oggi: string): string {
  const nomePal = new Map(c.progetti.map((p) => [p.id, p.nome]));
  const voci = vociOrdinate(g, (v) => !v.proposta).map((v) => ({
    id: v.id,
    titolo: testoSicuro(v.titolo, 120),
    madre: v.madre,
    palazzo: v.origine.palazzo ? testoSicuro(nomePal.get(v.origine.palazzo) ?? "", 120) : "",
    ordine: v.ordine,
    inizio: piuGiorni(g.inizio, v.inizio),
    fine: piuGiorni(g.inizio, v.inizio + v.durata - 1),
    giorni: v.durata,
    dipende: [...v.dipende],
    milestone: v.milestone ?? null,
    criteri: v.criteri.map((x) => testoSicuro(x, 200)).filter(Boolean),
    file: fileVoce(c, piano, v),
    note: testoSicuro(v.note, 2000),
    stato: v.stato,
  }));
  const obj = {
    aideacity: "piano-gantt",
    formato: 1,
    progetto: testoSicuro(c.nome, 120) || "progetto",
    generato: oggi,
    inizio: g.inizio,
    regola: "Modifica solo il campo \"stato\" delle voci (da-fare, in-corso, fatto, da-chiarire). Non aggiungere, togliere o riordinare voci: lo fa l'app.",
    voci,
  };
  return JSON.stringify(obj, null, 2) + "\n";
}

const NOMI_STATO_VOCE: Record<StatoVoce, string> = { "da-fare": "da fare", "in-corso": "in corso", fatto: "fatto", "da-chiarire": "da chiarire" };
export { NOMI_STATO_VOCE };

/** Tabella Markdown del Gantt (C16.6). */
export function tabellaGanttMarkdown(c: Citta, g: Gantt, oggi: string): string {
  const esc = (s: string) => unaRiga(s).replace(/\|/g, "\\|");
  const nomePal = new Map(c.progetti.map((p) => [p.id, p.nome]));
  const righe = [
    `# Piano — ${esc(c.nome)} (${oggi})`,
    "",
    "| # | Voce | Palazzo | Inizio | Fine | Giorni | Dipende da | Stato |",
    "|---|---|---|---|---|---|---|---|",
  ];
  let n = 0;
  for (const v of vociOrdinate(g)) {
    n++;
    const pal = v.origine.palazzo ? esc(nomePal.get(v.origine.palazzo) ?? "") : "";
    const stato = NOMI_STATO_VOCE[v.stato] + (v.proposta ? " (proposta)" : "") + (v.sparita ? " (sparita)" : "");
    righe.push(`| ${n} | ${v.madre ? "↳ " : ""}${esc(v.titolo)} | ${pal} | ${piuGiorni(g.inizio, v.inizio)} | ${piuGiorni(g.inizio, v.inizio + v.durata - 1)} | ${v.durata} | ${esc(v.dipende.join(", "))} | ${stato} |`);
  }
  return righe.join("\n") + "\n";
}

// ---------- applicazione dello stato scritto dall'agente (§4.3) ----------
// `aggiornato` non cambia: lo stato scritto dall'agente è già nel suo piano-gantt.json, non serve riscaricare.
// Applica solo le voci che l'agente ha cambiato rispetto a `g.base` (stati al download). Se anche l'utente
// ha cambiato la voce nell'app dopo il download, vince l'app e la voce finisce in `conflitti`.
/** Stati delle voci come finiscono in piano-gantt.json: base per la rilettura. */
export function baseAgente(g: Gantt): Record<string, StatoVoce> {
  const b: Record<string, StatoVoce> = {};
  for (const v of g.voci) b[v.id] = v.stato;
  return b;
}
export function applicaStatoAgente(
  g: Gantt, piano: FileLavoro<PianoGanttLetto> | undefined, adesso: string,
): { gantt: Gantt; cambiate: string[]; sconosciute: string[]; conflitti: string[] } {
  void adesso; // firma del contratto (§4.3)
  if (!piano || !piano.impronta || !piano.dati || piano.impronta === g.impronta) return { gantt: g, cambiate: [], sconosciute: [], conflitti: [] };
  const per = new Map(piano.dati.stati.map((s) => [s.id, s.stato]));
  const base = g.base;
  const cambiate: string[] = [];
  const conflitti: string[] = [];
  const esistenti = new Set(g.voci.map((v) => v.id));
  const sconosciute = piano.dati.stati.map((s) => s.id).filter((id) => !esistenti.has(id));
  const voci = g.voci.map((v) => {
    const s = per.get(v.id);
    if (!s || s === v.stato) return v;
    const b = base?.[v.id];
    if (base) {
      if (b === undefined || s === b) return v; // voce non nel file scaricato, o l'agente non l'ha toccata
      if (v.stato !== b) { conflitti.push(v.id); return v; } // cambiata sia nell'app sia dall'agente: vince l'app
    } else if (v.modificata?.includes("stato") && v.statoDa === "app") {
      conflitti.push(v.id); return v; // dati senza base (download precedente): non toccare le modifiche dell'utente
    }
    cambiate.push(v.id);
    const mod = (v.modificata ?? []).filter((x) => x !== "stato");
    const nv: VoceGantt = { ...v, stato: s, statoDa: "agente" };
    if (mod.length) nv.modificata = mod; else delete nv.modificata;
    return nv;
  });
  // La nuova base è il file appena letto: un conflitto già segnalato non si ripete alla prossima rilettura.
  const nuovaBase: Record<string, StatoVoce> = {};
  for (const v of voci) { const s = per.get(v.id); if (s) nuovaBase[v.id] = s; else if (base?.[v.id]) nuovaBase[v.id] = base[v.id]; }
  return { gantt: { ...g, voci, impronta: piano.impronta, base: nuovaBase }, cambiate, sconosciute, conflitti };
}
