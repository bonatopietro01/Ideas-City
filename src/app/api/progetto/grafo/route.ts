// Passo 2 di "Collega un progetto": esegue Graphify code-only sulla cartella validata e restituisce
// il riassunto deterministico che verrà inviato a Claude (con l'impronta da ripassare ad analizza/idee).
import { NextResponse } from "next/server";
import { RichiestaPercorso } from "@/lib/progetto";
import { ErroreProgetto, leggiRichiesta, rispostaErrore } from "@/lib/server/errori";
import { eseguiGraphify, trovaGraphify } from "@/lib/server/graphify";
import { richiediLocale } from "@/lib/server/locale";
import { validaPercorso } from "@/lib/server/percorso";
import { preparaProgetto } from "@/lib/server/progetto-grafo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function POST(req: Request) {
  try {
    richiediLocale(req, "POST");
    const { percorso } = await leggiRichiesta(req, RichiestaPercorso);
    const { reale } = await validaPercorso(percorso, { signal: req.signal });
    if (!(await trovaGraphify())) {
      throw new ErroreProgetto("graphify-assente", "Graphify non è installato o non è nel PATH: segui i prerequisiti e riprova.");
    }

    const esito = await eseguiGraphify(reale, { signal: req.signal });
    if (!esito.ok) {
      throw new ErroreProgetto(esito.codice, esito.messaggio, esito.stderrCoda ? { stderr: esito.stderrCoda } : undefined);
    }

    const prep = await preparaProgetto(reale, { signal: req.signal });
    return NextResponse.json({ impronta: prep.impronta, riassunto: prep.riassunto, invio: prep.invio, durataMs: esito.durataMs });
  } catch (e) {
    return rispostaErrore(e);
  }
}
