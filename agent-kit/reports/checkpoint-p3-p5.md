# Checkpoint P3 (ai-engineer) e P5 (frontend) — 2026-11-25

## P3 — Agenti Claude: DONE, solo codice
File nuovi:
- `src/lib/server/prompt-progetto.ts`
  - Schemi: `SchemaAnalisi`/`UscitaAnalisi`, `SchemaIdee`/`UscitaIdee`.
  - Prompt: `SYSTEM_ANALISI`, `SYSTEM_IDEE`, `messaggioAnalisi`, `messaggioIdee`.
  - Funzioni: `statoCittaPerPrompt`, `senzaPercorso`, `testoRisposta`, `LACUNA_DEPLOY`, `postAnalisi(out, ctx): Proposta`, `postIdee(out, ctx): IdeaProposta[]`.
- `src/app/api/progetto/analizza/route.ts`: maxDuration 300, effort high, max_tokens 64000.
- `src/app/api/progetto/idee/route.ts`: maxDuration 180, effort medium, max_tokens 32000.

Flusso delle route:
1. `richiediLocale` → 403
2. zod → 400
3. `aiDisponibile` → 503
4. `validaPercorso(input, { signal })`
5. `preparaProgetto` e confronto dell'impronta → 409
6. stream con `zodOutputFormat` e `{ signal: req.signal }`
7. esiti di Claude: refusal → 422, max_tokens → 413, risposta non valida → 502, annullamento → 499; il resto passa da `erroreAI`.

Dipendenze attese da P2b (`progetto-grafo.ts`, ancora da consegnare):
- `preparaProgetto(radice)` → `{ impronta, testo, relazioni, file, segnali, nome, graphify, ... }`;
- `pesiTraGruppi(relazioni, gruppi) → Record<A, Record<B, peso>>`.

Il cast `as PesiGruppi` fallisce in compilazione se le forme non coincidono.

Deviazioni:
- Evidenze di deploy e di stub aggiunte automaticamente a ogni feature (massimo 12).
- Quartiere sconosciuto → primo quartiere.
- Id duplicati → suffisso `-2`.
- Le extra-MVP possono non avere fonti.
- Limiti di lunghezza sui testi.
- Le idee usano `quartiere: ""`, perché `StatoEdificioIdee` non contiene i quartieri: richiesta a P4.
- Gli errori di Claude usano la forma `{ errore }`, senza `codice`.

Proposte non applicate:
- `claude-sonnet-5-5` per la fase idee, da confrontare prima con l'Evaluation;
- fallback lato server in caso di refusal (endpoint beta).

Rischi:
- qualità dei prompt non misurata;
- costi fino a circa 60k + 20k caratteri di input;
- annullamento via `req.signal` in Next 15 non verificato.

## P5 — Collegamenti tematici: DONE, solo codice
File:
- `src/components/city-layout.ts`: §6.1, più `LARGHEZZA_STRADA`, `CAMPIONI_DEVIAZIONE`, `STACCO_FACCIATA` e `CittaCollegamenti` con `stili` facoltativo.
- `src/components/collegamenti-scene.ts` (nuovo): sette forme, materiali dalla cache del Kit, `dispose` che libera solo le geometrie proprie.
- `src/components/city-scene.ts`: `creaCollegamenti`, `aggiorna` nel loop e `dispose` in `distruggi`.

C4.4, città senza relazioni:
- stesso ordine delle coppie;
- stessa mesh: box 0.9×0.04, `#8a8f95`, y 0.04;
- stesse zone vietate;
- `world-scene.ts` non modificato.

Deviazioni:
- estremi sulla facciata reale del quadrato ruotato;
- ricadute in più a strada quando le facciate sono troppo vicine o rivolte all'indietro;
- vetro dalla cache del Kit;
- coppie ricavate anche dalle `relazioni`.

Rischi:
- `zod` nel bundle client della scena, tramite `@/lib/progetto`;
- possibile z-fighting nei giunti in curva;
- ordine di disegno del vetro;
- un fiume del paesaggio può mettere un ponticello sotto una passerella;
- nel mondo le forme compaiono come strisce grigie.

Nessun controllo eseguito: non compilato e non visto nel browser.
