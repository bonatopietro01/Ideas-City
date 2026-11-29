// Passo 1 di "Nuova città": valida cartella o file .md in sola lettura (percorso, contenuto, esclusioni, contesto)
// e controlla Graphify (obbligatorio solo per le città di progetto). Non esegue Graphify e non scrive nulla.
import { NextResponse } from "next/server";
import { z } from "zod";
import { ErroreProgetto, controllaTipoAttivo, leggiRichiesta, rispostaErrore } from "@/lib/server/errori";
import { trovaGraphify, VERSIONE_SCHEMA_VERIFICATA } from "@/lib/server/graphify";
import { SchemaTipoCitta } from "@/lib/server/grafo-citta";
import { richiediLocale } from "@/lib/server/locale";
import { validaOrigine } from "@/lib/server/percorso";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const Richiesta = z.object({ percorso: z.string().min(1).max(1024), tipo: SchemaTipoCitta.optional() });

export async function POST(req: Request) {
  try {
    richiediLocale(req, "POST");
    const { percorso, tipo } = await leggiRichiesta(req, Richiesta);
    controllaTipoAttivo(tipo);
    const v = await validaOrigine(percorso, { tipo, signal: req.signal });
    const g = await trovaGraphify();
    const avvisi = [...v.avvisi];
    if (!g) {
      if ((tipo ?? v.tipoProposto) === "progetto") {
        throw new ErroreProgetto("graphify-assente", "Graphify non è installato o non è nel PATH: segui i prerequisiti e riprova.");
      }
      avvisi.push("Per vedere il grafo installa Graphify.");
    } else if (g.versione !== VERSIONE_SCHEMA_VERIFICATA) {
      avvisi.push(`Graphify ${g.versione} non è ancora verificato con l'app (verificata la ${VERSIONE_SCHEMA_VERIFICATA}).`);
    }
    return NextResponse.json({
      percorso: v.reale,
      nome: v.nome,
      origine: v.origine,
      fileCodice: v.fileCodice,
      fileDocumento: v.fileDocumento,
      tipoProposto: v.tipoProposto,
      gitignore: v.gitignore,
      graphifyOut: v.graphifyOut,
      contesto: v.contesto,
      avvisi,
    });
  } catch (e) {
    return rispostaErrore(e);
  }
}
