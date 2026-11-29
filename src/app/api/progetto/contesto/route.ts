// Lettura veloce del contesto (contratto P1 §5.4, D5): CONTESTO.md, prompt copiabile e firma della cartella.
// Sola lettura: non esegue Graphify e non scrive nulla.
import { NextResponse } from "next/server";
import { z } from "zod";
import { controllaTipoAttivo, leggiRichiesta, rispostaErrore } from "@/lib/server/errori";
import { contestoPerOrigine, SchemaTipoCitta } from "@/lib/server/grafo-citta";
import { richiediLocale } from "@/lib/server/locale";
import { validaOrigine } from "@/lib/server/percorso";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const Richiesta = z.object({ percorso: z.string().min(1).max(1024), tipo: SchemaTipoCitta });

export async function POST(req: Request) {
  try {
    richiediLocale(req, "POST");
    const { percorso, tipo } = await leggiRichiesta(req, Richiesta);
    controllaTipoAttivo(tipo);
    const v = await validaOrigine(percorso, { tipo, signal: req.signal });
    return NextResponse.json(await contestoPerOrigine(v, tipo, { signal: req.signal }));
  } catch (e) {
    return rispostaErrore(e);
  }
}
