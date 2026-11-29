// Costanti, esclusioni, schemi delle richieste e tipi di trasporto per "collega una cartella di progetto".
// Modulo isomorfo: usato dalle route server e dalla UI, quindi nessun import di Node.
import { z } from "zod";
import type { Evidenza, Progetto, StatoDeploy } from "./types";

// ---------- limiti dell'analisi ----------
export const MAX_FEATURE_MVP = 8;
export const MAX_FEATURE_EXTRA = 6;
export const MAX_QUARTIERI = 4;
export const MAX_IDEE = 8;
export const MAX_COLLEGAMENTI_PER_EDIFICIO = 4;
export const PESO_MIN_COLLEGAMENTO = 1;
export const SOGLIE_PESO = [3, 8] as const;
export const SOGLIA_JACCARD = 0.5;
export const MAX_EVIDENZE = 200;

export const BUDGET_RIASSUNTO = {
  file: 300,
  relazioni: 600,
  simboliPerFile: 8,
  community: 24,
  caratteri: 60_000,
  readme: 4_000,
  estratti: { file: 6, caratteriPerFile: 1_200, totale: 6_000 },
  statoCitta: 20_000,
} as const;

// ---------- esclusioni (C10.2): mai lette, mai inviate ----------
export const ESCLUSIONI = {
  cartelle: [
    "node_modules", ".git", ".next", ".nuxt", ".svelte-kit", ".turbo", ".vercel", ".netlify", "dist", "build", "out",
    "coverage", "target", "vendor", ".venv", "venv", "__pycache__", ".cache", ".gradle", "Pods", "graphify-out", ".claude",
    ".obsidian", ".trash",
  ],
  file: [".env", ".env.*", "*.pem", "*.key", "*.p12", "*.pfx", "id_rsa*", "*.keystore", "*credentials*", "*secret*"],
  binari: [
    "png", "jpg", "jpeg", "gif", "webp", "ico", "bmp", "pdf", "zip", "gz", "tgz", "7z", "rar", "exe", "dll", "so", "dylib", "bin", "wasm",
    "mp3", "mp4", "mov", "wav", "woff", "woff2", "ttf", "otf", "eot", "sqlite", "db",
  ],
} as const;

const CARTELLE_ESCLUSE = new Set<string>(ESCLUSIONI.cartelle.map((c) => c.toLowerCase()));
const BINARI_ESCLUSI = new Set<string>(ESCLUSIONI.binari);
// glob semplice ("*" = qualsiasi sequenza dentro il nome), confronto senza maiuscole
const FILE_ESCLUSI = ESCLUSIONI.file.map(
  (g) => new RegExp("^" + g.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + "$", "i"),
);

/**
 * true se un percorso relativo alla cartella (con "/" o "\") va escluso: una cartella di
 * ESCLUSIONI.cartelle in qualunque segmento, un file sensibile o un binario.
 * Per prudenza sono esclusi anche i percorsi vuoti, assoluti o che risalgono con "..".
 */
export function escluso(rel: string): boolean {
  const p = rel.replace(/\\/g, "/").replace(/^(\.\/)+/, "");
  if (!p || p.startsWith("/") || /^[a-zA-Z]:/.test(p)) return true;
  const segmenti = p.split("/").filter(Boolean);
  if (!segmenti.length || segmenti.some((s) => s === "..")) return true;
  if (segmenti.some((s) => CARTELLE_ESCLUSE.has(s.toLowerCase()))) return true;
  const nome = segmenti[segmenti.length - 1];
  if (FILE_ESCLUSI.some((r) => r.test(nome))) return true;
  const punto = nome.lastIndexOf(".");
  return punto > 0 && BINARI_ESCLUSI.has(nome.slice(punto + 1).toLowerCase());
}

// ---------- file di codice e ruoli ----------
export const ESTENSIONI_CODICE = [
  "ts", "tsx", "mts", "cts", "js", "jsx", "mjs", "cjs", "vue", "svelte", "astro",
  "py", "go", "rs", "java", "kt", "kts", "scala", "swift", "m", "mm", "dart",
  "rb", "php", "cs", "fs", "c", "h", "cc", "cpp", "cxx", "hpp", "hh", "lua", "ex", "exs", "erl", "clj", "r", "jl", "zig", "sol",
] as const;

const CODICE = new Set<string>(ESTENSIONI_CODICE);
export function fileDiCodice(rel: string): boolean {
  const nome = rel.replace(/\\/g, "/").split("/").pop() ?? "";
  const punto = nome.lastIndexOf(".");
  return punto > 0 && CODICE.has(nome.slice(punto + 1).toLowerCase());
}

export type RuoloFile = "pagina" | "route" | "componente" | "lib" | "test" | "config" | "altro";

// Regole sul percorso relativo (con "/"), valutate in ordine: vince la prima che corrisponde.
export const ESTENSIONI_RUOLO: readonly { ruolo: Exclude<RuoloFile, "altro">; regola: RegExp }[] = [
  { ruolo: "test", regola: /(^|\/)(__tests__|tests?|spec|e2e)\/|\.(test|spec)\.[^/]+$/i },
  // route solo per app/**/route.* (App Router) e pages/api/** (Pages Router), non per qualunque cartella api/
  { ruolo: "route", regola: /(^|\/)app\/(.+\/)?route\.[^/]+$|(^|\/)pages\/api\// },
  { ruolo: "pagina", regola: /(^|\/)app\/(.+\/)?page\.[^/]+$|(^|\/)(pages|routes|views|screens)\// },
  { ruolo: "config", regola: /(^|\/)[^/]*\.config\.[^/]+$|(^|\/)(package|tsconfig[^/]*|jsconfig)\.json$|\.(json|ya?ml|toml|ini)$/i },
  { ruolo: "componente", regola: /(^|\/)components?\// },
  { ruolo: "lib", regola: /(^|\/)(lib|libs|utils?|helpers?|services?|server|core|hooks|store)\// },
];

export function ruoloFile(rel: string): RuoloFile {
  const p = rel.replace(/\\/g, "/");
  return ESTENSIONI_RUOLO.find((r) => r.regola.test(p))?.ruolo ?? "altro";
}

// ---------- segreti ----------
// Fonti delle regex (senza flag "g", per non avere stato tra una chiamata e l'altra).
export const REGEX_SEGRETI: readonly RegExp[] = [
  /sk-[A-Za-z0-9_-]{16,}/,
  /gh[pousr]_[A-Za-z0-9]{20,}/,
  /AKIA[0-9A-Z]{16}/,
  /[A-Za-z0-9+/_-]{32,}={0,2}/, // base64 o token lunghi (32+ caratteri)
];

export const contieneSegreto = (s: string): boolean => REGEX_SEGRETI.some((r) => r.test(s));
export const redigiSegreti = (s: string): string =>
  REGEX_SEGRETI.reduce((t, r) => t.replace(new RegExp(r.source, "g"), "[redatto]"), s);

// ---------- errori ----------
export type CodiceErrore =
  | "non-locale" | "percorso-non-valido" | "percorso-vietato" | "non-trovato" | "non-directory" | "senza-codice"
  | "esclusioni-mancanti" | "graphify-assente" | "occupato" | "timeout" | "annullato" | "graphify-errore" | "grafo-non-valido"
  | "grafo-troppo-grande" | "grafo-cambiato" | "ai-non-disponibile"
  | "tipo-non-supportato" | "senza-documenti" | "senza-contenuto" | "ai-disattivata" | "grafo-assente" | "vista-scaduta" | "in-pausa";

// ---------- livello da un conteggio (palazzi dei documenti) ----------
// 0→0, 1→1, 2-3→2, 4-7→3, 8-15→4, ≥16→5
export function livelloDaConteggio(n: number): Progetto["livello"] {
  if (!Number.isFinite(n) || n < 1) return 0;
  if (n < 2) return 1;
  if (n < 4) return 2;
  if (n < 8) return 3;
  if (n < 16) return 4;
  return 5;
}

// ---------- schemi delle richieste ----------
export const RichiestaPercorso = z.object({ percorso: z.string().min(1).max(1024) });
export type RichiestaPercorso = z.infer<typeof RichiestaPercorso>;

export const TipoCittaSchema = z.enum(["progetto", "documenti", "attivita"]);

// verifica: tipo facoltativo; le altre route lo rendono obbligatorio con RichiestaOrigineTipo
export const RichiestaOrigine = RichiestaPercorso.extend({ tipo: TipoCittaSchema.optional() });
export type RichiestaOrigine = z.infer<typeof RichiestaOrigine>;

export const RichiestaOrigineTipo = RichiestaPercorso.extend({ tipo: TipoCittaSchema });
export type RichiestaOrigineTipo = z.infer<typeof RichiestaOrigineTipo>;

export const RichiestaAggiorna = RichiestaOrigineTipo.extend({ improntaGrafo: z.string().regex(/^[0-9a-f]{16}$/).optional() });
export type RichiestaAggiorna = z.infer<typeof RichiestaAggiorna>;

export const RichiestaAnalisi = RichiestaPercorso.extend({ impronta: z.string().regex(/^[0-9a-f]{16}$/) });
export type RichiestaAnalisi = z.infer<typeof RichiestaAnalisi>;

export const StatoEdificioIdee = z.object({
  id: z.string(),
  nome: z.string(),
  breve: z.string(),
  livello: z.number().int(),
  fonti: z.array(z.string()),
  tappe: z.array(z.object({ t: z.string(), s: z.enum(["fatto", "parziale", "dafare", "chiarire"]) })),
  lacune: z.array(z.object({ tipo: z.enum(["passo-mancante", "da-chiarire", "collegamento", "fermo", "rischio"]), testo: z.string() })),
  idee: z.array(z.string()),
});
export type StatoEdificioIdee = z.infer<typeof StatoEdificioIdee>;

export const RichiestaIdee = RichiestaAnalisi.extend({ cittaId: z.string(), edifici: z.array(StatoEdificioIdee).max(60) });
export type RichiestaIdee = z.infer<typeof RichiestaIdee>;

// ---------- tipi di trasporto del riassunto del grafo (§3) ----------
// Relazione aggregata tra due file, verso source → target
export interface RelazioneFile {
  da: string;
  a: string;
  peso: number; // punti di contatto EXTRACTED distinti
  inferite: number; // INFERRED: non verificate, fuori da peso e collegamenti
  ambigue: number; // AMBIGUOUS
  tipi: Record<string, number>;
}

export interface FileRiassunto {
  p: string; // percorso relativo con "/"
  c: number | null; // community di maggioranza
  ruolo: RuoloFile;
  grado: number;
  simboli: string[];
  todo: number;
  ni: number; // segnali "non implementato"
  stub: boolean;
  test: boolean;
}

export interface CommunityRiassunto {
  id: number;
  etichetta: string; // solo un indizio: i nomi dei quartieri li dà Claude
  centrale: string;
  cartelle: [string, number][];
  file: number;
}

export interface SegnaliProgetto {
  evidenze: Evidenza[]; // id "E1"…, al massimo MAX_EVIDENZE
  deployProgetto: Extract<StatoDeploy, "si" | "non-determinabile">; // il server non deduce mai "no"
  perFile: Record<string, { todo: number; ni: number; stub: boolean; test: boolean }>;
}

export interface InfoPacchetto {
  name?: string;
  description?: string;
  homepage?: string;
  script: string[]; // solo i nomi, mai i comandi
  dipendenze: Record<string, string>; // dependencies: nome → versione
  dipendenzeSviluppo: Record<string, string>; // devDependencies: nome → versione
}

export interface RiassuntoGrafo {
  formato: 1;
  nome: string; // basename della cartella, mai il percorso assoluto
  graphify: string;
  conteggi: { file: number; nodi: number; link: number; inferite: number; ambigue: number; community: number; esclusi: number };
  community: CommunityRiassunto[];
  file: FileRiassunto[];
  relazioni: RelazioneFile[];
  segnali: SegnaliProgetto;
  pacchetto?: InfoPacchetto;
  readme?: string;
  estratti: { p: string; testo: string }[];
  troncato: { file: boolean; relazioni: boolean; caratteri: boolean };
}
