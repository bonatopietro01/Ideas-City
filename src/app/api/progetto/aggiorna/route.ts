// "Aggiorna dalla cartella" (contratto P1 §5.4): validaOrigine → costruisciGrafoCitta → analizzaCitta
// (rilettura di CONTESTO.md compresa). Le differenze con la città le calcola il client (confrontaRianalisi).
import { NextResponse } from "next/server";
import { z } from "zod";
import { controllaTipoAttivo, leggiRichiesta, rispostaErrore } from "@/lib/server/errori";
import { analizzaCitta, costruisciGrafoCitta, SchemaTipoCitta } from "@/lib/server/grafo-citta";
import { richiediLocale } from "@/lib/server/locale";
import { validaOrigine } from "@/lib/server/percorso";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const Richiesta = z.object({
  percorso: z.string().min(1).max(1024),
  tipo: SchemaTipoCitta,
  improntaGrafo: z.string().regex(/^[0-9a-f]{16}$/).optional(),
});

export async function POST(req: Request) {
  const inizio = Date.now();
  try {
    richiediLocale(req, "POST");
    const { percorso, tipo, improntaGrafo } = await leggiRichiesta(req, Richiesta);
    controllaTipoAttivo(tipo);
    const v = await validaOrigine(percorso, { tipo, signal: req.signal });
    const esito = await costruisciGrafoCitta(v, tipo, { signal: req.signal });
    const proposta = await analizzaCitta(v, tipo, { signal: req.signal, grafo: esito.grafo });
    return NextResponse.json({
      proposta,
      invariato: improntaGrafo !== undefined && improntaGrafo === esito.grafo.impronta,
      avvisi: [...v.avvisi, ...esito.avvisi],
      durataMs: Date.now() - inizio,
    });
  } catch (e) {
    return rispostaErrore(e);
  }
}
