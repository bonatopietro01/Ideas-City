// Validazione del percorso di una cartella o di un file .md (validaOrigine, contratto P1 §5.2), firma veloce (§5.5)
// e lettura sicura dei file sotto la radice (§2.3, §2.5). Solo server.
import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import type { FileHandle } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { ESCLUSIONI, escluso, fileDiCodice } from "@/lib/progetto";
import type { TipoCitta } from "@/lib/types";
import { nomeFileContesto } from "@/lib/contesto";
import { monumentoPer } from "@/lib/monumenti";
import { FUNZIONI, MESSAGGIO_SOLO_CODICE } from "@/lib/funzioni";
import { controllaAnnullato, ErroreProgetto } from "./errori";
import { NOME_PIANO_GANTT, NOME_PROGRESSO } from "@/lib/lavoro";
import { ESTENSIONI_DOCUMENTO, fileContesto, fileDocumento, fileLavoro, MAX_BYTES_DOCUMENTO } from "./documenti";

const WIN = process.platform === "win32";

export const MAX_VOCI_PREFLIGHT = 50_000;
export const PROFONDITA_PREFLIGHT = 12;
/** Profondità massima (1 = figli diretti della radice) a cui si cercano le cartelle pesanti non ignorate. */
export const PROFONDITA_ESCLUSIONI = 3;
/** Cartelle pesanti che Graphify scansionerebbe se non sono nel .gitignore (§2.5 punto 1). */
export const CARTELLE_PESANTI = ["node_modules", ".venv", "venv", "vendor", "target", "dist", "build", ".next"] as const;

export const MESSAGGIO_ESCLUSIONI =
  "Aggiungi queste cartelle al .gitignore del progetto oppure collega una sottocartella. L'app non modifica il progetto.";

export interface PercorsoValido {
  reale: string; // realpath assoluto
  nome: string; // basename
  // Esito del preflight (aggiunte rispetto al contratto, usate da /api/progetto/verifica)
  fileCodice: number;
  gitignore: boolean;
  graphifyOut: boolean;
  avvisi: string[];
}

/** Chiave di confronto: senza maiuscole su win32, senza separatore finale. */
export function chiavePercorso(p: string): string {
  let s = path.normalize(p);
  if (s.length > path.parse(s).root.length) s = s.replace(/[\\/]+$/, "");
  return WIN ? s.toLowerCase() : s;
}

const uguale = (a: string, b: string) => chiavePercorso(a) === chiavePercorso(b);
const dentroO = (figlio: string, padre: string) => {
  const f = chiavePercorso(figlio);
  const p = chiavePercorso(padre);
  if (f === p) return true;
  return f.startsWith(p.endsWith(path.sep) ? p : p + path.sep);
};

const POSIX_VIETATI = ["/bin", "/boot", "/dev", "/etc", "/lib", "/lib64", "/proc", "/root", "/run", "/sbin", "/sys", "/usr", "/var", "/System", "/Library", "/Applications", "/private"];

function win32Vietati(): string[] {
  const e = process.env;
  return [e.SystemRoot ?? e.SYSTEMROOT ?? e.windir ?? "C:\\Windows", e.ProgramFiles, e["ProgramFiles(x86)"], e.ProgramData, e.LOCALAPPDATA, e.APPDATA]
    .filter((x): x is string => typeof x === "string" && path.win32.isAbsolute(x));
}

/** Prefissi vietati, calcolati a runtime (win32 dalle variabili d'ambiente). */
export const PERCORSI_VIETATI: { readonly win32: string[]; readonly posix: string[] } = {
  get win32() {
    return win32Vietati();
  },
  posix: POSIX_VIETATI,
};

function formaAccettabile(input: string): boolean {
  if (WIN) {
    // Solo "X:\..." o "X:/...": niente UNC (\\server\, \\?\, \\.\), niente "\foo" senza disco, niente "C:foo".
    return /^[a-zA-Z]:[\\/]/.test(input);
  }
  return input.startsWith("/");
}

export interface OrigineValida extends PercorsoValido {
  origine: "cartella" | "file";
  base: string; // cartella in cui l'app scrive graphify-out/: `reale` per una cartella, dirname(reale) per un file
  fileDocumento: number;
  tipoProposto: TipoCitta;
  contesto: { file: string; presente: boolean };
}

const MSG_FILE_HOME = "Sposta il file in una sottocartella: l'app scrive graphify-out/ accanto al file.";

/**
 * Valida una cartella o un file .md (contratto P1 §5.2). Ordine: NUL → forma assoluta (win32 senza UNC/device)
 * → realpath → file o cartella → divieti sulla base → controlli per tipo (preflight per le cartelle).
 * `opz.tipo` assente: si controlla solo che ci sia qualcosa da leggere e si propone un tipo.
 * Lancia ErroreProgetto.
 */
export async function validaOrigine(input: string, opz: { tipo?: TipoCitta; signal?: AbortSignal } = {}): Promise<OrigineValida> {
  // Tolleranza: spazi e virgolette attorno a un percorso incollato da Esplora risorse.
  const grezzo = input.trim().replace(/^"(.*)"$/, "$1").trim();
  if (!grezzo || grezzo.includes("\0")) throw new ErroreProgetto("percorso-non-valido", "Percorso non valido.");
  if (!path.isAbsolute(grezzo) || !formaAccettabile(grezzo)) {
    throw new ErroreProgetto(
      "percorso-non-valido",
      WIN ? "Indica un percorso assoluto su un disco locale, per esempio C:\\progetti\\mia-app." : "Indica un percorso assoluto, per esempio /home/utente/mia-app.",
    );
  }

  let reale: string;
  try {
    reale = await fs.realpath(path.resolve(grezzo));
  } catch {
    throw new ErroreProgetto("non-trovato", "La cartella o il file indicato non esiste o non è accessibile.");
  }
  if (WIN && reale.startsWith("\\\\")) {
    throw new ErroreProgetto("percorso-non-valido", "Le cartelle di rete non sono supportate: usa una cartella su un disco locale.");
  }

  let st;
  try {
    st = await fs.stat(reale);
  } catch {
    throw new ErroreProgetto("non-trovato", "La cartella o il file indicato non esiste o non è accessibile.");
  }
  const isFile = st.isFile();
  if (!isFile && !st.isDirectory()) throw new ErroreProgetto("tipo-non-supportato", "Il percorso non indica né una cartella né un file .md.");
  const base = isFile ? path.dirname(reale) : reale;
  const nome = path.basename(reale);

  const home = os.homedir();
  const radiceVolume = path.parse(base).root;
  if (uguale(base, radiceVolume) || uguale(base, home) || uguale(base, path.dirname(home))) {
    throw new ErroreProgetto(
      "percorso-vietato",
      isFile ? MSG_FILE_HOME : "Non si può collegare la radice di un disco o la cartella utente: scegli la cartella del progetto.",
    );
  }
  const vietati = WIN ? PERCORSI_VIETATI.win32 : PERCORSI_VIETATI.posix;
  if (vietati.some((v) => dentroO(base, v))) {
    throw new ErroreProgetto("percorso-vietato", "Questa cartella è di sistema o di programmi: scegli un'altra cartella.");
  }

  const regole = await leggiRegoleIgnore(base);
  const graphifyOut = await esiste(path.join(base, "graphify-out"));
  const avvisi: string[] = [];
  let fileCodice = 0;
  let fileDoc = 0;
  let tipoProposto: TipoCitta;
  // D1: con documenti e attività in pausa si collegano solo cartelle di codice.
  const soloCodice = !FUNZIONI.documenti && !FUNZIONI.attivita;

  if (isFile) {
    if (soloCodice) throw new ErroreProgetto("tipo-non-supportato", "Per ora AIdeaCity lavora solo con cartelle di codice.");
    const est = (nome.split(".").pop() ?? "").toLowerCase();
    if (!nome.includes(".") || !(ESTENSIONI_DOCUMENTO as readonly string[]).includes(est)) {
      throw new ErroreProgetto("tipo-non-supportato", "Si può collegare solo un file .md oppure una cartella.");
    }
    if (escluso(nome) || fileContesto(nome) || fileLavoro(nome)) {
      throw new ErroreProgetto("tipo-non-supportato", "Questo file non si può collegare (escluso o file di contesto).");
    }
    if (st.size > MAX_BYTES_DOCUMENTO) {
      throw new ErroreProgetto("grafo-troppo-grande", `Il file supera ${Math.round(MAX_BYTES_DOCUMENTO / 1024)} KB: dividilo in più note.`);
    }
    if (opz.tipo === "progetto") {
      throw new ErroreProgetto("tipo-non-supportato", "Un file singolo può diventare solo una città di documenti o di attività.");
    }
    fileDoc = 1;
    tipoProposto = monumentoPer([nome.replace(/\.[^.]+$/, "")]).modello !== "obelisco" ? "attivita" : "documenti";
  } else {
    const pre = await preflight(base, opz.signal);
    fileCodice = pre.fileCodice;
    fileDoc = pre.fileDocumento;
    if (pre.parziale) avvisi.push(`Cartella molto grande: il controllo si è fermato a ${MAX_VOCI_PREFLIGHT} voci.`);
    tipoProposto =
      monumentoPer([nome]).modello !== "obelisco" ? "attivita"
      : fileCodice >= 1 && fileCodice >= fileDoc ? "progetto"
      : "documenti";
    if (soloCodice) tipoProposto = "progetto";
    const tipo = opz.tipo;
    if (soloCodice && fileCodice === 0) throw new ErroreProgetto("senza-codice", MESSAGGIO_SOLO_CODICE);
    if (!tipo && fileCodice === 0 && fileDoc === 0) {
      throw new ErroreProgetto("senza-contenuto", "La cartella è vuota o non contiene né codice né documenti .md.");
    }
    if (tipo === "progetto" && fileCodice === 0) {
      throw new ErroreProgetto("senza-codice", "La cartella è vuota o non contiene file di codice riconosciuti.");
    }
    if ((tipo === "documenti" || tipo === "attivita") && fileDoc === 0) {
      throw new ErroreProgetto("senza-documenti", "La cartella non contiene documenti .md.");
    }
    // Le cartelle pesanti contano solo dove gira Graphify: tipo progetto (dichiarato o proposto senza tipo).
    if ((tipo ?? tipoProposto) === "progetto") {
      const mancanti = pre.pesanti.filter((rel) => !copertaDaIgnore(rel, regole));
      if (mancanti.length) {
        throw new ErroreProgetto("esclusioni-mancanti", `Il progetto contiene cartelle pesanti non escluse: ${mancanti.join(", ")}. ${MESSAGGIO_ESCLUSIONI}`, {
          cartelle: mancanti,
        });
      }
    }
  }

  if (!copertaDaIgnore("graphify-out", regole)) {
    avvisi.push("L'app scrive la cartella graphify-out/ accanto ai file: conviene aggiungerla al .gitignore.");
  }
  if (graphifyOut) avvisi.push("graphify-out/ esiste già: verrà aggiornata.");

  const origine = isFile ? "file" : "cartella";
  const fileCtx = nomeFileContesto({ tipo: origine, nome });
  const presente = (await dentroRadice(base, fileCtx)) !== null;

  return {
    reale, nome, fileCodice, gitignore: regole.gitignore, graphifyOut, avvisi,
    origine, base, fileDocumento: fileDoc, tipoProposto, contesto: { file: fileCtx, presente },
  };
}

/**
 * Valida la cartella di un progetto di codice (comportamento storico): sopra validaOrigine con tipo "progetto".
 * Un file produce "non-directory" come prima.
 */
export async function validaPercorso(input: string, opz: { signal?: AbortSignal } = {}): Promise<PercorsoValido> {
  try {
    const v = await validaOrigine(input, { tipo: "progetto", signal: opz.signal });
    return { reale: v.reale, nome: v.nome, fileCodice: v.fileCodice, gitignore: v.gitignore, graphifyOut: v.graphifyOut, avvisi: v.avvisi };
  } catch (e) {
    if (e instanceof ErroreProgetto && (e.codice === "tipo-non-supportato" || e.codice === "grafo-troppo-grande")) {
      throw new ErroreProgetto("non-directory", "Il percorso indica un file, non una cartella.");
    }
    throw e;
  }
}

// ---------- firma veloce (contratto P1 §5.5) ----------
async function rigaFirma(assoluto: string, rel: string): Promise<string> {
  try {
    const st = await fs.lstat(assoluto);
    return `${rel}|${st.size}|${st.mtimeMs}`;
  } catch {
    return `${rel}|assente`;
  }
}

/**
 * Firma veloce dei file rilevanti (solo metadati, nessun contenuto letto):
 * - file: sha256("rel|size|mtimeMs" del file e del file di contesto).slice(0,16);
 * - cartella: visita con i limiti del preflight dei file di codice (solo progetto) e dei documenti, più il contesto.
 */
export async function firmaOrigine(o: OrigineValida, tipo: TipoCitta, opz: { signal?: AbortSignal } = {}): Promise<string> {
  const righe: string[] = [];
  const fileCtx = o.contesto.file;
  righe.push(await rigaFirma(path.join(o.base, fileCtx), fileCtx));
  // §4.2: i file di lavoro dell'agente entrano sempre nella firma (assenti → "|assente").
  if (o.origine === "cartella") for (const n of [NOME_PROGRESSO, NOME_PIANO_GANTT]) righe.push(await rigaFirma(path.join(o.base, n), n));
  if (o.origine === "file") {
    righe.push(await rigaFirma(o.reale, o.nome));
  } else {
    let voci = 0;
    const coda: { rel: string; prof: number }[] = [{ rel: "", prof: 0 }];
    visita: while (coda.length) {
      controllaAnnullato(opz.signal);
      const { rel, prof } = coda.shift()!;
      let elenco;
      try {
        elenco = await fs.readdir(rel ? path.join(o.base, rel) : o.base, { withFileTypes: true });
      } catch {
        continue;
      }
      elenco.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
      for (const d of elenco) {
        if (++voci > MAX_VOCI_PREFLIGHT) break visita;
        const figlio = rel ? `${rel}/${d.name}` : d.name;
        if (d.isSymbolicLink()) continue;
        if (d.isDirectory()) {
          if (ESCLUSE.has(d.name.toLowerCase())) continue;
          if (prof + 1 < PROFONDITA_PREFLIGHT) coda.push({ rel: figlio, prof: prof + 1 });
        } else if (d.isFile() && !escluso(figlio) && !fileContesto(figlio) && !fileLavoro(figlio)) {
          const rilevante = fileDocumento(figlio) || (tipo === "progetto" && fileDiCodice(figlio));
          if (rilevante) righe.push(await rigaFirma(path.join(o.base, figlio), figlio));
        }
      }
    }
  }
  righe.sort();
  return createHash("sha256").update(righe.join("\n"), "utf8").digest("hex").slice(0, 16);
}

async function esiste(p: string): Promise<boolean> {
  try {
    await fs.lstat(p);
    return true;
  } catch {
    return false;
  }
}

// ---------- preflight ----------
const ESCLUSE = new Set<string>(ESCLUSIONI.cartelle.map((c) => c.toLowerCase()));
const PESANTI = new Set<string>(CARTELLE_PESANTI.map((c) => c.toLowerCase()));

interface EsitoPreflight { fileCodice: number; fileDocumento: number; pesanti: string[]; parziale: boolean }

async function preflight(radice: string, signal?: AbortSignal): Promise<EsitoPreflight> {
  let voci = 0;
  let fileCodice = 0;
  let fileDoc = 0;
  let parziale = false;
  const pesanti: string[] = [];
  const coda: { rel: string; prof: number }[] = [{ rel: "", prof: 0 }];

  while (coda.length) {
    controllaAnnullato(signal);
    const { rel, prof } = coda.shift()!;
    let elenco;
    try {
      elenco = await fs.readdir(rel ? path.join(radice, rel) : radice, { withFileTypes: true });
    } catch {
      continue; // permessi o cartella sparita: si salta
    }
    elenco.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    for (const d of elenco) {
      if (++voci > MAX_VOCI_PREFLIGHT) {
        parziale = true;
        return { fileCodice, fileDocumento: fileDoc, pesanti, parziale };
      }
      const figlio = rel ? `${rel}/${d.name}` : d.name;
      if (d.isSymbolicLink()) continue; // symlink e junction non si seguono
      if (d.isDirectory()) {
        const basso = d.name.toLowerCase();
        if (ESCLUSE.has(basso)) {
          if (PESANTI.has(basso) && prof + 1 <= PROFONDITA_ESCLUSIONI) pesanti.push(figlio);
          continue;
        }
        if (prof + 1 < PROFONDITA_PREFLIGHT) coda.push({ rel: figlio, prof: prof + 1 });
      } else if (d.isFile() && !escluso(figlio)) {
        if (fileDiCodice(figlio)) fileCodice++;
        else if (fileDocumento(figlio) && !fileContesto(figlio) && !fileLavoro(figlio)) fileDoc++;
      }
    }
  }
  return { fileCodice, fileDocumento: fileDoc, pesanti, parziale };
}

// ---------- .gitignore (controllo testuale, §2.5) ----------
interface RegoleIgnore {
  gitignore: boolean;
  ovunque: Set<string>; // "x", "x/", "**/x", "**/x/": nome a qualunque profondità
  ancorate: Set<string>; // "/x", "a/b/x": percorso relativo esatto
  negate: Set<string>; // nomi o percorsi citati da "!": rendono la copertura incerta
}

async function leggiTestoPiccolo(p: string, max = 256 * 1024): Promise<string | null> {
  try {
    const st = await fs.stat(p);
    if (!st.isFile() || st.size > max) return null;
    return await fs.readFile(p, "utf8");
  } catch {
    return null;
  }
}

async function leggiRegoleIgnore(radice: string): Promise<RegoleIgnore> {
  const regole: RegoleIgnore = { gitignore: false, ovunque: new Set(), ancorate: new Set(), negate: new Set() };
  // Graphify legge .gitignore e .git/info/exclude (da `graphify --help`, opzione --no-gitignore).
  const fonti = [path.join(radice, ".gitignore"), path.join(radice, ".git", "info", "exclude")];
  for (const [i, f] of fonti.entries()) {
    const testo = await leggiTestoPiccolo(f);
    if (testo === null) continue;
    if (i === 0) regole.gitignore = true;
    for (const riga of testo.split(/\r?\n/)) {
      let r = riga.trim();
      if (!r || r.startsWith("#")) continue;
      const negata = r.startsWith("!");
      if (negata) r = r.slice(1);
      r = r.replace(/\/\*\*$/, "").replace(/\/+$/, "");
      if (!r || /[*?[\]]/.test(r.replace(/^\*\*\//, ""))) continue; // glob generici: non interpretati
      const norm = (s: string) => (WIN ? s.toLowerCase() : s);
      if (negata) {
        regole.negate.add(norm(r.replace(/^\*\*\//, "").replace(/^\//, "")));
        continue;
      }
      if (r.startsWith("**/")) {
        const nome = r.slice(3);
        if (!nome.includes("/")) regole.ovunque.add(norm(nome));
        else regole.ancorate.add(norm(nome)); // prudente: tratta "**/a/b" come ancorata
      } else if (r.startsWith("/")) {
        regole.ancorate.add(norm(r.slice(1)));
      } else if (r.includes("/")) {
        regole.ancorate.add(norm(r));
      } else {
        regole.ovunque.add(norm(r));
      }
    }
  }
  return regole;
}

function copertaDaIgnore(rel: string, regole: RegoleIgnore): boolean {
  const r = WIN ? rel.toLowerCase() : rel;
  const nome = r.split("/").pop() ?? r;
  if (regole.negate.has(nome) || regole.negate.has(r)) return false;
  // Coperta se lei o una cartella che la contiene è ignorata.
  const segmenti = r.split("/");
  for (let i = 1; i <= segmenti.length; i++) {
    const prefisso = segmenti.slice(0, i).join("/");
    if (regole.ancorate.has(prefisso) || regole.ovunque.has(segmenti[i - 1])) return true;
  }
  return false;
}

// ---------- lettura sotto la radice ----------
/**
 * Realpath di `radice/rel` solo se esiste e resta sotto la radice (symlink e junction risolti).
 * `radice` deve essere già un realpath (il `reale` di validaPercorso). Altrimenti null.
 */
export async function dentroRadice(radice: string, rel: string): Promise<string | null> {
  if (!rel || rel.includes("\0") || path.isAbsolute(rel) || /^[a-zA-Z]:/.test(rel)) return null;
  const segmenti = rel.split(/[\\/]+/).filter(Boolean);
  if (!segmenti.length || segmenti.includes("..")) return null;
  try {
    const reale = await fs.realpath(path.join(radice, ...segmenti));
    return dentroO(reale, radice) && !uguale(reale, radice) ? reale : null;
  } catch {
    return null;
  }
}

/**
 * Legge al massimo `maxBytes` di un file sotto la radice, come UTF-8. null se il file non esiste,
 * esce dalla radice, non è un file regolare o contiene byte NUL (binario).
 */
export async function leggiDentroRadice(radice: string, rel: string, maxBytes: number): Promise<string | null> {
  const p = await dentroRadice(radice, rel);
  if (!p) return null;
  let h: FileHandle | undefined;
  try {
    h = await fs.open(p, "r");
    const st = await h.stat();
    if (!st.isFile()) return null;
    const n = Math.min(st.size, maxBytes);
    const buf = Buffer.alloc(n);
    const { bytesRead } = await h.read(buf, 0, n, 0);
    const dati = buf.subarray(0, bytesRead);
    if (dati.includes(0)) return null;
    return dati.toString("utf8");
  } catch {
    return null;
  } finally {
    await h?.close().catch(() => {});
  }
}
