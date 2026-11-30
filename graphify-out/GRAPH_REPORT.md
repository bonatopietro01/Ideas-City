# Graph Report - IdeasCity  (2026-11-30)

## Corpus Check
- 167 files · ~211,581 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: .ico 2, .css 2, (none) 1)

## Summary
- 1932 nodes · 5066 edges · 113 communities (98 shown, 15 thin omitted)
- Extraction: 82% EXTRACTED · 18% INFERRED · 0% AMBIGUOUS · INFERRED: 905 edges (avg confidence: 0.94)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5074e787`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- P1 — Contratto "Contesto, Gantt e agente" (architect): READY
- segnali.ts
- prompt-progetto.ts
- install_agent_pack.py
- package.json
- CollegaProgetto.tsx
- landscape.ts
- gantt.ts
- city-layout.ts
- grafo-veloce.ts
- graphify.ts
- percorso.ts
- File
- validaOrigine
- compilerOptions
- normalizzaCitta
- creaScena
- progetto-grafo.ts
- grafo-citta.ts
- mondo.ts
- Incarico: AIdeaCity — solo progetti di codice con Graphify (pianificare l'app, livello, palazzi, idee, impalcature)
- progetto-client.ts
- layout.tsx
- Incarico: AIdeaCity — un solo mondo 3D con paesaggio ricco (montagne, laghi, fiumi, alberi)
- rianalisi.ts
- agent-configuration/SKILL.md
- documenti.ts
- writing-for-agents/SKILL.md
- Diagnostics Agent — diagnostica, log e smistamento degli errori
- progetto.ts
- 7. UI (P4)
- Tracciabilità dei requisiti e handoff
- Architect Agent — istruzioni generali
- Prompt Agent — istruzioni generali
- Reviewer Agent — istruzioni generali
- installation.md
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
- agente.ts
- city-scene.ts
- CittaView.tsx
- Contesto da grafi e indici
- Indice progetti — IdeasForTheFuture
- promptPiano
- Verifica runtime — full-stack-pack (fase project)
- Graphify Agent — costruzione e aggiornamento del grafo del codice
- AIdeaCity
- TaskState — Second brain semplice
- Grafo Obsidian per la collaborazione
- PannelloAgente.tsx
- analisi-locale.ts
- lib/contesto.ts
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
- zoneCitta
- PannelloContesto.tsx
- components/AggiungiIdea.tsx
- Checkpoint P0c — llmwiki (sola lettura)
- src_data_mia_citta
- lavoro.ts
- Review finale — Quartieri da una cartella (reviewer, 2026-11-26)
- MondoView.tsx
- Punti di partenza nel codice (percorsi relativi alla radice; righe viste nella stesura, ricontrollale per nome prima di modificare)
- P2a — backend (types, mondo, rianalisi, progetto)
- Incarico: AIdeaCity — quartieri da una cartella di progetto (Graphify → feature → palazzi, collegamenti, idee e milestone)
- 3. Riassunto deterministico del grafo (D8)
- devDependencies
- File
- eslint.config.mjs
- dependencies
- make-icons.mjs
- Checkpoint P5 — Scena (altezza D7, impalcature D6) — frontend, 2026-11-29
- Checkpoint P5c — Stili nuovi (R11, D8) — frontend, 2026-11-29
- Incarico: AIdeaCity — dal grafo al contesto, al Gantt, all'agente che implementa
- scripts
- Controlli
- File
- Checkpoint P2a — backend (2026-11-25)
- Checkpoint P5 — Impalcature (R14, contratto §10)
- TaskState — Contesto, Gantt e agente
- pr-focus-graphify.md
- Review P6 — Focus Graphify — reviewer, 2026-11-29

## God Nodes (most connected - your core abstractions)
1. `CittaView()` - 56 edges
2. `File` - 51 edges
3. `creaScena()` - 43 edges
4. `Citta` - 41 edges
5. `Punti di partenza nel codice (percorsi relativi alla radice; righe viste nella stesura, ricontrollale per nome prima di modificare)` - 41 edges
6. `validaOrigine()` - 39 edges
7. `creaCollegamenti()` - 38 edges
8. `ErroreProgetto` - 36 edges
9. `normalizzaCitta()` - 35 edges
10. `edificio()` - 33 edges

## Surprising Connections (you probably didn't know these)
- `Review, correzioni e controlli effettivi (2026-11-28; l'utente ha chiesto di "continuare e finire")` --references--> `costruisci()`  [INFERRED]
  agent-kit/reports/taskstate-second-brain.md → src/components/CollegaProgetto.tsx
- `Per P5b` --references--> `altezzaSemplice()`  [INFERRED]
  agent-kit/reports/checkpoint-fg-p5.md → src/components/altezza.ts
- `Modifiche` --references--> `pilaPiani()`  [INFERRED]
  agent-kit/reports/checkpoint-cg-p5.md → src/components/altezza.ts
- `11. Ownership (un owner per file; nessuna sovrapposizione)` --references--> `pilaPiani()`  [INFERRED]
  agent-kit/reports/contratto-p1-contesto-gantt.md → src/components/altezza.ts
- `Rischi` --references--> `collisioniRete()`  [INFERRED]
  agent-kit/reports/checkpoint-fg-r12-collegamenti.md → src/components/city-layout.ts

## Import Cycles
- 3-file cycle: `src/lib/server/grafo-citta.ts -> src/lib/server/grafo-veloce.ts -> src/lib/server/vista-grafo.ts -> src/lib/server/grafo-citta.ts`

## Communities (113 total, 15 thin omitted)

### Community 0 - "P1 — Contratto "Contesto, Gantt e agente" (architect): READY"
Cohesion: 0.06
Nodes (35): 11. Ownership (un owner per file; nessuna sovrapposizione), 12. Ordine di lavoro, 14. Decisioni prese qui (riesaminabili) e rischi, 1.2 Generazione del Gantt (C16.1, D3) — `src/lib/gantt.ts` (nuovo, puro, isomorfo) — owner P2, 1.3 Identità stabili delle voci, 1.4 Riconciliazione dopo un aggiornamento (C16.2, C16.4) — `gantt.ts`, 1.5 Coerenza voce ↔ palazzo ↔ impalcature (C16.4), 1. Tipi (P2, solo aggiunte in `src/lib/types.ts`; `Mondo.versione` resta 2) (+27 more)

### Community 1 - "segnali.ts"
Cohesion: 0.09
Nodes (29): MAX_EVIDENZE, ruoloFile, Bozza, FILE_CONFIG_DEPLOY, haMarcatoreTodo(), haNonImplementato(), HOST_CODICE, HOST_DEPLOY (+21 more)

### Community 2 - "prompt-progetto.ts"
Cohesion: 0.08
Nodes (39): P3 — Agenti Claude: DONE, solo codice, SegnaliProgetto, hash36(), idFeature(), ContestoAnalisi, dataLeggibile(), FeatureOut, LACUNA_DEPLOY (+31 more)

### Community 3 - "install_agent_pack.py"
Cohesion: 0.05
Nodes (54): argparse, apply_outputs(), codex_policy(), digest(), duplicates(), encoded(), extract_section(), file_bytes() (+46 more)

### Community 4 - "package.json"
Cohesion: 0.17
Nodes (11): name, private, version, eslint, eslint-config-next, react-dom, @types/node, @types/react (+3 more)

### Community 5 - "CollegaProgetto.tsx"
Cohesion: 0.12
Nodes (27): 9. Ownership dei file (un owner per file per pacchetto; i pacchetti dello stesso owner sono sequenziali), 8.1 Flussi, 8.3 Rimozioni esatte (P4, salvo quando indicato), 8. UI (P4), Home(), Modale, mondoIniziale(), ModoNuovaCitta (+19 more)

### Community 6 - "landscape.ts"
Cohesion: 0.06
Nodes (42): Checkpoint frontend — P2, P3, P4 (2026-11-21), Controlli svolti, Criteri (verificati solo nel codice), File, Rischi aperti, Scostamenti dal contratto, 1. `src/components/city-layout.ts` (nuovo; puro, senza three e senza DOM), 2. `src/components/landscape.ts` (nuovo) (+34 more)

### Community 7 - "gantt.ts"
Cohesion: 0.15
Nodes (30): 13. Controlli per pacchetto (autorizzati dal prompt; script di prova solo nello scratchpad), 2. Modifiche del Gantt (C16.2, C16.3) — funzioni pure in `gantt.ts`, owner P2, 9.3 Gantt (R16, D4) — `src/components/Gantt.tsx` (nuovo), sposta(), chiavePasso(), clamp(), contieniFiglie(), dipendentiDi() (+22 more)

### Community 8 - "city-layout.ts"
Cohesion: 0.05
Nodes (39): CAMPIONI_DEVIAZIONE, classePeso, dentro(), DIREZIONI, facciata(), FORMA_PER_STILE, IsolatoLayout, LARGHEZZA_CLASSE (+31 more)

### Community 9 - "grafo-veloce.ts"
Cohesion: 0.08
Nodes (43): Checkpoint R12 — Grafo veloce e collegamenti nel grafo (backend + frontend), Controlli, File, Rischi e cose da verificare, ref_node_crypto, CARTELLA_APP, calcolaLayout(), confronto() (+35 more)

### Community 10 - "graphify.ts"
Cohesion: 0.07
Nodes (39): Rischi, 2.4 Graphify — `src/lib/server/graphify.ts`, 5.1 Graphify (`graphify.ts`), ref_node_child_process, ref_node_fs, ref_node_os, ref_node_path, dynamic (+31 more)

### Community 11 - "percorso.ts"
Cohesion: 0.10
Nodes (19): Deviazioni, MESSAGGIO_SOLO_CODICE, CARTELLE_PESANTI, copertaDaIgnore(), ESCLUSE, esiste(), EsitoPreflight, formaAccettabile() (+11 more)

### Community 12 - "File"
Cohesion: 0.22
Nodes (25): File, dataBreve(), etichettaStato(), fine(), Gantt(), giorniTra(), MESI, ModuloVoce() (+17 more)

### Community 13 - "validaOrigine"
Cohesion: 0.08
Nodes (59): Controlli, 0. Fatti verificati nel sorgente (vincolano il contratto), 5.2 Validazione (`percorso.ts`), nextConfig, next, zod, dynamic, maxDuration (+51 more)

### Community 14 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 15 - "normalizzaCitta"
Cohesion: 0.16
Nodes (32): Requisiti e criteri di accettazione, Decisioni (consigliate, DA CONFERMARE dall'utente prima del pacchetto interessato), Pacchetti di lavoro (ordine e dipendenze), Punti di partenza nel codice (percorsi relativi alla radice; righe verificate al momento della stesura, ricontrollale prima di modificare), Requisiti e criteri di accettazione, 0. Fatti verificati nel sorgente (vincolano il contratto), Normalizzazione (`src/lib/mondo.ts`, P2), 1.1 Normalizzazione (P2a, `mondo.ts`) (+24 more)

### Community 16 - "creaScena"
Cohesion: 0.12
Nodes (32): Decisioni (consigliate, DA CONFERMARE dall'utente prima del pacchetto interessato), Pacchetti di lavoro (ordine e dipendenze), Punti di partenza nel codice (percorsi relativi alla radice; righe verificate al momento della stesura, ricontrollale prima di modificare), Fatto, 10. Impalcature (R14) — owner P5 (`src/components/altezza.ts`, chiamata in `city-scene.ts`), 4. `city-scene.ts` (P2), 6.3 `city-scene.ts`, 7.2 `city-scene.ts` (+24 more)

### Community 17 - "progetto-grafo.ts"
Cohesion: 0.07
Nodes (45): Checkpoint P2b — backend (2026-11-26), Esclusioni (§2.5), File, Firme usate da P3, Rischi da verificare, 2.1 Moduli condivisi, 2.2 Abilitazione solo in locale (D1) — `src/lib/server/locale.ts`, 2.3 Validazione del percorso — `src/lib/server/percorso.ts` (+37 more)

### Community 18 - "grafo-citta.ts"
Cohesion: 0.11
Nodes (43): Blocker, Bisogni verso P2, Blocker, Checkpoint P3 — Server (contesto, lavoro dell'agente, firma) — backend — 2026-11-30, Contratto della risposta (per P4), File, Rischi, Scelte interpretative (riesaminabili) (+35 more)

### Community 19 - "mondo.ts"
Cohesion: 0.09
Nodes (44): 1.1 Normalizzazione e migrazione (P2, `src/lib/mondo.ts`), CAMPI_LISTA_SEGNALI, CAMPI_NUM_SEGNALI, CAMPI_VOCE, clampN(), COLLOCAZIONI, CONTENUTI, datiContestoValidi() (+36 more)

### Community 20 - "Incarico: AIdeaCity — solo progetti di codice con Graphify (pianificare l'app, livello, palazzi, idee, impalcature)"
Cohesion: 0.18
Nodes (10): Aggiunta del 2026-11-29 — R12 Grafo veloce e collegamenti più belli, Autorizzazioni, Contesto (istruzioni stabili), Cosa resta, cosa va in pausa, cosa cambia, Decisioni, Incarico: AIdeaCity — solo progetti di codice con Graphify (pianificare l'app, livello, palazzi, idee, impalcature), Obiettivo, Pacchetti (+2 more)

### Community 21 - "progetto-client.ts"
Cohesion: 0.17
Nodes (22): Creati, Arco, curva(), GrafoPalazzi(), idSvg(), nomeDi(), annullata(), apriVistaGrafo() (+14 more)

### Community 22 - "layout.tsx"
Cohesion: 0.40
Nodes (3): src_app_globals, metadata, src_app_mondo

### Community 23 - "Incarico: AIdeaCity — un solo mondo 3D con paesaggio ricco (montagne, laghi, fiumi, alberi)"
Cohesion: 0.22
Nodes (8): Checkpoint finale (per ogni owner, poi integrato dalla chat principale), Comportamento per input incompleto, Contesto (istruzioni stabili), Fuori scope, Incarico: AIdeaCity — un solo mondo 3D con paesaggio ricco (montagne, laghi, fiumi, alberi), Obiettivo, Richiesta dell'utente (parole sue, riassunte), Vincoli

### Community 26 - "rianalisi.ts"
Cohesion: 0.14
Nodes (23): Correzioni applicate (2026-11-27, una passata), MAX_RIFIUTATE, normTestoTappa(), ricalcola(), unisciLacune(), slug(), abbina(), applicaRianalisi() (+15 more)

### Community 27 - "agent-configuration/SKILL.md"
Cohesion: 0.32
Nodes (3): Folder structure, Investigate first, Safe refactor

### Community 28 - "documenti.ts"
Cohesion: 0.10
Nodes (29): livelloDaConteggio(), analizzaNota(), cartellaPrimoLivello(), confronto(), dataLeggibile(), ESTENSIONI_DOCUMENTO, GrafoDocumenti, idQuartiere() (+21 more)

### Community 29 - "writing-for-agents/SKILL.md"
Cohesion: 0.11
Nodes (15): Files, Implementation vs Review, Reference, Steps, Context pointers, Information hierarchy, Leading words, Package and identity (+7 more)

### Community 30 - "Diagnostics Agent — diagnostica, log e smistamento degli errori"
Cohesion: 0.12
Nodes (16): Configurazione da zero o aggiornamento, Contesto a ogni attivazione, Diagnostics Agent — diagnostica, log e smistamento degli errori, Identità e attivazione, INSTRUMENT, Log, dati sensibili e sistemi in uso, MAP, Modalità (+8 more)

### Community 31 - "progetto.ts"
Cohesion: 0.09
Nodes (32): File toccati (soltanto questi), 2.7 Route (tutte con `runtime = "nodejs"` e `dynamic = "force-dynamic"`), BINARI_ESCLUSI, CARTELLE_ESCLUSE, CODICE, CommunityRiassunto, ESCLUSIONI, ESTENSIONI_CODICE (+24 more)

### Community 32 - "7. UI (P4)"
Cohesion: 0.12
Nodes (18): Errori di tipo noti finché P4 non applica D10, Checkpoint P4 — frontend (2026-11-26), Deviazioni, Modificati, Richiesta facoltativa, Rimozioni D10, Rischi, 1. Tipi (D14) — `src/lib/types.ts` (solo aggiunte, `versione: 2`) (+10 more)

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

### Community 38 - "piano.ts"
Cohesion: 0.15
Nodes (25): Blocker, File, CollocazioneIdea, clamp(), contestoValido(), deployDi(), fileOk(), ideaNelContesto() (+17 more)

### Community 39 - "creaCollegamenti"
Cohesion: 0.10
Nodes (42): Checkpoint R12 / C12.5 — Collegamenti più belli nella città — frontend, 2026-11-29, Cosa cambia (tratti `rete`), Prove, Rischi, Checkpoint P3 (ai-engineer) e P5 (frontend) — 2026-11-25, P5 — Collegamenti tematici: DONE, solo codice, 6.2 `src/components/collegamenti-scene.ts` (nuovo, three), CittaCollegamenti (+34 more)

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
Cohesion: 0.18
Nodes (17): P3 — ai-engineer (logica pura), 9. Ownership, ordine, minacce, InfoContesto, CHIAVI, contieneSequenza(), MODELLI_NOTI, monumentoDi(), monumentoPer() (+9 more)

### Community 44 - "PropostaView.tsx"
Cohesion: 0.13
Nodes (26): Base comune (vale per i sei stili), 8. Stili nuovi (D8, R11) — owner P5c, uno alla volta, con uno screenshot per stile, FormaCollegamento, aurora(), decoriAmplificati(), Settore, CAMPI, DEPLOY (+18 more)

### Community 45 - "Benchmark di pipeline e trasferimento dei risultati"
Cohesion: 0.20
Nodes (10): Benchmark di pipeline e trasferimento dei risultati, Confronto e contributo dei passaggi, Controlli e tracing, Dataset e rubriche, File e contratto di trasferimento, Metriche, Preparazione e condizioni del confronto, Riferimenti metodologici (+2 more)

### Community 46 - "P1 — Contratto "Focus Graphify (solo codice)" (architect): READY"
Cohesion: 0.10
Nodes (14): 0. Fatti verificati nel sorgente (2026-11-29), 10. Ordine di lavoro, 12. Rischi e decisioni minori prese qui (riesaminabili), 1. Flag delle funzioni (D1, R1) — `src/lib/funzioni.ts` (nuovo, isomorfo) — owner P2, 2. Città in pausa (D2, C1.4) — owner P4, helper P2, 3. Tipi (P2 in `src/lib/types.ts`, solo aggiunte; `Mondo.versione` resta 2), 6. Altezza dal grafo (D7, R8) — formula in `piano.ts` (P3), disegno in P5, Copertura R (sintesi; il dettaglio di stato resta nel TaskState) (+6 more)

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
Nodes (22): NOMI_STATO, STATO_PASSO, FRASE_PAUSA, CampoVoce, Citta, CodiceErroreContesto, CodiceErroreLavoro, ContestoLetto (+14 more)

### Community 54 - "agente.ts"
Cohesion: 0.16
Nodes (24): Invocation policy by host, agenteMd(), agentsMd(), fileAgente, GRAMMATICA_PROGRESSO, nomeProgetto(), progressoIniziale(), skill() (+16 more)

### Community 55 - "city-scene.ts"
Cohesion: 0.08
Nodes (27): three, BASE_PIANI, COLORE_IMPALCATURA, COLORE_IMPALCATURA_ROSSA, COLORI_IMP_BASE, COLORI_IMP_STILE, ColoriImp, coloriImpalcatura() (+19 more)

### Community 56 - "CittaView.tsx"
Cohesion: 0.10
Nodes (31): Cosa resta, cosa cambia, Cosa resta, cosa si rimuove, cosa cambia, Rischi / note per P5 e P6, 9.1 Percorso (C15.1) — `src/components/Percorso.tsx` (nuovo), 6. Integrazione UI (P4), react, CittaView(), data() (+23 more)

### Community 57 - "Contesto da grafi e indici"
Cohesion: 0.29
Nodes (7): Contesto da grafi e indici, Input e prerequisiti, Limiti e applicazione ai ruoli, Output nel TaskState, Procedura, Scopo, Tipi di risorsa

### Community 58 - "Indice progetti — IdeasForTheFuture"
Cohesion: 0.29
Nodes (6): App principale, 🏙️ Città delle Idee (vista 3D), Come aggiungere idee, Indice progetti — IdeasForTheFuture, Progetti indipendenti, Registro modifiche

### Community 59 - "promptPiano"
Cohesion: 0.22
Nodes (17): Contesto (istruzioni stabili), Checkpoint P3 — Piano e idee (ai-engineer) — 2026-11-29, Controlli, Rischi, Sintesi, 5. Differenze contesto ↔ grafo (C15.5) e prompt — `contesto.ts`, owner P2, 9.2 `PannelloContesto.tsx` (esteso), 11. Controlli per pacchetto (solo quelli autorizzati dal prompt) (+9 more)

### Community 60 - "Verifica runtime — full-stack-pack (fase project)"
Cohesion: 0.33
Nodes (5): Aggiornamento 2026-11-21, Esito dei comandi, Prossimo passo per completare la verifica in Claude Code, Tabella di consegna, Verifica runtime — full-stack-pack (fase project)

### Community 61 - "Graphify Agent — costruzione e aggiornamento del grafo del codice"
Cohesion: 0.33
Nodes (6): Graphify Agent — costruzione e aggiornamento del grafo del codice, Identità e scopo, Output e handoff, Permessi e confini, Procedura, Skills e dipendenze per il task

### Community 62 - "AIdeaCity"
Cohesion: 0.22
Nodes (8): AIdeaCity, Avvio, Come si legge la città, Contesto con milestone, In pausa, Roadmap, Stili, Struttura

### Community 63 - "TaskState — Second brain semplice"
Cohesion: 0.29
Nodes (6): Autorizzazioni, Decisioni (P0 — DONE), Note dopo le verifiche (2026-11-28), Pacchetti, Review, correzioni e controlli effettivi (2026-11-28; l'utente ha chiesto di "continuare e finire"), TaskState — Second brain semplice

### Community 64 - "Grafo Obsidian per la collaborazione"
Cohesion: 0.40
Nodes (4): Analisi mirata, Attivazione e accesso, Grafo Obsidian per la collaborazione, Output per AgentOptimizer ed Evaluation

### Community 65 - "PannelloAgente.tsx"
Cohesion: 0.15
Nodes (20): Blocker, Checkpoint P4 — UI (percorso, contesto, Gantt, agente) — frontend — 2026-11-30, Controlli, File, Rischi, Scelte interpretative (riesaminabili), PannelloAgente(), copiaProssima() (+12 more)

### Community 66 - "analisi-locale.ts"
Cohesion: 0.20
Nodes (21): 4. Livello (D3, D4, C3.1–C3.4) — `src/lib/livello.ts` (nuovo, isomorfo, puro) — owner P2, 3.3 Palazzi dai documenti (D3), 4. Analisi deterministica di progetto (D10) — `src/lib/server/analisi-locale.ts` (P2b), 8.2 Stima locale delle idee (P3, `src/lib/idee-locali.ts`, nuovo, isomorfo), analisiDeterministica(), cartellaSecondoLivello(), ChiaveQuartiere, confronto() (+13 more)

### Community 67 - "lib/contesto.ts"
Cohesion: 0.10
Nodes (23): AVVISI, avvisiSezioni(), BUDGET_PROMPT_CONTESTO, ChiaveSezione, contestoAssente(), err(), escRe(), leggiRigaMilestone() (+15 more)

### Community 78 - "monumenti-scene.ts"
Cohesion: 0.12
Nodes (17): Checkpoint finale (per ogni owner), Comportamento per input incompleto, Contesto (istruzioni stabili), Decisioni, Fuori ambito, Incarico: AIdeaCity — second brain semplice (file e wiki → grafo locale → città, contesto con milestone, senza Claude), Obiettivo, Richiesta dell'utente (parafrasi fedele) (+9 more)

### Community 79 - "Frontend Agent — istruzioni generali"
Cohesion: 0.18
Nodes (11): Configurazione da zero o aggiornamento, Criteri concreti per i form, Frontend Agent — istruzioni generali, Grafi e indici del progetto, Handoff, Identità e attivazione, Input e tracciabilità, Procedura: READ → EDIT → VALIDATE (+3 more)

### Community 80 - "TaskState — Focus Graphify (solo codice)"
Cohesion: 0.29
Nodes (6): Correzioni della chat principale dopo P6 (2026-11-29), Decisioni (P0 — DONE), Note, P6 — Review e prova nel browser (2026-11-29), R12 — prova nel browser (2026-11-29, chat principale), TaskState — Focus Graphify (solo codice)

### Community 81 - "Checkpoint P0b (Second brain semplice): verifica di Graphify (graphify-agent, 2026-11-28)"
Cohesion: 0.22
Nodes (8): 1. Sintassi (dall'help reale), 2. `graphify update .`, 3. `graphify export html`, 4. `graphify export obsidian --dir graphify-out/obsidian`, 5. `export html --graph` con un `graph.json` esterno, 6. Esecuzione con `spawn` senza shell su Windows, Checkpoint P0b (Second brain semplice): verifica di Graphify (graphify-agent, 2026-11-28), Verifiche e limiti

### Community 82 - "P1 — Contratto "Second brain semplice" (architect): READY"
Cohesion: 0.11
Nodes (18): 1.2 Rianalisi (`src/lib/rianalisi.ts`, P2a), 1. Tipi e migrazione (`src/lib/types.ts`, `src/lib/mondo.ts`; solo aggiunte, `versione: 2`), 2.1 Nome e posizione (D1), 2.2 Grammatica esatta, 2.3 Firme (P3), 2.4 Prompt copiabile (P3, deterministico), 2. `CONTESTO.md` (P3, `src/lib/contesto.ts`, isomorfo, senza import di Node), 3.1 Dove scrivere (+10 more)

### Community 83 - "zoneCitta"
Cohesion: 0.10
Nodes (36): Requisiti e criteri di accettazione, Pacchetti di lavoro (ordine e dipendenze), Requisiti e criteri di accettazione, Blocker, Checkpoint P5b — Layout (collegamenti R9, spiaggia C9.2) — frontend, 2026-11-29, Controlli, Fatto, Rischi (+28 more)

### Community 84 - "PannelloContesto.tsx"
Cohesion: 0.33
Nodes (11): ETICHETTA, PannelloContesto(), copia(), statoContesto(), cartellaDi(), copiaTesto(), differenzeContesto, differenzeVuote() (+3 more)

### Community 85 - "components/AggiungiIdea.tsx"
Cohesion: 0.23
Nodes (15): AggiungiIdea(), stimaDi(), Collocazione, NOMI_COLLOCAZIONE, Stima, prossimoIdMilestone(), rigaMilestone(), baseLeggibile() (+7 more)

### Community 86 - "Checkpoint P0c — llmwiki (sola lettura)"
Cohesion: 0.33
Nodes (5): Checkpoint P0c — llmwiki (sola lettura), Graphify, Raccomandazione D2, Verifica locale, Web (una ricerca, pagine non aperte: licenza e ultima attività NON VERIFICATE)

### Community 88 - "lavoro.ts"
Cohesion: 0.15
Nodes (22): AVVISI, ChiaveProgresso, err(), leggiPianoGantt(), leggiProgresso(), lunghezzaUtf8(), MAX_BYTES_PIANO_GANTT, MAX_BYTES_PROGRESSO (+14 more)

### Community 89 - "Review finale — Quartieri da una cartella (reviewer, 2026-11-26)"
Cohesion: 0.50
Nodes (3): Requisiti (statico), Review finale — Quartieri da una cartella (reviewer, 2026-11-26), Rilievi

### Community 90 - "MondoView.tsx"
Cohesion: 0.22
Nodes (15): Fatti verificati nel sorgente, MondoView(), Riepilogo(), Riga, BadgeAmbito(), Modale(), cittaInPausa(), tipoAttivo() (+7 more)

### Community 91 - "Punti di partenza nel codice (percorsi relativi alla radice; righe viste nella stesura, ricontrollale per nome prima di modificare)"
Cohesion: 0.20
Nodes (10): Punti di partenza nel codice (percorsi relativi alla radice; righe viste nella stesura, ricontrollale per nome prima di modificare), 4.1 Schema dell'analisi, 4.2 Post-elaborazione deterministica (`postAnalisi(out, ctx): Proposta`), 4.3 Fase idee, 4. Agenti Claude (P3) — `src/lib/server/prompt-progetto.ts` + route §2.7, aiDisponibile(), IdeaProposta, OrigineCartella (+2 more)

### Community 92 - "P2a — backend (types, mondo, rianalisi, progetto)"
Cohesion: 0.20
Nodes (9): Checkpoint Second brain — P2a, P2b, P3, P5 (2026-11-28), P2a — backend (types, mondo, rianalisi, progetto), RichiestaAggiorna, RichiestaOrigine, RichiestaOrigineTipo, ContenutoOrigine, ErroreContesto, MilestoneLetta (+1 more)

### Community 93 - "Incarico: AIdeaCity — quartieri da una cartella di progetto (Graphify → feature → palazzi, collegamenti, idee e milestone)"
Cohesion: 0.22
Nodes (8): Checkpoint finale (per ogni owner, poi integrato dalla chat principale), Comportamento per input incompleto, Contesto (istruzioni stabili), Fuori scope, Incarico: AIdeaCity — quartieri da una cartella di progetto (Graphify → feature → palazzi, collegamenti, idee e milestone), Obiettivo, Richiesta dell'utente (parafrasi fedele), Vincoli

### Community 94 - "3. Riassunto deterministico del grafo (D8)"
Cohesion: 0.33
Nodes (6): 3.1 Normalizzazione, 3.2 Aggregazione per file, 3.3 File e community, 3.4 Budget e serializzazione, 3.5 Segnali D7 (`SegnaliProgetto`), 3. Riassunto deterministico del grafo (D8)

### Community 95 - "devDependencies"
Cohesion: 0.20
Nodes (10): devDependencies, eslint, eslint-config-next, @eslint/eslintrc, sharp, @types/node, @types/react, @types/react-dom (+2 more)

### Community 96 - "File"
Cohesion: 0.29
Nodes (6): Blocker, Checkpoint P4 — UI (frontend) · Focus Graphify: DONE (statico; browser da fare in P6), Controlli, File, PannelloPiano(), testoPasso()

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

### Community 102 - "Incarico: AIdeaCity — dal grafo al contesto, al Gantt, all'agente che implementa"
Cohesion: 0.22
Nodes (8): Autorizzazioni, Cosa dice la ricerca (2026-11-30, da usare come principi), Decisioni, Incarico: AIdeaCity — dal grafo al contesto, al Gantt, all'agente che implementa, Obiettivo, Pacchetti, Requisiti e criteri di accettazione, Richiesta dell'utente (parafrasi fedele)

### Community 103 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, start

### Community 104 - "Controlli"
Cohesion: 0.33
Nodes (8): Checkpoint P2 — Logica (contesto, Gantt, agente) — ai-engineer — 2026-11-30, Controlli, Note per P3 e P4, Rischi, Scelte interpretative (riesaminabili), dopoAggiornamento(), applicaStatoAgente(), passiCitta()

### Community 105 - "File"
Cohesion: 0.23
Nodes (11): Blocker, Checkpoint P2 — Server (backend) · Focus Graphify: DONE (controlli runtime da fare in P6), Controlli, File, clamp(), livelloCitta(), livelloDaContesto(), livelloDaSegnali() (+3 more)

### Community 107 - "Checkpoint P2a — backend (2026-11-25)"
Cohesion: 0.29
Nodes (6): Checkpoint P2a — backend (2026-11-25), Convenzioni per P4, Deviazioni prudenti, Rischi, normTappa(), Differenza

### Community 108 - "Checkpoint P5 — Impalcature (R14, contratto §10)"
Cohesion: 0.40
Nodes (4): Checkpoint P5 — Impalcature (R14, contratto §10), Controlli, Dispose, Modifiche

### Community 109 - "TaskState — Contesto, Gantt e agente"
Cohesion: 0.40
Nodes (4): Copertura R (owner e sezione del contratto), Decisioni (P0), Pacchetti, TaskState — Contesto, Gantt e agente

### Community 110 - "pr-focus-graphify.md"
Cohesion: 0.50
Nodes (3): Cosa cambia, Non verificato, Verifiche

### Community 111 - "Review P6 — Focus Graphify — reviewer, 2026-11-29"
Cohesion: 0.50
Nodes (3): Limiti (non verificati, a carico di P6 runtime), Review P6 — Focus Graphify — reviewer, 2026-11-29, Verdetto

## Knowledge Gaps
- **656 isolated node(s):** `__filename`, `__dirname`, `compat`, `eslintConfig`, `nextConfig` (+651 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 766 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `skills()` connect `agente.ts` to `P1 — Contratto "Contesto, Gantt e agente" (architect): READY`, `installation.md`?**
  _High betweenness centrality (0.213) - this node is a cross-community bridge._
- **Why does `Adattamento Cursor` connect `installation.md` to `agente.ts`?**
  _High betweenness centrality (0.204) - this node is a cross-community bridge._
- **Why does `frontmatter()` connect `install_agent_pack.py` to `7. UI (P4)`, `normalizzaCitta`?**
  _High betweenness centrality (0.092) - this node is a cross-community bridge._
- **Are the 13 inferred relationships involving `CittaView()` (e.g. with `Decisioni (consigliate, DA CONFERMARE dall'utente prima del pacchetto interessato)` and `Punti di partenza nel codice (percorsi relativi alla radice; righe verificate al momento della stesura, ricontrollale prima di modificare)`) actually correct?**
  _`CittaView()` has 13 INFERRED edges - model-reasoned connections that need verification._
- **Are the 50 inferred relationships involving `File` (e.g. with `nomeAgente()` and `differenzeVuote()`) actually correct?**
  _`File` has 50 INFERRED edges - model-reasoned connections that need verification._
- **Are the 10 inferred relationships involving `creaScena()` (e.g. with `Decisioni (consigliate, DA CONFERMARE dall'utente prima del pacchetto interessato)` and `Pacchetti di lavoro (ordine e dipendenze)`) actually correct?**
  _`creaScena()` has 10 INFERRED edges - model-reasoned connections that need verification._
- **Are the 10 inferred relationships involving `Citta` (e.g. with `Decisioni (consigliate, DA CONFERMARE dall'utente prima del pacchetto interessato)` and `Punti di partenza nel codice (percorsi relativi alla radice; righe verificate al momento della stesura, ricontrollale prima di modificare)`) actually correct?**
  _`Citta` has 10 INFERRED edges - model-reasoned connections that need verification._