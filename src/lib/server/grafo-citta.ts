// Costruzione del grafo della città (contratto P1 §5.3), lettura del contesto e proposta deterministica. Solo server.
// Scrive solo sotto <base>/graphify-out/ (Graphify in graphify-out/, l'app in graphify-out/aideacity/). Mai CONTESTO.md.
import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { z } from "zod";
import {
  contestoAssente, leggiContesto, MAX_BYTES_CONTESTO, nomeFileContesto, promptContesto, verificaConCitta, type InfoContesto,
} from "@/lib/contesto";
import {
  leggiPianoGantt, leggiProgresso, MAX_BYTES_PIANO_GANTT, MAX_BYTES_PROGRESSO, NOME_PIANO_GANTT, NOME_PROGRESSO,
  pianoGanttAssente, progressoAssente,
} from "@/lib/lavoro";
import { scriptValidi } from "@/lib/mondo";
import { hash36 } from "@/lib/rianalisi";
import { slug } from "@/lib/parse-vault";
import type { NotiContesto } from "@/lib/contesto";
import type {
  ContenutoOrigine, ContestoCitta, ErroreContesto, FileLavoro, LavoroCitta, OrigineCartella, Proposta, StatoGrafo, TipoCitta,
} from "@/lib/types";
import { propostaProgetto } from "./analisi-locale";
import { leggiDocumenti, propostaDocumenti, type GrafoDocumenti, type LinkNL, type NodoNL } from "./documenti";
import { controllaAnnullato, ErroreProgetto } from "./errori";
import { conLock, eseguiGraphify, trovaGraphify } from "./graphify";
import { preparaLayout } from "./grafo-veloce";
import { chiavePercorso, dentroRadice, firmaOrigine, leggiDentroRadice, type OrigineValida } from "./percorso";
import { leggiPacchetto } from "./segnali";
import { FILE_GRAFO, leggiGrafo, preparaProgetto, riassumiCommunity, type ProgettoPreparato } from "./progetto-grafo";

export const SchemaTipoCitta = z.enum(["progetto", "documenti", "attivita"]);
export const CARTELLA_APP = "graphify-out/aideacity";
const AVVISO_CODICE_IGNORATO = "File di codice ignorati: questa è una città di documenti.";
const AVVISO_SENZA_GRAPHIFY = "Per vedere il grafo installa Graphify.";

export interface EsitoCostruzione { grafo: StatoGrafo; avvisi: string[]; durataMs: number }

const confronto = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const sha16 = (t: string) => createHash("sha256").update(t, "utf8").digest("hex").slice(0, 16);

/** Cartella del grafo dell'app, relativa alla base (§3.1). */
export function cartellaGrafoApp(o: Pick<OrigineValida, "origine" | "nome">): string {
  if (o.origine === "cartella") return CARTELLA_APP;
  return `${CARTELLA_APP}/file-${slug(o.nome.replace(/\.[^.]+$/, "")) || "nota"}-${hash36(o.nome)}`;
}
export const fileGrafoApp = (o: Pick<OrigineValida, "origine" | "nome">) => `${cartellaGrafoApp(o)}/graph.json`;

const contenutoDi = (tipo: TipoCitta, o: OrigineValida): ContenutoOrigine =>
  tipo !== "progetto" ? "documenti" : o.fileDocumento > 0 ? "misto" : "codice";

/** Crea `rel` sotto la base senza attraversare symlink o junction; poi verifica il realpath con dentroRadice. */
async function creaCartellaSicura(base: string, rel: string): Promise<string> {
  const seg = rel.split("/").filter(Boolean);
  let corrente = base;
  for (const s of seg) {
    corrente = path.join(corrente, s);
    try {
      const st = await fs.lstat(corrente);
      if (st.isSymbolicLink() || !st.isDirectory()) throw new ErroreProgetto("percorso-vietato", "graphify-out/ non è una cartella normale: non si scrive.");
    } catch (e) {
      if (e instanceof ErroreProgetto) throw e;
      await fs.mkdir(corrente);
    }
  }
  const reale = await dentroRadice(base, rel);
  if (!reale) throw new ErroreProgetto("percorso-vietato", "La cartella del grafo uscirebbe dalla cartella collegata.");
  return reale;
}

/** Nodi e link node-link dal grafo di Graphify già filtrato (solo codice, link tra file diversi). */
async function grafoCodice(base: string): Promise<{ nodes: NodoNL[]; links: LinkNL[] }> {
  const g = await leggiGrafo(base);
  const fileDi = new Map(g.nodi.map((n) => [n.id, n.file]));
  return {
    nodes: g.nodi.map((n): NodoNL => ({ id: n.id, label: n.label, file_type: "code", source_file: n.file, ...(n.community !== null ? { community: n.community } : {}) })),
    links: g.link.map((l): LinkNL => ({
      source: l.source, target: l.target, relation: l.relation, confidence: l.confidence, source_file: fileDi.get(l.source) ?? "",
      ...(l.source_location ? { source_location: l.source_location } : {}),
    })),
  };
}

/**
 * Costruisce il grafo della città dentro conLock(base):
 * 1. progetto: Graphify (update se esiste graph.json, altrimenti extract), poi leggiGrafo; con documenti, più leggiDocumenti;
 * 2. documenti e attività: solo leggiDocumenti;
 * 3. scrive il grafo filtrato in graphify-out/aideacity/… (tmp + rename);
 * 4. con Graphify disponibile, export html del grafo scritto.
 */
export async function costruisciGrafoCitta(o: OrigineValida, tipo: TipoCitta, opz: { signal?: AbortSignal } = {}): Promise<EsitoCostruzione> {
  const inizio = Date.now();
  return conLock(chiavePercorso(o.base), async (signal) => {
    const avvisi: string[] = [];
    const g = await trovaGraphify();
    let nodes: NodoNL[] = [];
    let links: LinkNL[] = [];
    let motore: StatoGrafo["motore"];

    if (tipo === "progetto") {
      if (o.origine !== "cartella") throw new ErroreProgetto("tipo-non-supportato", "Un file singolo non può essere una città di progetto.");
      if (!g) throw new ErroreProgetto("graphify-assente", "Graphify non è installato o non è nel PATH: segui i prerequisiti e riprova.");
      const esiste = (await dentroRadice(o.base, FILE_GRAFO)) !== null;
      const esito = await eseguiGraphify(esiste ? { tipo: "update", radice: o.base } : { tipo: "extract", radice: o.base }, { signal, chiaveLock: o.base });
      if (!esito.ok) throw new ErroreProgetto(esito.codice, esito.messaggio, esito.stderrCoda ? { stderr: esito.stderrCoda } : undefined);
      controllaAnnullato(signal);
      ({ nodes, links } = await grafoCodice(o.base));
      motore = "graphify";
      if (o.fileDocumento > 0) {
        const doc = await leggiDocumenti(o.base, { signal });
        const sposta = nodes.reduce((m, n) => Math.max(m, n.community ?? -1), -1) + 1;
        nodes = nodes.concat(doc.nodes.map((n) => (n.community !== undefined ? { ...n, community: n.community + sposta } : n)));
        links = links.concat(doc.links);
        motore = "misto";
        if (doc.troncato) avvisi.push("Troppi documenti: il grafo ne contiene solo una parte.");
      }
    } else {
      const doc = await leggiDocumenti(o.base, { signal, ...(o.origine === "file" ? { soloFile: o.nome } : {}) });
      nodes = doc.nodes;
      links = doc.links;
      motore = "documenti";
      if (o.origine === "cartella" && o.fileCodice > 0) avvisi.push(AVVISO_CODICE_IGNORATO);
      if (doc.troncato) avvisi.push("Troppi documenti: il grafo ne contiene solo una parte.");
    }
    controllaAnnullato(signal);

    // 3. scrittura (solo percorsi relativi: source_file lo sono già)
    const dirRel = cartellaGrafoApp(o);
    const dir = await creaCartellaSicura(o.base, dirRel);
    const testo = JSON.stringify({ directed: true, multigraph: false, graph: {}, nodes, links });
    const finale = path.join(dir, "graph.json");
    const tmp = `${finale}.tmp`;
    await fs.writeFile(tmp, testo, "utf8");
    await fs.rename(tmp, finale);
    const grafo: StatoGrafo = {
      motore,
      file: `${dirRel}/graph.json`,
      aggiornato: new Date().toISOString(),
      impronta: sha16(testo),
      nodi: nodes.length,
      link: links.length,
    };

    // R12: layout del grafo completo calcolato una volta qui (cache per impronta di graph.json)
    await preparaLayout(o.base, dirRel);

    // 4. vista html
    if (g) {
      const ex = await eseguiGraphify({ tipo: "export-html", grafo: finale }, { signal, chiaveLock: o.base });
      if (ex.ok) grafo.html = new Date().toISOString();
      else if (ex.codice === "annullato") throw new ErroreProgetto("annullato", ex.messaggio);
      else avvisi.push(`Vista del grafo non creata: ${ex.messaggio}`);
    } else {
      avvisi.push(AVVISO_SENZA_GRAPHIFY);
    }
    return { grafo, avvisi, durataMs: Date.now() - inizio };
  }, { signal: opz.signal });
}

/** Legge CONTESTO.md (o <base>.contesto.md) in sola lettura. Assente → dati: contestoAssente(file), impronta null. */
export async function leggiContestoOrigine(o: Pick<OrigineValida, "base" | "origine" | "nome">, noti?: NotiContesto): Promise<ContestoCitta> {
  const file = nomeFileContesto({ tipo: o.origine, nome: o.nome });
  const letto = new Date().toISOString();
  const testo = await leggiDentroRadice(o.base, file, MAX_BYTES_CONTESTO + 1);
  if (testo === null) return { file, impronta: null, letto, dati: contestoAssente(file) };
  return { file, impronta: sha16(testo), letto, dati: leggiContesto(testo, noti) };
}

/** Un file di lavoro nella radice, in sola lettura con i controlli di leggiDentroRadice (§4.1). Assente → impronta null. */
async function leggiFileLavoro<T>(base: string, file: string, max: number, leggi: (t: string) => T, assente: () => T): Promise<FileLavoro<T>> {
  const letto = new Date().toISOString();
  const testo = await leggiDentroRadice(base, file, max + 1);
  if (testo === null) return { file, impronta: null, letto, dati: assente() };
  return { file, impronta: sha16(testo), letto, dati: leggi(testo) };
}

/** PROGRESSO.md, piano-gantt.json e presenza di AGENTS.md/CLAUDE.md (§4.1). Solo cartelle di progetto; non scrive nulla. */
export async function leggiLavoroOrigine(o: Pick<OrigineValida, "base" | "origine">, tipo: TipoCitta): Promise<LavoroCitta | undefined> {
  if (o.origine !== "cartella" || tipo !== "progetto") return undefined;
  const [progresso, piano, agents, claude] = await Promise.all([
    leggiFileLavoro(o.base, NOME_PROGRESSO, MAX_BYTES_PROGRESSO, leggiProgresso, progressoAssente),
    leggiFileLavoro(o.base, NOME_PIANO_GANTT, MAX_BYTES_PIANO_GANTT, leggiPianoGantt, pianoGanttAssente),
    dentroRadice(o.base, "AGENTS.md"),
    dentroRadice(o.base, "CLAUDE.md"),
  ]);
  return { progresso, piano, presenti: { agents: agents !== null, claude: claude !== null } };
}

/** Nomi delle dipendenze di package.json (per gli avvisi C15.4) e script validi (origine.script). */
async function datiPacchetto(base: string): Promise<{ dipendenze: string[]; script: string[] }> {
  const p = await leggiPacchetto(base);
  if (!p) return { dipendenze: [], script: [] };
  return {
    dipendenze: [...Object.keys(p.info.dipendenze), ...Object.keys(p.info.dipendenzeSviluppo)],
    script: scriptValidi(p.info.script),
  };
}

/** Informazioni per il prompt di contesto: solo nomi, struttura e titoli, mai contenuti (D13). */
export function infoContesto(x: {
  tipo: TipoCitta; nome: string; prep?: ProgettoPreparato; doc?: GrafoDocumenti; palazzi: { id: string; nome: string }[]; nomeFile: string;
}): InfoContesto {
  const contaCartelle = (file: string[]) => {
    const m = new Map<string, number>();
    for (const p of file) {
      const d = path.posix.dirname(p);
      m.set(d === "." ? "(radice)" : d, (m.get(d === "." ? "(radice)" : d) ?? 0) + 1);
    }
    return [...m.entries()].map(([p, file]) => ({ p, file })).sort((a, b) => b.file - a.file || confronto(a.p, b.p));
  };
  let cartelle: InfoContesto["cartelle"] = [];
  let gruppi: InfoContesto["gruppi"] = [];
  let filePrincipali: string[] = [];
  if (x.prep) {
    const file = x.prep.file.map((f) => f.p);
    cartelle = contaCartelle(file);
    const perC = new Map<number, string[]>();
    for (const f of x.prep.file) if (f.c !== null) perC.set(f.c, [...(perC.get(f.c) ?? []), f.p]);
    gruppi = riassumiCommunity(x.prep.file).map((c) => ({
      nome: c.etichetta, file: c.file, esempi: (perC.get(c.id) ?? []).slice(0, 3).map((p) => path.posix.basename(p)),
    }));
    filePrincipali = file;
  }
  if (x.doc) {
    const note = x.doc.note.map((n) => n.rel);
    const unite = new Map<string, number>(cartelle.map((c) => [c.p, c.file]));
    for (const c of contaCartelle(note)) unite.set(c.p, (unite.get(c.p) ?? 0) + c.file);
    cartelle = [...unite.entries()].map(([p, file]) => ({ p, file })).sort((a, b) => b.file - a.file || confronto(a.p, b.p));
    const perCartella = new Map<string, string[]>();
    for (const n of x.doc.note) {
      const c = n.rel.includes("/") ? n.rel.split("/")[0] : "(radice)";
      perCartella.set(c, [...(perCartella.get(c) ?? []), n.titolo]);
    }
    gruppi = gruppi.concat(
      [...perCartella.entries()].sort((a, b) => b[1].length - a[1].length || confronto(a[0], b[0]))
        .map(([nome, titoli]) => ({ nome, file: titoli.length, esempi: titoli.slice(0, 3) })),
    );
    const grado = new Map<string, number>();
    for (const n of x.doc.note) {
      grado.set(n.rel, (grado.get(n.rel) ?? 0) + n.link.length);
      for (const l of n.link) grado.set(l.verso, (grado.get(l.verso) ?? 0) + 1);
    }
    filePrincipali = filePrincipali.concat([...note].sort((a, b) => (grado.get(b) ?? 0) - (grado.get(a) ?? 0) || confronto(a, b)));
  }
  return { nome: x.nome, tipo: x.tipo, nomeFile: x.nomeFile, cartelle, gruppi, filePrincipali, palazzi: x.palazzi };
}

/** Errori del contesto da riportare nel prompt: solo se il file c'è, uniti agli avvisi di verificaConCitta. */
function erroriPerPrompt(contesto: ContestoCitta, tipo: TipoCitta, proposta: Pick<Proposta, "progetti">): ErroreContesto[] | undefined {
  if (contesto.impronta === null || !contesto.dati) return undefined;
  const e = [...contesto.dati.errori, ...verificaConCitta(contesto.dati, { tipo, progetti: proposta.progetti })];
  return e.length ? e : undefined;
}

/**
 * Proposta deterministica della città, con contesto e prompt (§5.3). Per i progetti richiede il graph.json di Graphify
 * già costruito. `opz.grafo` (aggiunta compatibile): lo StatoGrafo appena scritto, da mettere in origine.grafo.
 */
export async function analizzaCitta(
  o: OrigineValida,
  tipo: TipoCitta,
  opz: { signal?: AbortSignal; grafo?: StatoGrafo } = {},
): Promise<Proposta> {
  const adesso = new Date().toISOString();
  const firma = await firmaOrigine(o, tipo, { signal: opz.signal });
  const contenuto = contenutoDi(tipo, o);
  let contesto: ContestoCitta;
  let proposta: Proposta;
  let prep: ProgettoPreparato | undefined;
  let doc: GrafoDocumenti | undefined;
  let lavoro: LavoroCitta | undefined;

  if (tipo === "progetto") {
    if (o.origine !== "cartella") throw new ErroreProgetto("tipo-non-supportato", "Un file singolo non può essere una città di progetto.");
    prep = await preparaProgetto(o.base, { signal: opz.signal });
    const pacchetto = await datiPacchetto(o.base);
    contesto = await leggiContestoOrigine(o, { dipendenze: pacchetto.dipendenze, file: prep.file.map((f) => f.p) });
    lavoro = await leggiLavoroOrigine(o, tipo);
    proposta = propostaProgetto(prep, {
      percorso: o.reale, nome: prep.nome || o.nome, impronta: prep.impronta, graphify: prep.graphify,
      file: prep.file, relazioni: prep.relazioni, segnali: prep.segnali, adesso,
    });
    if (o.fileDocumento > 0) doc = await leggiDocumenti(o.base, { signal: opz.signal });
    proposta.origine = {
      ...proposta.origine!, contenuto, firma, ...(opz.grafo ? { grafo: opz.grafo } : {}),
      ...(pacchetto.script.length ? { script: pacchetto.script } : {}),
    };
  } else {
    contesto = await leggiContestoOrigine(o);
    doc = await leggiDocumenti(o.base, { signal: opz.signal, ...(o.origine === "file" ? { soloFile: o.nome } : {}) });
    const origine: OrigineCartella = {
      tipo: o.origine, percorso: o.reale, nome: o.nome, analizzato: adesso, contenuto, firma, ...(opz.grafo ? { grafo: opz.grafo } : {}),
    };
    const nomeCitta = o.origine === "file" ? o.nome.replace(/\.[^.]+$/, "") : o.nome;
    proposta = propostaDocumenti(doc, {
      tipo, nome: o.nome, origine, nomeCitta, adesso, ...(o.origine === "file" ? { soloFile: o.nome } : {}),
    });
  }
  controllaAnnullato(opz.signal);

  const nomeCittaPrompt = contesto.dati?.valido && contesto.dati.nome ? contesto.dati.nome : proposta.nome;
  const info = infoContesto({
    tipo, nome: nomeCittaPrompt, prep, doc, nomeFile: contesto.file,
    palazzi: proposta.progetti.map((p) => ({ id: p.id, nome: p.nome })),
  });
  return { ...proposta, tipo, contesto, ...(lavoro ? { lavoro } : {}), prompt: promptContesto(info, erroriPerPrompt(contesto, tipo, proposta)) };
}

/**
 * Contesto, prompt e firma senza eseguire Graphify (route /api/progetto/contesto). Per i progetti usa il graph.json
 * esistente se c'è; altrimenti il prompt non elenca palazzi né file.
 */
export async function contestoPerOrigine(o: OrigineValida, tipo: TipoCitta, opz: { signal?: AbortSignal } = {}): Promise<{ contesto: ContestoCitta; prompt: string; firma: string; lavoro?: LavoroCitta }> {
  const firma = await firmaOrigine(o, tipo, { signal: opz.signal });
  if (tipo !== "progetto" || (await dentroRadice(o.base, FILE_GRAFO)) !== null) {
    try {
      const p = await analizzaCitta(o, tipo, { signal: opz.signal });
      return { contesto: p.contesto!, prompt: p.prompt ?? "", firma, ...(p.lavoro ? { lavoro: p.lavoro } : {}) };
    } catch (e) {
      if (!(e instanceof ErroreProgetto) || e.codice === "annullato") throw e;
      // grafo illeggibile o occupato: si ripiega sul prompt senza palazzi
    }
  }
  const noti = o.origine === "cartella" ? { dipendenze: (await datiPacchetto(o.base)).dipendenze } : undefined;
  const contesto = await leggiContestoOrigine(o, noti);
  const lavoro = await leggiLavoroOrigine(o, tipo);
  const info = infoContesto({ tipo, nome: o.nome, nomeFile: contesto.file, palazzi: [] });
  return { contesto, prompt: promptContesto(info, erroriPerPrompt(contesto, tipo, { progetti: [] })), firma, ...(lavoro ? { lavoro } : {}) };
}
