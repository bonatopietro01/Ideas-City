// Servizio di graph.html per l'iframe sandbox della vista (contratto P1 §5.4, §9). Nessun percorso nell'URL:
// solo un token creato dalla POST. Richiede l'app in locale e, se presenti, Sec-Fetch-Site/Dest coerenti con un iframe.
import { NextResponse } from "next/server";
import { ErroreProgetto, rispostaErrore } from "@/lib/server/errori";
import { cartelleLocaliAbilitate } from "@/lib/server/locale";
import { rispostaVista } from "@/lib/server/vista-grafo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEST_AMMESSE = new Set(["iframe", "document"]);

export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  try {
    const locale = cartelleLocaliAbilitate(req, "GET");
    if (!locale.ok) throw new ErroreProgetto("non-locale", locale.motivo);
    const sito = req.headers.get("sec-fetch-site");
    if (sito !== null && sito !== "same-origin") throw new ErroreProgetto("non-locale", "Richiesta non proveniente dall'app (Sec-Fetch-Site).");
    const dest = req.headers.get("sec-fetch-dest");
    if (dest !== null && !DEST_AMMESSE.has(dest)) throw new ErroreProgetto("non-locale", "Richiesta non valida per la vista del grafo (Sec-Fetch-Dest).");
    const { token } = await params;
    return await rispostaVista(token);
  } catch (e) {
    const r: NextResponse = rispostaErrore(e);
    r.headers.set("Cache-Control", "no-store");
    return r;
  }
}
