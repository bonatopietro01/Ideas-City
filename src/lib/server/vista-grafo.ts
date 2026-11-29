// Servizio di graph.html con token a scadenza (contratto P1 §5.4, minacce §9). Solo server.
// Nessun percorso nell'URL: il token punta a un file sotto <base>/graphify-out/aideacity/, ricontrollato a ogni GET.
import { createHash, randomBytes } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { ErroreProgetto } from "./errori";
import { CARTELLA_APP } from "./grafo-citta";
import { dentroRadice } from "./percorso";

export const MAX_BYTES_HTML = 32 * 1024 * 1024;
export const DURATA_TOKEN_MS = 10 * 60 * 1000;
export const MAX_TOKEN = 32;
export const CDN_VIS_NETWORK = "https://unpkg.com/vis-network@9.1.6/";

interface VoceVista { base: string; rel: string; scade: number; creato: number; html?: string }
const CHIAVE_GLOBALE = "__aideacity_viste_grafo__";
const glob = globalThis as unknown as Record<string, Map<string, VoceVista> | undefined>;
const viste: Map<string, VoceVista> = (glob[CHIAVE_GLOBALE] ??= new Map());

function pulisci(adesso: number): void {
  for (const [t, v] of viste) if (v.scade <= adesso) viste.delete(t);
}

const relValido = (rel: string) => rel.startsWith(`${CARTELLA_APP}/`) && !rel.split("/").includes("..") && rel.endsWith("/graph.html");

/**
 * Registra un graph.html (relativo alla base, sotto graphify-out/aideacity/) e restituisce un token casuale
 * valido DURATA_TOKEN_MS, riusabile fino alla scadenza. Oltre MAX_TOKEN si elimina il più vecchio.
 */
export async function creaTokenVista(base: string, rel: string): Promise<{ token: string; aggiornato: string; byte: number }> {
  if (!relValido(rel)) throw new ErroreProgetto("percorso-vietato", "La vista del grafo deve stare in graphify-out/aideacity/.");
  const reale = await dentroRadice(base, rel);
  if (!reale) throw new ErroreProgetto("grafo-assente", "Il grafo non c'è ancora: aggiorna dalla cartella.");
  const st = await fs.lstat(path.join(base, ...rel.split("/")));
  if (st.isSymbolicLink() || !st.isFile()) throw new ErroreProgetto("grafo-assente", "Il grafo non c'è ancora: aggiorna dalla cartella.");
  if (st.size > MAX_BYTES_HTML) throw new ErroreProgetto("grafo-troppo-grande", "La vista del grafo è troppo grande per essere mostrata.");
  const token = registra({ base, rel, scade: 0, creato: 0 });
  return { token, aggiornato: st.mtime.toISOString(), byte: st.size };
}

/** R12: registra una pagina generata in memoria (grafo completo leggero). Stesse regole di token e scadenza. */
export function creaTokenPagina(html: string): string {
  if (Buffer.byteLength(html, "utf8") > MAX_BYTES_HTML) throw new ErroreProgetto("grafo-troppo-grande", "La vista del grafo è troppo grande per essere mostrata.");
  return registra({ base: "", rel: "", scade: 0, creato: 0, html });
}

function registra(voce: VoceVista): string {
  const adesso = Date.now();
  pulisci(adesso);
  while (viste.size >= MAX_TOKEN) {
    let vecchio: string | null = null;
    let min = Number.POSITIVE_INFINITY;
    for (const [t, v] of viste) {
      if (v.creato < min) {
        min = v.creato;
        vecchio = t;
      }
    }
    if (vecchio === null) break;
    viste.delete(vecchio);
  }
  const token = randomBytes(16).toString("hex");
  viste.set(token, { ...voce, scade: adesso + DURATA_TOKEN_MS, creato: adesso });
  return token;
}

const REGEX_SCRIPT_INLINE = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
const REGEX_GESTORE_INLINE = /<[a-z][^>]*\son[a-z]+\s*=/i;

/**
 * CSP della vista. Con soli script inline: hash sha256 di ciascuno. Se l'html ha gestori di evento inline
 * (on*=, presenti nel graph.html di Graphify 0.9.71: verificato con Grep), gli hash non bastano e si usa
 * il ripiego 'unsafe-inline' previsto dal contratto (senza hash, che lo annullerebbero), sempre dentro
 * un iframe sandbox senza allow-same-origin.
 */
export function cspPerHtml(html: string): string {
  let script: string;
  if (REGEX_GESTORE_INLINE.test(html)) {
    script = `'unsafe-inline' ${CDN_VIS_NETWORK}`;
  } else {
    const hash = [...html.matchAll(REGEX_SCRIPT_INLINE)].map((m) => `'sha256-${createHash("sha256").update(m[1], "utf8").digest("base64")}'`);
    script = [...new Set(hash), CDN_VIS_NETWORK].join(" ");
  }
  return [
    "default-src 'none'",
    `script-src ${script}`,
    "style-src 'unsafe-inline'",
    "img-src data:",
    "font-src data:",
    "connect-src 'none'",
    "frame-ancestors 'self'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join("; ");
}

/** Risposta della GET: rilegge il file (lstat + realpath sotto la base) e lo serve con header restrittivi. */
export async function rispostaVista(token: string): Promise<Response> {
  if (!/^[0-9a-f]{32}$/.test(token)) throw new ErroreProgetto("vista-scaduta", "La vista del grafo è scaduta: riaprila.");
  const adesso = Date.now();
  pulisci(adesso);
  const v = viste.get(token);
  if (!v) throw new ErroreProgetto("vista-scaduta", "La vista del grafo è scaduta: riaprila.");
  if (v.html !== undefined) return servi(v.html);
  const reale = await dentroRadice(v.base, v.rel);
  if (!reale || !relValido(v.rel)) throw new ErroreProgetto("vista-scaduta", "La vista del grafo non è più disponibile: riaprila.");
  const st = await fs.lstat(path.join(v.base, ...v.rel.split("/"))).catch(() => null);
  if (!st || st.isSymbolicLink() || !st.isFile()) throw new ErroreProgetto("vista-scaduta", "La vista del grafo non è più disponibile: riaprila.");
  if (st.size > MAX_BYTES_HTML) throw new ErroreProgetto("grafo-troppo-grande", "La vista del grafo è troppo grande per essere mostrata.");
  return servi(await fs.readFile(reale, "utf8"));
}

function servi(html: string): Response {
  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": cspPerHtml(html),
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      "Cross-Origin-Resource-Policy": "same-origin",
    },
  });
}
