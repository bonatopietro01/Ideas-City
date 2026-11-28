// Segnali D7 (deploy, test, TODO, non implementato, stub) raccolti in sola lettura dalla cartella (§3.5). Solo server.
import { promises as fs } from "node:fs";
import path from "node:path";
import type { Evidenza, TipoEvidenza } from "@/lib/types";
import { escluso, fileDiCodice, MAX_EVIDENZE, redigiSegreti, ruoloFile, type InfoPacchetto, type RelazioneFile, type SegnaliProgetto } from "@/lib/progetto";
import { controllaAnnullato } from "./errori";
import { dentroRadice, leggiDentroRadice } from "./percorso";

export const MAX_FILE_SCANSIONE = 2000;
export const MAX_BYTES_FILE_SEGNALI = 256 * 1024;
export const MAX_FILE_WORKFLOW = 20;
export const MAX_BYTES_WORKFLOW = 64 * 1024;
export const MAX_RIGHE_WORKFLOW_PER_FILE = 3;
export const MAX_BYTES_README = 64 * 1024;
export const MAX_BYTES_PACKAGE = 256 * 1024;
const MAX_DETTAGLIO = 160;
const MAX_DETTAGLIO_WORKFLOW = 120;
const MAX_URL = 5;

export const FILE_CONFIG_DEPLOY = ["vercel.json", ".vercel", "netlify.toml", "Dockerfile", "fly.toml", "render.yaml", "app.yaml", "Procfile"] as const;

export const REGEX_DEPLOY_WORKFLOW =
  /\b(deploy|vercel|netlify|flyctl|heroku|gh-pages|firebase|wrangler|cloudflare\/pages|amplify|railway|surge|render\.com|azure\/webapps|pages-artifact)\b/i;

export const HOST_DEPLOY = [
  ".vercel.app", ".netlify.app", ".fly.dev", ".onrender.com", ".herokuapp.com", ".github.io", ".pages.dev", ".workers.dev",
  ".web.app", ".firebaseapp.com", ".railway.app", ".surge.sh", ".azurewebsites.net", ".amplifyapp.com", ".deno.dev", ".glitch.me",
] as const;

// Host di codice: un `homepage` che punta qui non è un URL di produzione.
const HOST_CODICE = ["github.com", "gitlab.com", "bitbucket.org", "www.npmjs.com", "npmjs.com"];

// ---------- segnali testuali: regole conservative (meglio un falso negativo che un "no" falso) ----------
// Ogni riga viene divisa in parti di codice, stringa e commento da un lexer minimo (segmentaRiga).
// - marcatore: TODO/FIXME/XXX/HACK in maiuscolo come PRIMO token di un commento, seguito da fine, spazio, ":", "(", "-", "]".
// - non implementato: solo forme di codice (token di eccezione, macro Rust, stringa che inizia con la frase inglese,
//   oppure costruttore di errore con stringa TODO/WIP). Nessuna frase italiana, nessun commento.
// - stub: "coming soon"/"lorem ipsum" fuori dai commenti; "placeholder" solo in testo visibile (stringa prosa o testo JSX
//   tra tag), mai come identificatore, proprietà o attributo.
export const REGEX_MARCATORE_TODO = /^(TODO|FIXME|XXX|HACK)(?=$|[\s:(\-\]])/;
const REGEX_TOKEN_NI = /\bNotImplemented(?:Error|Exception)\b|\b(?:unimplemented|todo)!\s*\(/;
const REGEX_STRINGA_NI = /^\s*(?:not\s+(?:yet\s+)?implemented|unimplemented)\b/i;
const REGEX_STRINGA_TODO_ERRORE = /^\s*(?:TODO|WIP)\b/;
const REGEX_COSTRUTTORE_ERRORE = /\b\w*(?:Error|Exception)\s*\(\s*$/;
const REGEX_STUB_FRASE = /coming soon|lorem ipsum/i;
const REGEX_PLACEHOLDER = /\bplaceholder\b/gi;
const REGEX_STRINGA_TOKEN = /^\s*[\w.:/#-]*\s*$/; // stringa di un solo token (chiave, classe, nome): non è testo visibile
const REGEX_ATTRIBUTO_CLASSE = /\b(?:className|class|id|name|type|key|for|htmlFor|data-[\w-]+|aria-[\w-]+)\s*=\s*\{?\s*$|\b(?:cn|clsx|classNames?)\s*\([^)]*$/;
const REGEX_TESTO_JSX = />([^<>{}=;()&|?]*)</g;

type StatoLexer = "codice" | "blocco" | "html" | "template";
type Parte = { tipo: "codice" | "stringa" | "commento"; testo: string };
type SintassiCommenti = { slash: boolean; cancelletto: boolean; doppioTrattino: boolean; html: boolean };

/** Quali marcatori di commento valgono per l'estensione (`//` in Python è una divisione, `#` in TS un campo privato). */
export function sintassiCommenti(file: string): SintassiCommenti {
  const est = (file.split(".").pop() ?? "").toLowerCase();
  const cancelletto = ["py", "rb", "r", "jl", "ex", "exs"].includes(est);
  const doppioTrattino = est === "lua";
  return { slash: !cancelletto && !doppioTrattino, cancelletto, doppioTrattino, html: ["vue", "svelte", "astro"].includes(est) };
}

/**
 * Lexer minimo per riga: separa codice, stringhe e commenti. Commenti a blocco, commenti HTML e template literal
 * proseguono sulle righe successive; le stringhe con apici singoli o doppi si chiudono a fine riga.
 * Le regex literal non sono riconosciute: un apice al loro interno apre una stringa fino a fine riga.
 */
export function segmentaRiga(riga: string, iniziale: StatoLexer, sx: SintassiCommenti): { parti: Parte[]; stato: StatoLexer } {
  const parti: Parte[] = [];
  let stato: StatoLexer | "stringa" = iniziale;
  let quote = iniziale === "template" ? "`" : "";
  let buf = "";
  const chiudi = (tipo: Parte["tipo"]) => {
    if (buf) parti.push({ tipo, testo: buf });
    buf = "";
  };
  let i = 0;
  while (i < riga.length) {
    if (stato === "blocco" || stato === "html") {
      const fine = stato === "blocco" ? "*/" : "-->";
      const j = riga.indexOf(fine, i);
      if (j < 0) {
        buf += riga.slice(i);
        i = riga.length;
        break;
      }
      buf += riga.slice(i, j);
      chiudi("commento");
      i = j + fine.length;
      stato = "codice";
      continue;
    }
    const c = riga[i];
    if (stato === "stringa" || stato === "template") {
      if (c === "\\") {
        buf += riga.slice(i, i + 2);
        i += 2;
        continue;
      }
      if (c === quote) {
        chiudi("stringa");
        stato = "codice";
      } else buf += c;
      i++;
      continue;
    }
    if ((sx.slash && riga.startsWith("//", i)) || (sx.cancelletto && c === "#") || (sx.doppioTrattino && riga.startsWith("--", i))) {
      chiudi("codice");
      buf = riga.slice(i);
      chiudi("commento");
      return { parti, stato: "codice" };
    }
    if (sx.slash && riga.startsWith("/*", i)) {
      chiudi("codice");
      stato = "blocco";
      i += 2;
      continue;
    }
    if (sx.html && riga.startsWith("<!--", i)) {
      chiudi("codice");
      stato = "html";
      i += 4;
      continue;
    }
    if (c === '"' || c === "'" || c === "`") {
      chiudi("codice");
      quote = c;
      stato = c === "`" ? "template" : "stringa";
      i++;
      continue;
    }
    buf += c;
    i++;
  }
  if (stato === "codice") chiudi("codice");
  else if (stato === "stringa" || stato === "template") chiudi("stringa");
  else chiudi("commento");
  return { parti, stato: stato === "stringa" ? "codice" : stato };
}

/** Vero se un commento della riga inizia con un marcatore TODO/FIXME/XXX/HACK (prosa a metà commento esclusa). */
export function haMarcatoreTodo(parti: Parte[]): boolean {
  return parti.some((p) => p.tipo === "commento" && REGEX_MARCATORE_TODO.test(p.testo.replace(/^[\s*/#!-]+/, "")));
}

/** Vero se la riga contiene una forma di codice di "non implementato" (mai commenti né frasi in italiano). */
export function haNonImplementato(parti: Parte[]): boolean {
  for (let k = 0; k < parti.length; k++) {
    const p = parti[k];
    if (p.tipo === "codice" && REGEX_TOKEN_NI.test(p.testo)) return true;
    if (p.tipo !== "stringa") continue;
    if (REGEX_STRINGA_NI.test(p.testo)) return true;
    const prima = parti[k - 1];
    if (REGEX_STRINGA_TODO_ERRORE.test(p.testo) && prima?.tipo === "codice" && REGEX_COSTRUTTORE_ERRORE.test(prima.testo)) return true;
  }
  return false;
}

/** "placeholder" usato come nome (`.placeholder`, `placeholder=`, `placeholder:`, `placeholder,` …) e non come testo. */
function placeholderComeNome(testo: string, inizio: number, fine: number): boolean {
  const prima = testo.slice(0, inizio).trimEnd();
  const dopo = testo.slice(fine).trimStart();
  return prima.endsWith(".") || /^(?:[=:,;)}\](.]|\?\.|$)/.test(dopo);
}

function placeholderVisibile(testo: string): boolean {
  for (const m of testo.matchAll(REGEX_PLACEHOLDER)) {
    if (!placeholderComeNome(testo, m.index ?? 0, (m.index ?? 0) + m[0].length)) return true;
  }
  return false;
}

/** Segnale stub della riga ("placeholder", "coming soon", "lorem ipsum") oppure null. */
export function segnaleStub(parti: Parte[]): string | null {
  for (let k = 0; k < parti.length; k++) {
    const p = parti[k];
    if (p.tipo === "commento") continue;
    const frase = REGEX_STUB_FRASE.exec(p.testo);
    if (frase) return frase[0].toLowerCase();
    if (p.tipo === "stringa") {
      const prima = parti[k - 1];
      const attributo = prima?.tipo === "codice" && REGEX_ATTRIBUTO_CLASSE.test(prima.testo);
      if (!attributo && !REGEX_STRINGA_TOKEN.test(p.testo) && placeholderVisibile(p.testo)) return "placeholder";
      continue;
    }
    for (const m of p.testo.matchAll(REGEX_TESTO_JSX)) if (placeholderVisibile(m[1])) return "placeholder";
  }
  return null;
}

const tronca = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

// ---------- file di progetto condivisi con progetto-grafo ----------
/** package.json della radice ridotto a InfoPacchetto (nomi degli script, mai i comandi). */
export async function leggiPacchetto(radice: string): Promise<{ info: InfoPacchetto; grezzo: Record<string, unknown> } | null> {
  const testo = await leggiDentroRadice(radice, "package.json", MAX_BYTES_PACKAGE);
  if (testo === null) return null;
  let j: unknown;
  try {
    j = JSON.parse(testo.replace(/^﻿/, ""));
  } catch {
    return null;
  }
  if (!j || typeof j !== "object" || Array.isArray(j)) return null;
  const o = j as Record<string, unknown>;
  const str = (v: unknown, n: number) => (typeof v === "string" && v.trim() ? redigiSegreti(tronca(v.trim(), n)) : undefined);
  const dip = (v: unknown): Record<string, string> => {
    const out: Record<string, string> = {};
    if (!v || typeof v !== "object" || Array.isArray(v)) return out;
    for (const [k, x] of Object.entries(v as Record<string, unknown>).slice(0, 80)) {
      if (typeof x === "string") out[tronca(k, 80)] = redigiSegreti(tronca(x, 40));
    }
    return out;
  };
  const script = o.scripts && typeof o.scripts === "object" && !Array.isArray(o.scripts) ? Object.keys(o.scripts).slice(0, 40).map((k) => tronca(k, 60)) : [];
  const info: InfoPacchetto = {
    ...(str(o.name, 120) ? { name: str(o.name, 120) } : {}),
    ...(str(o.description, 300) ? { description: str(o.description, 300) } : {}),
    ...(str(o.homepage, 200) ? { homepage: str(o.homepage, 200) } : {}),
    script,
    dipendenze: dip(o.dependencies),
    dipendenzeSviluppo: dip(o.devDependencies),
  };
  return { info, grezzo: o };
}

/** README della radice (README, README.md, readme.txt…), letto fino a MAX_BYTES_README. Testo non redatto. */
export async function leggiReadme(radice: string): Promise<{ file: string; testo: string } | null> {
  let nomi: string[];
  try {
    nomi = (await fs.readdir(radice, { withFileTypes: true })).filter((d) => d.isFile()).map((d) => d.name);
  } catch {
    return null;
  }
  const nome = nomi.filter((n) => /^readme(\.(md|markdown|mdx|txt|rst))?$/i.test(n)).sort()[0];
  if (!nome) return null;
  const testo = await leggiDentroRadice(radice, nome, MAX_BYTES_README);
  return testo === null ? null : { file: nome, testo };
}

function hostDeploy(url: string): boolean {
  try {
    const h = new URL(url).hostname.toLowerCase();
    return HOST_DEPLOY.some((d) => h.endsWith(d));
  } catch {
    return false;
  }
}

function urlHomepage(url: string): boolean {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" && u.protocol !== "http:") return false;
    const h = u.hostname.toLowerCase();
    if (h === "localhost" || h === "127.0.0.1" || HOST_CODICE.includes(h)) return false;
    return true;
  } catch {
    return false;
  }
}

// ---------- raccolta ----------
type Bozza = Omit<Evidenza, "id">;

/**
 * Segnali D7. `fileGrafo`: percorsi relativi (con "/") dei file di codice del grafo filtrato.
 * `opz.relazioni` (aggiunta rispetto al contratto): relazioni per file, servono per il segnale "test"
 * (relazione EXTRACTED test → file). Senza, si usa solo l'abbinamento per nome.
 * Il server non deduce mai deploy "no".
 */
export async function raccogliSegnali(
  radice: string,
  fileGrafo: string[],
  opz: { signal?: AbortSignal; relazioni?: RelazioneFile[] } = {},
): Promise<SegnaliProgetto> {
  const progetto: Bozza[] = [];
  const perFileEv: Bozza[] = [];

  // config-deploy: solo stat
  let config = false;
  for (const nome of FILE_CONFIG_DEPLOY) {
    const p = await dentroRadice(radice, nome);
    if (!p) continue;
    let cartella = false;
    try {
      cartella = (await fs.stat(p)).isDirectory();
    } catch {
      continue;
    }
    config = true;
    progetto.push({ tipo: "config-deploy", file: nome, dettaglio: cartella ? "cartella presente" : "file presente" });
  }
  controllaAnnullato(opz.signal);

  // workflow-deploy
  let workflow = false;
  const dirWf = await dentroRadice(radice, ".github/workflows");
  if (dirWf) {
    let nomi: string[] = [];
    try {
      nomi = (await fs.readdir(dirWf, { withFileTypes: true })).filter((d) => d.isFile() && /\.ya?ml$/i.test(d.name)).map((d) => d.name).sort().slice(0, MAX_FILE_WORKFLOW);
    } catch {
      nomi = [];
    }
    for (const nome of nomi) {
      const rel = `.github/workflows/${nome}`;
      const testo = await leggiDentroRadice(radice, rel, MAX_BYTES_WORKFLOW);
      if (testo === null) continue;
      let n = 0;
      for (const riga of testo.split(/\r?\n/)) {
        if (n >= MAX_RIGHE_WORKFLOW_PER_FILE) break;
        const r = riga.trim();
        if (!r || r.startsWith("#") || !REGEX_DEPLOY_WORKFLOW.test(r)) continue;
        const pulita = redigiSegreti(r.replace(/\$\{\{\s*secrets\.[^}]*\}\}/gi, "${{ secrets.* }}"));
        progetto.push({ tipo: "workflow-deploy", file: rel, dettaglio: tronca(pulita, MAX_DETTAGLIO_WORKFLOW) });
        workflow = true;
        n++;
      }
    }
  }
  controllaAnnullato(opz.signal);

  // url-dichiarato
  const url = new Set<string>();
  const pacchetto = await leggiPacchetto(radice);
  const homepage = pacchetto?.grezzo.homepage;
  if (typeof homepage === "string" && urlHomepage(homepage.trim())) {
    url.add(homepage.trim());
    progetto.push({ tipo: "url-dichiarato", file: "package.json", dettaglio: tronca(`${redigiSegreti(homepage.trim())} — dichiarato, non verificato`, MAX_DETTAGLIO) });
  }
  const readme = await leggiReadme(radice);
  if (readme) {
    for (const m of readme.testo.match(/https?:\/\/[^\s)<>"'`\]]+/gi) ?? []) {
      if (url.size >= MAX_URL) break;
      const u = m.replace(/[.,;:!?]+$/, "");
      if (url.has(u) || !hostDeploy(u)) continue;
      url.add(u);
      progetto.push({ tipo: "url-dichiarato", file: readme.file, dettaglio: tronca(`${redigiSegreti(u)} — dichiarato, non verificato`, MAX_DETTAGLIO) });
    }
  }
  const dichiarato = progetto.some((e) => e.tipo === "url-dichiarato");

  // segnali per file di codice
  const codice = [...new Set(fileGrafo.map((f) => f.replace(/\\/g, "/")))].filter((f) => fileDiCodice(f) && !escluso(f)).sort();
  const perFile: SegnaliProgetto["perFile"] = {};
  for (const f of codice) perFile[f] = { todo: 0, ni: 0, stub: false, test: false };

  for (const f of codice.slice(0, MAX_FILE_SCANSIONE)) {
    controllaAnnullato(opz.signal);
    const testo = await leggiDentroRadice(radice, f, MAX_BYTES_FILE_SEGNALI);
    if (testo === null) continue;
    const righe = testo.split(/\r?\n/);
    let todo = 0;
    let ni = 0;
    let primoTodo = "";
    let primoNi = "";
    let primoStub = "";
    let segnale = "";
    const sx = sintassiCommenti(f);
    let stato: StatoLexer = "codice";
    for (const r of righe) {
      const seg = segmentaRiga(r, stato, sx);
      stato = seg.stato;
      if (!primoStub) {
        const s = segnaleStub(seg.parti);
        if (s) {
          primoStub = r.trim();
          segnale = s;
        }
      }
      if (haMarcatoreTodo(seg.parti)) {
        todo++;
        if (!primoTodo) primoTodo = r.trim();
      }
      if (haNonImplementato(seg.parti)) {
        ni++;
        if (!primoNi) primoNi = r.trim();
      }
    }
    const ruolo = ruoloFile(f);
    // stub solo con un segnale testuale (la brevità da sola non basta): il dettaglio mostra la riga trovata
    const stub = (ruolo === "pagina" || ruolo === "route") && primoStub !== "";
    perFile[f] = { todo, ni, stub, test: false };
    if (stub) {
      perFileEv.push({ tipo: "stub", file: f, dettaglio: tronca(`${ruolo} con testo segnaposto «${segnale}»: ${redigiSegreti(primoStub)}`, MAX_DETTAGLIO) });
    }
    if (ni) perFileEv.push({ tipo: "non-implementato", file: f, dettaglio: tronca(`${ni}× ${redigiSegreti(primoNi)}`, MAX_DETTAGLIO) });
    if (todo) perFileEv.push({ tipo: "todo", file: f, dettaglio: tronca(`${todo}× ${redigiSegreti(primoTodo)}`, MAX_DETTAGLIO) });
  }

  // test: relazione EXTRACTED test → file, oppure stesso nome senza .test/.spec
  const test = codice.filter((f) => ruoloFile(f) === "test");
  const coperti = new Map<string, string>(); // file → primo test che lo copre
  for (const r of opz.relazioni ?? []) {
    if (r.peso > 0 && perFile[r.da] && perFile[r.a] && ruoloFile(r.da) === "test" && ruoloFile(r.a) !== "test" && !coperti.has(r.a)) coperti.set(r.a, r.da);
  }
  const base = (f: string) => path.posix.basename(f).replace(/\.[^.]+$/, "").toLowerCase();
  const perNome = new Map<string, string[]>();
  for (const f of codice) {
    if (ruoloFile(f) === "test") continue;
    const b = base(f);
    perNome.set(b, [...(perNome.get(b) ?? []), f]);
  }
  for (const t of test) {
    const b = base(t).replace(/\.(test|spec)$/, "").replace(/^(test_|test-)/, "").replace(/(_test|-test)$/, "");
    for (const f of perNome.get(b) ?? []) if (!coperti.has(f)) coperti.set(f, t);
  }
  for (const [f, t] of [...coperti.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
    perFile[f].test = true;
    perFileEv.push({ tipo: "test", file: f, dettaglio: tronca(`coperto da ${t}`, MAX_DETTAGLIO) });
  }

  // ordine stabile: prima i segnali di progetto, poi per tipo e file
  const ORDINE: TipoEvidenza[] = ["stub", "non-implementato", "todo", "test"];
  perFileEv.sort((a, b) => ORDINE.indexOf(a.tipo) - ORDINE.indexOf(b.tipo) || (a.file < b.file ? -1 : a.file > b.file ? 1 : 0));
  const evidenze: Evidenza[] = [...progetto, ...perFileEv].slice(0, MAX_EVIDENZE).map((e, i) => ({ id: `E${i + 1}`, ...e }));

  return { evidenze, deployProgetto: (config || workflow) && dichiarato ? "si" : "non-determinabile", perFile };
}
