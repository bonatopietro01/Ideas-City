// Passo 1 di "Collega un progetto": valida la cartella in sola lettura (percorso, codice, esclusioni) e controlla Graphify.
// Non esegue Graphify e non scrive nulla.
import { NextResponse } from "next/server";
import { RichiestaPercorso } from "@/lib/progetto";
import { ErroreProgetto, leggiRichiesta, rispostaErrore } from "@/lib/server/errori";
import { trovaGraphify, VERSIONE_SCHEMA_VERIFICATA } from "@/lib/server/graphify";
import { richiediLocale } from "@/lib/server/locale";
import { validaPercorso } from "@/lib/server/percorso";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    richiediLocale(req, "POST");
    const { percorso } = await leggiRichiesta(req, RichiestaPercorso);
    const v = await validaPercorso(percorso, { signal: req.signal });
    const g = await trovaGraphify();
    if (!g) {
      throw new ErroreProgetto("graphify-assente", "Graphify non è installato o non è nel PATH: segui i prerequisiti e riprova.");
    }
    const avvisi = [...v.avvisi];
    if (g.versione !== VERSIONE_SCHEMA_VERIFICATA) {
      avvisi.push(`Graphify ${g.versione} non è ancora verificato con l'app (verificata la ${VERSIONE_SCHEMA_VERIFICATA}).`);
    }
    return NextResponse.json({
      percorso: v.reale,
      nome: v.nome,
      fileCodice: v.fileCodice,
      gitignore: v.gitignore,
      graphifyOut: v.graphifyOut,
      avvisi,
    });
  } catch (e) {
    return rispostaErrore(e);
  }
}
