// Esecuzione di Graphify in modalità code-only (D2, D3-A, §2.4). Solo server.
// Sicurezza (C10.3): execFile senza shell, argomenti separati, eseguibile cercato solo in luoghi noti,
// env in allowlist senza credenziali, timeout, annullamento con terminazione dell'intero albero di processi.
import { execFile, spawn, type ChildProcess } from "node:child_process";
import { promises as fs, constants as C } from "node:fs";
import os from "node:os";
import path from "node:path";
import { redigiSegreti } from "@/lib/progetto";
import { chiavePercorso } from "./percorso";

const WIN = process.platform === "win32";

export const TIMEOUT_VERSIONE_MS = 10_000;
export const TIMEOUT_GRAFO_MS = 240_000;
export const CACHE_STATO_MS = 60_000;
// stderr tenuto in memoria (solo la coda); stdout non serve ed è scartato: nessun maxBuffer da superare
export const MAX_BUFFER_GRAPHIFY = 2 * 1024 * 1024;
export const VERSIONE_SCHEMA_VERIFICATA = "0.9.71";
export const RIGHE_STDERR = 500;
const MAX_CARATTERI_STDERR = 20_000;

export interface EseguibileGraphify {
  percorso: string;
  versione: string;
}

export type EsitoGraphify =
  | { ok: true; durataMs: number }
  | { ok: false; codice: "timeout" | "annullato" | "graphify-errore" | "occupato"; messaggio: string; stderrCoda?: string };

// ---------- env del processo figlio ----------
const CHIAVI_ENV = [
  "PATH", "PATHEXT", "SYSTEMROOT", "WINDIR", "TEMP", "TMP", "HOME", "USERPROFILE", "HOMEDRIVE", "HOMEPATH",
  "LOCALAPPDATA", "APPDATA", "LANG", "LC_ALL",
  "SYSTEMDRIVE", "COMSPEC", "NUMBER_OF_PROCESSORS", "PROCESSOR_ARCHITECTURE", "USERNAME", // per uv su Windows
];
const PREFISSI_ENV = ["UV_", "XDG_"];
const ENV_SEGRETA = /(API_KEY|AUTH_TOKEN|TOKEN|SECRET|PASSWORD)$/i;

/** Env in allowlist (chiavi confrontate senza maiuscole, per win32), senza credenziali (F10), con UTF-8 per Python. */
export function envFiglio(): NodeJS.ProcessEnv {
  const env = {} as NodeJS.ProcessEnv; // Next dichiara NODE_ENV obbligatorio nel tipo: qui l'allowlist non lo copia
  for (const [k, v] of Object.entries(process.env)) {
    if (v === undefined) continue;
    const K = k.toUpperCase();
    if (!CHIAVI_ENV.includes(K) && !PREFISSI_ENV.some((p) => K.startsWith(p))) continue;
    if (ENV_SEGRETA.test(K)) continue;
    env[k] = v;
  }
  env.PYTHONIOENCODING = "utf-8";
  env.PYTHONUTF8 = "1";
  env.PYTHONSAFEPATH = "1"; // Python non aggiunge la cartella corrente/dello script a sys.path
  return env;
}

// ---------- ricerca dell'eseguibile ----------
const NOME_BIN = WIN ? "graphify.exe" : "graphify";

async function candidatoValido(p: string): Promise<boolean> {
  if (!path.isAbsolute(p)) return false;
  if (path.basename(p).toLowerCase() !== NOME_BIN) return false; // su win32 solo .exe, mai .cmd/.bat
  try {
    const st = await fs.stat(p);
    if (!st.isFile()) return false;
    if (!WIN) await fs.access(p, C.X_OK);
    return true;
  } catch {
    return false;
  }
}

function candidati(): string[] {
  const out: string[] = [];
  const bin = process.env.GRAPHIFY_BIN;
  if (bin && path.isAbsolute(bin)) out.push(bin);
  const PATH = process.env.PATH ?? process.env.Path ?? "";
  for (const d of PATH.split(path.delimiter)) {
    const dir = d.trim().replace(/^"(.*)"$/, "$1");
    if (dir && path.isAbsolute(dir)) out.push(path.join(dir, NOME_BIN)); // cartelle relative del PATH ignorate
  }
  out.push(path.join(os.homedir(), ".local", "bin", NOME_BIN));
  const visti = new Set<string>();
  return out.filter((p) => {
    const k = chiavePercorso(p);
    if (visti.has(k)) return false;
    visti.add(k);
    return true;
  });
}

function leggiVersione(bin: string): Promise<string | null> {
  return new Promise((risolvi) => {
    execFile(
      bin,
      ["--version"],
      { shell: false, windowsHide: true, env: envFiglio(), timeout: TIMEOUT_VERSIONE_MS, maxBuffer: 64 * 1024 },
      (err, stdout) => {
        if (err) return risolvi(null);
        const m = /\d+\.\d+\.\d+/.exec(String(stdout));
        risolvi(m ? m[0] : null);
      },
    );
  });
}

// Lock e cache su globalThis: in dev (Turbopack) ogni route può avere la sua copia del modulo.
type StatoGlobale = { cache: { quando: number; valore: Promise<EseguibileGraphify | null> } | null; inCorso: Map<string, AbortController> };
const CHIAVE_GLOBALE = "__aideacity_graphify_stato__";
const glob = globalThis as unknown as Record<string, StatoGlobale | undefined>;
const statoGlobale: StatoGlobale = (glob[CHIAVE_GLOBALE] ??= { cache: null, inCorso: new Map() });

/** Primo eseguibile valido (GRAPHIFY_BIN, PATH, ~/.local/bin) che risponde a --version. Cache CACHE_STATO_MS. */
export function trovaGraphify(): Promise<EseguibileGraphify | null> {
  const cache = statoGlobale.cache;
  if (cache && Date.now() - cache.quando < CACHE_STATO_MS) return cache.valore;
  const valore = (async () => {
    for (const p of candidati()) {
      if (!(await candidatoValido(p))) continue;
      const versione = await leggiVersione(p);
      if (versione) return { percorso: p, versione };
    }
    return null;
  })();
  statoGlobale.cache = { quando: Date.now(), valore };
  return valore;
}

/** Stato per GET /api/stato. */
export async function statoGraphify(): Promise<{ disponibile: boolean; versione?: string; verificata?: boolean; motivo?: string }> {
  const g = await trovaGraphify();
  if (!g) return { disponibile: false, motivo: "Graphify non trovato (PATH, ~/.local/bin o GRAPHIFY_BIN)." };
  return { disponibile: true, versione: g.versione, verificata: g.versione === VERSIONE_SCHEMA_VERIFICATA };
}

// ---------- esecuzione ----------
const inCorso = statoGlobale.inCorso;

/** true se Graphify sta lavorando su questa cartella (lock per cartella). */
export function graphifyInCorso(radice: string): boolean {
  return inCorso.has(chiavePercorso(radice));
}

function terminaAlbero(child: ChildProcess): void {
  const pid = child.pid;
  if (pid === undefined) return;
  if (WIN) {
    // uv lancia un processo python figlio: senza /T resterebbe orfano.
    const systemRoot = process.env.SystemRoot ?? process.env.SYSTEMROOT ?? "C:\\Windows";
    execFile(path.join(systemRoot, "System32", "taskkill.exe"), ["/PID", String(pid), "/T", "/F"], { shell: false, windowsHide: true, timeout: 10_000 }, () => {
      if (child.exitCode === null) child.kill();
    });
  } else {
    try {
      process.kill(-pid, "SIGKILL"); // gruppo di processi (detached)
    } catch {
      child.kill("SIGKILL");
    }
  }
}

function codaStderr(stderr: string): string {
  const righe = stderr.split(/\r?\n/);
  const coda = righe.slice(-RIGHE_STDERR).join("\n");
  return redigiSegreti(coda.length > MAX_CARATTERI_STDERR ? coda.slice(-MAX_CARATTERI_STDERR) : coda);
}

/**
 * `graphify extract <radice> --code-only` (senza --out: l'output va in <radice>/graphify-out/, D3-A).
 * `radice` deve essere il realpath di validaPercorso (assoluto, quindi non comincia con "-").
 * Timeout e annullamento sono gestiti qui per terminare l'albero di processi con taskkill /T /F
 * prima che il processo padre sparisca; l'output non ha maxBuffer (stdout scartato, stderr limitato).
 */
export async function eseguiGraphify(radice: string, opz: { signal?: AbortSignal } = {}): Promise<EsitoGraphify> {
  const chiave = chiavePercorso(radice);
  if (inCorso.has(chiave)) {
    return { ok: false, codice: "occupato", messaggio: "Graphify sta già lavorando su questa cartella: attendi che finisca." };
  }
  if (opz.signal?.aborted) return { ok: false, codice: "annullato", messaggio: "Operazione annullata." };
  const g = await trovaGraphify();
  if (!g) return { ok: false, codice: "graphify-errore", messaggio: "Graphify non è disponibile." };
  if (inCorso.has(chiave)) {
    return { ok: false, codice: "occupato", messaggio: "Graphify sta già lavorando su questa cartella: attendi che finisca." };
  }

  const ctrl = new AbortController();
  inCorso.set(chiave, ctrl);
  const inizio = Date.now();
  try {
    return await new Promise<EsitoGraphify>((risolvi) => {
      let motivoStop: "timeout" | "annullato" | null = null;
      let finito = false;
      // spawn invece di execFile: l'output lo gestiamo noi (stdout scartato, stderr con limite),
      // quindi nessun superamento di maxBuffer può uccidere il solo processo padre lasciando python orfano.
      const child = spawn(g.percorso, ["extract", radice, "--code-only"], {
        shell: false,
        windowsHide: true,
        cwd: os.tmpdir(), // non la cartella analizzata: niente moduli locali importati per caso
        env: envFiglio(),
        stdio: ["ignore", "ignore", "pipe"],
        ...(WIN ? {} : { detached: true }),
      });
      let stderr = "";
      child.stderr?.setEncoding("utf8");
      child.stderr?.on("data", (d: string) => {
        stderr += d;
        if (stderr.length > MAX_BUFFER_GRAPHIFY) stderr = stderr.slice(-MAX_BUFFER_GRAPHIFY / 2); // tiene solo la coda
      });
      const chiudi = (esito: EsitoGraphify) => {
        if (finito) return;
        finito = true;
        clearTimeout(timer);
        opz.signal?.removeEventListener("abort", suAbort);
        ctrl.signal.removeEventListener("abort", suAbort);
        risolvi(esito);
      };
      child.on("error", (err) => {
        if (motivoStop) return; // la chiusura riporta timeout/annullato
        chiudi({ ok: false, codice: "graphify-errore", messaggio: `Graphify non è partito (codice ${String((err as { code?: unknown }).code ?? "?")}).`, stderrCoda: codaStderr(stderr) });
      });
      child.on("close", (codice, segnale) => {
        const durataMs = Date.now() - inizio;
        if (motivoStop === "timeout") {
          return chiudi({ ok: false, codice: "timeout", messaggio: `Graphify non ha finito entro ${Math.round(TIMEOUT_GRAFO_MS / 1000)} secondi: prova con una sottocartella.` });
        }
        if (motivoStop === "annullato") return chiudi({ ok: false, codice: "annullato", messaggio: "Operazione annullata." });
        if (codice !== 0) {
          return chiudi({
            ok: false,
            codice: "graphify-errore",
            messaggio: `Graphify è terminato con un errore (codice ${codice ?? segnale ?? "?"}).`,
            stderrCoda: codaStderr(stderr),
          });
        }
        chiudi({ ok: true, durataMs });
      });
      const stop = (motivo: "timeout" | "annullato") => {
        if (motivoStop || finito) return;
        motivoStop = motivo;
        terminaAlbero(child);
      };
      const suAbort = () => stop("annullato");
      const timer = setTimeout(() => stop("timeout"), TIMEOUT_GRAFO_MS);
      opz.signal?.addEventListener("abort", suAbort, { once: true });
      ctrl.signal.addEventListener("abort", suAbort, { once: true });
      if (opz.signal?.aborted) suAbort();
    });
  } finally {
    inCorso.delete(chiave);
  }
}
