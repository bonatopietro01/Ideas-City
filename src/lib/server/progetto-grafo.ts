// Lettura di graphify-out/graph.json, aggregazione per file e riassunto deterministico per Claude (§2.6, §3). Solo server.
// Il riassunto non contiene mai il percorso assoluto: solo il basename della cartella e percorsi relativi.
import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { z } from "zod";
import {
  BUDGET_RIASSUNTO, contieneSegreto, escluso, redigiSegreti, ruoloFile,
  type CommunityRiassunto, type FileRiassunto, type InfoPacchetto, type RelazioneFile, type RiassuntoGrafo, type SegnaliProgetto,
} from "@/lib/progetto";
import { controllaAnnullato, ErroreProgetto } from "./errori";
import { graphifyInCorso, trovaGraphify } from "./graphify";
import { dentroRadice, leggiDentroRadice } from "./percorso";
import { leggiPacchetto, leggiReadme, raccogliSegnali } from "./segnali";

export const MAX_BYTES_GRAFO = 64 * 1024 * 1024;
export const MAX_NODI_GRAFO = 200_000;
export const FILE_GRAFO = "graphify-out/graph.json";
export const RELAZIONI_IGNORATE = ["contains", "method", "rationale_for"] as const;
const MAX_LABEL_SIMBOLO = 80;
const MAX_CARTELLE_COMMUNITY = 5;
const MAX_BYTES_ESTRATTO = 16 * 1024;

export type Confidenza = "EXTRACTED" | "INFERRED" | "AMBIGUOUS";

export interface NodoGrafo {
  id: string;
  label: string;
  community: number | null;
  file: string; // relativo, con "/"
}

export interface LinkGrafo {
  source: string;
  target: string;
  relation: string;
  confidence: Confidenza;
  source_location: string | null;
  indice: number; // posizione nel graph.json, per i punti di contatto senza source_location
}

export interface GrafoLetto {
  nodi: NodoGrafo[]; // solo nodi di codice non esclusi (post-filtro §2.5)
  link: LinkGrafo[]; // solo tra nodi tenuti, senza RELAZIONI_IGNORATE e senza link nello stesso file
  conteggi: { nodi: number; link: number; esclusi: number; esterni: number };
}

// ---------- lettura e post-filtro ----------
const id = z.union([z.string(), z.number()]).transform(String);
const strOpz = z.string().nullable().optional();
const SchemaNodo = z.object({
  id,
  label: z.string(),
  community: z.number().nullable().optional(),
  file_type: strOpz,
  source_file: strOpz,
  source_location: strOpz,
});
const SchemaLink = z.object({
  source: id,
  target: id,
  relation: z.string(),
  confidence: z.string().nullable().optional(), // sconosciuta o assente → AMBIGUOUS
  source_file: strOpz,
  source_location: strOpz,
});
// zod "loose": i campi non elencati vengono ignorati
const SchemaGrafo = z.object({
  nodes: z.array(SchemaNodo),
  links: z.array(SchemaLink).optional(),
  edges: z.array(SchemaLink).optional(), // NetworkX recenti possono scrivere "edges" al posto di "links"
});
const conf = (c: string | null | undefined): Confidenza => (c === "EXTRACTED" || c === "INFERRED" ? c : "AMBIGUOUS");

/** source_file → percorso relativo con "/" (radice tolta se assoluto). Vuoto = nodo esterno. */
function normalizzaFile(sf: string | null | undefined, radice: string): string {
  if (!sf) return "";
  let p = sf.replace(/\\/g, "/");
  const r = radice.replace(/\\/g, "/").replace(/\/+$/, "") + "/";
  const win = process.platform === "win32";
  if ((win ? p.toLowerCase() : p).startsWith(win ? r.toLowerCase() : r)) p = p.slice(r.length);
  return p.replace(/^(\.\/)+/, "");
}

/** Legge e filtra `<radice>/graphify-out/graph.json`. `radice` = realpath di validaPercorso. */
export async function leggiGrafo(radice: string): Promise<GrafoLetto> {
  const p = await dentroRadice(radice, FILE_GRAFO);
  if (!p) throw new ErroreProgetto("grafo-non-valido", "graph.json non trovato: costruisci prima il grafo.");
  let testo: string;
  try {
    const st = await fs.stat(p);
    if (st.size > MAX_BYTES_GRAFO) throw new ErroreProgetto("grafo-troppo-grande", "Il grafo è troppo grande: collega una sottocartella.");
    testo = await fs.readFile(p, "utf8");
  } catch (e) {
    if (e instanceof ErroreProgetto) throw e;
    throw new ErroreProgetto("grafo-non-valido", "Impossibile leggere graph.json.");
  }
  let grezzo: unknown;
  try {
    grezzo = JSON.parse(testo.replace(/^﻿/, ""));
  } catch {
    throw new ErroreProgetto("grafo-non-valido", "graph.json non è un JSON valido.");
  }
  const nodiGrezzi = (grezzo as { nodes?: unknown })?.nodes;
  if (Array.isArray(nodiGrezzi) && nodiGrezzi.length > MAX_NODI_GRAFO) {
    throw new ErroreProgetto("grafo-troppo-grande", "Il grafo ha troppi nodi: collega una sottocartella.");
  }
  const r = SchemaGrafo.safeParse(grezzo);
  if (!r.success) throw new ErroreProgetto("grafo-non-valido", "graph.json ha una forma inattesa (versione di Graphify non supportata?).");
  const linkGrezzi = r.data.links ?? r.data.edges;
  if (!linkGrezzi) throw new ErroreProgetto("grafo-non-valido", "graph.json senza archi.");

  const nodi = new Map<string, NodoGrafo>();
  let esclusi = 0;
  let esterni = 0;
  for (const n of r.data.nodes) {
    const file = normalizzaFile(n.source_file, radice);
    if (!file) {
      esterni++;
      continue;
    }
    if ((n.file_type != null && n.file_type !== "code") || escluso(file)) {
      esclusi++;
      continue;
    }
    nodi.set(n.id, { id: n.id, label: n.label, community: typeof n.community === "number" && Number.isInteger(n.community) ? n.community : null, file });
  }

  const ignorate = new Set<string>(RELAZIONI_IGNORATE);
  const link: LinkGrafo[] = [];
  linkGrezzi.forEach((l, indice) => {
    if (ignorate.has(l.relation)) return;
    const s = nodi.get(l.source);
    const t = nodi.get(l.target);
    if (!s || !t || s.file === t.file) return;
    link.push({ source: s.id, target: t.id, relation: l.relation, confidence: conf(l.confidence), source_location: l.source_location || null, indice });
  });

  return { nodi: [...nodi.values()], link, conteggi: { nodi: nodi.size, link: link.length, esclusi, esterni } };
}

// ---------- aggregazione per file (§3.2) ----------
const confronto = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Relazioni tra file, verso source → target. `peso` = punti di contatto EXTRACTED distinti
 * (source_location, oppure l'indice del link se manca), così la stessa riga che produce sia
 * `imports` sia `imports_from` conta una volta (F8). INFERRED e AMBIGUOUS solo contati.
 * Ordine: peso decrescente, poi da, poi a.
 */
export function relazioniFile(g: GrafoLetto): RelazioneFile[] {
  const fileDi = new Map(g.nodi.map((n) => [n.id, n.file]));
  const agg = new Map<string, { da: string; a: string; punti: Set<string>; inferite: number; ambigue: number; tipi: Record<string, number> }>();
  for (const l of g.link) {
    const da = fileDi.get(l.source)!;
    const a = fileDi.get(l.target)!;
    const k = `${da}\u0000${a}`;
    let x = agg.get(k);
    if (!x) agg.set(k, (x = { da, a, punti: new Set(), inferite: 0, ambigue: 0, tipi: {} }));
    x.tipi[l.relation] = (x.tipi[l.relation] ?? 0) + 1;
    if (l.confidence === "EXTRACTED") x.punti.add(l.source_location ?? `#${l.indice}`);
    else if (l.confidence === "INFERRED") x.inferite++;
    else x.ambigue++;
  }
  return [...agg.values()]
    .map(({ da, a, punti, inferite, ambigue, tipi }) => ({ da, a, peso: punti.size, inferite, ambigue, tipi: ordinaChiavi(tipi) }))
    .sort((x, y) => y.peso - x.peso || confronto(x.da, y.da) || confronto(x.a, y.a));
}

/**
 * Peso tra gruppi di file (collegamenti tra edifici, §4.2 punto 8). `pesi[A][B]` = peso orientato A → B, A ≠ B:
 * somma dei `peso` delle relazioni con da ∈ gruppi[A], a ∈ gruppi[B], da ≠ a, escluse quelle con
 * da ∈ gruppi[B] e a ∈ gruppi[A] (file condivisi). Solo EXTRACTED (il `peso` lo è già).
 * Compaiono solo le coppie con peso > 0; un gruppo senza pesi in uscita non ha chiave.
 */
export function pesiTraGruppi(relazioni: RelazioneFile[], gruppi: Record<string, string[]>): Record<string, Record<string, number>> {
  const membri = new Map<string, Set<string>>(); // file → gruppi che lo contengono
  const insiemi = new Map<string, Set<string>>();
  for (const [g, fonti] of Object.entries(gruppi)) {
    insiemi.set(g, new Set(fonti));
    for (const f of fonti) membri.set(f, (membri.get(f) ?? new Set<string>()).add(g));
  }
  const pesi: Record<string, Record<string, number>> = {};
  for (const r of relazioni) {
    if (r.peso <= 0 || r.da === r.a) continue;
    const gDa = membri.get(r.da);
    const gA = membri.get(r.a);
    if (!gDa || !gA) continue;
    for (const A of gDa) {
      for (const B of gA) {
        if (A === B) continue;
        if (insiemi.get(B)!.has(r.da) && insiemi.get(A)!.has(r.a)) continue;
        const riga = (pesi[A] ??= {});
        riga[B] = (riga[B] ?? 0) + r.peso;
      }
    }
  }
  return pesi;
}
// ---------- file e community (§3.3) ----------
/** Tutti i file del grafo filtrato, ordinati per grado decrescente e poi percorso. */
export function riassumiFile(g: GrafoLetto, relazioni: RelazioneFile[], perFile: SegnaliProgetto["perFile"] = {}): FileRiassunto[] {
  const grado = new Map<string, number>();
  for (const r of relazioni) {
    grado.set(r.da, (grado.get(r.da) ?? 0) + r.peso);
    grado.set(r.a, (grado.get(r.a) ?? 0) + r.peso);
  }
  const gradoNodo = new Map<string, number>();
  for (const l of g.link) {
    if (l.confidence !== "EXTRACTED") continue;
    gradoNodo.set(l.source, (gradoNodo.get(l.source) ?? 0) + 1);
    gradoNodo.set(l.target, (gradoNodo.get(l.target) ?? 0) + 1);
  }
  const perFileNodi = new Map<string, NodoGrafo[]>();
  for (const n of g.nodi) perFileNodi.set(n.file, [...(perFileNodi.get(n.file) ?? []), n]);

  const out: FileRiassunto[] = [];
  for (const [p, nodi] of perFileNodi) {
    // community di maggioranza, parità all'id più piccolo
    const voti = new Map<number, number>();
    for (const n of nodi) if (n.community !== null) voti.set(n.community, (voti.get(n.community) ?? 0) + 1);
    let c: number | null = null;
    for (const [k, v] of voti) if (c === null || v > voti.get(c)! || (v === voti.get(c)! && k < c)) c = k;

    const nomeFile = path.posix.basename(p);
    const simboli = p.toLowerCase().endsWith(".json")
      ? []
      : [...new Set(
          nodi
            .filter((n) => n.label && n.label !== nomeFile && !contieneSegreto(n.label))
            .sort((a, b) => (gradoNodo.get(b.id) ?? 0) - (gradoNodo.get(a.id) ?? 0) || confronto(a.label, b.label))
            .map((n) => (n.label.length > MAX_LABEL_SIMBOLO ? n.label.slice(0, MAX_LABEL_SIMBOLO - 1) + "…" : n.label)),
        )].slice(0, BUDGET_RIASSUNTO.simboliPerFile);
    const s = perFile[p] ?? { todo: 0, ni: 0, stub: false, test: false };
    out.push({ p, c, ruolo: ruoloFile(p), grado: grado.get(p) ?? 0, simboli, todo: s.todo, ni: s.ni, stub: s.stub, test: s.test });
  }
  return out.sort((a, b) => b.grado - a.grado || confronto(a.p, b.p));
}

const GENERICHE = new Set(["src", "app", "lib"]);

/** Community dai file (etichetta senza LLM: prefisso comune, cartella di secondo livello, file centrale). */
export function riassumiCommunity(file: FileRiassunto[]): CommunityRiassunto[] {
  const gruppi = new Map<number, FileRiassunto[]>();
  for (const f of file) if (f.c !== null) gruppi.set(f.c, [...(gruppi.get(f.c) ?? []), f]);
  const out: CommunityRiassunto[] = [];
  for (const [cid, fs_] of gruppi) {
    const centrale = [...fs_].sort((a, b) => b.grado - a.grado || confronto(a.p, b.p))[0];
    const cartelleConteggio = new Map<string, number>();
    for (const f of fs_) {
      const d = path.posix.dirname(f.p);
      cartelleConteggio.set(d, (cartelleConteggio.get(d) ?? 0) + 1);
    }
    const cartelle = [...cartelleConteggio.entries()].sort((a, b) => b[1] - a[1] || confronto(a[0], b[0])).slice(0, MAX_CARTELLE_COMMUNITY);

    // 1. prefisso di cartella comune, se ha almeno un segmento non generico
    const dirs = fs_.map((f) => path.posix.dirname(f.p).split("/").filter((s) => s && s !== "."));
    const comune: string[] = [];
    for (let i = 0; dirs.length && i < dirs[0].length; i++) {
      const s = dirs[0][i];
      if (dirs.every((d) => d[i] === s)) comune.push(s);
      else break;
    }
    let etichetta = "";
    if (comune.length && comune.some((s) => !GENERICHE.has(s.toLowerCase()))) etichetta = comune.join("/");
    // 2. cartella di secondo livello più frequente
    if (!etichetta) {
      const sec = new Map<string, number>();
      for (const d of dirs) if (d.length >= 2) sec.set(`${d[0]}/${d[1]}`, (sec.get(`${d[0]}/${d[1]}`) ?? 0) + 1);
      const top = [...sec.entries()].sort((a, b) => b[1] - a[1] || confronto(a[0], b[0]))[0];
      if (top) etichetta = top[0];
    }
    // 3. basename del file centrale
    if (!etichetta) etichetta = path.posix.basename(centrale.p);
    out.push({ id: cid, etichetta, centrale: centrale.p, cartelle, file: fs_.length });
  }
  return out.sort((a, b) => b.file - a.file || a.id - b.id);
}

// ---------- serializzazione (§3.4) ----------
function ordinaChiavi<T>(v: T): T {
  if (Array.isArray(v)) return v.map(ordinaChiavi) as T;
  if (v && typeof v === "object") {
    const o: Record<string, unknown> = {};
    for (const k of Object.keys(v as Record<string, unknown>).sort()) {
      const x = (v as Record<string, unknown>)[k];
      if (x !== undefined) o[k] = ordinaChiavi(x);
    }
    return o as T;
  }
  return v;
}

/** JSON compatto con chiavi ordinate: lo stesso input produce sempre lo stesso testo. */
export const serializza = (v: unknown): string => JSON.stringify(ordinaChiavi(v));

export const impronta = (testo: string): string => createHash("sha256").update(testo, "utf8").digest("hex").slice(0, 16);

export interface IngressoRiassunto {
  nome: string;
  graphify: string;
  grafo: GrafoLetto;
  relazioni: RelazioneFile[]; // tutte, ordinate
  file: FileRiassunto[]; // tutti, ordinati
  segnali: SegnaliProgetto;
  pacchetto?: InfoPacchetto;
  readme?: string; // già troncato e redatto
  estratti: { p: string; testo: string }[]; // già limitati e redatti
}

/**
 * Riassunto con budget (BUDGET_RIASSUNTO) e testo serializzato. Tagli, finché si supera
 * `caratteri`: estratti, readme, relazioni di peso minimo, file di grado minimo.
 */
export function riassumiGrafo(x: IngressoRiassunto): { riassunto: RiassuntoGrafo; testo: string } {
  const B = BUDGET_RIASSUNTO;
  const inferite = x.relazioni.reduce((s, r) => s + r.inferite, 0);
  const ambigue = x.relazioni.reduce((s, r) => s + r.ambigue, 0);
  const tutteCommunity = riassumiCommunity(x.file);

  // Stato dei tagli: file tenuti, numero massimo di relazioni (tra file tenuti), estratti, readme.
  let file = x.file.slice(0, B.file);
  const traTenuti = () => {
    const tenuti = new Set(file.map((f) => f.p));
    return x.relazioni.filter((r) => tenuti.has(r.da) && tenuti.has(r.a));
  };
  const iniziali = traTenuti();
  let maxRelazioni = Math.min(B.relazioni, iniziali.length);
  let estratti = [...x.estratti];
  let readme = x.readme;
  const troncato = { file: x.file.length > file.length, relazioni: iniziali.length > maxRelazioni, caratteri: false };

  const costruisci = (): { riassunto: RiassuntoGrafo; testo: string } => {
    const tenuti = new Set(file.map((f) => f.p));
    const relazioni = traTenuti().slice(0, maxRelazioni);
    const perFile: SegnaliProgetto["perFile"] = {};
    for (const f of file) {
      const s = x.segnali.perFile[f.p];
      if (s && (s.todo || s.ni || s.stub || s.test)) perFile[f.p] = s;
    }
    // evidenze di progetto sempre; quelle per file solo se il file è nel riassunto
    const evidenze = x.segnali.evidenze.filter(
      (e) => e.tipo === "config-deploy" || e.tipo === "workflow-deploy" || e.tipo === "url-dichiarato" || tenuti.has(e.file),
    );
    const riassunto: RiassuntoGrafo = {
      formato: 1,
      nome: x.nome,
      graphify: x.graphify,
      conteggi: {
        file: x.file.length,
        nodi: x.grafo.conteggi.nodi,
        link: x.grafo.conteggi.link,
        inferite,
        ambigue,
        community: tutteCommunity.length,
        esclusi: x.grafo.conteggi.esclusi,
      },
      community: tutteCommunity.slice(0, B.community),
      file,
      relazioni,
      segnali: { evidenze, deployProgetto: x.segnali.deployProgetto, perFile },
      ...(x.pacchetto ? { pacchetto: x.pacchetto } : {}),
      ...(readme ? { readme } : {}),
      estratti,
      troncato: { ...troncato },
    };
    return { riassunto, testo: serializza(riassunto) };
  };

  const dieciPerCento = (n: number) => Math.max(1, Math.ceil(n * 0.1));
  let out = costruisci();
  while (out.testo.length > B.caratteri) {
    troncato.caratteri = true;
    if (estratti.length) {
      estratti = estratti.slice(0, -1); // prima i meno centrali
    } else if (readme) {
      readme = undefined;
    } else if (maxRelazioni > 0) {
      maxRelazioni = Math.max(0, maxRelazioni - dieciPerCento(maxRelazioni)); // via quelle di peso minimo
      troncato.relazioni = true;
    } else if (file.length) {
      file = file.slice(0, file.length - dieciPerCento(file.length)); // via quelli di grado minimo
      troncato.file = true;
    } else {
      break; // non c'è altro da togliere
    }
    out = costruisci();
  }
  return out;
}

// ---------- estratti, readme ----------
async function leggiEstratti(radice: string, file: FileRiassunto[], signal?: AbortSignal): Promise<{ p: string; testo: string }[]> {
  const E = BUDGET_RIASSUNTO.estratti;
  const out: { p: string; testo: string }[] = [];
  let totale = 0;
  for (const f of file) {
    if (out.length >= E.file || totale >= E.totale) break;
    if (f.ruolo === "config" || f.ruolo === "test" || f.p.toLowerCase().endsWith(".json")) continue;
    controllaAnnullato(signal);
    const testo = await leggiDentroRadice(radice, f.p, MAX_BYTES_ESTRATTO);
    if (!testo) continue;
    const limite = Math.min(E.caratteriPerFile, E.totale - totale);
    let estratto = "";
    for (const riga of testo.replace(/^﻿/, "").split(/\r?\n/)) {
      const r = riga.replace(/\s+$/, "");
      if (estratto.length + r.length + 1 > limite) break;
      estratto += (estratto ? "\n" : "") + r;
    }
    estratto = redigiSegreti(estratto.trim());
    if (!estratto) continue;
    out.push({ p: f.p, testo: estratto });
    totale += estratto.length;
  }
  return out;
}

/** Numero di nodi del grafo filtrato per file (chiavi ordinate, deterministico). */
export function contaNodiPerFile(g: GrafoLetto): Record<string, number> {
  const m = new Map<string, number>();
  for (const n of g.nodi) m.set(n.file, (m.get(n.file) ?? 0) + 1);
  return Object.fromEntries([...m.entries()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)));
}

// ---------- tutto insieme ----------
export interface ProgettoPreparato {
  riassunto: RiassuntoGrafo; // con budget: è ciò che vede Claude
  impronta: string; // sha256(testo).slice(0, 16)
  testo: string; // serializzazione di `riassunto` (JSON compatto, chiavi ordinate) da inviare a Claude
  relazioni: RelazioneFile[]; // TUTTE le relazioni tra file del grafo filtrato (non solo quelle nel budget)
  file: FileRiassunto[]; // TUTTI i file del grafo filtrato (non solo quelli nel budget)
  segnali: SegnaliProgetto; // completi (tutte le evidenze, perFile di tutti i file)
  nodiPerFile: Record<string, number>; // nodi "code" del grafo filtrato per file (D7)
  nome: string; // basename della cartella
  graphify: string; // versione di Graphify, "sconosciuta" se non trovato
  invio: { file: number; relazioni: number; caratteri: number; readme: boolean; pacchetto: boolean; estratti: number };
}

/**
 * Rilegge graph.json (senza rieseguire Graphify) e prepara riassunto, testo e impronta.
 * `radice` deve essere il `reale` restituito da validaPercorso. Deterministico a parità di file.
 * Errori: ErroreProgetto (occupato, grafo-non-valido, grafo-troppo-grande, annullato).
 */
export async function preparaProgetto(radice: string, opz: { signal?: AbortSignal } = {}): Promise<ProgettoPreparato> {
  if (graphifyInCorso(radice)) throw new ErroreProgetto("occupato", "Graphify sta ancora costruendo il grafo di questa cartella: attendi che finisca.");
  controllaAnnullato(opz.signal);
  const grafo = await leggiGrafo(radice);
  const relazioni = relazioniFile(grafo);
  const fileGrafo = [...new Set(grafo.nodi.map((n) => n.file))];
  controllaAnnullato(opz.signal);
  const segnali = await raccogliSegnali(radice, fileGrafo, { signal: opz.signal, relazioni });
  const file = riassumiFile(grafo, relazioni, segnali.perFile);
  const estratti = await leggiEstratti(radice, file, opz.signal);
  const pacchetto = await leggiPacchetto(radice);
  const rd = await leggiReadme(radice);
  const readme = rd ? redigiSegreti(rd.testo.replace(/^﻿/, "").slice(0, BUDGET_RIASSUNTO.readme)).trim() || undefined : undefined;
  const g = await trovaGraphify();
  const nome = path.basename(radice);
  const versione = g?.versione ?? "sconosciuta";
  controllaAnnullato(opz.signal);

  const { riassunto, testo } = riassumiGrafo({ nome, graphify: versione, grafo, relazioni, file, segnali, pacchetto: pacchetto?.info, readme, estratti });
  return {
    riassunto,
    impronta: impronta(testo),
    testo,
    relazioni,
    file,
    segnali,
    nodiPerFile: contaNodiPerFile(grafo),
    nome,
    graphify: versione,
    invio: {
      file: riassunto.file.length,
      relazioni: riassunto.relazioni.length,
      caratteri: testo.length,
      readme: !!riassunto.readme,
      pacchetto: !!riassunto.pacchetto,
      estratti: riassunto.estratti.length,
    },
  };
}
