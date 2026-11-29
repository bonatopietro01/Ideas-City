# Graph Report - IdeasCity  (2026-11-29)

## Corpus Check
- 134 files · ~155,669 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: .ico 2, .css 2, (none) 1)

## Summary
- 1496 nodes · 3685 edges · 91 communities (75 shown, 16 thin omitted)
- Extraction: 85% EXTRACTED · 15% INFERRED · 0% AMBIGUOUS · INFERRED: 560 edges (avg confidence: 0.95)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `33e5a3eb`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Progetto
- Checkpoint P2b — backend (2026-11-26)
- prompt-progetto.ts
- install_agent_pack.py
- package.json
- types.ts
- landscape.ts
- InstallerTests
- city-layout.ts
- vista-grafo.ts
- graphify.ts
- percorso.ts
- Stile
- validaOrigine
- compilerOptions
- Punti di partenza nel codice (percorsi relativi alla radice; righe verificate al momento della stesura, ricontrollale prima di modificare)
- edificio
- progetto-grafo.ts
- grafo-citta.ts
- mondo.ts
- Incarico: AIdeaCity — solo progetti di codice con Graphify (pianificare l'app, livello, palazzi, idee, impalcature)
- P1 — Contratto (architect) — READY
- layout.tsx
- MondoView
- rianalisi.ts
- diagnostics.md
- documenti.ts
- writing-for-agents/SKILL.md
- Diagnostics Agent — diagnostica, log e smistamento degli errori
- progetto.ts
- P1 — Contratto "Quartieri da una cartella di progetto" (architect) — READY
- Tracciabilità dei requisiti e handoff
- Architect Agent — istruzioni generali
- Prompt Agent — istruzioni generali
- Reviewer Agent — istruzioni generali
- agent-configuration/SKILL.md
- piano.ts
- creaCollegamenti
- TaskState — Quartieri da una cartella di progetto
- AI Engineer Agent — istruzioni generali
- Backend Agent — istruzioni generali
- monumenti.ts
- PropostaView.tsx
- Benchmark di pipeline e trasferimento dei risultati
- P1 — Contratto "Focus Graphify (solo codice)" (architect): READY
- stato/route.ts
- TaskState — Mondo unico con paesaggio ricco
- Checkpoint P0b — grafo code-only di IdeasCity (graphify-agent, 2026-11-25)
- Configurazione e riuso di un agente
- Dependency categories
- Codebase Design
- slug
- Checkpoint frontend — P2, P3, P4 (2026-11-21)
- city-scene.ts
- normalizzaCitta
- Contesto da grafi e indici
- Indice progetti — IdeasForTheFuture
- promptContesto
- Verifica runtime — full-stack-pack (fase project)
- Graphify Agent — costruzione e aggiornamento del grafo del codice
- AIdeaCity
- TaskState — Second brain semplice
- Grafo Obsidian per la collaborazione
- Checkpoint P2a — backend (2026-11-25)
- analisi-locale.ts
- contesto.ts
- Notice
- Notice
- Notice
- Notice
- Notice
- Coordinamento degli agenti installati
- AGENTS.md
- CLAUDE.md
- investigate-first/NOTICE.md
- safe-refactor/NOTICE.md
- monumenti-scene.ts
- Frontend Agent — istruzioni generali
- TaskState — Focus Graphify (solo codice)
- Checkpoint P0b (Second brain semplice): verifica di Graphify (graphify-agent, 2026-11-28)
- P1 — Contratto "Second brain semplice" (architect): READY
- idee/route.ts
- risolviPalazzo
- idee-locali.ts
- Checkpoint P0c — llmwiki (sola lettura)
- src_data_mia_citta
- Checkpoint P4 — frontend (2026-11-26)
- Review finale — Quartieri da una cartella (reviewer, 2026-11-26)
- riassunto/route.ts

## God Nodes (most connected - your core abstractions)
1. `Punti di partenza nel codice (percorsi relativi alla radice; righe viste nella stesura, ricontrollale per nome prima di modificare)` - 41 edges
2. `CittaView()` - 39 edges
3. `validaOrigine()` - 33 edges
4. `creaScena()` - 32 edges
5. `ErroreProgetto` - 32 edges
6. `Punti di partenza nel codice (percorsi relativi alla radice; righe verificate al momento della stesura, ricontrollale prima di modificare)` - 30 edges
7. `InstallerTests` - 29 edges
8. `normalizzaCitta()` - 29 edges
9. `edificio()` - 28 edges
10. `Citta` - 28 edges

## Surprising Connections (you probably didn't know these)
- `Review, correzioni e controlli effettivi (2026-11-28; l'utente ha chiesto di "continuare e finire")` --references--> `costruisci()`  [INFERRED]
  agent-kit/reports/taskstate-second-brain.md → src/components/CollegaProgetto.tsx
- `1. `src/components/city-layout.ts` (nuovo; puro, senza three e senza DOM)` --references--> `layoutMondo()`  [INFERRED]
  agent-kit/reports/contratto-p1-mondo-unico.md → src/components/city-layout.ts
- `Criteri (verificati solo nel codice)` --references--> `edificio()`  [INFERRED]
  agent-kit/reports/checkpoint-frontend-p2-p4.md → src/components/city-scene.ts
- `4.3 Fase idee` --references--> `edificio()`  [INFERRED]
  agent-kit/reports/contratto-p1-quartieri.md → src/components/city-scene.ts
- `Ordine` --references--> `generaPaesaggio()`  [INFERRED]
  agent-kit/reports/contratto-p1-mondo-unico.md → src/components/landscape.ts

## Import Cycles
- None detected.

## Communities (91 total, 16 thin omitted)

### Community 0 - "Progetto"
Cohesion: 0.14
Nodes (18): 0. Fatti verificati nel sorgente (2026-11-29), 4.2 Post-elaborazione deterministica (`postAnalisi(out, ctx): Proposta`), 3.3 Palazzi dai documenti (D3), IsolatoLayout, FileRiassunto, InfoPacchetto, RelazioneFile, SegnaliProgetto (+10 more)

### Community 1 - "Checkpoint P2b — backend (2026-11-26)"
Cohesion: 0.40
Nodes (4): Checkpoint P2b — backend (2026-11-26), Esclusioni (§2.5), Firme usate da P3, Rischi da verificare

### Community 2 - "prompt-progetto.ts"
Cohesion: 0.09
Nodes (38): P3 — Agenti Claude: DONE, solo codice, StatoEdificioIdee, hash36(), idFeature(), cmp(), collegamentiDaPesi(), ContestoIdee, dataLeggibile() (+30 more)

### Community 3 - "install_agent_pack.py"
Cohesion: 0.08
Nodes (52): argparse, apply_outputs(), codex_policy(), digest(), duplicates(), encoded(), extract_section(), file_bytes() (+44 more)

### Community 4 - "package.json"
Cohesion: 0.04
Nodes (46): compat, __dirname, eslintConfig, __filename, dependencies, @anthropic-ai/sdk, next, react (+38 more)

### Community 5 - "types.ts"
Cohesion: 0.07
Nodes (77): Punti di partenza nel codice (percorsi relativi alla radice; righe viste nella stesura, ricontrollale per nome prima di modificare), Creati, P2a — backend (types, mondo, rianalisi, progetto), 8.1 Flussi, 8.2 Stima locale delle idee (P3, `src/lib/idee-locali.ts`, nuovo, isomorfo), 8.3 Rimozioni esatte (P4, salvo quando indicato), 8. UI (P4), react (+69 more)

### Community 6 - "landscape.ts"
Cohesion: 0.10
Nodes (26): 2. `src/components/landscape.ts` (nuovo), clamp(), COLORI_ALBERO, DEVIAZIONI, distSegmento(), Fiume, generaPaesaggio(), geoAlbero() (+18 more)

### Community 8 - "city-layout.ts"
Cohesion: 0.05
Nodes (40): 11. Controlli per pacchetto (solo quelli autorizzati dal prompt), ALTEZZA_MONUMENTO, CAMPIONI_DEVIAZIONE, classePeso, colpisce(), dentro(), facciata(), FH (+32 more)

### Community 9 - "vista-grafo.ts"
Cohesion: 0.15
Nodes (17): ref_node_crypto, DEST_AMMESSE, dynamic, GET(), runtime, CARTELLA_APP, CDN_VIS_NETWORK, creaTokenVista() (+9 more)

### Community 10 - "graphify.ts"
Cohesion: 0.08
Nodes (36): ref_node_child_process, ref_node_fs, ref_node_path, dynamic, maxDuration, POST(), Richiesta, runtime (+28 more)

### Community 11 - "percorso.ts"
Cohesion: 0.09
Nodes (34): Deviazioni, ref_node_os, escluso(), fileDiCodice(), elencaDocumenti(), ESTENSIONI_DOCUMENTO, fileContesto(), fileDocumento() (+26 more)

### Community 12 - "Stile"
Cohesion: 0.20
Nodes (14): Requisiti e criteri di accettazione, 8. Stili nuovi (D8, R11) — owner P5c, uno alla volta, con uno screenshot per stile, 9. Ownership dei file (un owner per file per pacchetto; i pacchetti dello stesso owner sono sequenziali), 0. Fatti verificati nel sorgente (vincolano il contratto), 7.2 `city-scene.ts`, 7.3 `world-scene.ts`, 7.4 `src/lib/score.ts` (P4), 7. Layout a isolati, scena e punteggio (D8, D9) — P5 (P4 per `score.ts`) (+6 more)

### Community 13 - "validaOrigine"
Cohesion: 0.10
Nodes (46): 1. Flag delle funzioni (D1, R1) — `src/lib/funzioni.ts` (nuovo, isomorfo) — owner P2, 5.2 Validazione (`percorso.ts`), nextConfig, next, zod, dynamic, maxDuration, POST() (+38 more)

### Community 14 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 15 - "Punti di partenza nel codice (percorsi relativi alla radice; righe verificate al momento della stesura, ricontrollale prima di modificare)"
Cohesion: 0.11
Nodes (26): Requisiti e criteri di accettazione, Checkpoint finale (per ogni owner, poi integrato dalla chat principale), Comportamento per input incompleto, Contesto (istruzioni stabili), Cosa resta, cosa cambia, Decisioni (consigliate, DA CONFERMARE dall'utente prima del pacchetto interessato), Fuori scope, Incarico: AIdeaCity — quartieri da una cartella di progetto (Graphify → feature → palazzi, collegamenti, idee e milestone) (+18 more)

### Community 16 - "edificio"
Cohesion: 0.28
Nodes (8): Decisioni (consigliate, DA CONFERMARE dall'utente prima del pacchetto interessato), cartello(), edificio(), facciata(), tetto(), albero(), etichetta(), Kit

### Community 17 - "progetto-grafo.ts"
Cohesion: 0.07
Nodes (57): File, 2.6 Lettura del grafo e segnali (P2), redigiSegreti(), ruoloFile, graphifyInCorso(), leggiDentroRadice(), Confidenza, confronto() (+49 more)

### Community 18 - "grafo-citta.ts"
Cohesion: 0.15
Nodes (27): P2b — backend (server), 5.1 Graphify (`graphify.ts`), 5.3 Costruzione del grafo della città (`src/lib/server/grafo-citta.ts`, nuovo), 5.4 Route, 5.5 Firma veloce (`src/lib/server/percorso.ts`), 5. Server e route (P2b; tutte `runtime = "nodejs"`, `dynamic = "force-dynamic"`, `richiediLocale`, zod, `rispostaErrore`), nomeFileContesto(), analizzaCitta() (+19 more)

### Community 19 - "mondo.ts"
Cohesion: 0.12
Nodes (34): Rischi, CAMPI_LISTA_SEGNALI, CAMPI_NUM_SEGNALI, COLLOCAZIONI, CONTENUTI, datiContestoValidi(), deployValido(), etichetteValide() (+26 more)

### Community 20 - "Incarico: AIdeaCity — solo progetti di codice con Graphify (pianificare l'app, livello, palazzi, idee, impalcature)"
Cohesion: 0.20
Nodes (9): Autorizzazioni, Contesto (istruzioni stabili), Cosa resta, cosa va in pausa, cosa cambia, Decisioni, Incarico: AIdeaCity — solo progetti di codice con Graphify (pianificare l'app, livello, palazzi, idee, impalcature), Obiettivo, Pacchetti, Richiesta dell'utente (parafrasi fedele) (+1 more)

### Community 21 - "P1 — Contratto (architect) — READY"
Cohesion: 0.15
Nodes (8): 1. `src/components/city-layout.ts` (nuovo; puro, senza three e senza DOM), 3. RNG (D3), 5. `src/components/world-scene.ts` (nuovo), 6. Integrazione UI (P4), Ordine, P1 — Contratto (architect) — READY, Rischi, ScenaMondo

### Community 22 - "layout.tsx"
Cohesion: 0.40
Nodes (3): src_app_globals, metadata, src_app_mondo

### Community 23 - "MondoView"
Cohesion: 0.11
Nodes (17): Checkpoint finale (per ogni owner, poi integrato dalla chat principale), Comportamento per input incompleto, Contesto (istruzioni stabili), Fuori scope, Incarico: AIdeaCity — un solo mondo 3D con paesaggio ricco (montagne, laghi, fiumi, alberi), Obiettivo, Pacchetti di lavoro (ordine e dipendenze), Punti di partenza nel codice (percorsi relativi alla radice; righe verificate al momento della stesura, ricontrollale prima di modificare) (+9 more)

### Community 26 - "rianalisi.ts"
Cohesion: 0.14
Nodes (24): Modificati, Correzioni applicate (2026-11-27, una passata), MAX_RIFIUTATE, normTestoTappa(), ricalcola(), unisciLacune(), SOGLIA_JACCARD, abbina() (+16 more)

### Community 27 - "diagnostics.md"
Cohesion: 0.31
Nodes (3): Folder structure, Investigate first, Safe refactor

### Community 28 - "documenti.ts"
Cohesion: 0.13
Nodes (25): livelloDaConteggio(), analizzaNota(), cartellaPrimoLivello(), confronto(), dataLeggibile(), GrafoDocumenti, idQuartiere(), idSezioni() (+17 more)

### Community 29 - "writing-for-agents/SKILL.md"
Cohesion: 0.11
Nodes (16): Files, Implementation vs Review, Reference, Steps, Context pointers, Information hierarchy, Leading words, Invocation policy by host (+8 more)

### Community 30 - "Diagnostics Agent — diagnostica, log e smistamento degli errori"
Cohesion: 0.12
Nodes (16): Configurazione da zero o aggiornamento, Contesto a ogni attivazione, Diagnostics Agent — diagnostica, log e smistamento degli errori, Identità e attivazione, INSTRUMENT, Log, dati sensibili e sistemi in uso, MAP, Modalità (+8 more)

### Community 31 - "progetto.ts"
Cohesion: 0.09
Nodes (27): File toccati (soltanto questi), 2.7 Route (tutte con `runtime = "nodejs"` e `dynamic = "force-dynamic"`), BINARI_ESCLUSI, BUDGET_RIASSUNTO, CARTELLE_ESCLUSE, CODICE, CommunityRiassunto, ESCLUSIONI (+19 more)

### Community 32 - "P1 — Contratto "Quartieri da una cartella di progetto" (architect) — READY"
Cohesion: 0.09
Nodes (21): 1. Tipi (D14) — `src/lib/types.ts` (solo aggiunte, `versione: 2`), 2.1 Moduli condivisi, 2.2 Abilitazione solo in locale (D1) — `src/lib/server/locale.ts`, 2.3 Validazione del percorso — `src/lib/server/percorso.ts`, 2.4 Graphify — `src/lib/server/graphify.ts`, 2.5 Esclusioni e `node_modules` senza `.gitignore` (C10.2), 2. Route e moduli server (P2, P3), 3.1 Normalizzazione (+13 more)

### Community 33 - "Tracciabilità dei requisiti e handoff"
Cohesion: 0.14
Nodes (14): Agenti che possono richiamarla, Attivazione delle skills e consegna, Contratto di chiamata e diagnosi, Coordinamento e review, Input e prerequisiti, Limiti e dipendenze, Modifica, prove e arresto, Output atteso (+6 more)

### Community 34 - "Architect Agent — istruzioni generali"
Cohesion: 0.15
Nodes (13): Ambito e limiti, Architect Agent — istruzioni generali, Collaborazione sul riordino di un'app esistente, Configurazione da zero o aggiornamento, Decisioni ricostruibili, Grafi e indici del progetto, Identità e scopo, Input (+5 more)

### Community 35 - "Prompt Agent — istruzioni generali"
Cohesion: 0.15
Nodes (13): Configurazione da zero o aggiornamento, Contratto del prompt prodotto, Criteri di qualità, Dal grilling al prompt finale, Formato di risposta, Grafi e indici del progetto, Identità e scopo, Permessi e scope (+5 more)

### Community 36 - "Reviewer Agent — istruzioni generali"
Cohesion: 0.15
Nodes (13): Configurazione da zero o aggiornamento, Contratto di review e retry, Formato del checkpoint, Grafi e indici del progetto, Identità e scopo, Procedura di review, Reviewer Agent — istruzioni generali, Rilievi contestualizzati (+5 more)

### Community 37 - "agent-configuration/SKILL.md"
Cohesion: 0.24
Nodes (7): Adattamento Claude Code, Adattamento Codex, Adattamento Cursor, Dopo il controllo statico, File posseduti, aggiornamenti e conflitti, Installazione locale dei pack, Verifica nel programma di destinazione

### Community 38 - "piano.ts"
Cohesion: 0.11
Nodes (33): clamp(), livelloCitta(), livelloDaContesto(), livelloDaSegnali(), motivoDa(), clamp(), contestoValido(), deployDi() (+25 more)

### Community 39 - "creaCollegamenti"
Cohesion: 0.20
Nodes (21): Checkpoint P3 (ai-engineer) e P5 (frontend) — 2026-11-25, P5 — Collegamenti tematici: DONE, solo codice, 6.2 `src/components/collegamenti-scene.ts` (nuovo, three), CittaCollegamenti, campiona(), catenaria(), creaCollegamenti(), arco() (+13 more)

### Community 40 - "TaskState — Quartieri da una cartella di progetto"
Cohesion: 0.18
Nodes (10): Autorizzazioni, Controlli effettivi (2026-11-28, autorizzati dall'utente: "Sì, prova tutto"), Correzione N2/N3 (2026-11-28), Decisioni (P0 — DONE), Non verificato, Nuovo limite osservato, Pacchetti, Requisiti (+2 more)

### Community 41 - "AI Engineer Agent — istruzioni generali"
Cohesion: 0.18
Nodes (11): AI Engineer Agent — istruzioni generali, Configurazione da zero o aggiornamento, Grafi e indici del progetto, Handoff, Identità e attivazione, Input e tracciabilità, Procedura: READ → EDIT → VALIDATE, Provenienza e contesto insufficiente (+3 more)

### Community 42 - "Backend Agent — istruzioni generali"
Cohesion: 0.18
Nodes (11): Backend Agent — istruzioni generali, Configurazione da zero o aggiornamento, Contratti e modifiche ai dati, Grafi e indici del progetto, Handoff, Identità e attivazione, Input e tracciabilità, Procedura: READ → EDIT → VALIDATE (+3 more)

### Community 43 - "monumenti.ts"
Cohesion: 0.15
Nodes (18): Checkpoint Second brain — P2a, P2b, P3, P5 (2026-11-28), P3 — ai-engineer (logica pura), 9. Ownership, ordine, minacce, InfoContesto, milestonePerPalazzo(), CHIAVI, contieneSequenza(), MODELLI_NOTI (+10 more)

### Community 44 - "PropostaView.tsx"
Cohesion: 0.25
Nodes (14): CAMPI, DEPLOY, NuoveCitta(), crea(), rigaEdificio(), BadgeAmbito(), Campione(), SceltaStile() (+6 more)

### Community 45 - "Benchmark di pipeline e trasferimento dei risultati"
Cohesion: 0.20
Nodes (10): Benchmark di pipeline e trasferimento dei risultati, Confronto e contributo dei passaggi, Controlli e tracing, Dataset e rubriche, File e contratto di trasferimento, Metriche, Preparazione e condizioni del confronto, Riferimenti metodologici (+2 more)

### Community 46 - "P1 — Contratto "Focus Graphify (solo codice)" (architect): READY"
Cohesion: 0.22
Nodes (8): 10. Ordine di lavoro, 12. Rischi e decisioni minori prese qui (riesaminabili), 2. Città in pausa (D2, C1.4) — owner P4, helper P2, 3. Tipi (P2 in `src/lib/types.ts`, solo aggiunte; `Mondo.versione` resta 2), 6. Altezza dal grafo (D7, R8) — formula in `piano.ts` (P3), disegno in P5, Copertura R (sintesi; il dettaglio di stato resta nel TaskState), P1 — Contratto "Focus Graphify (solo codice)" (architect): READY, livello05()

### Community 47 - "stato/route.ts"
Cohesion: 0.23
Nodes (10): @anthropic-ai/sdk, dynamic, GET(), runtime, AI_ABILITATA, aiDisponibile(), MODELLO, statoGraphify() (+2 more)

### Community 48 - "TaskState — Mondo unico con paesaggio ricco"
Cohesion: 0.22
Nodes (8): Autorizzazioni, Controlli effettivi, Decisioni (P0 — DONE), Ownership dei file, Pacchetti, Requisiti, Review, TaskState — Mondo unico con paesaggio ricco

### Community 49 - "Checkpoint P0b — grafo code-only di IdeasCity (graphify-agent, 2026-11-25)"
Cohesion: 0.25
Nodes (7): Checkpoint P0b — grafo code-only di IdeasCity (graphify-agent, 2026-11-25), Esito, Note per il backend (execFile), Output in `graphify-out/`, Perimetro, Punti aperti per P1, Schema reale di `graph.json` (formato node-link di NetworkX)

### Community 50 - "Configurazione e riuso di un agente"
Cohesion: 0.25
Nodes (8): Agenti che possono richiamarla, Configurazione e riuso di un agente, Copie nei pack e adattamenti locali, Input e prerequisiti, Limiti, Output, Procedura, Scopo e attivazione

### Community 51 - "Dependency categories"
Cohesion: 0.13
Nodes (13): 1. In-process, 2. Local-substitutable, 3. Remote but owned (Ports & Adapters), 4. True external (Mock), Deepening, Dependency categories, Seam discipline, Test design guidance (+5 more)

### Community 52 - "Codebase Design"
Cohesion: 0.25
Nodes (8): Codebase Design, Deep vs shallow, Designing for testability, Glossary, Going deeper, Principles, Rejected framings, Relationships

### Community 53 - "slug"
Cohesion: 0.52
Nodes (6): Rimozioni D10, 7. UI (P4), lacuneLocali(), livelloAttivita(), slug(), Nota

### Community 54 - "Checkpoint frontend — P2, P3, P4 (2026-11-21)"
Cohesion: 0.29
Nodes (6): Checkpoint frontend — P2, P3, P4 (2026-11-21), Controlli svolti, Criteri (verificati solo nel codice), Rischi aperti, Scostamenti dal contratto, Quantita

### Community 55 - "city-scene.ts"
Cohesion: 0.13
Nodes (33): Pacchetti di lavoro (ordine e dipendenze), File, P5 — frontend (scena), 7. Collegamenti e paesaggio (R9) — owner P5b, 4. `city-scene.ts` (P2), 6.1 `src/components/city-layout.ts` (puro), 6.3 `city-scene.ts`, 6.4 `world-scene.ts` — nessuna modifica (+25 more)

### Community 56 - "normalizzaCitta"
Cohesion: 0.24
Nodes (20): 0. Fatti verificati nel sorgente (vincolano il contratto), Normalizzazione (`src/lib/mondo.ts`, P2), 1.1 Normalizzazione (P2a, `mondo.ts`), accetta(), Differenze(), applica(), aggiornaCitta(), aggiornaOrigine() (+12 more)

### Community 57 - "Contesto da grafi e indici"
Cohesion: 0.29
Nodes (7): Contesto da grafi e indici, Input e prerequisiti, Limiti e applicazione ai ruoli, Output nel TaskState, Procedura, Scopo, Tipi di risorsa

### Community 58 - "Indice progetti — IdeasForTheFuture"
Cohesion: 0.29
Nodes (6): App principale, 🏙️ Città delle Idee (vista 3D), Come aggiungere idee, Indice progetti — IdeasForTheFuture, Progetti indipendenti, Registro modifiche

### Community 59 - "promptContesto"
Cohesion: 0.57
Nodes (7): 5. Piano, ordine, impalcature, idee (D5, D6, C5, C6, C7) — `src/lib/piano.ts` (nuovo, isomorfo) — owner P3, percorsoOk(), promptContesto(), promptPiano(), sicura(), unaRiga(), Idea

### Community 60 - "Verifica runtime — full-stack-pack (fase project)"
Cohesion: 0.33
Nodes (5): Aggiornamento 2026-11-21, Esito dei comandi, Prossimo passo per completare la verifica in Claude Code, Tabella di consegna, Verifica runtime — full-stack-pack (fase project)

### Community 61 - "Graphify Agent — costruzione e aggiornamento del grafo del codice"
Cohesion: 0.33
Nodes (6): Graphify Agent — costruzione e aggiornamento del grafo del codice, Identità e scopo, Output e handoff, Permessi e confini, Procedura, Skills e dipendenze per il task

### Community 62 - "AIdeaCity"
Cohesion: 0.33
Nodes (5): AIdeaCity, Avvio, Come legge le note, Roadmap, Struttura

### Community 63 - "TaskState — Second brain semplice"
Cohesion: 0.29
Nodes (6): Autorizzazioni, Decisioni (P0 — DONE), Note dopo le verifiche (2026-11-28), Pacchetti, Review, correzioni e controlli effettivi (2026-11-28; l'utente ha chiesto di "continuare e finire"), TaskState — Second brain semplice

### Community 64 - "Grafo Obsidian per la collaborazione"
Cohesion: 0.40
Nodes (4): Analisi mirata, Attivazione e accesso, Grafo Obsidian per la collaborazione, Output per AgentOptimizer ed Evaluation

### Community 65 - "Checkpoint P2a — backend (2026-11-25)"
Cohesion: 0.33
Nodes (5): Checkpoint P2a — backend (2026-11-25), Convenzioni per P4, Deviazioni prudenti, Errori di tipo noti finché P4 non applica D10, Differenza

### Community 66 - "analisi-locale.ts"
Cohesion: 0.21
Nodes (19): 4. Livello (D3, D4, C3.1–C3.4) — `src/lib/livello.ts` (nuovo, isomorfo, puro) — owner P2, 4. Analisi deterministica di progetto (D10) — `src/lib/server/analisi-locale.ts` (P2b), contieneSegreto(), analisiDeterministica(), cartellaSecondoLivello(), ChiaveQuartiere, confronto(), ETICHETTE_QUARTIERE (+11 more)

### Community 67 - "contesto.ts"
Cohesion: 0.13
Nodes (21): AVVISI, BUDGET_PROMPT_CONTESTO, ChiaveSezione, contestoAssente(), err(), leggiContesto(), leggiRigaMilestone(), lunghezzaUtf8() (+13 more)

### Community 78 - "monumenti-scene.ts"
Cohesion: 0.10
Nodes (19): Checkpoint finale (per ogni owner), Comportamento per input incompleto, Contesto (istruzioni stabili), Cosa resta, cosa si rimuove, cosa cambia, Decisioni, Fuori ambito, Incarico: AIdeaCity — second brain semplice (file e wiki → grafo locale → città, contesto con milestone, senza Claude), Obiettivo (+11 more)

### Community 79 - "Frontend Agent — istruzioni generali"
Cohesion: 0.18
Nodes (11): Configurazione da zero o aggiornamento, Criteri concreti per i form, Frontend Agent — istruzioni generali, Grafi e indici del progetto, Handoff, Identità e attivazione, Input e tracciabilità, Procedura: READ → EDIT → VALIDATE (+3 more)

### Community 80 - "TaskState — Focus Graphify (solo codice)"
Cohesion: 0.40
Nodes (4): Decisioni (P0 — DONE), Note, Pacchetti, TaskState — Focus Graphify (solo codice)

### Community 81 - "Checkpoint P0b (Second brain semplice): verifica di Graphify (graphify-agent, 2026-11-28)"
Cohesion: 0.22
Nodes (8): 1. Sintassi (dall'help reale), 2. `graphify update .`, 3. `graphify export html`, 4. `graphify export obsidian --dir graphify-out/obsidian`, 5. `export html --graph` con un `graph.json` esterno, 6. Esecuzione con `spawn` senza shell su Windows, Checkpoint P0b (Second brain semplice): verifica di Graphify (graphify-agent, 2026-11-28), Verifiche e limiti

### Community 82 - "P1 — Contratto "Second brain semplice" (architect): READY"
Cohesion: 0.12
Nodes (16): 1.2 Rianalisi (`src/lib/rianalisi.ts`, P2a), 1. Tipi e migrazione (`src/lib/types.ts`, `src/lib/mondo.ts`; solo aggiunte, `versione: 2`), 2.1 Nome e posizione (D1), 2.2 Grammatica esatta, 2.3 Firme (P3), 2.4 Prompt copiabile (P3, deterministico), 2. `CONTESTO.md` (P3, `src/lib/contesto.ts`, isomorfo, senza import di Node), 3.1 Dove scrivere (+8 more)

### Community 84 - "risolviPalazzo"
Cohesion: 0.39
Nodes (7): ETICHETTA, PannelloContesto(), statoContesto(), cartellaDi(), milestoneAttiva(), risolviPalazzo(), verificaConCitta()

### Community 85 - "idee-locali.ts"
Cohesion: 0.40
Nodes (10): prossimoIdMilestone(), rigaMilestone(), baseLeggibile(), collocaIdea(), CollocazioneIdea, comuni(), stimaIdea, STOPWORDS_IT (+2 more)

### Community 86 - "Checkpoint P0c — llmwiki (sola lettura)"
Cohesion: 0.33
Nodes (5): Checkpoint P0c — llmwiki (sola lettura), Graphify, Raccomandazione D2, Verifica locale, Web (una ricerca, pagine non aperte: licenza e ultima attività NON VERIFICATE)

### Community 88 - "Checkpoint P4 — frontend (2026-11-26)"
Cohesion: 0.40
Nodes (4): Checkpoint P4 — frontend (2026-11-26), Deviazioni, Richiesta facoltativa, Rischi

### Community 89 - "Review finale — Quartieri da una cartella (reviewer, 2026-11-26)"
Cohesion: 0.50
Nodes (3): Requisiti (statico), Review finale — Quartieri da una cartella (reviewer, 2026-11-26), Rilievi

## Knowledge Gaps
- **558 isolated node(s):** `__filename`, `__dirname`, `compat`, `eslintConfig`, `nextConfig` (+553 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 645 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **16 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `frontmatter()` connect `install_agent_pack.py` to `normalizzaCitta`, `slug`, `Punti di partenza nel codice (percorsi relativi alla radice; righe verificate al momento della stesura, ricontrollale prima di modificare)`?**
  _High betweenness centrality (0.082) - this node is a cross-community bridge._
- **Why does `Punti di partenza nel codice (percorsi relativi alla radice; righe verificate al momento della stesura, ricontrollale prima di modificare)` connect `Punti di partenza nel codice (percorsi relativi alla radice; righe verificate al momento della stesura, ricontrollale prima di modificare)` to `Progetto`, `install_agent_pack.py`, `types.ts`, `Stile`, `stato/route.ts`, `edificio`, `MondoView`, `slug`, `city-scene.ts`, `normalizzaCitta`, `rianalisi.ts`, `promptContesto`?**
  _High betweenness centrality (0.059) - this node is a cross-community bridge._
- **Why does `Citta` connect `types.ts` to `contesto.ts`, `piano.ts`, `city-layout.ts`, `graphify.ts`, `monumenti.ts`, `Punti di partenza nel codice (percorsi relativi alla radice; righe verificate al momento della stesura, ricontrollale prima di modificare)`, `edificio`, `mondo.ts`, `risolviPalazzo`, `city-scene.ts`, `idee-locali.ts`, `MondoView`, `normalizzaCitta`, `rianalisi.ts`?**
  _High betweenness centrality (0.036) - this node is a cross-community bridge._
- **Are the 40 inferred relationships involving `Punti di partenza nel codice (percorsi relativi alla radice; righe viste nella stesura, ricontrollale per nome prima di modificare)` (e.g. with `mondoIniziale()` and `ModificaCitta()`) actually correct?**
  _`Punti di partenza nel codice (percorsi relativi alla radice; righe viste nella stesura, ricontrollale per nome prima di modificare)` has 40 INFERRED edges - model-reasoned connections that need verification._
- **Are the 11 inferred relationships involving `CittaView()` (e.g. with `Decisioni (consigliate, DA CONFERMARE dall'utente prima del pacchetto interessato)` and `Punti di partenza nel codice (percorsi relativi alla radice; righe verificate al momento della stesura, ricontrollale prima di modificare)`) actually correct?**
  _`CittaView()` has 11 INFERRED edges - model-reasoned connections that need verification._
- **Are the 4 inferred relationships involving `validaOrigine()` (e.g. with `1. Flag delle funzioni (D1, R1) — `src/lib/funzioni.ts` (nuovo, isomorfo) — owner P2` and `0. Fatti verificati nel sorgente (vincolano il contratto)`) actually correct?**
  _`validaOrigine()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Are the 9 inferred relationships involving `creaScena()` (e.g. with `Decisioni (consigliate, DA CONFERMARE dall'utente prima del pacchetto interessato)` and `Pacchetti di lavoro (ordine e dipendenze)`) actually correct?**
  _`creaScena()` has 9 INFERRED edges - model-reasoned connections that need verification._