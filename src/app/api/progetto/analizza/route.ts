// Analisi di una cartella di progetto (P3, contratto §2.7 e §4): rilegge il grafo già costruito
// da /api/progetto/grafo, controlla l'impronta e chiede a Claude città, quartieri e feature.
// A Claude va solo il testo del riassunto (D8). Collegamenti, id, deploy e limiti sono deterministici.
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { NextResponse } from "next/server";
import { RichiestaAnalisi } from "@/lib/progetto";
import { aiDisponibile, erroreAI, MODELLO } from "@/lib/ai";
import { richiediLocale } from "@/lib/server/locale";
import { validaPercorso } from "@/lib/server/percorso";
import { preparaProgetto } from "@/lib/server/progetto-grafo";
import { ErroreProgetto, leggiRichiesta, rispostaErrore } from "@/lib/server/errori";
import {
  SchemaAnalisi, SYSTEM_ANALISI, messaggioAnalisi, postAnalisi, senzaPercorso, testoRisposta,
} from "@/lib/server/prompt-progetto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const MAX_TOKENS_ANALISI = 64000;

// Errori della risposta di Claude: stessa forma { errore } delle altre route AI
const errore = (status: number, testo: string) => NextResponse.json({ errore: testo }, { status });

export async function POST(req: Request) {
  try {
    richiediLocale(req, "POST"); // 403 non-locale
    const richiesta = await leggiRichiesta(req, RichiestaAnalisi); // 400 percorso-non-valido
    if (!aiDisponibile()) {
      throw new ErroreProgetto("ai-non-disponibile", "Claude non è configurato: aggiungi ANTHROPIC_API_KEY in .env.local.");
    }
    const { reale, nome } = await validaPercorso(richiesta.percorso, { signal: req.signal });
    const prep = await preparaProgetto(reale);
    if (prep.impronta !== richiesta.impronta) {
      throw new ErroreProgetto("grafo-cambiato", "Il grafo è cambiato dall'ultimo passo: ricostruiscilo e riprova.");
    }
    const testo = senzaPercorso(prep.testo, reale);

    const stream = new Anthropic().messages.stream(
      {
        model: MODELLO,
        max_tokens: MAX_TOKENS_ANALISI,
        thinking: { type: "adaptive" },
        output_config: { effort: "high", format: zodOutputFormat(SchemaAnalisi) },
        system: SYSTEM_ANALISI,
        messages: [{ role: "user", content: messaggioAnalisi(testo, prep.segnali) }],
      },
      { signal: req.signal },
    );
    const res = await stream.finalMessage();
    if (res.stop_reason === "refusal") return errore(422, "Claude ha rifiutato di analizzare questo progetto.");
    if (res.stop_reason === "max_tokens") return errore(413, "Il progetto è troppo grande per una sola analisi: collega una sottocartella.");
    const parsed = SchemaAnalisi.safeParse(JSON.parse(testoRisposta(res.content)));
    if (!parsed.success) return errore(502, "Risposta dell'AI non valida, riprova.");

    const proposta = postAnalisi(parsed.data, {
      percorso: reale,
      nome: prep.nome || nome,
      impronta: prep.impronta,
      graphify: prep.graphify,
      file: prep.file,
      relazioni: prep.relazioni,
      segnali: prep.segnali,
      adesso: new Date().toISOString(),
    });
    if (!proposta.progetti.length) return errore(502, "L'analisi non ha trovato feature legate ai file del progetto, riprova.");
    return NextResponse.json(proposta);
  } catch (e) {
    if (e instanceof ErroreProgetto) return rispostaErrore(e);
    if (req.signal.aborted || e instanceof Anthropic.APIUserAbortError) {
      return rispostaErrore(new ErroreProgetto("annullato", "Analisi annullata."));
    }
    if (e instanceof SyntaxError) return errore(502, "Risposta dell'AI non valida, riprova.");
    return erroreAI(e);
  }
}
