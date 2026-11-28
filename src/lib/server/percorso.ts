// Validazione del percorso di una cartella di progetto e lettura sicura dei file sotto la radice (§2.3, §2.5). Solo server.
import { promises as fs } from "node:fs";
import type { FileHandle } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { ESCLUSIONI, escluso, fileDiCodice } from "@/lib/progetto";
import { controllaAnnullato, ErroreProgetto } from "./errori";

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

/**
 * Valida il percorso indicato dall'utente. Ordine: NUL → assoluto (win32 senza UNC/device/relativi al disco)
 * → realpath → directory → percorsi vietati → preflight (codice presente) → esclusioni mancanti.
 * Lancia ErroreProgetto.
 */
export async function validaPercorso(input: string, opz: { signal?: AbortSignal } = {}): Promise<PercorsoValido> {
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
    throw new ErroreProgetto("non-trovato", "La cartella indicata non esiste o non è accessibile.");
  }
  if (WIN && reale.startsWith("\\\\")) {
    throw new ErroreProgetto("percorso-non-valido", "Le cartelle di rete non sono supportate: usa una cartella su un disco locale.");
  }

  let st;
  try {
    st = await fs.stat(reale);
  } catch {
    throw new ErroreProgetto("non-trovato", "La cartella indicata non esiste o non è accessibile.");
  }
  if (!st.isDirectory()) throw new ErroreProgetto("non-directory", "Il percorso indica un file, non una cartella.");

  const home = os.homedir();
  const radiceVolume = path.parse(reale).root;
  if (uguale(reale, radiceVolume) || uguale(reale, home) || uguale(reale, path.dirname(home))) {
    throw new ErroreProgetto("percorso-vietato", "Non si può collegare la radice di un disco o la cartella utente: scegli la cartella del progetto.");
  }
  const vietati = WIN ? PERCORSI_VIETATI.win32 : PERCORSI_VIETATI.posix;
  if (vietati.some((v) => dentroO(reale, v))) {
    throw new ErroreProgetto("percorso-vietato", "Questa cartella è di sistema o di programmi: scegli la cartella del progetto.");
  }

  const pre = await preflight(reale, opz.signal);
  if (pre.fileCodice === 0) {
    throw new ErroreProgetto("senza-codice", "La cartella è vuota o non contiene file di codice riconosciuti.");
  }

  const regole = await leggiRegoleIgnore(reale);
  const mancanti = pre.pesanti.filter((rel) => !copertaDaIgnore(rel, regole));
  if (mancanti.length) {
    throw new ErroreProgetto("esclusioni-mancanti", `Il progetto contiene cartelle pesanti non escluse: ${mancanti.join(", ")}. ${MESSAGGIO_ESCLUSIONI}`, {
      cartelle: mancanti,
    });
  }

  const graphifyOut = await esiste(path.join(reale, "graphify-out"));
  const avvisi: string[] = [];
  if (pre.parziale) avvisi.push(`Cartella molto grande: il controllo si è fermato a ${MAX_VOCI_PREFLIGHT} voci.`);
  if (!copertaDaIgnore("graphify-out", regole)) {
    avvisi.push("Graphify scrive la cartella graphify-out/ dentro il progetto: conviene aggiungerla al .gitignore.");
  }
  if (graphifyOut) avvisi.push("graphify-out/ esiste già: verrà aggiornata.");

  return { reale, nome: path.basename(reale), fileCodice: pre.fileCodice, gitignore: regole.gitignore, graphifyOut, avvisi };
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

async function preflight(radice: string, signal?: AbortSignal): Promise<{ fileCodice: number; pesanti: string[]; parziale: boolean }> {
  let voci = 0;
  let fileCodice = 0;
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
        return { fileCodice, pesanti, parziale };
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
      } else if (d.isFile() && fileDiCodice(figlio) && !escluso(figlio)) {
        fileCodice++;
      }
    }
  }
  return { fileCodice, pesanti, parziale };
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
