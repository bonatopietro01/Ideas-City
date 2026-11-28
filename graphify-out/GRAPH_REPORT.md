# Graph Report - IdeasCity  (2026-11-28)

## Corpus Check
- 109 files · ~118,406 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: .ico 2, .css 2, (none) 1)

## Summary
- 1134 nodes · 2625 edges · 78 communities (65 shown, 13 thin omitted)
- Extraction: 86% EXTRACTED · 14% INFERRED · 0% AMBIGUOUS · INFERRED: 377 edges (avg confidence: 0.95)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5209b135`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- CittaView.tsx
- progetto-grafo.ts
- prompt-progetto.ts
- install_agent_pack.py
- package.json
- Punti di partenza nel codice (percorsi relativi alla radice; righe viste nella stesura, ricontrollale per nome prima di modificare)
- landscape.ts
- InstallerTests
- city-layout.ts
- erroreAI
- graphify.ts
- percorso.ts
- world-scene.ts
- idee/route.ts
- compilerOptions
- Punti di partenza nel codice (percorsi relativi alla radice; righe verificate al momento della stesura, ricontrollale prima di modificare)
- edificio
- segnali.ts
- File toccati (soltanto questi)
- mondo.ts
- make-icons.mjs
- P1 — Contratto (architect) — READY
- layout.tsx
- Incarico: AIdeaCity — un solo mondo 3D con paesaggio ricco (montagne, laghi, fiumi, alberi)
- rianalisi.ts
- agent-configuration/SKILL.md
- CittaView
- writing-for-agents/SKILL.md
- Diagnostics Agent — diagnostica, log e smistamento degli errori
- progetto.ts
- P1 — Contratto "Quartieri da una cartella di progetto" (architect) — READY
- Tracciabilità dei requisiti e handoff
- Architect Agent — istruzioni generali
- Prompt Agent — istruzioni generali
- Reviewer Agent — istruzioni generali
- installation.md
- leggiGrafo
- RelazioneFile
- TaskState — Quartieri da una cartella di progetto
- AI Engineer Agent — istruzioni generali
- Backend Agent — istruzioni generali
- Frontend Agent — istruzioni generali
- applicaProposta
- Benchmark di pipeline e trasferimento dei risultati
- devDependencies
- Incarico: AIdeaCity — second brain semplice (file e wiki → grafo locale → città, contesto con milestone, senza Claude)
- TaskState — Mondo unico con paesaggio ricco
- Checkpoint P0b — grafo code-only di IdeasCity (graphify-agent, 2026-11-25)
- Configurazione e riuso di un agente
- Dependency categories
- Codebase Design
- eslint.config.mjs
- Checkpoint frontend — P2, P3, P4 (2026-11-21)
- Checkpoint P4 — frontend (2026-11-26)
- DEEPENING.md
- Contesto da grafi e indici
- Indice progetti — IdeasForTheFuture
- dependencies
- Verifica runtime — full-stack-pack (fase project)
- Graphify Agent — costruzione e aggiornamento del grafo del codice
- AIdeaCity
- TaskState — Second brain semplice
- Grafo Obsidian per la collaborazione
- scripts
- SegnaliProgetto
- Review finale — Quartieri da una cartella (reviewer, 2026-11-26)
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

## God Nodes (most connected - your core abstractions)
1. `Punti di partenza nel codice (percorsi relativi alla radice; righe viste nella stesura, ricontrollale per nome prima di modificare)` - 50 edges
2. `CittaView()` - 36 edges
3. `Punti di partenza nel codice (percorsi relativi alla radice; righe verificate al momento della stesura, ricontrollale prima di modificare)` - 32 edges
4. `InstallerTests` - 29 edges
5. `File` - 27 edges
6. `File toccati (soltanto questi)` - 26 edges
7. `MondoView()` - 25 edges
8. `preparaProgetto()` - 25 edges
9. `creaScena()` - 24 edges
10. `CollegaProgetto()` - 23 edges

## Surprising Connections (you probably didn't know these)
- `Rilievi` --references--> `costruisciConAI()`  [INFERRED]
  agent-kit/reports/review-quartieri.md → src/components/CittaView.tsx
- `6.4 `world-scene.ts` — nessuna modifica` --references--> `zoneCitta()`  [INFERRED]
  agent-kit/reports/contratto-p1-quartieri.md → src/components/city-layout.ts
- `1. `src/components/city-layout.ts` (nuovo; puro, senza three e senza DOM)` --references--> `layoutMondo()`  [INFERRED]
  agent-kit/reports/contratto-p1-mondo-unico.md → src/components/city-layout.ts
- `Criteri (verificati solo nel codice)` --references--> `edificio()`  [INFERRED]
  agent-kit/reports/checkpoint-frontend-p2-p4.md → src/components/city-scene.ts
- `4.3 Fase idee` --references--> `edificio()`  [INFERRED]
  agent-kit/reports/contratto-p1-quartieri.md → src/components/city-scene.ts

## Import Cycles
- None detected.

## Communities (78 total, 13 thin omitted)

### Community 0 - "CittaView.tsx"
Cohesion: 0.14
Nodes (34): react, CICLO, DEPLOY, DatiNuovo, ModificaEdificio(), NuovoEdificio(), CAMPI, DEPLOY (+26 more)

### Community 1 - "progetto-grafo.ts"
Cohesion: 0.12
Nodes (35): File, 2.6 Lettura del grafo e segnali (P2), ref_node_crypto, contieneSegreto(), redigiSegreti(), controllaAnnullato(), graphifyInCorso(), leggiDentroRadice() (+27 more)

### Community 2 - "prompt-progetto.ts"
Cohesion: 0.09
Nodes (27): cmp(), dataLeggibile(), FeatureOut, LACUNA_DEPLOY, LUNGHEZZA, nomeDaFonti(), normTesto(), PesiGruppi (+19 more)

### Community 3 - "install_agent_pack.py"
Cohesion: 0.08
Nodes (52): argparse, apply_outputs(), codex_policy(), digest(), duplicates(), encoded(), extract_section(), file_bytes() (+44 more)

### Community 4 - "package.json"
Cohesion: 0.15
Nodes (12): name, private, version, eslint, eslint-config-next, react-dom, three, @types/node (+4 more)

### Community 5 - "Punti di partenza nel codice (percorsi relativi alla radice; righe viste nella stesura, ricontrollale per nome prima di modificare)"
Cohesion: 0.18
Nodes (31): Punti di partenza nel codice (percorsi relativi alla radice; righe viste nella stesura, ricontrollale per nome prima di modificare), Creati, CollegaProgetto(), chiediAClaude(), controlla(), grafoDaCapo(), prova(), IN_CORSO (+23 more)

### Community 6 - "landscape.ts"
Cohesion: 0.09
Nodes (27): 2. `src/components/landscape.ts` (nuovo), clamp(), COLORI_ALBERO, DEVIAZIONI, distSegmento(), Fiume, generaPaesaggio(), geoAlbero() (+19 more)

### Community 8 - "city-layout.ts"
Cohesion: 0.05
Nodes (60): Checkpoint P3 (ai-engineer) e P5 (frontend) — 2026-11-25, P5 — Collegamenti tematici: DONE, solo codice, 6.2 `src/components/collegamenti-scene.ts` (nuovo, three), CAMPIONI_DEVIAZIONE, CittaCollegamenti, classePeso, collegamentiCitta(), colpisce() (+52 more)

### Community 9 - "erroreAI"
Cohesion: 0.19
Nodes (13): nextConfig, @anthropic-ai/sdk, next, zod, maxDuration, POST(), runtime, Schema (+5 more)

### Community 10 - "graphify.ts"
Cohesion: 0.09
Nodes (28): 2.4 Graphify — `src/lib/server/graphify.ts`, ref_node_child_process, ref_node_path, dynamic, GET(), runtime, CACHE_STATO_MS, candidati() (+20 more)

### Community 11 - "percorso.ts"
Cohesion: 0.09
Nodes (26): ref_node_os, ESCLUSIONI, escluso(), fileDiCodice(), CARTELLE_PESANTI, chiavePercorso(), copertaDaIgnore(), dentroO() (+18 more)

### Community 12 - "world-scene.ts"
Cohesion: 0.17
Nodes (21): Pacchetti di lavoro (ordine e dipendenze), File, altezzaSemplice(), GAP_MONDO, layoutCitta, layoutMondo(), raggioQ(), SlotCitta (+13 more)

### Community 13 - "idee/route.ts"
Cohesion: 0.14
Nodes (34): P3 — Agenti Claude: DONE, solo codice, dynamic, errore(), maxDuration, POST(), runtime, dynamic, maxDuration (+26 more)

### Community 14 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 15 - "Punti di partenza nel codice (percorsi relativi alla radice; righe verificate al momento della stesura, ricontrollale prima di modificare)"
Cohesion: 0.09
Nodes (41): Punti di partenza nel codice (percorsi relativi alla radice; righe verificate al momento della stesura, ricontrollale prima di modificare), Requisiti e criteri di accettazione, Checkpoint finale (per ogni owner, poi integrato dalla chat principale), Comportamento per input incompleto, Contesto (istruzioni stabili), Cosa resta, cosa cambia, Decisioni (consigliate, DA CONFERMARE dall'utente prima del pacchetto interessato), Fuori scope (+33 more)

### Community 16 - "edificio"
Cohesion: 0.27
Nodes (9): Decisioni (consigliate, DA CONFERMARE dall'utente prima del pacchetto interessato), cartello(), edificio(), facciata(), tetto(), creaKit(), albero(), etichetta() (+1 more)

### Community 17 - "segnali.ts"
Cohesion: 0.09
Nodes (29): MAX_EVIDENZE, ruoloFile, Bozza, FILE_CONFIG_DEPLOY, haMarcatoreTodo(), haNonImplementato(), HOST_CODICE, HOST_DEPLOY (+21 more)

### Community 18 - "File toccati (soltanto questi)"
Cohesion: 0.22
Nodes (9): File toccati (soltanto questi), 2.7 Route (tutte con `runtime = "nodejs"` e `dynamic = "force-dynamic"`), CodiceErrore, CommunityRiassunto, RichiestaAnalisi, RichiestaIdee, RichiestaPercorso, StatoEdificioIdee (+1 more)

### Community 19 - "mondo.ts"
Cohesion: 0.18
Nodes (23): Rischi, Normalizzazione (`src/lib/mondo.ts`, P2), deployValido(), eliminaProgetto(), evidenzeValide(), filtraRelazioni(), lacuneValide(), livello05() (+15 more)

### Community 20 - "make-icons.mjs"
Cohesion: 0.25
Nodes (7): ref_node_fs, sharp, dir, header, ico, sizes, svg

### Community 21 - "P1 — Contratto (architect) — READY"
Cohesion: 0.14
Nodes (10): 1. `src/components/city-layout.ts` (nuovo; puro, senza three e senza DOM), 3. RNG (D3), 4. `city-scene.ts` (P2), 5. `src/components/world-scene.ts` (nuovo), 6. Integrazione UI (P4), Ordine, P1 — Contratto (architect) — READY, Rischi (+2 more)

### Community 22 - "layout.tsx"
Cohesion: 0.40
Nodes (3): src_app_globals, metadata, src_app_mondo

### Community 23 - "Incarico: AIdeaCity — un solo mondo 3D con paesaggio ricco (montagne, laghi, fiumi, alberi)"
Cohesion: 0.11
Nodes (14): Checkpoint finale (per ogni owner, poi integrato dalla chat principale), Comportamento per input incompleto, Contesto (istruzioni stabili), Fuori scope, Incarico: AIdeaCity — un solo mondo 3D con paesaggio ricco (montagne, laghi, fiumi, alberi), Obiettivo, Pacchetti di lavoro (ordine e dipendenze), Richiesta dell'utente (parole sue, riassunte) (+6 more)

### Community 26 - "rianalisi.ts"
Cohesion: 0.15
Nodes (23): Correzioni applicate (2026-11-27, una passata), Differenze(), applica(), aggiornaCitta(), MAX_RIFIUTATE, normTestoTappa(), slug(), abbina() (+15 more)

### Community 27 - "agent-configuration/SKILL.md"
Cohesion: 0.32
Nodes (3): Folder structure, Investigate first, Safe refactor

### Community 28 - "CittaView"
Cohesion: 0.20
Nodes (21): Cosa resta, cosa si rimuove, cosa cambia, Rimozioni D10, 0. Fatti verificati nel sorgente (vincolano il contratto), 7. UI (P4), CittaView(), costruisci(), costruisciConAI(), dataIt() (+13 more)

### Community 29 - "writing-for-agents/SKILL.md"
Cohesion: 0.11
Nodes (16): Files, Implementation vs Review, Reference, Steps, Context pointers, Information hierarchy, Leading words, Invocation policy by host (+8 more)

### Community 30 - "Diagnostics Agent — diagnostica, log e smistamento degli errori"
Cohesion: 0.12
Nodes (16): Configurazione da zero o aggiornamento, Contesto a ogni attivazione, Diagnostics Agent — diagnostica, log e smistamento degli errori, Identità e attivazione, INSTRUMENT, Log, dati sensibili e sistemi in uso, MAP, Modalità (+8 more)

### Community 31 - "progetto.ts"
Cohesion: 0.12
Nodes (15): BINARI_ESCLUSI, BUDGET_RIASSUNTO, CARTELLE_ESCLUSE, CODICE, ESTENSIONI_CODICE, ESTENSIONI_RUOLO, FILE_ESCLUSI, MAX_COLLEGAMENTI_PER_EDIFICIO (+7 more)

### Community 32 - "P1 — Contratto "Quartieri da una cartella di progetto" (architect) — READY"
Cohesion: 0.13
Nodes (14): 2.1 Moduli condivisi, 2.2 Abilitazione solo in locale (D1) — `src/lib/server/locale.ts`, 2.3 Validazione del percorso — `src/lib/server/percorso.ts`, 2. Route e moduli server (P2, P3), 3.1 Normalizzazione, 3.2 Aggregazione per file, 3.3 File e community, 3.5 Segnali D7 (`SegnaliProgetto`) (+6 more)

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

### Community 37 - "installation.md"
Cohesion: 0.21
Nodes (7): Adattamento Claude Code, Adattamento Codex, Adattamento Cursor, Dopo il controllo statico, File posseduti, aggiornamenti e conflitti, Installazione locale dei pack, Verifica nel programma di destinazione

### Community 38 - "leggiGrafo"
Cohesion: 0.20
Nodes (10): Checkpoint P2b — backend (2026-11-26), Deviazioni, Esclusioni (§2.5), Firme usate da P3, Rischi da verificare, 2.5 Esclusioni e `node_modules` senza `.gitignore` (C10.2), PercorsoValido, conf() (+2 more)

### Community 39 - "RelazioneFile"
Cohesion: 0.22
Nodes (11): 3.4 Budget e serializzazione, 4.1 Schema dell'analisi, 4.2 Post-elaborazione deterministica (`postAnalisi(out, ctx): Proposta`), 4.3 Fase idee, 4. Agenti Claude (P3) — `src/lib/server/prompt-progetto.ts` + route §2.7, FileRiassunto, InfoPacchetto, RelazioneFile (+3 more)

### Community 40 - "TaskState — Quartieri da una cartella di progetto"
Cohesion: 0.18
Nodes (10): Autorizzazioni, Controlli effettivi (2026-11-28, autorizzati dall'utente: "Sì, prova tutto"), Correzione N2/N3 (2026-11-28), Decisioni (P0 — DONE), Non verificato, Nuovo limite osservato, Pacchetti, Requisiti (+2 more)

### Community 41 - "AI Engineer Agent — istruzioni generali"
Cohesion: 0.18
Nodes (11): AI Engineer Agent — istruzioni generali, Configurazione da zero o aggiornamento, Grafi e indici del progetto, Handoff, Identità e attivazione, Input e tracciabilità, Procedura: READ → EDIT → VALIDATE, Provenienza e contesto insufficiente (+3 more)

### Community 42 - "Backend Agent — istruzioni generali"
Cohesion: 0.18
Nodes (11): Backend Agent — istruzioni generali, Configurazione da zero o aggiornamento, Contratti e modifiche ai dati, Grafi e indici del progetto, Handoff, Identità e attivazione, Input e tracciabilità, Procedura: READ → EDIT → VALIDATE (+3 more)

### Community 43 - "Frontend Agent — istruzioni generali"
Cohesion: 0.18
Nodes (11): Configurazione da zero o aggiornamento, Criteri concreti per i form, Frontend Agent — istruzioni generali, Grafi e indici del progetto, Handoff, Identità e attivazione, Input e tracciabilità, Procedura: READ → EDIT → VALIDATE (+3 more)

### Community 44 - "applicaProposta"
Cohesion: 0.22
Nodes (9): Checkpoint P2a — backend (2026-11-25), Convenzioni per P4, Deviazioni prudenti, Errori di tipo noti finché P4 non applica D10, NuoveCitta(), crea(), rigaEdificio(), applicaProposta() (+1 more)

### Community 45 - "Benchmark di pipeline e trasferimento dei risultati"
Cohesion: 0.20
Nodes (10): Benchmark di pipeline e trasferimento dei risultati, Confronto e contributo dei passaggi, Controlli e tracing, Dataset e rubriche, File e contratto di trasferimento, Metriche, Preparazione e condizioni del confronto, Riferimenti metodologici (+2 more)

### Community 46 - "devDependencies"
Cohesion: 0.20
Nodes (10): devDependencies, eslint, eslint-config-next, @eslint/eslintrc, sharp, @types/node, @types/react, @types/react-dom (+2 more)

### Community 47 - "Incarico: AIdeaCity — second brain semplice (file e wiki → grafo locale → città, contesto con milestone, senza Claude)"
Cohesion: 0.22
Nodes (8): Checkpoint finale (per ogni owner), Comportamento per input incompleto, Contesto (istruzioni stabili), Fuori ambito, Incarico: AIdeaCity — second brain semplice (file e wiki → grafo locale → città, contesto con milestone, senza Claude), Obiettivo, Richiesta dell'utente (parafrasi fedele), Vincoli e permessi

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
Cohesion: 0.25
Nodes (8): 1. In-process, 2. Local-substitutable, 3. Remote but owned (Ports & Adapters), 4. True external (Mock), Deepening, Dependency categories, Seam discipline, Test design guidance

### Community 52 - "Codebase Design"
Cohesion: 0.25
Nodes (8): Codebase Design, Deep vs shallow, Designing for testability, Glossary, Going deeper, Principles, Rejected framings, Relationships

### Community 53 - "eslint.config.mjs"
Cohesion: 0.25
Nodes (7): compat, __dirname, eslintConfig, __filename, @eslint/eslintrc, ref_path, ref_url

### Community 54 - "Checkpoint frontend — P2, P3, P4 (2026-11-21)"
Cohesion: 0.29
Nodes (6): Checkpoint frontend — P2, P3, P4 (2026-11-21), Controlli svolti, Criteri (verificati solo nel codice), Rischi aperti, Scostamenti dal contratto, Quantita

### Community 55 - "Checkpoint P4 — frontend (2026-11-26)"
Cohesion: 0.29
Nodes (6): Checkpoint P4 — frontend (2026-11-26), Deviazioni, Modificati, Richiesta facoltativa, Rischi, ModoProgetto

### Community 56 - "DEEPENING.md"
Cohesion: 0.29
Nodes (5): 1. Frame the problem space, 2. Explore alternatives, 3. Present and compare, Design It Twice, Process

### Community 57 - "Contesto da grafi e indici"
Cohesion: 0.29
Nodes (7): Contesto da grafi e indici, Input e prerequisiti, Limiti e applicazione ai ruoli, Output nel TaskState, Procedura, Scopo, Tipi di risorsa

### Community 58 - "Indice progetti — IdeasForTheFuture"
Cohesion: 0.29
Nodes (6): App principale, 🏙️ Città delle Idee (vista 3D), Come aggiungere idee, Indice progetti — IdeasForTheFuture, Progetti indipendenti, Registro modifiche

### Community 59 - "dependencies"
Cohesion: 0.29
Nodes (7): dependencies, @anthropic-ai/sdk, next, react, react-dom, three, zod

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
Cohesion: 0.40
Nodes (4): Autorizzazioni, Decisioni (P0 — DONE), Pacchetti, TaskState — Second brain semplice

### Community 64 - "Grafo Obsidian per la collaborazione"
Cohesion: 0.40
Nodes (4): Analisi mirata, Attivazione e accesso, Grafo Obsidian per la collaborazione, Output per AgentOptimizer ed Evaluation

### Community 65 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, start

### Community 66 - "SegnaliProgetto"
Cohesion: 0.50
Nodes (5): SegnaliProgetto, Lavoro, AnalisiEdificio, Evidenza, StatoDeploy

### Community 67 - "Review finale — Quartieri da una cartella (reviewer, 2026-11-26)"
Cohesion: 0.50
Nodes (3): Requisiti (statico), Review finale — Quartieri da una cartella (reviewer, 2026-11-26), Rilievi

## Knowledge Gaps
- **441 isolated node(s):** `__filename`, `__dirname`, `compat`, `eslintConfig`, `nextConfig` (+436 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 519 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **13 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `frontmatter()` connect `install_agent_pack.py` to `CittaView`, `Punti di partenza nel codice (percorsi relativi alla radice; righe verificate al momento della stesura, ricontrollale prima di modificare)`?**
  _High betweenness centrality (0.094) - this node is a cross-community bridge._
- **Why does `Punti di partenza nel codice (percorsi relativi alla radice; righe verificate al momento della stesura, ricontrollale prima di modificare)` connect `Punti di partenza nel codice (percorsi relativi alla radice; righe verificate al momento della stesura, ricontrollale prima di modificare)` to `CittaView.tsx`, `install_agent_pack.py`, `erroreAI`, `graphify.ts`, `world-scene.ts`, `idee/route.ts`, `applicaProposta`, `edificio`, `mondo.ts`, `rianalisi.ts`, `CittaView`?**
  _High betweenness centrality (0.076) - this node is a cross-community bridge._
- **Why does `Punti di partenza nel codice (percorsi relativi alla radice; righe viste nella stesura, ricontrollale per nome prima di modificare)` connect `Punti di partenza nel codice (percorsi relativi alla radice; righe viste nella stesura, ricontrollale per nome prima di modificare)` to `CittaView.tsx`, `progetto-grafo.ts`, `landscape.ts`, `city-layout.ts`, `erroreAI`, `graphify.ts`, `percorso.ts`, `world-scene.ts`, `idee/route.ts`, `Punti di partenza nel codice (percorsi relativi alla radice; righe verificate al momento della stesura, ricontrollale prima di modificare)`, `Incarico: AIdeaCity — second brain semplice (file e wiki → grafo locale → città, contesto con milestone, senza Claude)`, `segnali.ts`, `mondo.ts`, `rianalisi.ts`, `CittaView`?**
  _High betweenness centrality (0.051) - this node is a cross-community bridge._
- **Are the 49 inferred relationships involving `Punti di partenza nel codice (percorsi relativi alla radice; righe viste nella stesura, ricontrollale per nome prima di modificare)` (e.g. with `mondoIniziale()` and `costruisci()`) actually correct?**
  _`Punti di partenza nel codice (percorsi relativi alla radice; righe viste nella stesura, ricontrollale per nome prima di modificare)` has 49 INFERRED edges - model-reasoned connections that need verification._
- **Are the 9 inferred relationships involving `CittaView()` (e.g. with `Decisioni (consigliate, DA CONFERMARE dall'utente prima del pacchetto interessato)` and `Punti di partenza nel codice (percorsi relativi alla radice; righe verificate al momento della stesura, ricontrollale prima di modificare)`) actually correct?**
  _`CittaView()` has 9 INFERRED edges - model-reasoned connections that need verification._
- **Are the 31 inferred relationships involving `Punti di partenza nel codice (percorsi relativi alla radice; righe verificate al momento della stesura, ricontrollale prima di modificare)` (e.g. with `frontmatter()` and `GET()`) actually correct?**
  _`Punti di partenza nel codice (percorsi relativi alla radice; righe verificate al momento della stesura, ricontrollale prima di modificare)` has 31 INFERRED edges - model-reasoned connections that need verification._
- **Are the 26 inferred relationships involving `File` (e.g. with `controllaAnnullato()` and `erroreAnnullamento()`) actually correct?**
  _`File` has 26 INFERRED edges - model-reasoned connections that need verification._