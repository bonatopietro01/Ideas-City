# Checkpoint Second brain — P2a, P2b, P3, P5 (2026-11-28)

Tutti i pacchetti sono DONE, solo codice: non compilato e non eseguito.

## P2a — backend (types, mondo, rianalisi, progetto)
- **`types.ts`:** nuovi `TipoCitta`, `ContenutoOrigine`, `StatoGrafo`, `CodiceErroreContesto`, `ErroreContesto`, `MilestoneLetta`, `ContestoLetto`, `ContestoCitta`, `MonumentoProgetto`, `IntegrazioneIdea`. Campi opzionali aggiunti:
  - `OrigineCartella.tipo` ("cartella"|"file"), `contenuto`, `firma`, `grafo`;
  - `Progetto.monumento`, `nascosto`;
  - `Idea.integrazione`;
  - `Citta.tipo`, `contesto`, `idee`, `modello`;
  - `Proposta.tipo`, `contesto`, `prompt`.
- **`progetto.ts`:**
  - `ESCLUSIONI` ora comprende `.obsidian` e `.trash`;
  - nuovi codici errore;
  - `livelloDaConteggio`;
  - `TipoCittaSchema`, `RichiestaOrigine`, `RichiestaOrigineTipo`, `RichiestaAggiorna`.
- **`mondo.ts`:**
  - nuovi export `tipoValido`, `normContesto`, `deduciTipo`, `nascondiProgetto(m, cittaId, pid, nascosto)`, `aggiornaOrigine`, `aggiungiIdeaCitta(c, idea, palazzo|null)`;
  - migrazione R11 in `normalizzaCitta`, con i monumenti per le attività;
  - `creaCitta` e `ideeInPianiLocale` restano marcate `@deprecated`: P4 le rimuove dopo averle tolte dalla UI.
- **`rianalisi.ts`:** gli edifici nascosti non vengono segnalati come spariti; nelle differenze c'è anche `monumento`; le tappe vecchie restano come storico; `contesto` viene sostituito.

## P2b — backend (server)
- **Flag AI:** `ai.ts` ha `AI_ABILITATA = false`.
- **`graphify.ts`:**
  - denylist dei provider LLM;
  - nuove funzioni `eseguiGraphify(cmd: ComandoGraphify, { signal, chiaveLock })` e `conLock`;
  - l'export viene eseguito con una cwd temporanea.
- **`percorso.ts`:** `validaOrigine(input, { tipo?, signal? })` → `OrigineValida { …, origine, base, fileDocumento, tipoProposto, contesto: { file, presente } }`, più `firmaOrigine`.
- **File nuovi in `src/lib/server/`:**
  - `documenti.ts`: grafo dei documenti con fallback deterministico, `propostaDocumenti`;
  - `analisi-locale.ts`: `propostaProgetto` senza Claude;
  - `grafo-citta.ts`: `costruisciGrafoCitta`, `analizzaCitta`, `contestoPerOrigine` → `{ contesto, prompt, firma }`, `leggiContestoOrigine`;
  - `vista-grafo.ts`: token, CSP, `rispostaVista`.
- **Route:**
  - riscritte: `verifica`, `grafo` (la risposta ora è `EsitoCostruzione`), `analizza` (deterministica), `idee` (disattivata), `riassunto` (locale);
  - nuove: `aggiorna`, `contesto`, `grafo/html` (POST → token), `grafo/html/[token]` (GET), `grafo/obsidian`;
  - eliminata: `src/app/api/costruisci/` (cancellazione già aggiunta all'indice di git).
- **`graph.html`:** contiene un `onchange=` inline, quindi la CSP usa `'unsafe-inline'` più unpkg `vis-network@9.1.6`. L'iframe deve avere `sandbox="allow-scripts"` senza `allow-same-origin` (P4).

## P3 — ai-engineer (logica pura)
- **`contesto.ts`:**
  - nomi e limiti: `NOME_CONTESTO`, `nomeFileContesto`, `MAX_BYTES_CONTESTO`, `MAX_MILESTONE`, `BUDGET_PROMPT_CONTESTO`;
  - lettura: `leggiContesto`, `contestoAssente`, `verificaConCitta`;
  - milestone: `milestoneAttiva`, `risolviPalazzo`, `milestonePerPalazzo`, `rigaMilestone`, `prossimoIdMilestone`;
  - prompt: `InfoContesto`, `promptContesto(info, errori?)`.
- **`monumenti.ts`:** `TABELLA_MONUMENTI`, `VOCE_RIPIEGO`, `MODELLI_NOTI`, `normalizzaTesto`, `monumentoPer`, `monumentoDi`, `scalaMonumento`. Sono 14 modelli, con l'obelisco come ripiego.
- **`idee-locali.ts`:** `stimaIdea(testo, c): StimaIdea`.

## P5 — frontend (scena)
- **`city-layout.ts`:** griglia di isolati (`LayoutCitta { quartieri, strade, estensione, pos }`), `pianiDi`, `altezzaSemplice`, `eMonumento`, `insegnaQ`. Le firme di `collegamentiCitta`, `zoneCitta` e `layoutMondo` restano invariate.
- **Scene:**
  - `monumenti-scene.ts` (nuovo): `creaMonumento`, `MODELLI_MONUMENTO`;
  - `city-scene.ts` e `world-scene.ts`: senza nebbia e senza cerchi.
- **Edifici e monumenti:**
  - piani e impalcature vengono dalle milestone;
  - i palazzi nascosti sono esclusi;
  - i monumenti sono cliccabili.
- **Rischi visivi:**
  - le insegne sovrappongono di circa 0,5 la fila successiva;
  - proporzioni di "onda-tavola", "strumento" e "pentola" non ancora viste a schermo.
