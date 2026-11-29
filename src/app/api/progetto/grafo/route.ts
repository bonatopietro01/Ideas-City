// Costruisce il grafo della città (Graphify per i progetti, lettura deterministica dei .md per documenti e attività)
// e lo scrive in graphify-out/aideacity/ (contratto P1 §5.3). Restituisce EsitoCostruzione.
import { NextResponse } from "next/server";
import { z } from "zod";
import { controllaTipoAttivo, leggiRichiesta, rispostaErrore } from "@/lib/server/errori";
import { costruisciGrafoCitta, SchemaTipoCitta } from "@/lib/server/grafo-citta";
import { richiediLocale } from "@/lib/server/locale";
import { validaOrigine } from "@/lib/server/percorso";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const Richiesta = z.object({ percorso: z.string().min(1).max(1024), tipo: SchemaTipoCitta });

export async function POST(req: Request) {
  try {
    richiediLocale(req, "POST");
    const { percorso, tipo } = await leggiRichiesta(req, Richiesta);
    controllaTipoAttivo(tipo);
    const v = await validaOrigine(percorso, { tipo, signal: req.signal });
    const esito = await costruisciGrafoCitta(v, tipo, { signal: req.signal });
    return NextResponse.json({ ...esito, avvisi: [...v.avvisi, ...esito.avvisi] });
  } catch (e) {
    return rispostaErrore(e);
  }
}
