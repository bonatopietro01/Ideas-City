// "Esporta per Obsidian" (facoltativa, contratto P1 §5.4): graphify export obsidian del grafo dell'app
// in graphify-out/aideacity/…/obsidian. Restituisce solo la cartella relativa alla base.
import { promises as fs } from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ErroreProgetto, leggiRichiesta, rispostaErrore } from "@/lib/server/errori";
import { FUNZIONI } from "@/lib/funzioni";
import { cartellaGrafoApp, SchemaTipoCitta } from "@/lib/server/grafo-citta";
import { conLock, eseguiGraphify, trovaGraphify } from "@/lib/server/graphify";
import { richiediLocale } from "@/lib/server/locale";
import { chiavePercorso, dentroRadice, validaOrigine } from "@/lib/server/percorso";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const Richiesta = z.object({ percorso: z.string().min(1).max(1024), tipo: SchemaTipoCitta });

export async function POST(req: Request) {
  try {
    if (!FUNZIONI.obsidian) throw new ErroreProgetto("in-pausa", "L'esportazione per Obsidian è in pausa: per ora AIdeaCity lavora solo con progetti di codice.");
    richiediLocale(req, "POST");
    const { percorso, tipo } = await leggiRichiesta(req, Richiesta);
    const v = await validaOrigine(percorso, { tipo, signal: req.signal });
    if (!(await trovaGraphify())) {
      throw new ErroreProgetto("graphify-assente", "Graphify non è installato o non è nel PATH: segui i prerequisiti e riprova.");
    }
    const dirRel = cartellaGrafoApp(v);
    const cartella = `${dirRel}/obsidian`;
    await conLock(chiavePercorso(v.base), async (signal) => {
      const grafo = await dentroRadice(v.base, `${dirRel}/graph.json`);
      if (!grafo) throw new ErroreProgetto("grafo-assente", "Il grafo non c'è ancora: aggiorna dalla cartella.");
      // la cartella di uscita non deve essere un symlink che porta fuori dalla base
      const st = await fs.lstat(path.join(path.dirname(grafo), "obsidian")).catch(() => null);
      if (st && (st.isSymbolicLink() || !st.isDirectory())) throw new ErroreProgetto("percorso-vietato", "La cartella obsidian/ non è una cartella normale.");
      const esito = await eseguiGraphify({ tipo: "export-obsidian", grafo, dir: path.join(path.dirname(grafo), "obsidian") }, { signal, chiaveLock: v.base });
      if (!esito.ok) throw new ErroreProgetto(esito.codice, esito.messaggio, esito.stderrCoda ? { stderr: esito.stderrCoda } : undefined);
    }, { signal: req.signal });
    return NextResponse.json({ cartella });
  } catch (e) {
    return rispostaErrore(e);
  }
}
