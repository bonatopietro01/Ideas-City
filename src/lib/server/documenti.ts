// Grafo dei documenti .md (fallback deterministico, contratto P1 §3.2) e palazzi dai documenti (§3.3). Solo server.
// Nessun LLM: titoli, tag, sezioni e link si leggono con regole fisse. Nei nodi e negli archi compaiono
// solo percorsi relativi alla cartella base, con "/".
import { promises as fs } from "node:fs";
import path from "node:path";
import { escluso, livelloDaConteggio, type RelazioneFile } from "@/lib/progetto";
import { idFeature } from "@/lib/rianalisi";
import { slug } from "@/lib/parse-vault";
import { monumentoPer } from "@/lib/monumenti";
import { PALETTE, type OrigineCartella, type Progetto, type Proposta, type Quartiere, type Relazione } from "@/lib/types";
import { controllaAnnullato } from "./errori";
import { MAX_VOCI_PREFLIGHT, PROFONDITA_PREFLIGHT, leggiDentroRadice } from "./percorso";
import { pesiTraGruppi } from "./progetto-grafo";
import { collegamentiDaPesi } from "./prompt-progetto";

export const ESTENSIONI_DOCUMENTO = ["md", "markdown"] as const; // D2: solo .md per i file singoli
export const MAX_DOCUMENTI = 2_000, MAX_BYTES_DOCUMENTO = 512 * 1024, SOGLIA_NOTE_PALAZZI = 20, MAX_PALAZZI_DOCUMENTI = 40;

const MAX_ETICHETTE = 20;
const MAX_TITOLO = 120;
const RADICE = "(radice)";

// ---------- forma node-link (P0b §5: export html la accetta) ----------
export interface NodoNL {
  id: string;
  label: string;
  file_type: "code" | "document" | "concept";
  source_file: string; // relativo, "/" ; "" per i nodi senza file (tag)
  source_location?: string;
  community?: number;
}
export interface LinkNL {
  source: string;
  target: string;
  relation: string;
  confidence: "EXTRACTED" | "INFERRED" | "AMBIGUOUS";
  source_file: string;
  source_location?: string;
}

export interface Nota {
  rel: string;
  titolo: string;
  tag: string[];
  sezioni: { titolo: string; riga: number; sotto: number }[];
  link: { verso: string; riga: number }[]; // solo link risolti verso altre note
}
export interface GrafoDocumenti { note: Nota[]; nodes: NodoNL[]; links: LinkNL[]; nonRisolti: number; troncato: boolean }

const confronto = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** true per i file con estensione di documento (.md, .markdown). */
export function fileDocumento(rel: string): boolean {
  const nome = rel.replace(/\\/g, "/").split("/").pop() ?? "";
  const punto = nome.lastIndexOf(".");
  return punto > 0 && (ESTENSIONI_DOCUMENTO as readonly string[]).includes(nome.slice(punto + 1).toLowerCase());
}

/** true per CONTESTO.md (in qualunque cartella, per prudenza) e per i file *.contesto.md: mai documenti né palazzi. */
export function fileContesto(rel: string): boolean {
  const nome = (rel.replace(/\\/g, "/").split("/").pop() ?? "").toLowerCase();
  return nome === "contesto.md" || nome.endsWith(".contesto.md");
}

/** true per PROGRESSO.md e piano-gantt.json nella sola radice (file di lavoro dell'agente): mai documenti né palazzi. */
export function fileLavoro(rel: string): boolean {
  const r = rel.replace(/\\/g, "/").replace(/^\.\//, "");
  if (r.includes("/")) return false;
  const nome = r.toLowerCase();
  return nome === "progresso.md" || nome === "piano-gantt.json";
}

// ---------- visita ----------
async function elencaDocumenti(base: string, signal?: AbortSignal): Promise<{ file: string[]; troncato: boolean }> {
  const out: string[] = [];
  let voci = 0;
  let troncato = false;
  const coda: { rel: string; prof: number }[] = [{ rel: "", prof: 0 }];
  visita: while (coda.length) {
    controllaAnnullato(signal);
    const { rel, prof } = coda.shift()!;
    let elenco;
    try {
      elenco = await fs.readdir(rel ? path.join(base, rel) : base, { withFileTypes: true });
    } catch {
      continue;
    }
    elenco.sort((a, b) => confronto(a.name, b.name));
    for (const d of elenco) {
      if (++voci > MAX_VOCI_PREFLIGHT) {
        troncato = true;
        break visita;
      }
      const figlio = rel ? `${rel}/${d.name}` : d.name;
      if (d.isSymbolicLink()) continue; // symlink e junction non si seguono
      if (escluso(figlio)) continue; // anche .obsidian, .trash, graphify-out (ESCLUSIONI)
      if (d.isDirectory()) {
        if (prof + 1 < PROFONDITA_PREFLIGHT) coda.push({ rel: figlio, prof: prof + 1 });
      } else if (d.isFile() && fileDocumento(figlio) && !fileContesto(figlio) && !fileLavoro(figlio)) {
        out.push(figlio);
      }
    }
  }
  out.sort(confronto);
  if (out.length > MAX_DOCUMENTI) {
    troncato = true;
    out.length = MAX_DOCUMENTI;
  }
  return { file: out, troncato };
}

// ---------- parsing di una nota ----------
interface Riferimento { tipo: "wiki" | "md"; destinazione: string; riga: number }
interface NotaGrezza { nota: Omit<Nota, "link">; rif: Riferimento[]; rigaTag: number }

const togliVirgolette = (v: string) => v.trim().replace(/^"(.*)"$/, "$1").replace(/^'(.*)'$/, "$1").trim();
const normTag = (t: string) => togliVirgolette(t).replace(/^#/, "").trim().toLowerCase();
const taglia = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const pulisciTitolo = (s: string) => taglia(s.replace(/\s+#+\s*$/, "").replace(/\s+/g, " ").trim(), MAX_TITOLO);

function analizzaNota(rel: string, testo: string): NotaGrezza {
  const righe = testo.replace(/^﻿/, "").split(/\r?\n/);
  let titoloFm = "";
  let tag: string[] = [];
  let rigaTag = 1;
  let inizio = 0;
  // frontmatter YAML minimo: title e tags
  if (righe[0]?.trim() === "---") {
    let fine = -1;
    for (let i = 1; i < Math.min(righe.length, 200); i++) {
      if (righe[i].trim() === "---" || righe[i].trim() === "...") {
        fine = i;
        break;
      }
    }
    if (fine > 0) {
      inizio = fine + 1;
      for (let i = 1; i < fine; i++) {
        const m = /^([A-Za-z_][\w-]*):\s*(.*)$/.exec(righe[i]);
        if (!m) continue;
        const chiave = m[1].toLowerCase();
        const valore = m[2].trim();
        if (chiave === "title" && valore) titoloFm = togliVirgolette(valore);
        if (chiave === "tags" || chiave === "tag") {
          rigaTag = i + 1;
          if (valore.startsWith("[")) {
            tag = valore.replace(/^\[|\]$/g, "").split(",").map(normTag).filter(Boolean);
          } else if (valore) {
            tag = valore.split(/[,\s]+/).map(normTag).filter(Boolean);
          } else {
            for (let k = i + 1; k < fine; k++) {
              const el = /^\s*-\s+(.+)$/.exec(righe[k]);
              if (!el) break;
              const t = normTag(el[1]);
              if (t) tag.push(t);
            }
          }
        }
      }
    }
  }

  let primoH1 = "";
  const sezioni: Nota["sezioni"] = [];
  const rif: Riferimento[] = [];
  let recinto: string | null = null; // blocco di codice ``` o ~~~: niente titoli né link
  for (let i = inizio; i < righe.length; i++) {
    const r = righe[i];
    const n = i + 1;
    const f = /^\s*(```+|~~~+)/.exec(r);
    if (f) {
      if (recinto === null) recinto = f[1][0];
      else if (f[1][0] === recinto) recinto = null;
      continue;
    }
    if (recinto !== null) continue;
    let m: RegExpExecArray | null;
    if ((m = /^#\s+(.+)$/.exec(r)) && !primoH1) primoH1 = pulisciTitolo(m[1]);
    else if ((m = /^##\s+(.+)$/.exec(r))) sezioni.push({ titolo: pulisciTitolo(m[1]), riga: n, sotto: 0 });
    else if (/^###\s+/.test(r) && sezioni.length) sezioni[sezioni.length - 1].sotto++;
    const senzaCodice = r.replace(/`[^`]*`/g, "");
    for (const w of senzaCodice.matchAll(/\[\[([^\]|#]*)(?:#[^\]|]*)?(?:\|[^\]]*)?\]\]/g)) {
      const d = w[1].trim();
      if (d) rif.push({ tipo: "wiki", destinazione: d, riga: n });
    }
    for (const l of senzaCodice.matchAll(/(?<!!)\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)) {
      rif.push({ tipo: "md", destinazione: l[1], riga: n });
    }
  }
  const baseNome = path.posix.basename(rel).replace(/\.[^.]+$/, "");
  const titolo = taglia(titoloFm, MAX_TITOLO) || primoH1 || baseNome;
  return { nota: { rel, titolo, tag: [...new Set(tag)], sezioni }, rif, rigaTag };
}

/** Risolve un link [x](dest) relativo alla nota; null se esterno, assoluto, fuori dalla base o non .md. */
function risolviMd(da: string, dest: string): string | null {
  let d = dest.split("#")[0].split("?")[0];
  if (!d || /^[a-z][a-z0-9+.-]*:/i.test(d) || d.startsWith("/") || d.startsWith("\\")) return null;
  try {
    d = decodeURIComponent(d);
  } catch {
    return null;
  }
  const r = path.posix.normalize(path.posix.join(path.posix.dirname(da), d.replace(/\\/g, "/")));
  if (r === ".." || r.startsWith("../") || r.startsWith("/") || !fileDocumento(r)) return null;
  return r.replace(/^(\.\/)+/, "");
}

/** Community deterministica: cartella di primo livello ("(radice)" per i file nella radice). */
const cartellaPrimoLivello = (rel: string) => (rel.includes("/") ? rel.split("/")[0] : RADICE);

/**
 * Legge le note .md sotto `base` (o il solo `soloFile`, relativo alla base) e costruisce il grafo node-link.
 * Visita: limiti del preflight, symlink non seguiti, `escluso`, file di contesto, file oltre MAX_BYTES_DOCUMENTO
 * o con byte NUL saltati; ordine lessicale; oltre MAX_DOCUMENTI `troncato`.
 */
export async function leggiDocumenti(base: string, opz: { soloFile?: string; signal?: AbortSignal } = {}): Promise<GrafoDocumenti> {
  let elenco: string[];
  let troncato = false;
  if (opz.soloFile) {
    elenco = [opz.soloFile.replace(/\\/g, "/")];
  } else {
    const e = await elencaDocumenti(base, opz.signal);
    elenco = e.file;
    troncato = e.troncato;
  }

  const grezze: NotaGrezza[] = [];
  for (const rel of elenco) {
    controllaAnnullato(opz.signal);
    const testo = await leggiDentroRadice(base, rel, MAX_BYTES_DOCUMENTO + 1);
    if (testo === null || Buffer.byteLength(testo, "utf8") > MAX_BYTES_DOCUMENTO) continue;
    grezze.push(analizzaNota(rel, testo));
  }

  // indice per basename (senza maiuscole): vince il percorso più corto, poi l'ordine lessicale
  const perNome = new Map<string, string>();
  const insieme = new Set(grezze.map((g) => g.nota.rel));
  for (const rel of [...insieme].sort((a, b) => a.length - b.length || confronto(a, b))) {
    const k = path.posix.basename(rel).replace(/\.[^.]+$/, "").toLowerCase();
    if (!perNome.has(k)) perNome.set(k, rel);
  }

  let nonRisolti = 0;
  const note: Nota[] = grezze.map(({ nota, rif }) => {
    const link: Nota["link"] = [];
    for (const r of rif) {
      let verso: string | null = null;
      if (r.tipo === "wiki") {
        const k = r.destinazione.replace(/\\/g, "/").split("/").pop()!.replace(/\.(md|markdown)$/i, "").toLowerCase();
        verso = perNome.get(k) ?? null;
      } else {
        const x = risolviMd(nota.rel, r.destinazione);
        if (x === null) {
          // link esterni o a file non .md: non sono link tra note, non si contano
          const d = r.destinazione.split("#")[0];
          if (d && !/^[a-z][a-z0-9+.-]*:/i.test(d) && fileDocumento(d)) nonRisolti++;
          continue;
        }
        verso = insieme.has(x) ? x : null;
      }
      if (verso === null) nonRisolti++;
      else if (verso !== nota.rel) link.push({ verso, riga: r.riga });
    }
    return { ...nota, link };
  });

  // community: interi in ordine lessicale dei nomi di cartella
  const cartelle = [...new Set(note.map((n) => cartellaPrimoLivello(n.rel)))].sort(confronto);
  const comunita = new Map(cartelle.map((c, i) => [c, i]));
  const communityDi = (rel: string) => comunita.get(cartellaPrimoLivello(rel)) ?? 0;

  const nodes: NodoNL[] = [];
  const links: LinkNL[] = [];
  const visti = new Set<string>();
  const aggiungiLink = (l: LinkNL) => {
    const k = `${l.source}\u0000${l.target}\u0000${l.relation}\u0000${l.source_location ?? ""}`;
    if (visti.has(k)) return;
    visti.add(k);
    links.push(l);
  };
  const tagVisti = new Map<string, number>();
  const rigaTagDi = new Map(grezze.map((g) => [g.nota.rel, g.rigaTag]));

  for (const n of note) {
    const id = `doc:${n.rel}`;
    nodes.push({ id, label: n.titolo, file_type: "document", source_file: n.rel, community: communityDi(n.rel) });
    for (const t of n.tag) {
      if (!tagVisti.has(t)) {
        tagVisti.set(t, communityDi(n.rel));
        nodes.push({ id: `tag:${t}`, label: `#${t}`, file_type: "concept", source_file: "", community: communityDi(n.rel) });
      }
      aggiungiLink({ source: id, target: `tag:${t}`, relation: "tagged", confidence: "EXTRACTED", source_file: n.rel, source_location: `L${rigaTagDi.get(n.rel) ?? 1}` });
    }
    for (const l of n.link) {
      aggiungiLink({ source: id, target: `doc:${l.verso}`, relation: "links_to", confidence: "EXTRACTED", source_file: n.rel, source_location: `L${l.riga}` });
    }
    if (opz.soloFile) {
      for (const s of idSezioni(n)) {
        nodes.push({ id: s.id, label: s.titolo, file_type: "document", source_file: n.rel, source_location: `L${s.riga}`, community: communityDi(n.rel) });
        aggiungiLink({ source: id, target: s.id, relation: "contains", confidence: "EXTRACTED", source_file: n.rel, source_location: `L${s.riga}` });
      }
    }
  }
  return { note, nodes, links, nonRisolti, troncato };
}

/** Id dei nodi sezione: "sez:"+rel+"#"+slug(titolo), con "-k" (k ≥ 2) per i titoli ripetuti. */
function idSezioni(n: Nota): { id: string; titolo: string; riga: number; sotto: number; slug: string }[] {
  const usati = new Map<string, number>();
  return n.sezioni.map((s) => {
    const b = slug(s.titolo) || "sezione";
    const k = (usati.get(b) ?? 0) + 1;
    usati.set(b, k);
    const sl = k > 1 ? `${b}-${k}` : b;
    return { ...s, id: `sez:${n.rel}#${sl}`, slug: sl };
  });
}

// ---------- palazzi dai documenti (§3.3) ----------
interface Unita {
  nome: string;
  chiaveId: string[]; // fonti usate per l'id stabile
  fonti: string[];
  conteggio: number; // per livelloDaConteggio
  cartella: string;
  breve: string;
  etichette: string[];
  testiMonumento: string[];
}

function dataLeggibile(adesso: string): string {
  const d = new Date(adesso);
  return Number.isNaN(d.getTime()) ? adesso.slice(0, 10) : d.toLocaleDateString("it-IT");
}

const nomeCartella = (c: string) => (c === RADICE ? "Centro" : c);
const idQuartiere = (c: string) => (c === RADICE ? "centro" : slug(c) || "centro");

/** Relazioni tra file dai link tra note; peso = righe distinte che collegano i due file. */
function relazioniDocumenti(note: Nota[]): RelazioneFile[] {
  const agg = new Map<string, { da: string; a: string; righe: Set<number> }>();
  for (const n of note) {
    for (const l of n.link) {
      const k = `${n.rel}\u0000${l.verso}`;
      let x = agg.get(k);
      if (!x) agg.set(k, (x = { da: n.rel, a: l.verso, righe: new Set() }));
      x.righe.add(l.riga);
    }
  }
  return [...agg.values()]
    .map(({ da, a, righe }) => ({ da, a, peso: righe.size, inferite: 0, ambigue: 0, tipi: { links_to: righe.size } }))
    .sort((x, y) => y.peso - x.peso || confronto(x.da, y.da) || confronto(x.a, y.a));
}

/**
 * Proposta deterministica per città di documenti o di attività (D3, D7):
 * - file singolo: un palazzo per "##" (senza "##": uno solo con il titolo del file);
 * - fino a SOGLIA_NOTE_PALAZZI note: un palazzo per nota, quartiere = cartella di primo livello;
 * - oltre: un palazzo per community (cartella di primo livello), al massimo MAX_PALAZZI_DOCUMENTI, il resto in "Altre note".
 * Attività: monumento da monumentoPer([titolo, ...tag, nomeCitta]) e un solo quartiere "centro".
 */
export function propostaDocumenti(
  g: GrafoDocumenti,
  ctx: { tipo: "documenti" | "attivita"; nome: string; origine: OrigineCartella; nomeCitta: string; adesso: string; soloFile?: string },
): Proposta {
  const attivita = ctx.tipo === "attivita";
  const unita: Unita[] = [];
  const gradoDistinto = new Map<string, Set<string>>();
  for (const n of g.note) {
    for (const l of n.link) {
      (gradoDistinto.get(n.rel) ?? gradoDistinto.set(n.rel, new Set()).get(n.rel)!).add(l.verso);
      (gradoDistinto.get(l.verso) ?? gradoDistinto.set(l.verso, new Set()).get(l.verso)!).add(n.rel);
    }
  }

  if (ctx.soloFile) {
    const n = g.note[0];
    if (n) {
      const sez = idSezioni(n);
      if (!sez.length) {
        unita.push({
          nome: n.titolo, chiaveId: [n.rel], fonti: [n.rel], conteggio: 1 + n.link.length, cartella: RADICE,
          breve: "0 sottosezioni", etichette: [], testiMonumento: [n.titolo, ...n.tag],
        });
      } else {
        sez.forEach((s, i) => {
          const fine = sez[i + 1]?.riga ?? Number.POSITIVE_INFINITY;
          const linkSezione = n.link.filter((l) => l.riga > s.riga && l.riga < fine).length;
          unita.push({
            nome: s.titolo, chiaveId: [`${n.rel}#${s.slug}`], fonti: [n.rel], conteggio: 1 + s.sotto + linkSezione, cartella: RADICE,
            breve: `${s.sotto} sottosezioni`, etichette: [s.titolo], testiMonumento: [s.titolo, ...n.tag],
          });
        });
      }
    }
  } else if (g.note.length <= SOGLIA_NOTE_PALAZZI) {
    for (const n of g.note) {
      const c = cartellaPrimoLivello(n.rel);
      unita.push({
        nome: n.titolo, chiaveId: [n.rel], fonti: [n.rel], conteggio: 1 + (gradoDistinto.get(n.rel)?.size ?? 0), cartella: c,
        breve: `1 note · ${nomeCartella(c)}`, etichette: n.sezioni.map((s) => s.titolo), testiMonumento: [n.titolo, ...n.tag],
      });
    }
  } else {
    const perCartella = new Map<string, Nota[]>();
    for (const n of g.note) {
      const c = cartellaPrimoLivello(n.rel);
      perCartella.set(c, [...(perCartella.get(c) ?? []), n]);
    }
    const gruppi = [...perCartella.entries()].sort((a, b) => b[1].length - a[1].length || confronto(a[0], b[0]));
    const tenuti = gruppi.length > MAX_PALAZZI_DOCUMENTI ? gruppi.slice(0, MAX_PALAZZI_DOCUMENTI - 1) : gruppi;
    const resto = gruppi.slice(tenuti.length).flatMap(([, ns]) => ns);
    const daGruppo = (nome: string, c: string, ns: Nota[]): Unita => {
      const fonti = ns.map((n) => n.rel).sort(confronto);
      return {
        nome, chiaveId: fonti, fonti, conteggio: ns.length, cartella: c, breve: `${ns.length} note · ${nomeCartella(c)}`,
        etichette: ns.map((n) => n.titolo), testiMonumento: [nome, ...ns.flatMap((n) => n.tag)],
      };
    };
    for (const [c, ns] of tenuti) unita.push(daGruppo(nomeCartella(c), c, ns));
    if (resto.length) unita.push(daGruppo("Altre note", RADICE, resto));
  }

  // quartieri
  const quartieri: Quartiere[] = [];
  const qDi = (u: Unita) => (attivita || ctx.soloFile || g.note.length > SOGLIA_NOTE_PALAZZI ? "centro" : idQuartiere(u.cartella));
  for (const u of unita) {
    const id = qDi(u);
    if (!quartieri.some((q) => q.id === id)) quartieri.push({ id, nome: id === "centro" ? "Centro" : nomeCartella(u.cartella), breve: "" });
  }
  if (!quartieri.length) quartieri.push({ id: "centro", nome: "Centro", breve: "" });

  // id stabili, senza doppioni
  const usati = new Set<string>();
  const ids = unita.map((u) => {
    const b = idFeature(u.nome, u.chiaveId);
    let id = b;
    for (let k = 2; usati.has(id); k++) id = `${b}-${k}`;
    usati.add(id);
    return id;
  });

  // collegamenti: stesse regole del punto 8 di postAnalisi
  const gruppiFonti: Record<string, string[]> = Object.fromEntries(ids.map((id, i) => [id, unita[i].fonti]));
  const { relazioni, collegamenti } = collegamentiDaPesi(ids, pesiTraGruppi(relazioniDocumenti(g.note), gruppiFonti));

  const data = dataLeggibile(ctx.adesso);
  const progetti: Progetto[] = unita.map((u, i) => {
    const id = ids[i];
    const livello = livelloDaConteggio(u.conteggio);
    const rel: Relazione[] = relazioni.get(id) ?? [];
    const nome = taglia(u.nome, 60);
    const p: Progetto = {
      id,
      nome,
      tipo: attivita ? "attivita" : "progetto",
      ambito: attivita ? "tempo-libero" : "personale",
      quartiere: qDi(u),
      colore: PALETTE[i % PALETTE.length],
      livello,
      breve: u.breve,
      prossimo: "",
      tappe: [],
      lacune: [],
      collegamenti: [...(collegamenti.get(id) ?? [])].sort(confronto),
      fonti: u.fonti,
      registro: [`${data} · Analizzato dalla cartella`],
      idee: [],
      ...(rel.length ? { relazioni: rel } : {}),
      analisi: {
        genere: "feature",
        mvp: true,
        deploy: "non-determinabile",
        evidenze: [],
        lacune: [],
        base: { nome, breve: u.breve, livello, prossimo: "" },
        aggiornata: ctx.adesso,
        etichette: [...new Set(u.etichette)].slice(0, MAX_ETICHETTE),
      },
    };
    if (attivita) {
      // il nome della città vale solo se il palazzo non ha testi propri (stessa regola di monumentoDi)
      const v = monumentoPer(u.testiMonumento.some((t) => t.trim()) ? u.testiMonumento : [ctx.nomeCitta]);
      p.monumento = { voce: v.id, modello: v.modello, etichetta: v.etichetta };
    }
    return p;
  });

  return {
    nome: ctx.nomeCitta || ctx.nome,
    analisi: "locale",
    tipo: ctx.tipo,
    quartieri,
    progetti,
    origine: ctx.origine,
    esclusi: [],
  };
}
