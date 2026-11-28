// Abilitazione "solo in locale" delle funzioni sulle cartelle (D1, §2.2, decisione U1). Solo server.
import { ErroreProgetto } from "./errori";

export const HOST_LOCALI = ["localhost", "127.0.0.1", "[::1]"] as const;

const nomeHost = (host: string): string | null => {
  try {
    return new URL(`http://${host}`).hostname.toLowerCase();
  } catch {
    return null;
  }
};

/**
 * Tutte necessarie:
 * 1. non su Vercel;
 * 2. AIDEACITY_CARTELLE_LOCALI !== "0" e (NODE_ENV === "development" oppure AIDEACITY_CARTELLE_LOCALI === "1");
 * 3. header Host con nome in HOST_LOCALI;
 * 4. per POST: Origin presente e con lo stesso host, Sec-Fetch-Site (se c'è) "same-origin",
 *    Content-Type application/json.
 */
export function cartelleLocaliAbilitate(req: Request, metodo: "GET" | "POST"): { ok: true } | { ok: false; motivo: string } {
  if (process.env.VERCEL) return { ok: false, motivo: "Le cartelle locali non sono disponibili sulla versione online." };

  const flag = process.env.AIDEACITY_CARTELLE_LOCALI;
  if (flag === "0") return { ok: false, motivo: "Funzione disattivata (AIDEACITY_CARTELLE_LOCALI=0)." };
  if (process.env.NODE_ENV !== "development" && flag !== "1") {
    return { ok: false, motivo: "Funzione attiva solo con `next dev`, oppure con AIDEACITY_CARTELLE_LOCALI=1." };
  }

  const host = (req.headers.get("host") ?? "").trim().toLowerCase();
  const nome = host ? nomeHost(host) : null;
  if (!nome || !(HOST_LOCALI as readonly string[]).includes(nome)) {
    return { ok: false, motivo: "Apri l'app da localhost o 127.0.0.1 per collegare una cartella." };
  }

  if (metodo === "POST") {
    const origin = req.headers.get("origin");
    let hostOrigin: string | null = null;
    try {
      hostOrigin = origin ? new URL(origin).host.toLowerCase() : null;
    } catch {
      hostOrigin = null;
    }
    if (!hostOrigin || hostOrigin !== host) return { ok: false, motivo: "Richiesta non proveniente dall'app (Origin diverso)." };
    const sito = req.headers.get("sec-fetch-site");
    if (sito !== null && sito !== "same-origin") return { ok: false, motivo: "Richiesta non proveniente dall'app (Sec-Fetch-Site)." };
    const tipo = (req.headers.get("content-type") ?? "").toLowerCase();
    if (!tipo.startsWith("application/json")) return { ok: false, motivo: "Richiesta non valida: serve Content-Type application/json." };
  }
  return { ok: true };
}

/** Come cartelleLocaliAbilitate, ma lancia ErroreProgetto "non-locale" (403). */
export function richiediLocale(req: Request, metodo: "GET" | "POST"): void {
  const r = cartelleLocaliAbilitate(req, metodo);
  if (!r.ok) throw new ErroreProgetto("non-locale", r.motivo);
}
