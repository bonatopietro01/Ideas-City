// Analisi deterministica di una cartella (D10, contratto P1 §4): rilegge il grafo già costruito, controlla
// l'impronta (solo progetti) e produce la proposta senza Claude. La UI usa /api/progetto/aggiorna;
// questa route resta per compatibilità.
import { NextResponse } from "next/server";
import { z } from "zod";
import { RichiestaAnalisi } from "@/lib/progetto";
import { propostaProgetto } from "@/lib/server/analisi-locale";
import { controllaTipoAttivo, ErroreProgetto, leggiRichiesta, rispostaErrore } from "@/lib/server/errori";
import { analizzaCitta, SchemaTipoCitta } from "@/lib/server/grafo-citta";
import { richiediLocale } from "@/lib/server/locale";
import { validaOrigine } from "@/lib/server/percorso";
import { preparaProgetto } from "@/lib/server/progetto-grafo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const Richiesta = RichiestaAnalisi.extend({ tipo: SchemaTipoCitta.default("progetto") });
type Richiesta = z.infer<typeof Richiesta>;

export async function POST(req: Request) {
  try {
    richiediLocale(req, "POST"); // 403 non-locale
    const richiesta: Richiesta = await leggiRichiesta(req, Richiesta); // 400 percorso-non-valido
    controllaTipoAttivo(richiesta.tipo); // 410 in-pausa
    const v = await validaOrigine(richiesta.percorso, { tipo: richiesta.tipo, signal: req.signal });
    if (richiesta.tipo !== "progetto") return NextResponse.json(await analizzaCitta(v, richiesta.tipo, { signal: req.signal }));

    const prep = await preparaProgetto(v.base, { signal: req.signal });
    if (prep.impronta !== richiesta.impronta) {
      throw new ErroreProgetto("grafo-cambiato", "Il grafo è cambiato dall'ultimo passo: ricostruiscilo e riprova.");
    }
    const proposta = propostaProgetto(prep, {
      percorso: v.reale,
      nome: prep.nome || v.nome,
      impronta: prep.impronta,
      graphify: prep.graphify,
      file: prep.file,
      relazioni: prep.relazioni,
      segnali: prep.segnali,
      adesso: new Date().toISOString(),
    });
    return NextResponse.json(proposta);
  } catch (e) {
    return rispostaErrore(e);
  }
}
