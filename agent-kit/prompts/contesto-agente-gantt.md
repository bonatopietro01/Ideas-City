# Incarico: AIdeaCity — dal grafo al contesto, al Gantt, all'agente che implementa

<!-- Prompt preparato il 2026-11-30 dalla richiesta dell'utente. Il 2026-11-30 l'utente ha chiesto "implementa tutto il piano": D1–D7 confermate nell'opzione consigliata. Prosegue `focus-graphify-codice.md` (R1–R12, già implementati sul branch focus-graphify). -->

## Contesto (istruzioni stabili)
Lavori sull'app AIdeaCity nella cartella corrente (Next.js 15, React 19, TypeScript, three.js, zod). La pipeline è questa:
1. cartella di codice;
2. Graphify;
3. palazzi;
4. livello stimato;
5. piano;
6. città 3D.

È tutta deterministica e locale, senza chiamate a Claude. Il lavoro precedente è sul branch `focus-graphify`.

Prima di iniziare leggi:
- `CLAUDE.md` e `agent-kit/WORKFLOW.md`;
- `agent-kit/prompts/focus-graphify-codice.md`;
- `agent-kit/reports/contratto-p1-focus-graphify.md`;
- `agent-kit/reports/taskstate-focus-graphify.md`.

File chiave: `src/lib/piano.ts`, `src/lib/livello.ts`, `src/lib/contesto.ts` (grammatica di `CONTESTO.md`, `promptContesto`, `promptPiano`), `src/lib/idee-locali.ts`, `src/components/altezza.ts`, `src/components/city-scene.ts`, `src/components/CittaView.tsx`, `src/components/PianoCitta.tsx`, `src/components/PannelloContesto.tsx`.

La chat principale coordina i ruoli installati e tiene un solo TaskState, `agent-kit/reports/taskstate-contesto-gantt.md`. Ogni owner:
- legge solo i file della propria consegna;
- non fa revert;
- riporta solo i controlli svolti davvero.

## Richiesta dell'utente (parafrasi fedele)
"Il grafo completo si vede male: toglilo per ora. Il cuore deve essere capire e costruire la città con Graphify, e poi suggerire come costruire il contesto e tenerlo aggiornato. Prima di tutto il contesto va creato, e fatto bene: se il progetto non ce l'ha, l'app ti dà il prompt per crearlo. Poi l'app ti dà un agente che tiene il contesto sempre aggiornato, e quell'agente si scarica come file `.md` per ogni progetto. Ci concentriamo solo sulla creazione del contesto e del grafo.

Nei palazzi ci sono piani con le luci e piani senza, ma i piani non implementati devono avere le impalcature: si deve vedere meglio cosa è implementato e cosa no.

Una volta analizzato il grafo e capito a che punto sono le varie feature, l'app deve creare un Gantt chart modificabile in tutto, sia nei tempi sia nelle cose da fare. I palazzi diventano le voci del Gantt da implementare. In base al Gantt si crea il contesto. Il Gantt si usa con un copia-incolla: genera istruzioni di implementazione fatte bene, da dare all'agente, che crea le milestone e la successione degli sviluppi.

L'agente si scarica, ha delle skill per controllare il lavoro e sa cosa fare in successione, perché il Gantt è impostato così. Le istruzioni si copiano con un tasto e si danno all'agente, dentro un harness che creo nel progetto, per implementare."

## Cosa dice la ricerca (2026-11-30, da usare come principi)
- **File di contesto brevi, una sola fonte di verità.** Solo ciò che l'agente non può scoprire da solo dal codice: decisioni, convenzioni non standard, vincoli. Meglio restare sotto le 200 righe; si toglie ciò che l'agente fa già da solo. Fonti: [freeCodeCamp](https://freecodecamp.org/news/how-to-manage-context-files-in-your-codebase-and-get-better-agent-output), [Phil Schmid](https://www.philschmid.de/writing-good-agents?from=bd_signal), [studio ETH](https://arxiv.org/html/2602.11988).
- **Separare lo stabile dal variabile.**
  - Il contesto stabile (scopo, architettura, decisioni) cambia di rado.
  - Lo stato di lavoro (milestone attiva, prossimo passo) si aggiorna ai checkpoint: fine di una milestone, decisione presa, cambio di direzione. Non a ogni modifica.
  - La storia la tiene git: il file di stato guarda avanti e non racconta le diff.

  Fonti: [Cline memory bank](https://docs.cline.bot/features), [MindStudio](https://www.mindstudio.ai/blog/long-running-ai-agent-context-management), [Gist memory bank](https://gist.github.com/dhpwd/e2fe8d507c1778da19f24c9455dc46f1).
- **Harness per agenti di lunga durata (Anthropic).**
  - Una lista di feature strutturata (JSON, meno soggetta a modifiche casuali del Markdown) e un file di progresso.
  - Ogni sessione legge il progresso e `git log`, sceglie **una** feature non completata, la implementa, la verifica end-to-end, fa il commit, aggiorna il progresso e si ferma.

  Fonte: [Anthropic, Effective harnesses for long-running agents](https://anthropic.com/engineering/effective-harnesses-for-long-running-agents). Alcuni dettagli (formato JSON, nome del file di progresso) vengono da riassunti di terzi: vanno verificati sull'articolo prima di citarli come fatto.
- **Formato del file per l'agente:** `AGENTS.md` è letto dalla maggior parte degli strumenti. `CLAUDE.md` può importarlo invece di duplicarlo ([DEV](https://dev.to/pederaa/agentsmd-vs-claudemd-which-context-file-should-your-coding-agents-use-in-2026-2ngb)).

## Obiettivo
Per ogni città-progetto l'app guida l'utente in quattro passi visibili:
1. **Grafo:** Graphify, palazzi, livello e stato.
2. **Contesto:** se manca, prompt per crearlo; se c'è, lo legge e lo valida.
3. **Gantt:** i palazzi da implementare diventano voci con durata, dipendenze e ordine, tutte modificabili.
4. **Agente:** si scaricano i file per l'agente (definizione, skill di controllo, piano di lavoro dal Gantt), e per ogni voce del Gantt si copiano istruzioni di implementazione pronte.

L'app non scrive nella cartella dell'utente, salvo `graphify-out/`: i file si scaricano o si copiano. Nessuna chiamata a Claude.

## Requisiti e criteri di accettazione
R13 — Grafo completo in pausa (FATTO dalla chat principale il 2026-11-30)
- C13.1 "Vedi grafo" mostra solo la vista per palazzi. Il pulsante "Grafo completo" e l'iframe vis-network sono tolti da `VistaGrafo.tsx`. Il codice server (`grafo-veloce.ts`, route `grafo/html`) resta per riattivarlo più avanti.

R14 — Impalcature sui piani non implementati
- C14.1 Ogni piano previsto e non fatto (da `piani.fatti` a `piani.previsti`) ha un'impalcatura ben visibile: tubi, tavole e reti. Non bastano piani spenti. I piani fatti sono pieni e illuminati.
- C14.2 Il confine tra fatto e da fare si vede a colpo d'occhio, anche da lontano e su mobile: ad esempio un solaio di cantiere in evidenza sull'ultimo piano fatto.
- C14.3 Le impalcature "da chiarire" restano rosse, quelle del lavoro aperto restano color legno. In ogni stile c'è la variante coerente (legno, ghiaccio, bambù…) senza perdere la leggibilità.
- C14.4 La legenda in `CittaView.tsx` si aggiorna: piano illuminato = implementato, piano con impalcatura = da implementare, impalcatura rossa = da chiarire.
- C14.5 Il budget mobile resta rispettato: impalcature in instancing o geometrie unite, una per palazzo.

R15 — Creazione del contesto, fatta bene
- C15.1 Dopo il grafo, la città mostra un percorso a passi: **1 Grafo → 2 Contesto → 3 Gantt → 4 Agente**, con lo stato di ciascun passo. Finché il contesto non è valido, il passo 2 è quello in evidenza.
- C15.2 Se `CONTESTO.md` manca, l'app dà un prompt copiabile per crearlo. Il prompt:
  - è costruito dal grafo: palazzi, file principali, livelli, passi aperti;
  - chiede all'assistente solo ciò che il codice non dice: scopo, utenti, vincoli, decisioni, definizione di MVP, convenzioni non standard;
  - impone un file breve, sotto le 200 righe (D2);
  - impone la grammatica letta dal parser di `contesto.ts`.
- C15.3 Il contesto separa lo **stabile** (scopo, architettura, decisioni, convenzioni) dallo **stato** (milestone, milestone attiva, prossimo passo). La struttura dei file è decisa in D1.
- C15.4 Il parser valida il file e mostra gli errori con il numero di riga (comportamento attuale), e in più segnala le sezioni troppo lunghe o che ripetono informazioni ricavabili dal codice (ad esempio l'elenco delle dipendenze di `package.json`).
- C15.5 Quando il grafo cambia (Aggiorna dalla cartella), l'app segnala le parti del contesto da rivedere: palazzi nuovi senza milestone, milestone su palazzi spariti, livelli cambiati. Dà anche un prompt "aggiorna il contesto" con solo le differenze.

R16 — Gantt modificabile
- C16.1 Dal piano (`pianoCitta`) l'app genera un Gantt iniziale:
  - una voce per palazzo da implementare (livello effettivo sotto 4, oppure con passi aperti);
  - sotto-voci per i passi aperti;
  - dipendenze ricavate dai collegamenti del grafo;
  - ordine preso dall'ordine di lavoro;
  - durata stimata in modo deterministico (D3);
  - la voce "adesso" in evidenza.
- C16.2 Tutto si modifica: aggiungere, togliere, rinominare, cambiare inizio, durata e dipendenze, ordine, stato e note. Si modifica sia trascinando le barre sia da un modulo, con tastiera e tocco. Le modifiche sono salvate nella città (localStorage, versione dei dati migrata) e sopravvivono agli aggiornamenti dal grafo: le voci nuove si aggiungono come proposte, quelle sparite si segnalano e non si cancellano.
- C16.3 Le dipendenze non possono formare cicli: se l'utente ne crea uno, la modifica viene rifiutata e l'app spiega perché. Spostando una voce, l'app propone di spostare anche quelle che dipendono da lei.
- C16.4 Le voci del Gantt e i palazzi sono collegati: un clic su una voce seleziona il palazzo nella città, e la scheda del palazzo mostra la sua voce. Lo stato della voce resta coerente con le impalcature: una voce completata è un palazzo senza impalcature una volta che il codice lo conferma.
- C16.5 Nessuna libreria nuova: il Gantt è in SVG/HTML nel componente React (D4).
- C16.6 Export: il Gantt si scarica come `piano-gantt.json` (sorgente strutturata per l'agente) e come tabella Markdown leggibile.

R17 — Istruzioni di implementazione da copiare
- C17.1 Ogni voce del Gantt ha un pulsante "Copia istruzioni" che produce un testo pronto per l'agente. Contiene:
  - obiettivo della voce;
  - criteri di completamento verificabili;
  - file da cui partire (dal grafo);
  - dipendenze già completate da rispettare;
  - cosa non toccare;
  - controlli da eseguire (tipi, lint, test, prova end-to-end se c'è un'interfaccia);
  - come aggiornare lo stato alla fine (D1);
  - una regola esplicita: "una voce per sessione, poi fermati".
- C17.2 C'è anche "Copia istruzioni per la prossima voce": prende la prima voce non completata con le dipendenze soddisfatte.
- C17.3 Il testo è deterministico, non contiene percorsi assoluti e resta sotto una lunghezza massima (D5).

R18 — Agente scaricabile per progetto
- C18.1 Un pulsante "Scarica agente" produce un file `.zip` (D6) da estrarre nella radice del progetto. I file proposti sono in D1:
  - **contesto stabile:** `AGENTS.md`, o un `CLAUDE.md` che lo importa;
  - **definizione dell'agente:** `.claude/agents/<nome>.md`. Ruolo: legge il contesto e il piano, sceglie una voce, la implementa, la verifica, aggiorna lo stato e si ferma;
  - **skill di controllo:** `.claude/skills/<nome>/SKILL.md`:
    - *verifica-voce*: controlla i criteri di completamento della voce;
    - *aggiorna-contesto*: aggiorna lo stato ai checkpoint e propone le modifiche al contesto stabile solo se è cambiata una decisione;
    - *prossima-voce*: legge `piano-gantt.json` e sceglie la voce successiva;
  - **piano:** `piano-gantt.json`, con le voci e lo stato in un formato strutturato che l'agente aggiorna solo nel campo stato;
  - **stato di lavoro:** `PROGRESSO.md`, breve e orientato al prossimo passo; la storia resta in git.
- C18.2 I file seguono la grammatica e i nomi già letti dall'app, così "Aggiorna dalla cartella" rilegge lo stato scritto dall'agente e aggiorna città, Gantt e impalcature. Il cerchio si chiude.
- C18.3 Il contenuto è deterministico, generato dal grafo, dal contesto e dal Gantt, senza percorsi assoluti né segreti. Il formato delle skill e degli agenti va verificato in P0 su un harness Claude Code reale (frontmatter `name` e `description`); `AGENTS.md` resta leggibile dagli altri strumenti.
- C18.4 L'app spiega in tre righe dove estrarre i file e come usarli: "apri l'harness nel progetto, incolla le istruzioni della prossima voce".

R19 — Nessuna regressione
- C19.1 Restano validi R1–R12, salvo R13, la sicurezza delle route, nessuna chiamata a Claude, nessuna dipendenza nuova salvo D6.
- C19.2 `npx tsc --noEmit` e `npm run lint` senza errori. Prova nel browser: IdeasCity, poi passo 2 con il prompt, poi Gantt modificato, poi istruzioni copiate, poi agente scaricato e aperto.

## Decisioni
- **D1 File di contesto e di stato — CONFERMATA (2026-11-30).** Consiglio:
  - `CONTESTO.md` resta il file che l'app legge, per compatibilità, ma diventa solo **contesto stabile** più l'elenco delle milestone;
  - lo stato di lavoro va in `PROGRESSO.md` (milestone attiva, prossimo passo, ultimo checkpoint);
  - il piano va in `piano-gantt.json`;
  - per l'agente si genera un `AGENTS.md` breve che rimanda a questi tre file;
  - `CLAUDE.md` contiene solo `@AGENTS.md`.

  Alternativa: un solo file `AGENTS.md` con tutto, più semplice ma meno robusto.
- **D2 Limite di lunghezza del contesto — CONFERMATA (2026-11-30).** Consiglio: avviso sopra le 200 righe, blocco sopra le 400.
- **D3 Durata stimata delle voci del Gantt — CONFERMATA (2026-11-30).** Consiglio: giorni = 1 + passi aperti + arrotondamento di (piani da fare / 2), tra 1 e 10, partendo da oggi. È solo un punto di partenza, l'utente lo cambia.
- **D4 Gantt senza librerie — CONFERMATA (2026-11-30).** Consiglio: SVG fatto a mano con trascinamento a puntatore, e modifica da tastiera con un modulo.
- **D5 Lunghezza delle istruzioni copiate — CONFERMATA (2026-11-30).** Consiglio: al massimo 6.000 caratteri per voce.
- **D6 Formato del download dell'agente — CONFERMATA (2026-11-30).** Consiglio: `.zip` generato nel browser senza librerie nuove, usando un piccolo scrittore ZIP "store" (senza compressione) scritto nel progetto. Alternativa: scaricare i file `.md` uno per uno.
- **D7 Agente di Claude Code o generico — CONFERMATA (2026-11-30).** Consiglio: entrambi.
  - `AGENTS.md` generico, valido per tutti gli strumenti;
  - agente e skill nel formato Claude Code (`.claude/agents`, `.claude/skills`), perché l'utente usa Claude Code e il suo harness.

## Pacchetti
| Pacchetto | Owner | Dipende da | Contenuto |
|---|---|---|---|
| P0 Decisioni e verifica formati | chat principale | — | Confermare D1–D7; verificare sull'articolo Anthropic e sulla documentazione di Claude Code il formato di agenti e skill. |
| P1 Contratto | architect | P0 | Tipi del Gantt e migrazione; grammatica di `PROGRESSO.md` e `piano-gantt.json`; regole di D3 e D5; perimetro dei file. |
| P2 Logica | ai-engineer | P1 | Generazione del Gantt dal piano; istruzioni per voce; prompt di contesto e di aggiornamento; contenuto dei file dell'agente; lettura di `PROGRESSO.md` e `piano-gantt.json` in "Aggiorna dalla cartella". |
| P3 Server | backend | P1 | Rilettura dei nuovi file nella route `aggiorna`/`contesto` (sola lettura, stessi limiti di sicurezza). |
| P4 UI | frontend | P2, P3 | Percorso a 4 passi; Gantt modificabile; "Copia istruzioni"; "Scarica agente" con lo zip; legenda. |
| P5 Scena | frontend | P1 | Impalcature sui piani non implementati in tutti gli stili (R14). |
| P6 Verifica | chat principale + reviewer | P2–P5 | Review e prova nel browser con screenshot. |

## Autorizzazioni
- Consentiti: modifiche al codice del repository, `npx tsc --noEmit`, `npm run lint`, dev server e browser del pannello, ricerca web in P0.
- Non consentiti senza una nuova richiesta: commit e push, installazione di pacchetti, chiamate a Claude, scritture nella cartella dell'utente oltre a `graphify-out/`.
