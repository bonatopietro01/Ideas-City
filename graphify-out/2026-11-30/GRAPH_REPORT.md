# Graph Report - IdeasCity  (2026-11-29)

## Corpus Check
- 145 files · ~173,609 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: .ico 2, .css 2, (none) 1)

## Summary
- 1611 nodes · 4081 edges · 107 communities (91 shown, 16 thin omitted)
- Extraction: 84% EXTRACTED · 16% INFERRED · 0% AMBIGUOUS · INFERRED: 668 edges (avg confidence: 0.95)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `33e5a3eb`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- File toccati (soltanto questi)
- segnali.ts
- prompt-progetto.ts
- install_agent_pack.py
- package.json
- CittaView.tsx
- landscape.ts
- InstallerTests
- city-layout.ts
- ErroreProgetto
- graphify.ts
- percorso.ts
- Stile
- validaOrigine
- compilerOptions
- Punti di partenza nel codice (percorsi relativi alla radice; righe viste nella stesura, ricontrollale per nome prima di modificare)
- creaScena
- progetto-grafo.ts
- grafo-citta.ts
- mondo.ts
- Incarico: AIdeaCity — solo progetti di codice con Graphify (pianificare l'app, livello, palazzi, idee, impalcature)
- P1 — Contratto (architect) — READY
- layout.tsx
- Incarico: AIdeaCity — un solo mondo 3D con paesaggio ricco (montagne, laghi, fiumi, alberi)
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
- ai.ts
- TaskState — Mondo unico con paesaggio ricco
- Checkpoint P0b — grafo code-only di IdeasCity (graphify-agent, 2026-11-25)
- Configurazione e riuso di un agente
- Dependency categories
- Codebase Design
- types.ts
- Checkpoint frontend — P2, P3, P4 (2026-11-21)
- world-scene.ts
- nuovoId
- Contesto da grafi e indici
- Indice progetti — IdeasForTheFuture
- promptPiano
- Verifica runtime — full-stack-pack (fase project)
- Graphify Agent — costruzione e aggiornamento del grafo del codice
- AIdeaCity
- TaskState — Second brain semplice
- Grafo Obsidian per la collaborazione
- city-scene.ts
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
- Incarico: AIdeaCity — second brain semplice (file e wiki → grafo locale → città, contesto con milestone, senza Claude)
- Frontend Agent — istruzioni generali
- collisioniRete
- Checkpoint P0b (Second brain semplice): verifica di Graphify (graphify-agent, 2026-11-28)
- P1 — Contratto "Second brain semplice" (architect): READY
- zoneCitta
- risolviPalazzo
- components/AggiungiIdea.tsx
- Checkpoint P0c — llmwiki (sola lettura)
- src_data_mia_citta
- collegamenti-scene.ts
- Review finale — Quartieri da una cartella (reviewer, 2026-11-26)
- riassunto/route.ts
- postAnalisi
- .push
- Proposta
- SegnaliProgetto
- devDependencies
- PianoCitta
- eslint.config.mjs
- dependencies
- make-icons.mjs
- Checkpoint P5 — Scena (altezza D7, impalcature D6) — frontend, 2026-11-29
- Checkpoint P5c — Stili nuovi (R11, D8) — frontend, 2026-11-29
- 2. `CONTESTO.md` (P3, `src/lib/contesto.ts`, isomorfo, senza import di Node)
- scripts
- analizzaNota
- Checkpoint P2 — Server (backend) · Focus Graphify: DONE (controlli runtime da fare in P6)

## God Nodes (most connected - your core abstractions)
1. `CittaView()` - 46 edges
2. `creaScena()` - 42 edges
3. `Punti di partenza nel codice (percorsi relativi alla radice; righe viste nella stesura, ricontrollale per nome prima di modificare)` - 41 edges
4. `creaCollegamenti()` - 35 edges
5. `validaOrigine()` - 35 edges
6. `edificio()` - 33 edges
7. `ErroreProgetto` - 32 edges
8. `Citta` - 31 edges
9. `Punti di partenza nel codice (percorsi relativi alla radice; righe verificate al momento della stesura, ricontrollale prima di modificare)` - 30 edges
10. `InstallerTests` - 29 edges

## Surprising Connections (you probably didn't know these)
- `Review, correzioni e controlli effettivi (2026-11-28; l'utente ha chiesto di "continuare e finire")` --references--> `costruisci()`  [INFERRED]
  agent-kit/reports/taskstate-second-brain.md → src/components/CollegaProgetto.tsx
- `Per P5b` --references--> `altezzaSemplice()`  [INFERRED]
  agent-kit/reports/checkpoint-fg-p5.md → src/components/altezza.ts
- `Rischi da guardare negli screenshot (P6)` --references--> `zoneCitta()`  [INFERRED]
  agent-kit/reports/checkpoint-fg-p5c.md → src/components/city-layout.ts
- `1. `src/components/city-layout.ts` (nuovo; puro, senza three e senza DOM)` --references--> `layoutMondo()`  [INFERRED]
  agent-kit/reports/contratto-p1-mondo-unico.md → src/components/city-layout.ts
- `Criteri (verificati solo nel codice)` --references--> `edificio()`  [INFERRED]
  agent-kit/reports/checkpoint-frontend-p2-p4.md → src/components/city-scene.ts

## Import Cycles
- None detected.

## Communities (107 total, 16 thin omitted)

### Community 0 - "File toccati (soltanto questi)"
Cohesion: 0.20
Nodes (15): File toccati (soltanto questi), 2.7 Route (tutte con `runtime = "nodejs"` e `dynamic = "force-dynamic"`), 3.4 Budget e serializzazione, CommunityRiassunto, FileRiassunto, InfoPacchetto, RelazioneFile, RiassuntoGrafo (+7 more)

### Community 1 - "segnali.ts"
Cohesion: 0.09
Nodes (30): 0. Fatti verificati nel sorgente (vincolano il contratto), escluso(), MAX_EVIDENZE, Bozza, FILE_CONFIG_DEPLOY, haMarcatoreTodo(), haNonImplementato(), HOST_CODICE (+22 more)

### Community 2 - "prompt-progetto.ts"
Cohesion: 0.10
Nodes (25): P3 — Agenti Claude: DONE, solo codice, StatoEdificioIdee, ContestoIdee, FeatureOut, LACUNA_DEPLOY, LUNGHEZZA, messaggioAnalisi(), messaggioIdee() (+17 more)

### Community 3 - "install_agent_pack.py"
Cohesion: 0.08
Nodes (52): argparse, apply_outputs(), codex_policy(), digest(), duplicates(), encoded(), extract_section(), file_bytes() (+44 more)

### Community 4 - "package.json"
Cohesion: 0.17
Nodes (11): name, private, version, eslint, eslint-config-next, react-dom, @types/node, @types/react (+3 more)

### Community 5 - "CittaView.tsx"
Cohesion: 0.12
Nodes (47): Cosa resta, cosa si rimuove, cosa cambia, Creati, 8.1 Flussi, 8.3 Rimozioni esatte (P4, salvo quando indicato), 8. UI (P4), CittaView(), data(), DEPLOY (+39 more)

### Community 6 - "landscape.ts"
Cohesion: 0.10
Nodes (25): 2. `src/components/landscape.ts` (nuovo), clamp(), COLORI_ALBERO, DEVIAZIONI, distSegmento(), Fiume, generaPaesaggio(), geoAlbero() (+17 more)

### Community 8 - "city-layout.ts"
Cohesion: 0.08
Nodes (26): 7. Collegamenti e paesaggio (R9) — owner P5b, CAMPIONI_DEVIAZIONE, classePeso, colpisce(), dentro(), DIREZIONI, FORMA_PER_STILE, IsolatoLayout (+18 more)

### Community 9 - "ErroreProgetto"
Cohesion: 0.09
Nodes (29): 5.2 Validazione (`percorso.ts`), ref_node_crypto, ref_node_fs, DEST_AMMESSE, dynamic, GET(), runtime, dynamic (+21 more)

### Community 10 - "graphify.ts"
Cohesion: 0.09
Nodes (39): Rischi, 5.1 Graphify (`graphify.ts`), ref_node_child_process, ref_node_path, dynamic, maxDuration, POST(), Richiesta (+31 more)

### Community 11 - "percorso.ts"
Cohesion: 0.10
Nodes (20): Deviazioni, ref_node_os, MESSAGGIO_SOLO_CODICE, CARTELLE_PESANTI, copertaDaIgnore(), ESCLUSE, esiste(), EsitoPreflight (+12 more)

### Community 12 - "Stile"
Cohesion: 0.25
Nodes (8): 8. Stili nuovi (D8, R11) — owner P5c, uno alla volta, con uno screenshot per stile, 9. Ownership dei file (un owner per file per pacchetto; i pacchetti dello stesso owner sono sequenziali), FormaCollegamento, OpzioniPaesaggio, Settore, DefStile, Tetto, Stile

### Community 13 - "validaOrigine"
Cohesion: 0.10
Nodes (43): 1. Flag delle funzioni (D1, R1) — `src/lib/funzioni.ts` (nuovo, isomorfo) — owner P2, nextConfig, next, zod, dynamic, maxDuration, POST(), Richiesta (+35 more)

### Community 14 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 15 - "Punti di partenza nel codice (percorsi relativi alla radice; righe viste nella stesura, ricontrollale per nome prima di modificare)"
Cohesion: 0.14
Nodes (34): Decisioni (consigliate, DA CONFERMARE dall'utente prima del pacchetto interessato), Punti di partenza nel codice (percorsi relativi alla radice; righe verificate al momento della stesura, ricontrollale prima di modificare), Requisiti e criteri di accettazione, Punti di partenza nel codice (percorsi relativi alla radice; righe viste nella stesura, ricontrollale per nome prima di modificare), Rimozioni D10, 0. Fatti verificati nel sorgente (vincolano il contratto), 1. Tipi (D14) — `src/lib/types.ts` (solo aggiunte, `versione: 2`), 4.2 Post-elaborazione deterministica (`postAnalisi(out, ctx): Proposta`) (+26 more)

### Community 16 - "creaScena"
Cohesion: 0.15
Nodes (29): Decisioni (consigliate, DA CONFERMARE dall'utente prima del pacchetto interessato), Punti di partenza nel codice (percorsi relativi alla radice; righe verificate al momento della stesura, ricontrollale prima di modificare), Fatto, Base comune (vale per i sei stili), 7.2 `city-scene.ts`, Controlli confermati nel sorgente, pilaPiani(), creaScena() (+21 more)

### Community 17 - "progetto-grafo.ts"
Cohesion: 0.09
Nodes (42): Checkpoint P2b — backend (2026-11-26), Esclusioni (§2.5), File, Firme usate da P3, Rischi da verificare, 2.5 Esclusioni e `node_modules` senza `.gitignore` (C10.2), 2.6 Lettura del grafo e segnali (P2), BUDGET_RIASSUNTO (+34 more)

### Community 18 - "grafo-citta.ts"
Cohesion: 0.16
Nodes (27): P2b — backend (server), 5.3 Costruzione del grafo della città (`src/lib/server/grafo-citta.ts`, nuovo), 5.4 Route, 5.5 Firma veloce (`src/lib/server/percorso.ts`), 5. Server e route (P2b; tutte `runtime = "nodejs"`, `dynamic = "force-dynamic"`, `richiediLocale`, zod, `rispostaErrore`), nomeFileContesto(), fileDiCodice(), hash36() (+19 more)

### Community 19 - "mondo.ts"
Cohesion: 0.11
Nodes (37): Rischi, 3. Tipi (P2 in `src/lib/types.ts`, solo aggiunte; `Mondo.versione` resta 2), 1.1 Normalizzazione (P2a, `mondo.ts`), CAMPI_LISTA_SEGNALI, CAMPI_NUM_SEGNALI, COLLOCAZIONI, CONTENUTI, datiContestoValidi() (+29 more)

### Community 20 - "Incarico: AIdeaCity — solo progetti di codice con Graphify (pianificare l'app, livello, palazzi, idee, impalcature)"
Cohesion: 0.20
Nodes (9): Autorizzazioni, Contesto (istruzioni stabili), Cosa resta, cosa va in pausa, cosa cambia, Decisioni, Incarico: AIdeaCity — solo progetti di codice con Graphify (pianificare l'app, livello, palazzi, idee, impalcature), Obiettivo, Pacchetti, Richiesta dell'utente (parafrasi fedele) (+1 more)

### Community 21 - "P1 — Contratto (architect) — READY"
Cohesion: 0.14
Nodes (9): 1. `src/components/city-layout.ts` (nuovo; puro, senza three e senza DOM), 3. RNG (D3), 4. `city-scene.ts` (P2), 5. `src/components/world-scene.ts` (nuovo), Ordine, P1 — Contratto (architect) — READY, Rischi, Vista (+1 more)

### Community 22 - "layout.tsx"
Cohesion: 0.40
Nodes (3): src_app_globals, metadata, src_app_mondo

### Community 23 - "Incarico: AIdeaCity — un solo mondo 3D con paesaggio ricco (montagne, laghi, fiumi, alberi)"
Cohesion: 0.12
Nodes (12): Checkpoint finale (per ogni owner, poi integrato dalla chat principale), Comportamento per input incompleto, Contesto (istruzioni stabili), Fuori scope, Incarico: AIdeaCity — un solo mondo 3D con paesaggio ricco (montagne, laghi, fiumi, alberi), Obiettivo, Pacchetti di lavoro (ordine e dipendenze), Requisiti e criteri di accettazione (+4 more)

### Community 26 - "rianalisi.ts"
Cohesion: 0.08
Nodes (33): Rischi / note per P5 e P6, Checkpoint P2a — backend (2026-11-25), Convenzioni per P4, Deviazioni prudenti, Errori di tipo noti finché P4 non applica D10, Checkpoint P4 — frontend (2026-11-26), Deviazioni, Modificati (+25 more)

### Community 27 - "diagnostics.md"
Cohesion: 0.31
Nodes (3): Folder structure, Investigate first, Safe refactor

### Community 28 - "documenti.ts"
Cohesion: 0.10
Nodes (25): idFeature(), cartellaPrimoLivello(), confronto(), dataLeggibile(), ESTENSIONI_DOCUMENTO, GrafoDocumenti, idQuartiere(), idSezioni() (+17 more)

### Community 29 - "writing-for-agents/SKILL.md"
Cohesion: 0.11
Nodes (16): Files, Implementation vs Review, Reference, Steps, Context pointers, Information hierarchy, Leading words, Invocation policy by host (+8 more)

### Community 30 - "Diagnostics Agent — diagnostica, log e smistamento degli errori"
Cohesion: 0.12
Nodes (16): Configurazione da zero o aggiornamento, Contesto a ogni attivazione, Diagnostics Agent — diagnostica, log e smistamento degli errori, Identità e attivazione, INSTRUMENT, Log, dati sensibili e sistemi in uso, MAP, Modalità (+8 more)

### Community 31 - "progetto.ts"
Cohesion: 0.08
Nodes (21): dynamic, runtime, BINARI_ESCLUSI, CARTELLE_ESCLUSE, CODICE, ESCLUSIONI, ESTENSIONI_CODICE, ESTENSIONI_RUOLO (+13 more)

### Community 32 - "P1 — Contratto "Quartieri da una cartella di progetto" (architect) — READY"
Cohesion: 0.14
Nodes (13): 2.1 Moduli condivisi, 2.2 Abilitazione solo in locale (D1) — `src/lib/server/locale.ts`, 2.3 Validazione del percorso — `src/lib/server/percorso.ts`, 2.4 Graphify — `src/lib/server/graphify.ts`, 2. Route e moduli server (P2, P3), 4.1 Schema dell'analisi, 4.3 Fase idee, 4. Agenti Claude (P3) — `src/lib/server/prompt-progetto.ts` + route §2.7 (+5 more)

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
Cohesion: 0.12
Nodes (31): Blocker, File, percorsoSicuro, CollocazioneIdea, clamp(), livelloCitta(), livelloDaContesto(), livelloDaSegnali() (+23 more)

### Community 39 - "creaCollegamenti"
Cohesion: 0.15
Nodes (33): Checkpoint P3 (ai-engineer) e P5 (frontend) — 2026-11-25, P5 — Collegamenti tematici: DONE, solo codice, 6.2 `src/components/collegamenti-scene.ts` (nuovo, three), CittaCollegamenti, campiona(), catenaria(), creaCollegamenti(), acquedotto() (+25 more)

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
Cohesion: 0.17
Nodes (15): 9. Ownership, ordine, minacce, CHIAVI, contieneSequenza(), MODELLI_NOTI, monumentoDi(), monumentoPer(), normalizzaTesto(), PASSO_SCALA (+7 more)

### Community 44 - "PropostaView.tsx"
Cohesion: 0.13
Nodes (26): 6. Integrazione UI (P4), Fatti verificati nel sorgente, react, MondoView(), ripristina(), CAMPI, DEPLOY, NuoveCitta() (+18 more)

### Community 45 - "Benchmark di pipeline e trasferimento dei risultati"
Cohesion: 0.20
Nodes (10): Benchmark di pipeline e trasferimento dei risultati, Confronto e contributo dei passaggi, Controlli e tracing, Dataset e rubriche, File e contratto di trasferimento, Metriche, Preparazione e condizioni del confronto, Riferimenti metodologici (+2 more)

### Community 46 - "P1 — Contratto "Focus Graphify (solo codice)" (architect): READY"
Cohesion: 0.22
Nodes (8): 0. Fatti verificati nel sorgente (2026-11-29), 10. Ordine di lavoro, 11. Controlli per pacchetto (solo quelli autorizzati dal prompt), 12. Rischi e decisioni minori prese qui (riesaminabili), 2. Città in pausa (D2, C1.4) — owner P4, helper P2, 6. Altezza dal grafo (D7, R8) — formula in `piano.ts` (P3), disegno in P5, Copertura R (sintesi; il dettaglio di stato resta nel TaskState), P1 — Contratto "Focus Graphify (solo codice)" (architect): READY

### Community 47 - "ai.ts"
Cohesion: 0.50
Nodes (3): @anthropic-ai/sdk, AI_ABILITATA, MODELLO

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

### Community 53 - "types.ts"
Cohesion: 0.11
Nodes (26): P2a — backend (types, mondo, rianalisi, progetto), 1.2 Rianalisi (`src/lib/rianalisi.ts`, P2a), 1. Tipi e migrazione (`src/lib/types.ts`, `src/lib/mondo.ts`; solo aggiunte, `versione: 2`), NOMI_FONTE, NOMI_STATO, STATO_PASSO, EsitoContesto, ModelloMonumento (+18 more)

### Community 54 - "Checkpoint frontend — P2, P3, P4 (2026-11-21)"
Cohesion: 0.29
Nodes (6): Checkpoint frontend — P2, P3, P4 (2026-11-21), Controlli svolti, Criteri (verificati solo nel codice), Rischi aperti, Scostamenti dal contratto, Quantita

### Community 55 - "world-scene.ts"
Cohesion: 0.14
Nodes (18): File, eMonumento(), GAP_MONDO, SlotCitta, BUDGET, creaKit(), etichetta(), creaRng() (+10 more)

### Community 56 - "nuovoId"
Cohesion: 0.25
Nodes (13): AggiungiIdea(), accetta(), Differenze(), applica(), aggiornaCitta(), aggiornaOrigine(), applicaIdee(), eliminaProgetto() (+5 more)

### Community 57 - "Contesto da grafi e indici"
Cohesion: 0.29
Nodes (7): Contesto da grafi e indici, Input e prerequisiti, Limiti e applicazione ai ruoli, Output nel TaskState, Procedura, Scopo, Tipi di risorsa

### Community 58 - "Indice progetti — IdeasForTheFuture"
Cohesion: 0.29
Nodes (6): App principale, 🏙️ Città delle Idee (vista 3D), Come aggiungere idee, Indice progetti — IdeasForTheFuture, Progetti indipendenti, Registro modifiche

### Community 59 - "promptPiano"
Cohesion: 0.31
Nodes (10): Checkpoint P3 — Piano e idee (ai-engineer) — 2026-11-29, Controlli, Rischi, Sintesi, 5. Piano, ordine, impalcature, idee (D5, D6, C5, C6, C7) — `src/lib/piano.ts` (nuovo, isomorfo) — owner P3, percorsoOk(), promptContesto(), promptPiano() (+2 more)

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

### Community 65 - "city-scene.ts"
Cohesion: 0.13
Nodes (19): three, BASE_PIANI, COLORE_IMPALCATURA, COLORE_IMPALCATURA_ROSSA, datiPila, ripetuto(), ALTEZZA_MONUMENTO, FH (+11 more)

### Community 66 - "analisi-locale.ts"
Cohesion: 0.20
Nodes (20): File, 4. Livello (D3, D4, C3.1–C3.4) — `src/lib/livello.ts` (nuovo, isomorfo, puro) — owner P2, 8.2 Stima locale delle idee (P3, `src/lib/idee-locali.ts`, nuovo, isomorfo), contieneSegreto(), analisiDeterministica(), cartellaSecondoLivello(), ChiaveQuartiere, confronto() (+12 more)

### Community 67 - "contesto.ts"
Cohesion: 0.13
Nodes (20): AVVISI, BUDGET_PROMPT_CONTESTO, ChiaveSezione, contestoAssente(), err(), InfoContesto, leggiContesto(), leggiRigaMilestone() (+12 more)

### Community 78 - "Incarico: AIdeaCity — second brain semplice (file e wiki → grafo locale → città, contesto con milestone, senza Claude)"
Cohesion: 0.15
Nodes (13): Checkpoint finale (per ogni owner), Comportamento per input incompleto, Contesto (istruzioni stabili), Decisioni, Fuori ambito, Incarico: AIdeaCity — second brain semplice (file e wiki → grafo locale → città, contesto con milestone, senza Claude), Obiettivo, Pacchetti di lavoro (ordine e dipendenze) (+5 more)

### Community 79 - "Frontend Agent — istruzioni generali"
Cohesion: 0.18
Nodes (11): Configurazione da zero o aggiornamento, Criteri concreti per i form, Frontend Agent — istruzioni generali, Grafi e indici del progetto, Handoff, Identità e attivazione, Input e tracciabilità, Procedura: READ → EDIT → VALIDATE (+3 more)

### Community 80 - "collisioniRete"
Cohesion: 0.12
Nodes (13): Blocker, Checkpoint P5b — Layout (collegamenti R9, spiaggia C9.2) — frontend, 2026-11-29, Controlli, Rischi, Limiti (non verificati, a carico di P6 runtime), Review P6 — Focus Graphify — reviewer, 2026-11-29, Rilievi, Verdetto (+5 more)

### Community 81 - "Checkpoint P0b (Second brain semplice): verifica di Graphify (graphify-agent, 2026-11-28)"
Cohesion: 0.22
Nodes (8): 1. Sintassi (dall'help reale), 2. `graphify update .`, 3. `graphify export html`, 4. `graphify export obsidian --dir graphify-out/obsidian`, 5. `export html --graph` con un `graph.json` esterno, 6. Esecuzione con `spawn` senza shell su Windows, Checkpoint P0b (Second brain semplice): verifica di Graphify (graphify-agent, 2026-11-28), Verifiche e limiti

### Community 82 - "P1 — Contratto "Second brain semplice" (architect): READY"
Cohesion: 0.20
Nodes (9): 3.1 Dove scrivere, 3.2 `src/lib/server/documenti.ts`, 3. Grafo dei documenti (P2b, fallback deterministico), 6.1 `src/lib/monumenti.ts` (P3, isomorfo), 6.2 `src/components/monumenti-scene.ts` (P5, three), 6. Monumenti (D7), Copertura R (per il TaskState), P1 — Contratto "Second brain semplice" (architect): READY (+1 more)

### Community 83 - "zoneCitta"
Cohesion: 0.21
Nodes (17): Requisiti e criteri di accettazione, Fatto, P5 — frontend (scena), 6.1 `src/components/city-layout.ts` (puro), 6.4 `world-scene.ts` — nessuna modifica, 6. Scena (P5), 7.1 `city-layout.ts`, 7.3 `world-scene.ts` (+9 more)

### Community 84 - "risolviPalazzo"
Cohesion: 0.27
Nodes (10): Checkpoint Second brain — P2a, P2b, P3, P5 (2026-11-28), P3 — ai-engineer (logica pura), ETICHETTA, PannelloContesto(), statoContesto(), cartellaDi(), milestoneAttiva(), milestonePerPalazzo() (+2 more)

### Community 85 - "components/AggiungiIdea.tsx"
Cohesion: 0.25
Nodes (14): stimaDi(), Collocazione, NOMI_COLLOCAZIONE, Stima, prossimoIdMilestone(), rigaMilestone(), baseLeggibile(), collocaIdea() (+6 more)

### Community 86 - "Checkpoint P0c — llmwiki (sola lettura)"
Cohesion: 0.33
Nodes (5): Checkpoint P0c — llmwiki (sola lettura), Graphify, Raccomandazione D2, Verifica locale, Web (una ricerca, pagine non aperte: licenza e ultima attività NON VERIFICATE)

### Community 88 - "collegamenti-scene.ts"
Cohesion: 0.12
Nodes (13): LARGHEZZA_CLASSE, LARGHEZZA_STRADA, QUOTA_ARCO, QUOTA_PASSERELLA, QUOTA_PONTILE, Campione, CollegamentiScena, COLORE_STRADA (+5 more)

### Community 89 - "Review finale — Quartieri da una cartella (reviewer, 2026-11-26)"
Cohesion: 0.40
Nodes (4): Correzioni applicate (2026-11-27, una passata), Requisiti (statico), Review finale — Quartieri da una cartella (reviewer, 2026-11-26), Rilievi

### Community 91 - "postAnalisi"
Cohesion: 0.21
Nodes (15): 3.3 Palazzi dai documenti (D3), 4. Analisi deterministica di progetto (D10) — `src/lib/server/analisi-locale.ts` (P2b), unisciLacune(), cmp(), collegamentiDaPesi(), dataLeggibile(), nomeDaFonti(), normPercorso() (+7 more)

### Community 92 - ".push"
Cohesion: 0.26
Nodes (10): accesso(), chiaveNodo(), costruisciRete(), Heap, latoCorpo(), layoutCitta, ostacoliRete(), preparaRete() (+2 more)

### Community 93 - "Proposta"
Cohesion: 0.15
Nodes (12): Checkpoint finale (per ogni owner, poi integrato dalla chat principale), Comportamento per input incompleto, Contesto (istruzioni stabili), Cosa resta, cosa cambia, Fuori scope, Incarico: AIdeaCity — quartieri da una cartella di progetto (Graphify → feature → palazzi, collegamenti, idee e milestone), Obiettivo, Pacchetti di lavoro (ordine e dipendenze) (+4 more)

### Community 94 - "SegnaliProgetto"
Cohesion: 0.22
Nodes (10): 3.1 Normalizzazione, 3.2 Aggregazione per file, 3.3 File e community, 3.5 Segnali D7 (`SegnaliProgetto`), 3. Riassunto deterministico del grafo (D8), SegnaliProgetto, Lavoro, AnalisiEdificio (+2 more)

### Community 95 - "devDependencies"
Cohesion: 0.20
Nodes (10): devDependencies, eslint, eslint-config-next, @eslint/eslintrc, sharp, @types/node, @types/react, @types/react-dom (+2 more)

### Community 96 - "PianoCitta"
Cohesion: 0.25
Nodes (7): Blocker, Checkpoint P4 — UI (frontend) · Focus Graphify: DONE (statico; browser da fare in P6), Controlli, File, PannelloPiano(), testoPasso(), PianoCitta

### Community 97 - "eslint.config.mjs"
Cohesion: 0.25
Nodes (7): compat, __dirname, eslintConfig, __filename, @eslint/eslintrc, ref_path, ref_url

### Community 98 - "dependencies"
Cohesion: 0.29
Nodes (7): dependencies, @anthropic-ai/sdk, next, react, react-dom, three, zod

### Community 99 - "make-icons.mjs"
Cohesion: 0.29
Nodes (6): sharp, dir, header, ico, sizes, svg

### Community 100 - "Checkpoint P5 — Scena (altezza D7, impalcature D6) — frontend, 2026-11-29"
Cohesion: 0.33
Nodes (5): Blocker, Checkpoint P5 — Scena (altezza D7, impalcature D6) — frontend, 2026-11-29, Controlli, Per P5b, Rischi

### Community 101 - "Checkpoint P5c — Stili nuovi (R11, D8) — frontend, 2026-11-29"
Cohesion: 0.33
Nodes (5): Blocker, Checkpoint P5c — Stili nuovi (R11, D8) — frontend, 2026-11-29, Controlli, Per stile (forme per fascia 0-1 / 2-3 / 4-5), Rischi da guardare negli screenshot (P6)

### Community 102 - "2. `CONTESTO.md` (P3, `src/lib/contesto.ts`, isomorfo, senza import di Node)"
Cohesion: 0.40
Nodes (5): 2.1 Nome e posizione (D1), 2.2 Grammatica esatta, 2.3 Firme (P3), 2.4 Prompt copiabile (P3, deterministico), 2. `CONTESTO.md` (P3, `src/lib/contesto.ts`, isomorfo, senza import di Node)

### Community 103 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, start

### Community 104 - "analizzaNota"
Cohesion: 0.60
Nodes (5): analizzaNota(), normTag(), pulisciTitolo(), taglia(), togliVirgolette()

### Community 105 - "Checkpoint P2 — Server (backend) · Focus Graphify: DONE (controlli runtime da fare in P6)"
Cohesion: 0.50
Nodes (3): Blocker, Checkpoint P2 — Server (backend) · Focus Graphify: DONE (controlli runtime da fare in P6), Controlli

## Knowledge Gaps
- **577 isolated node(s):** `__filename`, `__dirname`, `compat`, `eslintConfig`, `nextConfig` (+572 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 676 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **16 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `frontmatter()` connect `install_agent_pack.py` to `Punti di partenza nel codice (percorsi relativi alla radice; righe viste nella stesura, ricontrollale per nome prima di modificare)`?**
  _High betweenness centrality (0.079) - this node is a cross-community bridge._
- **Why does `Punti di partenza nel codice (percorsi relativi alla radice; righe verificate al momento della stesura, ricontrollale prima di modificare)` connect `Punti di partenza nel codice (percorsi relativi alla radice; righe viste nella stesura, ricontrollale per nome prima di modificare)` to `install_agent_pack.py`, `CittaView.tsx`, `ErroreProgetto`, `creaScena`, `zoneCitta`, `mondo.ts`, `components/AggiungiIdea.tsx`, `world-scene.ts`, `Proposta`?**
  _High betweenness centrality (0.073) - this node is a cross-community bridge._
- **Why does `Punti di partenza nel codice (percorsi relativi alla radice; righe viste nella stesura, ricontrollale per nome prima di modificare)` connect `Punti di partenza nel codice (percorsi relativi alla radice; righe viste nella stesura, ricontrollale per nome prima di modificare)` to `segnali.ts`, `analisi-locale.ts`, `prompt-progetto.ts`, `CittaView.tsx`, `landscape.ts`, `creaCollegamenti`, `ErroreProgetto`, `graphify.ts`, `Incarico: AIdeaCity — second brain semplice (file e wiki → grafo locale → città, contesto con milestone, senza Claude)`, `progetto-grafo.ts`, `grafo-citta.ts`, `zoneCitta`, `mondo.ts`, `world-scene.ts`, `nuovoId`, `rianalisi.ts`, `documenti.ts`?**
  _High betweenness centrality (0.041) - this node is a cross-community bridge._
- **Are the 11 inferred relationships involving `CittaView()` (e.g. with `Decisioni (consigliate, DA CONFERMARE dall'utente prima del pacchetto interessato)` and `Punti di partenza nel codice (percorsi relativi alla radice; righe verificate al momento della stesura, ricontrollale prima di modificare)`) actually correct?**
  _`CittaView()` has 11 INFERRED edges - model-reasoned connections that need verification._
- **Are the 9 inferred relationships involving `creaScena()` (e.g. with `Decisioni (consigliate, DA CONFERMARE dall'utente prima del pacchetto interessato)` and `Pacchetti di lavoro (ordine e dipendenze)`) actually correct?**
  _`creaScena()` has 9 INFERRED edges - model-reasoned connections that need verification._
- **Are the 40 inferred relationships involving `Punti di partenza nel codice (percorsi relativi alla radice; righe viste nella stesura, ricontrollale per nome prima di modificare)` (e.g. with `mondoIniziale()` and `altezzaSemplice()`) actually correct?**
  _`Punti di partenza nel codice (percorsi relativi alla radice; righe viste nella stesura, ricontrollale per nome prima di modificare)` has 40 INFERRED edges - model-reasoned connections that need verification._
- **Are the 5 inferred relationships involving `creaCollegamenti()` (e.g. with `Punti di partenza nel codice (percorsi relativi alla radice; righe viste nella stesura, ricontrollale per nome prima di modificare)` and `P5 — Collegamenti tematici: DONE, solo codice`) actually correct?**
  _`creaCollegamenti()` has 5 INFERRED edges - model-reasoned connections that need verification._