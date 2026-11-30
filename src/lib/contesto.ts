// CONTESTO.md: nome del file, lettore, utilità e prompt copiabile (contratto P1 §2). Modulo isomorfo e puro:
// nessun import di Node, non scrive e non corregge mai il file.
import type {
  Citta, CodiceErroreContesto, ContestoLetto, ErroreContesto, Livello, MilestoneLetta, PianoCitta, Progetto, TipoCitta,
} from "./types";
import { contieneSegreto, escluso } from "./progetto";
import { slug } from "./parse-vault";

export const NOME_CONTESTO = "CONTESTO.md";
export const MAX_BYTES_CONTESTO = 65_536, MAX_MILESTONE = 50;

const TIPI: readonly TipoCitta[] = ["progetto", "documenti", "attivita"];

/** cartella → "CONTESTO.md" nella radice; file "note.md" → "note.contesto.md" nella stessa cartella. */
export function nomeFileContesto(o: { tipo: "cartella" | "file"; nome: string }): string {
  if (o.tipo === "cartella") return NOME_CONTESTO;
  const base = o.nome.replace(/\\/g, "/").split("/").pop() ?? "";
  const punto = base.lastIndexOf(".");
  const radice = punto > 0 ? base.slice(0, punto) : base;
  return `${radice || "note"}.contesto.md`;
}

// ---------- errori ----------
const AVVISI = new Set<CodiceErroreContesto>([
  "frontmatter-riga-non-valida", "sezione-duplicata", "riga-ignorata", "troppe-milestone", "palazzo-sconosciuto", "tipo-diverso",
  "file-lungo", "sezione-lunga", "ripete-dipendenze", "ripete-struttura", "blocco-codice",
]);
export const RIGHE_CONSIGLIATE_CONTESTO = 200, RIGHE_MAX_CONTESTO = 400;

function err(codice: CodiceErroreContesto, riga: number, messaggio: string): ErroreContesto {
  return { riga, codice, gravita: AVVISI.has(codice) ? "avviso" : "errore", messaggio };
}

type ChiaveSezione = "obiettivo" | "mvp" | "milestone" | "prossimo passo" | "fuori mvp" | "vincoli" | "decisioni" | "convenzioni";
const TITOLI: Record<ChiaveSezione, string> = {
  obiettivo: "Obiettivo", mvp: "MVP", milestone: "Milestone", "prossimo passo": "Prossimo passo", "fuori mvp": "Fuori MVP",
  vincoli: "Vincoli", decisioni: "Decisioni", convenzioni: "Convenzioni",
};
// "Prossimo passo" è facoltativa (contratto contesto-gantt §3.1): lo stato vive in PROGRESSO.md.
const OBBLIGATORIE: readonly ChiaveSezione[] = ["obiettivo", "mvp", "milestone"];

/** Dati noti del progetto per gli avvisi C15.4; senza, solo controlli testuali. */
export interface NotiContesto { dipendenze?: string[]; file?: string[] }

const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const RE_VERSIONE_DIP = /(?:^|[\s`"'(-])(?:@?[\w.-]+\/)?[\w.-]+@\^?~?\d+(?:\.\d+)?|"[@\w./-]+"\s*:\s*"[\^~]?\d+(?:\.\d+)?|(?:^|[\s`-])[@\w./-]+\s+v?\d+\.\d+\.\d+/;

/** Avvisi D2/C15.4 sul testo delle sezioni (titolo compreso). */
function avvisiSezioni(
  sezioni: { chiave: string | null; riga: number; righe: { n: number; t: string }[] }[], noti: NotiContesto | undefined, errori: ErroreContesto[],
): void {
  const dip = (noti?.dipendenze ?? []).filter((d) => typeof d === "string" && d.trim()).slice(0, 300);
  const reDip = dip.length ? new RegExp(`(^|[^\\w@/.-])(${dip.map((d) => escRe(d.trim())).join("|")})(?![\\w/-])`, "i") : null;
  const fileNoti = new Set((noti?.file ?? []).map((f) => String(f).replace(/\\/g, "/").replace(/^\.\//, "").toLowerCase()));
  for (const s of sezioni) {
    const piene = s.righe.filter((x) => x.t.trim());
    if (s.chiave !== "milestone" && piene.length > 40) {
      errori.push(err("sezione-lunga", s.riga, `Riga ${s.riga}: la sezione ha ${piene.length} righe. Tieni solo ciò che il codice non dice.`));
    }
    let conDip = 0, conVer = 0, percorsi = 0, albero = false;
    for (const { t } of piene) {
      if (reDip?.test(t)) conDip++;
      if (RE_VERSIONE_DIP.test(t)) conVer++;
      if (/[├└]──/.test(t)) albero = true;
      const p = t.replace(/^\s*[-*]\s+/, "").replace(/[`*]/g, "").trim().split(/\s+/)[0]?.replace(/^\.\//, "").toLowerCase() ?? "";
      if (p && fileNoti.has(p)) percorsi++;
    }
    if (conDip >= 5 || conVer >= 3) {
      errori.push(err("ripete-dipendenze", s.riga, `Riga ${s.riga}: elenca dipendenze già in package.json: l'agente le legge da lì.`));
    }
    if (albero || percorsi >= 8) {
      errori.push(err("ripete-struttura", s.riga, `Riga ${s.riga}: descrive la struttura delle cartelle, che l'agente vede da solo.`));
    }
    // Blocchi ``` di più di 15 righe.
    let apertura = -1;
    s.righe.forEach(({ t }, i) => {
      if (!/^\s*```/.test(t)) return;
      if (apertura < 0) { apertura = i; return; }
      if (i - apertura - 1 > 15) {
        const n = s.righe[apertura].n;
        errori.push(err("blocco-codice", n, `Riga ${n}: blocco di codice di ${i - apertura - 1} righe. Il codice sta nel progetto, non nel contesto.`));
      }
      apertura = -1;
    });
  }
}

const RE_FM = /^([a-z]+):\s*(.*)$/;
const RE_SEZIONE = /^##\s+(.+?)\s*$/;
const RE_VOCE = /^\s*[-*]\s+(.+)$/;
/** Righe milestone oltre questa lunghezza sono rifiutate senza analisi (difesa da input patologici). */
const MAX_RIGA_MILESTONE = 1000;
// Prefisso senza quantificatori ambigui: dopo l'id il resto si analizza con ricerche lineari dei separatori.
const RE_PREFISSO_MILESTONE = /^\s*[-*]\s\[( |x|X)\]\s+(M[1-9]\d{0,2})\s+/;
const RE_SEPARATORE = /\s(?:—|–|--)/g;
const RE_INIZIO_MILESTONE = /^\s*[-*]\s*\[/;

type MilestoneGrezza = { stato: string; id: string; titolo: string; criterio: string; palazzo?: string };

/** Primo separatore `\s+(—|–|--)\s*<etichetta>:` a partire da `da`; restituisce inizio separatore e inizio valore. */
function trovaCampo(s: string, etichetta: string, da: number): { inizio: number; valore: number } | null {
  RE_SEPARATORE.lastIndex = da;
  for (let m = RE_SEPARATORE.exec(s); m; m = RE_SEPARATORE.exec(s)) {
    let j = m.index + m[0].length;
    while (j < s.length && /\s/.test(s[j])) j++;
    if (s.startsWith(etichetta + ":", j)) return { inizio: m.index, valore: j + etichetta.length + 1 };
    RE_SEPARATORE.lastIndex = m.index + 1;
  }
  return null;
}

/** Riconosce `- [ ] M1 Titolo — criterio: … [— palazzo: …]` in tempo lineare; null se la forma non è rispettata. */
function leggiRigaMilestone(t: string): MilestoneGrezza | null {
  const p = RE_PREFISSO_MILESTONE.exec(t);
  if (!p) return null;
  const resto = t.slice(p[0].length);
  // Il titolo deve avere almeno un carattere: il separatore va cercato da indice 1.
  const crit = trovaCampo(resto, "criterio", 1);
  if (!crit) return null;
  const titolo = resto.slice(0, crit.inizio).trim();
  const coda = resto.slice(crit.valore);
  let pal = trovaCampo(coda, "palazzo", 1);
  // Come la regex originale: un 'palazzo:' senza valore resta dentro il criterio.
  if (pal && !coda.slice(pal.valore).trim()) pal = null;
  const criterio = (pal ? coda.slice(0, pal.inizio) : coda).trim();
  const palazzo = pal ? coda.slice(pal.valore).trim() : undefined;
  if (!titolo || !criterio) return null;
  return { stato: p[1], id: p[2], titolo, criterio, palazzo };
}

function vuoto(): ContestoLetto {
  return { formato: 1, obiettivo: "", mvp: [], milestone: [], prossimo: "", fuoriMvp: [], errori: [], valido: false };
}

function lunghezzaUtf8(s: string): number {
  if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(s).length;
  return unescape(encodeURIComponent(s)).length;
}

const togliVirgolette = (v: string) => {
  const t = v.trim();
  return t.length >= 2 && ((t[0] === '"' && t.endsWith('"')) || (t[0] === "'" && t.endsWith("'"))) ? t.slice(1, -1) : t;
};

/** Lettore puro di CONTESTO.md (§2.2). Restituisce sempre le parti valide; valido = nessun errore di gravità "errore". */
export function leggiContesto(testo: string, noti?: NotiContesto): ContestoLetto {
  const out = vuoto();
  const errori = out.errori;
  const sorgente = String(testo ?? "").replace(/^﻿/, "");
  if (lunghezzaUtf8(sorgente) > MAX_BYTES_CONTESTO) {
    errori.push(err("troppo-grande", 0, "Il file supera 64 KB: accorcialo."));
    return out;
  }
  const righe = sorgente.split(/\r?\n/);
  const totaleRighe = righe.length && righe[righe.length - 1] === "" ? righe.length - 1 : righe.length;
  out.righe = totaleRighe;
  if (totaleRighe > RIGHE_MAX_CONTESTO) {
    errori.push(err("file-troppo-lungo", 0, `Il file ha ${totaleRighe} righe. Oltre 400 righe: accorcialo prima di usarlo.`));
  } else if (totaleRighe > RIGHE_CONSIGLIATE_CONTESTO) {
    errori.push(err("file-lungo", 0, `Il file ha ${totaleRighe} righe: sotto 200 l'agente lo segue meglio. Togli ciò che si ricava dal codice.`));
  }

  // ---------- frontmatter ----------
  let inizioCorpo = 0; // indice 0-based della prima riga del corpo
  if (righe[0] !== "---") {
    errori.push(err("frontmatter-assente", 1, "Riga 1: il file deve iniziare con una riga '---'."));
  } else {
    let chiusura = -1;
    for (let i = 1; i < Math.min(righe.length, 30); i++) if (righe[i] === "---") { chiusura = i; break; }
    if (chiusura < 0) {
      errori.push(err("frontmatter-non-chiuso", 0, "Il frontmatter non è chiuso da una riga '---'."));
      inizioCorpo = 1;
    } else {
      inizioCorpo = chiusura + 1;
      const valori = new Map<string, { v: string; riga: number }>();
      for (let i = 1; i < chiusura; i++) {
        const r = righe[i];
        if (!r.trim()) continue;
        const m = RE_FM.exec(r);
        if (!m) { errori.push(err("frontmatter-riga-non-valida", i + 1, `Riga ${i + 1}: nel frontmatter usa 'chiave: valore'.`)); continue; }
        if (!valori.has(m[1])) valori.set(m[1], { v: togliVirgolette(m[2]), riga: i + 1 });
      }
      const ver = valori.get("aideacity");
      if (!ver || ver.v !== "1") {
        const n = ver?.riga ?? 1;
        errori.push(err("versione-non-supportata", n, `Riga ${n}: 'aideacity' deve valere 1.`));
      }
      const tipo = valori.get("tipo");
      if (tipo && (TIPI as readonly string[]).includes(tipo.v)) out.tipo = tipo.v as TipoCitta;
      else {
        const n = tipo?.riga ?? 1;
        errori.push(err("tipo-non-valido", n, `Riga ${n}: 'tipo' deve essere progetto, documenti o attivita.`));
      }
      const nome = valori.get("nome")?.v.trim() ?? "";
      if (nome) out.nome = nome.slice(0, 120);
      else errori.push(err("nome-mancante", 0, "Manca 'nome' nel frontmatter."));
    }
  }

  // ---------- sezioni ----------
  const sezioni = new Map<ChiaveSezione, { riga: number; righe: { n: number; t: string }[] }>();
  let corrente: { riga: number; righe: { n: number; t: string }[] } | null = null;
  // Tutte le sezioni, anche sconosciute o ripetute, per gli avvisi C15.4.
  const tutte: { chiave: string | null; riga: number; righe: { n: number; t: string }[] }[] = [];
  let grezza: (typeof tutte)[number] | null = null;
  for (let i = inizioCorpo; i < righe.length; i++) {
    const r = righe[i];
    const s = RE_SEZIONE.exec(r);
    if (s) {
      const chiave = s[1].normalize("NFC").trim().toLowerCase() as ChiaveSezione;
      grezza = { chiave: chiave in TITOLI ? chiave : null, riga: i + 1, righe: [] };
      tutte.push(grezza);
      if (chiave in TITOLI) {
        if (sezioni.has(chiave)) {
          errori.push(err("sezione-duplicata", i + 1, `Riga ${i + 1}: sezione ripetuta, vale la prima.`));
          corrente = null;
        } else {
          corrente = { riga: i + 1, righe: [] };
          sezioni.set(chiave, corrente);
        }
      } else corrente = null; // sezione sconosciuta: contenuto ignorato senza errori
      continue;
    }
    if (corrente) corrente.righe.push({ n: i + 1, t: r });
    if (grezza) grezza.righe.push({ n: i + 1, t: r });
  }
  avvisiSezioni(tutte, noti, errori);

  for (const k of OBBLIGATORIE) {
    if (!sezioni.has(k)) errori.push(err("sezione-mancante", 0, `Manca la sezione '## ${TITOLI[k]}'.`));
  }
  const sezioneVuota = (k: ChiaveSezione, riga: number) =>
    errori.push(err("sezione-vuota", riga, `Riga ${riga}: la sezione '## ${TITOLI[k]}' è vuota.`));

  const testoLibero = (k: "obiettivo" | "prossimo passo"): string => {
    const sez = sezioni.get(k);
    if (!sez) return "";
    const t = sez.righe.map((x) => x.t.trimEnd()).join("\n").trim();
    if (!t) sezioneVuota(k, sez.riga);
    return t;
  };
  const elenco = (k: "mvp" | "fuori mvp" | "vincoli" | "decisioni" | "convenzioni"): string[] => {
    const sez = sezioni.get(k);
    if (!sez) return [];
    const voci: string[] = [];
    for (const { n, t } of sez.righe) {
      if (!t.trim()) continue;
      const m = RE_VOCE.exec(t);
      if (m && m[1].trim()) voci.push(m[1].trim());
      else errori.push(err("riga-ignorata", n, `Riga ${n}: riga non riconosciuta, ignorata.`));
    }
    if (!voci.length && k === "mvp") sezioneVuota(k, sez.riga);
    return voci;
  };

  out.obiettivo = testoLibero("obiettivo");
  out.mvp = elenco("mvp");

  const sezM = sezioni.get("milestone");
  if (sezM) {
    const visti = new Set<string>();
    let oltre = false;
    for (const { n, t } of sezM.righe) {
      if (!t.trim()) continue;
      const m = t.length > MAX_RIGA_MILESTONE ? null : leggiRigaMilestone(t);
      if (!m) {
        if (t.length > MAX_RIGA_MILESTONE || RE_INIZIO_MILESTONE.test(t)) {
          errori.push(err("milestone-non-valida", n, `Riga ${n}: la milestone deve avere la forma '- [ ] M1 Titolo — criterio: …'.`));
        } else errori.push(err("riga-ignorata", n, `Riga ${n}: riga non riconosciuta, ignorata.`));
        continue;
      }
      const id = m.id;
      if (visti.has(id)) { errori.push(err("milestone-duplicata", n, `Riga ${n}: l'id ${id} è già usato.`)); continue; }
      visti.add(id);
      if (out.milestone.length >= MAX_MILESTONE) { oltre = true; continue; }
      const ms: MilestoneLetta = { id, titolo: m.titolo.slice(0, 120), criterio: m.criterio.slice(0, 240), fatta: m.stato !== " ", riga: n };
      const pal = m.palazzo;
      if (pal) ms.palazzo = pal.slice(0, 80);
      out.milestone.push(ms);
    }
    if (oltre) errori.push(err("troppe-milestone", 0, "Più di 50 milestone: lette solo le prime 50."));
    if (!out.milestone.length) sezioneVuota("milestone", sezM.riga);
  }

  out.prossimo = testoLibero("prossimo passo");
  out.fuoriMvp = elenco("fuori mvp");
  for (const k of ["vincoli", "decisioni", "convenzioni"] as const) {
    if (sezioni.has(k)) out[k] = elenco(k);
  }
  // In ordine di riga (0 = intero file, in testa); sort stabile.
  errori.sort((a, b) => a.riga - b.riga);

  out.valido = !errori.some((e) => e.gravita === "errore");
  return out;
}

/** Contesto per un file che non esiste ancora: un solo errore file-assente, valido false. */
export function contestoAssente(file: string): ContestoLetto {
  const out = vuoto();
  out.errori.push(err("file-assente", 0, `Il file ${file} non c'è ancora.`));
  return out;
}

/** Prima milestone non fatta, nell'ordine del file. */
export function milestoneAttiva(c: ContestoLetto): MilestoneLetta | null {
  return c.milestone.find((m) => !m.fatta) ?? null;
}

/** id esatto, poi slug(nome) uguale a slug(ref); altrimenti null. */
export function risolviPalazzo(ref: string, progetti: Pick<Progetto, "id" | "nome">[]): string | null {
  const r = String(ref ?? "").trim();
  if (!r) return null;
  const perId = progetti.find((p) => p.id === r);
  if (perId) return perId.id;
  const s = slug(r);
  return progetti.find((p) => slug(p.nome) === s)?.id ?? null;
}

/** Avvisi che dipendono dalla città (palazzo-sconosciuto, tipo-diverso), da unire in UI. */
export function verificaConCitta(c: ContestoLetto, citta: Pick<Citta, "tipo" | "progetti">): ErroreContesto[] {
  const out: ErroreContesto[] = [];
  if (c.tipo && citta.tipo && c.tipo !== citta.tipo) {
    out.push(err("tipo-diverso", 0, `Il file dice tipo '${c.tipo}', la città è '${citta.tipo}': vale la città.`));
  }
  for (const m of c.milestone) {
    if (m.palazzo && !risolviPalazzo(m.palazzo, citta.progetti)) {
      out.push(err("palazzo-sconosciuto", m.riga, `Riga ${m.riga}: nessun palazzo '${m.palazzo}' nella città.`));
    }
  }
  return out;
}

/** Milestone aperte e fatte per id di palazzo; {} se il contesto manca o non è valido. */
export function milestonePerPalazzo(
  c: ContestoLetto | null, progetti: Pick<Progetto, "id" | "nome">[],
): Record<string, { aperte: number; fatte: number }> {
  const out: Record<string, { aperte: number; fatte: number }> = {};
  if (!c?.valido) return out;
  for (const m of c.milestone) {
    if (!m.palazzo) continue;
    const id = risolviPalazzo(m.palazzo, progetti);
    if (!id) continue;
    const v = (out[id] ??= { aperte: 0, fatte: 0 });
    if (m.fatta) v.fatte++; else v.aperte++;
  }
  return out;
}

const unaRiga = (s: string) => String(s ?? "").replace(/[\r\n]+/g, " ").trim();

/** "- [ ] M{n} {titolo} — criterio: {criterio}[ — palazzo: {palazzo}]", senza a capo. */
export function rigaMilestone(id: string, titolo: string, criterio: string, palazzo?: string): string {
  const p = palazzo ? unaRiga(palazzo) : "";
  return `- [ ] ${unaRiga(id)} ${unaRiga(titolo) || "Senza titolo"} — criterio: ${unaRiga(criterio) || "da definire"}${p ? ` — palazzo: ${p}` : ""}`;
}

/** "M" + (numero massimo + 1); "M1" se non ci sono milestone. */
export function prossimoIdMilestone(c: ContestoLetto | null): string {
  let max = 0;
  for (const m of c?.milestone ?? []) {
    const n = parseInt(m.id.slice(1), 10);
    if (Number.isFinite(n) && n > max) max = n;
  }
  return `M${max + 1}`;
}

// ---------- prompt copiabile (§2.4) ----------
export const BUDGET_PROMPT_CONTESTO = {
  caratteri: 8_000, cartelle: 30, gruppi: 12, esempiPerGruppo: 3, file: 15, palazzi: 30, errori: 20,
} as const;

export interface InfoContesto {
  nome: string;
  tipo: TipoCitta;
  nomeFile: string;
  cartelle: { p: string; file: number }[]; // relative, ordinate per file decrescenti e poi per p
  gruppi: { nome: string; file: number; esempi: string[] }[];
  filePrincipali: string[]; // per grado, relativi
  palazzi: { id: string; nome: string }[];
}

const sicura = (s: string) => {
  const t = unaRiga(s);
  return !!t && !contieneSegreto(t);
};
// Percorso relativo ammesso: non escluso (copre assoluti, "..", segreti nel nome di file, binari) e senza segreti.
const percorsoOk = (p: string) => sicura(p) && !escluso(unaRiga(p));
/** Stesso filtro dei percorsi del prompt, per i file dei passi del piano (contratto Focus Graphify §5). */
export const percorsoSicuro = percorsoOk;

/** Grammatica di CONTESTO.md (contratto contesto-gantt §3.1) e regole C15.2, condivise dai prompt. */
export function FORMATO_CONTESTO(tipo: TipoCitta, nome: string, palazzo: string): string[] {
  return [
    "FORMATO",
    "---",
    "aideacity: 1",
    `tipo: ${tipo}`,
    `nome: ${nome}`,
    "---",
    "## Obiettivo",
    "(2-4 frasi: a cosa serve e per chi)",
    "## MVP",
    "- (le 3-7 cose minime perché sia utilizzabile)",
    "## Vincoli",
    "- (facoltativa: limiti tecnici, legali, di budget o di piattaforma che il codice non dice)",
    "## Decisioni",
    "- (facoltativa: scelta — motivo; solo quelle non ovvie dal codice)",
    "## Convenzioni",
    "- (facoltativa: solo le regole non standard)",
    "## Milestone",
    `- [ ] M1 Titolo breve — criterio: come verifico che è fatta — palazzo: ${palazzo}`,
    "(da 3 a 12 milestone in ordine di esecuzione, piccole e verificabili, focalizzate sull'MVP; \"[x]\" solo se già completata; \"— palazzo: …\" facoltativo)",
    "## Fuori MVP",
    "- (idee rimandate; sezione facoltativa)",
    "",
    "REGOLE: titoli delle sezioni identici; una milestone per riga; id M1, M2, … senza ripetizioni; usa \"—\" prima di \"criterio:\" e \"palazzo:\".",
    "Scrivi solo ciò che il codice non dice: scopo, utenti, vincoli, decisioni e motivi, definizione di MVP, convenzioni non standard.",
    "Non elencare dipendenze, struttura delle cartelle o comandi: l'agente li legge da package.json e dal codice.",
    "Massimo 200 righe, meglio 60–120.",
    "Non scrivere il prossimo passo: va in PROGRESSO.md.",
  ];
}

/** Prompt deterministico per far scrivere CONTESTO.md a un assistente esterno. Nessun contenuto di file, solo nomi. */
export function promptContesto(info: InfoContesto, errori?: ErroreContesto[]): string {
  const B = BUDGET_PROMPT_CONTESTO;
  const tipo: TipoCitta = (TIPI as readonly string[]).includes(info.tipo) ? info.tipo : "documenti";
  const nome = sicura(info.nome) ? unaRiga(info.nome).slice(0, 120) : "la mia città";
  const nomeFile = sicura(info.nomeFile) && !/[\\/]/.test(info.nomeFile) ? unaRiga(info.nomeFile) : NOME_CONTESTO;

  const n = (x: number) => (Number.isFinite(x) && x > 0 ? Math.floor(x) : 0);
  let cartelle = (info.cartelle ?? []).filter((c) => percorsoOk(c.p)).slice(0, B.cartelle)
    .map((c) => `${unaRiga(c.p)} (${n(c.file)} file)`);
  const gruppiBase = (info.gruppi ?? []).filter((g) => sicura(g.nome)).slice(0, B.gruppi).map((g) => ({
    nome: unaRiga(g.nome), file: n(g.file),
    esempi: (g.esempi ?? []).filter(percorsoOk).slice(0, B.esempiPerGruppo).map(unaRiga),
  }));
  let conEsempi = true;
  let gruppi: string[] = [];
  const rifaiGruppi = () => {
    gruppi = gruppiBase.map((g) => `${g.nome}: ${g.file} file${conEsempi && g.esempi.length ? `, es. ${g.esempi.join(", ")}` : ""}`);
  };
  rifaiGruppi();
  let principali = (info.filePrincipali ?? []).filter(percorsoOk).slice(0, B.file).map(unaRiga);
  const palazzi = (info.palazzi ?? []).filter((p) => sicura(p.id) && sicura(p.nome)).slice(0, B.palazzi)
    .map((p) => `${unaRiga(p.id)} — ${unaRiga(p.nome)}`);
  const righeErrori = (errori ?? []).slice(0, B.errori).map((e) => unaRiga(e.messaggio)).filter(sicura);

  const componi = (): string => {
    const parti: string[] = [
      `Aiutami a scrivere il file ${nomeFile} per "${nome}" (${tipo}). Rispondi SOLO con il contenuto del file, senza spiegazioni.`,
      "L'app AIdeaCity lo legge in modo automatico: rispetta il formato alla lettera.",
      "",
      ...FORMATO_CONTESTO(tipo, nome, "<id dall'elenco sotto>"),
    ];
    const info: string[] = [];
    if (cartelle.length) info.push(`Cartelle: ${cartelle.join("; ")}`);
    if (gruppi.length) info.push(`Gruppi: ${gruppi.join("; ")}`);
    if (principali.length) info.push(`File principali: ${principali.join(", ")}`);
    if (palazzi.length) info.push(`Palazzi della città (id — nome): ${palazzi.join("; ")}`);
    if (info.length) parti.push("", "COSA C'È NELLA CARTELLA (ricavato in locale, senza leggere i contenuti)", ...info);
    if (righeErrori.length) {
      parti.push("", "IL FILE ATTUALE HA QUESTI ERRORI, correggili mantenendo il resto:", righeErrori.join("; "));
    }
    return parti.join("\n");
  };

  let testo = componi();
  // Riduzione nell'ordine del contratto: esempi, file principali, cartelle, gruppi.
  const tagli: (() => void)[] = [
    () => { conEsempi = false; rifaiGruppi(); },
    () => { principali = []; },
    () => { cartelle = []; },
    () => { gruppi = []; },
  ];
  for (const taglia of tagli) {
    if (testo.length <= B.caratteri) break;
    taglia();
    testo = componi();
  }
  return testo;
}

// ---------- prompt orientato al piano (Focus Graphify §5, C5.3) ----------
const NOMI_STATO_PALAZZO: Record<PianoCitta["palazzi"][string]["stato"], string> = {
  fatto: "fatto", "in-corso": "in corso", "da-fare": "da fare", "da-chiarire": "da chiarire",
};

/**
 * Prompt deterministico per far scrivere CONTESTO.md con milestone per palazzo, a partire dal piano locale.
 * Stessa grammatica di promptContesto; solo nomi di file relativi filtrati, nessun contenuto. L'app non scrive il file.
 */
export function promptPiano(c: Citta, piano: PianoCitta): string {
  const B = BUDGET_PROMPT_CONTESTO;
  const tipo: TipoCitta = c.tipo && (TIPI as readonly string[]).includes(c.tipo) ? c.tipo : "progetto";
  const nome = sicura(c.nome) ? unaRiga(c.nome).slice(0, 120) : "la mia città";
  const nomeFile = c.origine ? nomeFileContesto(c.origine) : NOME_CONTESTO;
  const perId = new Map(c.progetti.map((p) => [p.id, p]));
  const ids = piano.ordine.filter((id) => piano.palazzi[id] && perId.has(id) && sicura(perId.get(id)!.nome)).slice(0, B.palazzi);
  const nomeDi = (id: string) => unaRiga(perId.get(id)!.nome).slice(0, 80);

  let fileMax = 5, passiMax = 3, conFilePassi = true, palazziMax = ids.length;
  const componi = (): string => {
    const parti: string[] = [
      `Aiutami a scrivere il file ${nomeFile} per "${nome}" (${tipo}). Rispondi SOLO con il contenuto del file, senza spiegazioni.`,
      "L'app AIdeaCity lo legge in modo automatico: rispetta il formato alla lettera.",
      "",
      ...FORMATO_CONTESTO(tipo, nome, "<nome dall'elenco sotto>"),
      "Ogni milestone indica il suo palazzo con \"— palazzo: <nome>\", usando i nomi esatti dell'elenco. Segui l'ordine di lavoro e parti dai passi aperti.",
    ];
    const righe: string[] = [];
    for (const id of ids.slice(0, palazziMax)) {
      const pp = piano.palazzi[id];
      const file = fileMax ? (perId.get(id)!.analisi?.segnali?.principali ?? []).filter(percorsoOk).slice(0, fileMax).map(unaRiga) : [];
      righe.push(`- ${nomeDi(id)} — livello ${pp.livello.effettivo}/5, ${NOMI_STATO_PALAZZO[pp.stato]}${file.length ? `, file: ${file.join(", ")}` : ""}`);
      for (const s of pp.passi.slice(0, passiMax)) {
        const f = conFilePassi ? s.file.filter(percorsoOk).slice(0, 3).map(unaRiga) : [];
        const testo = unaRiga(s.testo);
        if (!sicura(testo)) continue;
        righe.push(`  - passo aperto: ${testo}${f.length ? ` (da ${f.join(", ")})` : ""}`);
      }
    }
    if (righe.length) parti.push("", "EDIFICI (stima locale dal codice, senza leggere i contenuti)", ...righe);
    const ordine = ids.slice(0, palazziMax).map(nomeDi);
    if (ordine.length) parti.push("", `ORDINE DI LAVORO: ${ordine.join(" → ")}`);
    if (piano.adesso && perId.has(piano.adesso) && ids.includes(piano.adesso)) parti.push(`ADESSO: ${nomeDi(piano.adesso)}`);
    return parti.join("\n");
  };

  let testo = componi();
  const tagli: (() => boolean)[] = [
    () => { if (!conFilePassi) return false; conFilePassi = false; return true; },
    () => { if (fileMax <= 2) return false; fileMax = 2; return true; },
    () => { if (passiMax <= 1) return false; passiMax = 1; return true; },
    () => { if (!fileMax) return false; fileMax = 0; return true; },
  ];
  for (const t of tagli) { if (testo.length <= B.caratteri) break; if (t()) testo = componi(); }
  while (testo.length > B.caratteri && palazziMax > 1) { palazziMax--; testo = componi(); }
  return testo.length > B.caratteri ? testo.slice(0, B.caratteri) : testo;
}

// ---------- differenze contesto ↔ grafo (contratto contesto-gantt §5, C15.5) ----------
export interface DifferenzeContesto {
  nuovi: { palazzo: string; nome: string }[];
  spariti: { milestone: string; palazzo: string }[];
  livelli: { palazzo: string; nome: string; stima: Livello; contesto: Livello }[];
  disallineate: { voce: string; milestone: string }[];
}
const LACUNA_SPARITO = "Non trovato nell'ultima analisi";

/** Confronto senza stato, deterministico; liste vuote se il contesto non è valido. */
export function differenzeContesto(c: Citta, piano: PianoCitta): DifferenzeContesto {
  const out: DifferenzeContesto = { nuovi: [], spariti: [], livelli: [], disallineate: [] };
  const d = c.contesto?.dati;
  if (!d?.valido) return out;
  const risolti = new Set<string>();
  for (const m of d.milestone) {
    if (!m.palazzo) continue;
    const id = risolviPalazzo(m.palazzo, c.progetti);
    if (id) risolti.add(id);
    if (m.fatta) continue;
    const p = id ? c.progetti.find((x) => x.id === id) : undefined;
    if (!p || p.nascosto || p.lacune.some((l) => l.testo === LACUNA_SPARITO)) out.spariti.push({ milestone: m.id, palazzo: m.palazzo });
  }
  const perId = new Map(c.progetti.map((p) => [p.id, p]));
  for (const id of piano.ordine) {
    const pp = piano.palazzi[id];
    const p = perId.get(id);
    if (!pp || !p) continue;
    if ((pp.passi.length > 0 || pp.livello.effettivo < 4) && !risolti.has(id)) out.nuovi.push({ palazzo: id, nome: p.nome });
    if (pp.livello.contesto !== null && Math.abs(pp.livello.contesto - pp.livello.stima) >= 2) {
      out.livelli.push({ palazzo: id, nome: p.nome, stima: pp.livello.stima, contesto: pp.livello.contesto });
    }
  }
  const aperte = new Set(d.milestone.filter((m) => !m.fatta).map((m) => m.id));
  for (const v of c.gantt?.voci ?? []) {
    if (v.stato === "fatto" && v.milestone && aperte.has(v.milestone)) out.disallineate.push({ voce: v.id, milestone: v.milestone });
  }
  return out;
}

export const differenzeVuote = (d: DifferenzeContesto) => !d.nuovi.length && !d.spariti.length && !d.livelli.length && !d.disallineate.length;

/** Prompt per aggiornare solo le righe di CONTESTO.md che il grafo smentisce (C15.5). Budget 6.000 caratteri. */
export function promptAggiornaContesto(c: Citta, piano: PianoCitta, d: DifferenzeContesto): string {
  const MAX = 6_000;
  void piano; // le differenze sono già calcolate dal piano; firma del contratto
  const nome = sicura(c.nome) ? unaRiga(c.nome).slice(0, 120) : "la mia città";
  const nomeFile = c.origine ? nomeFileContesto(c.origine) : NOME_CONTESTO;
  const dati = c.contesto?.dati ?? null;
  const n0 = parseInt(prossimoIdMilestone(dati).slice(1), 10);
  const t = (s: string) => (sicura(s) ? unaRiga(s).slice(0, 80) : "");
  const nuovi = d.nuovi.map((x) => t(x.nome)).filter(Boolean).map((nm, i) => rigaMilestone(`M${n0 + i}`, nm, "da definire", nm));
  const spariti = d.spariti.filter((x) => t(x.palazzo)).map((x) => `- ${x.milestone}: il palazzo «${t(x.palazzo)}» non c'è più nel grafo`);
  const livelli = d.livelli.filter((x) => t(x.nome)).map((x) => `- ${t(x.nome)}: il contesto dice livello ${x.contesto}, il codice ${x.stima}`);
  const voci = d.disallineate.map((x) => `- ${x.milestone}: la voce ${unaRiga(x.voce).slice(0, 80)} del Gantt è fatta, la milestone è aperta`);
  let limite = 40;
  const componi = () => {
    const parti = [
      `Aggiorna il file ${nomeFile} di "${nome}". Restituisci il file COMPLETO, senza spiegazioni, cambiando solo le righe interessate qui sotto.`,
      "",
      "REGOLE DELLE MILESTONE",
      "- [ ] M1 Titolo breve — criterio: come verifico che è fatta — palazzo: <nome>",
      "Una milestone per riga; id senza ripetizioni; \"[x]\" solo se il criterio è verificato; non toccare le altre sezioni.",
    ];
    if (nuovi.length) parti.push("", "PALAZZI SENZA MILESTONE (aggiungi queste righe in ## Milestone, completa titolo e criterio):", ...nuovi.slice(0, limite));
    if (spariti.length) parti.push("", "MILESTONE SU PALAZZI CHE NON CI SONO PIÙ (togli la milestone o correggi il palazzo):", ...spariti.slice(0, limite));
    if (livelli.length) parti.push("", "LIVELLI DA RIVEDERE (segna [x] solo ciò che è davvero fatto):", ...livelli.slice(0, limite));
    if (voci.length) parti.push("", "VOCI DEL GANTT FATTE CON MILESTONE APERTA (segna [x] se il criterio è verificato):", ...voci.slice(0, limite));
    return parti.join("\n");
  };
  let testo = componi();
  while (testo.length > MAX && limite > 1) { limite = Math.max(1, Math.floor(limite / 2)); testo = componi(); }
  return testo.length > MAX ? testo.slice(0, MAX) : testo;
}