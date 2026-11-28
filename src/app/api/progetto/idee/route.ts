// Fase idee (P3, contratto §4.3, R6): su richiesta esplicita rilegge il grafo aggiornato della cartella,
// lo unisce allo stato della città inviato dal client e chiede a Claude milestone concrete.
// A Claude vanno solo il testo del riassunto e lo stato compatto della città (D8).
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { NextResponse } from "next/server";
import { RichiestaIdee } from "@/lib/progetto";
import { aiDisponibile, erroreAI, MODELLO } from "@/lib/ai";
import { richiediLocale } from "@/lib/server/locale";
import { validaPercorso } from "@/lib/server/percorso";
import { preparaProgetto } from "@/lib/server/progetto-grafo";
import { ErroreProgetto, leggiRichiesta, rispostaErrore } from "@/lib/server/errori";
import {
  SchemaIdee, SYSTEM_IDEE, messaggioIdee, postIdee, senzaPercorso, statoCittaPerPrompt, testoRisposta,
} from "@/lib/server/prompt-progetto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 180;

const MAX_TOKENS_IDEE = 32000;

// Errori della risposta di Claude: stessa forma { errore } delle altre route AI
const errore = (status: number, testo: string) => NextResponse.json({ errore: testo }, { status });

export async function POST(req: Request) {
  try {
    richiediLocale(req, "POST"); // 403 non-locale
    const richiesta = await leggiRichiesta(req, RichiestaIdee); // 400 percorso-non-valido
    if (!aiDisponibile()) {
      throw new ErroreProgetto("ai-non-disponibile", "Claude non è configurato: aggiungi ANTHROPIC_API_KEY in .env.local.");
    }
    const { reale } = await validaPercorso(richiesta.percorso, { signal: req.signal });
    const prep = await preparaProgetto(reale);
    if (prep.impronta !== richiesta.impronta) {
      throw new ErroreProgetto("grafo-cambiato", "Il grafo è cambiato dall'ultimo passo: ricostruiscilo e riprova.");
    }
    const fileValidi = new Set(prep.file.map((f) => f.p));
    const testo = senzaPercorso(prep.testo, reale);
    const stato = senzaPercorso(statoCittaPerPrompt(richiesta.edifici, fileValidi), reale);

    const stream = new Anthropic().messages.stream(
      {
        model: MODELLO,
        max_tokens: MAX_TOKENS_IDEE,
        thinking: { type: "adaptive" },
        output_config: { effort: "medium", format: zodOutputFormat(SchemaIdee) },
        system: SYSTEM_IDEE,
        messages: [{ role: "user", content: messaggioIdee(testo, stato) }],
      },
      { signal: req.signal },
    );
    const res = await stream.finalMessage();
    if (res.stop_reason === "refusal") return errore(422, "Claude ha rifiutato di proporre idee per questo progetto.");
    if (res.stop_reason === "max_tokens") return errore(413, "Il progetto è troppo grande per proporre idee: collega una sottocartella.");
    const parsed = SchemaIdee.safeParse(JSON.parse(testoRisposta(res.content)));
    if (!parsed.success) return errore(502, "Risposta dell'AI non valida, riprova.");

    return NextResponse.json({ idee: postIdee(parsed.data, { file: prep.file, edifici: richiesta.edifici }) });
  } catch (e) {
    if (e instanceof ErroreProgetto) return rispostaErrore(e);
    if (req.signal.aborted || e instanceof Anthropic.APIUserAbortError) {
      return rispostaErrore(new ErroreProgetto("annullato", "Richiesta annullata."));
    }
    if (e instanceof SyntaxError) return errore(502, "Risposta dell'AI non valida, riprova.");
    return erroreAI(e);
  }
}
