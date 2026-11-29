// Apertura della vista del grafo (contratto P1 §5.4): controlla che graph.html esista sotto graphify-out/aideacity/
// e restituisce un URL con token a scadenza. Il file si serve da GET /api/progetto/grafo/html/[token].
import { NextResponse } from "next/server";
import { z } from "zod";
import { controllaTipoAttivo, leggiRichiesta, rispostaErrore } from "@/lib/server/errori";
import { cartellaGrafoApp, SchemaTipoCitta } from "@/lib/server/grafo-citta";
import { richiediLocale } from "@/lib/server/locale";
import { validaOrigine } from "@/lib/server/percorso";
import { vistaVeloce } from "@/lib/server/grafo-veloce";
import { creaTokenPagina, creaTokenVista } from "@/lib/server/vista-grafo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Palazzo = z.object({
  id: z.string().max(200),
  nome: z.string().max(200),
  colore: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  fonti: z.array(z.string().max(1024)).max(5000),
});
const Richiesta = z.object({ percorso: z.string().min(1).max(1024), tipo: SchemaTipoCitta, palazzi: z.array(Palazzo).max(500).optional() });

export async function POST(req: Request) {
  try {
    richiediLocale(req, "POST");
    const { percorso, tipo, palazzi } = await leggiRichiesta(req, Richiesta);
    controllaTipoAttivo(tipo);
    const v = await validaOrigine(percorso, { tipo, signal: req.signal });
    const dir = cartellaGrafoApp(v);
    // R12: sintesi per palazzi + pagina leggera con layout salvato; se il graph.json dell'app manca si ripiega su graph.html
    try {
      const vv = await vistaVeloce(v.base, dir, palazzi ?? []);
      const token = creaTokenPagina(vv.html);
      return NextResponse.json({
        url: `/api/progetto/grafo/html/${token}`, aggiornato: new Date().toISOString(), byte: Buffer.byteLength(vv.html, "utf8"),
        sintesi: vv.sintesi, layout: vv.layout,
      });
    } catch {
      const { token, aggiornato, byte } = await creaTokenVista(v.base, `${dir}/graph.html`);
      return NextResponse.json({ url: `/api/progetto/grafo/html/${token}`, aggiornato, byte });
    }
  } catch (e) {
    return rispostaErrore(e);
  }
}
