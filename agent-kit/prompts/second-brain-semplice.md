# Incarico: AIdeaCity — second brain semplice (file e wiki → grafo locale → città, contesto con milestone, senza Claude)

<!-- Prompt scritto da prompt-agent il 2026-11-28 e aggiornato con le risposte dell'utente. Le D marcate CONFERMATA sono decise dall'utente; DA CONFERMARE = raccomandazione non ancora approvata. -->
<!-- Nota della chat principale: `graphify --help` (0.9.71), letto il 2026-11-25, elenca `update <path>` ("re-extract code files and update the graph (no LLM needed)"), `export html`, `export obsidian`, `export wiki`, `watch`. Restano da verificare in P0b le opzioni esatte, l'uso di CDN e l'export su un graph.json esterno. -->

## Contesto (istruzioni stabili)
Lavori sull'app AIdeaCity nella cartella corrente: Next.js 15, React 19, TypeScript, three.js, `@anthropic-ai/sdk`, `zod`. Lo stato è in localStorage alla chiave `aideacity:mondo` (`Mondo { versione: 2, citta }`). Graphify 0.9.71 è installato dall'utente (`C:\Users\bonat\.local\bin\graphify`) ed è invocato da `src/lib/server/graphify.ts` senza shell.

**In questa iterazione l'app non chiama Claude** (D10, CONFERMATA). Tutto funziona in modo deterministico, con Graphify ed eventualmente llmwiki se è locale. `src/lib/ai.ts` e l'SDK restano nel codice ma non vengono invocati.

Prima di iniziare leggi `CLAUDE.md`, `agent-kit/WORKFLOW.md`, `agent-kit/reports/taskstate-quartieri-da-cartella.md`, `agent-kit/reports/contratto-p1-quartieri.md` e `agent-kit/reports/checkpoint-p0b-graphify.md` (schema reale di `graph.json`).

La chat principale coordina i ruoli installati (architect, backend, graphify-agent, ai-engineer, frontend, reviewer, diagnostics) e tiene un solo TaskState con R-ID, criteri, owner, stato ed evidenze. Ogni owner:
- legge solo i file della propria consegna e verifica le conclusioni nel sorgente;
- preserva le modifiche non committate presenti nel working tree, senza revert;
- riporta solo i controlli svolti davvero.

Il lavoro "quartieri da cartella" è chiuso e verificato in parte (vedi il TaskState). Salvo ciò che questo prompt rimuove o disattiva, vanno preservati:
- la pipeline cartella → Graphify → palazzi, con l'analisi resa deterministica;
- i collegamenti tematici;
- la rianalisi con le differenze;
- le idee;
- la sicurezza delle route.

## Richiesta dell'utente (parafrasi fedele)
"In futuro i second brain saranno il modo per creare contesto, anche personale. L'app deve rendere questo metodo semplicissimo e accessibile a tutti. Lavora il più possibile in locale con Graphify: impostato un progetto, palazzi e connessioni si aggiornano in locale. Il grafo deve essere visibile: premo qualcosa e vedo il grafo di Graphify. Togli la nebbia sullo sfondo e tieni tutto semplice. In ingresso non solo codice ma anche documenti: una o più wiki, file .md, file singoli. Quando creo una città, l'app mi chiede subito una cartella o un file da cui partire: si parte sempre da file. Togli la costruzione manuale dei piani: l'app serve a inserire e costruire grafi e wiki partendo da file, quindi la visualizzazione del grafo è centrale. Dentro la città deve esserci un modo per riaggiornare il palazzo in base alla cartella. L'app genera da sé un file di contesto con milestone, ti obbliga a creare un contesto e ti dà un workflow per costruire il progetto, focalizzato sugli MVP. Tieni al massimo 'aggiungi un'idea' e capire come integrarla nel progetto. Ci sono tipi di città diversi: progetti, file (documenti/wiki), attività. Le attività hanno monumenti invece di palazzi e quartieri. Niente quartieri chiusi in cerchi: un tessuto urbano continuo, non isolato."

Risposte successive dell'utente:
1. Se una cartella o un progetto non ha contesto, l'app dà all'utente un prompt da copiare per crearlo, scritto in modo che il file risultante abbia un formato che l'app legge in modo ottimale (milestone MVP, workflow).
2. Graphify legge progetti e codice. Per i documenti si usa "llmwiki", che usa i file e crea documenti o wiki.
3. Il grafo si vede dentro AIdeaCity, con Graphify (`export html`) oppure con Obsidian (`export obsidian`).
4. Niente piani per attività o idee. Le attività generano monumenti in base a ciò che si inserisce, e il monumento varia col contesto: calcio = stadio, tennis = campo da tennis, bici = una bici, e così via.
5. Le città già esistenti vanno rianalizzate secondo queste modifiche, senza perdere dati.
6. Niente API key di Claude in questa iterazione: tutto funziona senza chiamate a Claude.

## Obiettivo
Ogni città nasce da file locali: una cartella di codice, una cartella di documenti o wiki, oppure un file singolo.
- **Grafo:** Graphify (per il codice) e llmwiki o il fallback deterministico (per i documenti) costruiscono il grafo in locale, e la città lo rappresenta. Il grafo si vede dentro l'app e si aggiorna in locale.
- **Avanzamento:** viene da un file di contesto `CONTESTO.md` con formato rigoroso, che l'utente scrive con il proprio assistente partendo da un prompt generato dall'app.
- **Attività:** mostrano monumenti scelti in modo deterministico.
- **Idee:** "Aggiungi un'idea" resta centrale, con un'integrazione stimata in locale.
- **Città esistenti:** vengono migrate al nuovo modello senza perdite.

In questa iterazione l'app non chiama mai Claude.

## Cosa resta, cosa si rimuove, cosa cambia
- **Resta:**
  - mondo 3D e paesaggio (`MondoView`, `world-scene.ts`, `landscape.ts`);
  - Unisci, Elimina, Esporta, "Ripristina da file .json";
  - verifica del percorso, grafo e proposta (`CollegaProgetto`, `/api/progetto/verifica`, `/api/progetto/grafo`, `src/lib/server/*`), dentro il flusso unico "Nuova città";
  - Rianalizza con le differenze (`rianalisi.ts`, `PropostaView`), alimentata dall'analisi deterministica;
  - collegamenti tematici (`collegamenti-scene.ts`, `collegamentiCitta`);
  - idee (`Progetto.idee`, lampadina, "Aggiungi un'idea");
  - sicurezza: percorso validato, `execFile`/`spawn` senza shell, env ripulito, esclusioni.
- **Si rimuove** (perimetro esatto in D5, D10, D11):
  - la costruzione manuale dei piani, per progetti, idee e attività: elenco "Tappe (piani)" modificabile e "+ Fatto oggi" in `CittaView`, pulsante "Aiutami a costruire i piani" / "Trasforma le idee in piani";
  - `ideeInPianiLocale` e `/api/costruisci`;
  - la modifica delle tappe in `ModificaCitta` e `EdificioForm`;
  - la "Nuova città" vuota (modale nome/ambito/stile in `MondoView`);
  - la nebbia (`scene.fog`) in `city-scene.ts` e `world-scene.ts`;
  - piazze circolari e anelli stradali dei quartieri (`city-scene.ts`, `layoutCitta` in `city-layout.ts`).
- **Si disattiva in questa iterazione** (D10): ogni chiamata a Claude:
  - `/api/progetto/analizza` con Claude;
  - `/api/progetto/idee`;
  - `/api/riassunto`;
  - integrazione di un'idea con Claude.
- **Cambia:**
  - "Nuova città" chiede subito il tipo di città e una cartella o un file (R1);
  - il contesto si crea con un prompt generato dall'app e si legge da `CONTESTO.md` (R5, D1);
  - punteggio e altezza dei palazzi non dipendono più dalle tappe manuali (D9);
  - le città di tipo attività mostrano monumenti presi da una tabella deterministica (D7);
  - il layout della città diventa un tessuto continuo (D8);
  - le città esistenti vengono rianalizzate e migrate (R11, D12).

## Requisiti e criteri di accettazione
R1 — Ogni città parte da file
- C1.1 "Nuova città" (azione unica, D6) chiede in sequenza il tipo di città e una cartella o un file locale (percorso, come oggi in `CollegaProgetto`). Dall'interfaccia non si può più creare una città vuota.
- C1.2 Un percorso non valido, vietato o di un tipo non supportato dal tipo di città produce un messaggio chiaro e non modifica il mondo (stessi codici d'errore di `src/lib/server/errori.ts`).
- C1.3 Si accettano un file singolo `.md` (altri formati solo se confermati in D2) e una cartella con una o più wiki. Il percorso resta in `Citta.origine` (o nell'estensione decisa in D12).
- C1.4 La creazione non richiede Claude: `motivoBlocco` non blocca più per assenza di chiave.

R2 — Documenti e wiki in ingresso, grafo locale
- C2.1 Una cartella di documenti produce un grafo con llmwiki, se P0c lo verifica locale e senza LLM; altrimenti con il fallback deterministico (D2). Nessuna estrazione con LLM e nessuna chiave API passa ai processi figli (Graphify, llmwiki).
- C2.2 Le regole di D3 su cosa diventa un palazzo per i documenti sono deterministiche e producono id stabili tra un aggiornamento e l'altro.
- C2.3 Restano valide le esclusioni nominate (`ESCLUSIONI`, `REGEX_SEGRETI` in `src/lib/progetto.ts`), estese ai documenti: `.obsidian/`, `.trash/`, allegati binari.

R3 — Grafo visibile dentro l'app
- C3.1 In ogni città con origine, un pulsante "Vedi grafo" mostra il grafo dentro AIdeaCity (pannello o modale con iframe), come deciso in D4.
- C3.2 La vista del grafo:
  - è servita solo in locale (stessa protezione di `src/lib/server/locale.ts`);
  - non espone file fuori dalla cartella dell'origine né percorsi assoluti oltre il necessario;
  - non carica risorse esterne non approvate (CDN da verificare in P0b);
  - non richiede dipendenze npm nuove.
- C3.3 Se il grafo non c'è o è vecchio, l'utente lo vede scritto e può aggiornarlo (R4).
- C3.4 L'export per Obsidian, se P0b lo conferma, è un'azione secondaria ("Apri in Obsidian"), non la vista principale.

R4 — Aggiornamento locale continuo
- C4.1 Nella città, un'azione "Aggiorna dalla cartella" rigenera il grafo in locale, con il comando senza LLM deciso in D5, e ricalcola palazzi, connessioni e contesto (rileggendo `CONTESTO.md`).
- C4.2 Tutto si deriva senza Claude.
- C4.3 Le modifiche dell'utente (idee, nomi, colori) si preservano. Nuovi palazzi, palazzi spariti e cambi si mostrano come differenze prima di applicarli. Gli aggiornamenti puramente strutturali (connessioni, fonti) si applicano subito (D5).
- C4.4 Niente watch automatico in questa iterazione.

R5 — Contesto con milestone MVP (D1, CONFERMATA)
- C5.1 Se una città non ha un `CONTESTO.md` valido, l'app mostra un prompt copiabile generato in modo deterministico. Il prompt contiene:
  - il formato esatto del file (D1);
  - le informazioni ricavate in locale dal grafo: nome, tipo di città, struttura delle cartelle, feature o gruppi candidati, file principali.

  L'utente lo usa con un assistente esterno e salva il risultato come `CONTESTO.md` nella radice della cartella. L'app non lo scrive.
- C5.2 Un parser deterministico legge il file a ogni creazione e aggiornamento. Le milestone sono la fonte dell'avanzamento visibile (D9). Il file è la fonte di verità: lo stato di una milestone si cambia nel file (`- [ ]` → `- [x]`) e l'app lo rilegge.
- C5.3 L'app mostra il workflow ricavato dal file: milestone ordinate, una milestone attiva (la prima non completata), il criterio di completamento di ciascuna e il prossimo passo.
- C5.4 Se il file è malformato, l'app:
  - non lo modifica;
  - elenca gli errori (sezione mancante, riga milestone non valida, frontmatter errato) con il numero di riga;
  - usa le parti valide;
  - segna la città come "contesto incompleto";
  - offre il prompt di correzione (C5.1 più gli errori).
- C5.5 Nessuna scrittura nella cartella dell'utente oltre a `graphify-out/` e all'eventuale output confinato di llmwiki (D2).
- C5.6 "Ti obbliga" vuol dire un invito bloccante morbido: la città si crea, ma l'avanzamento e l'integrazione delle idee nelle milestone restano disattivati finché il contesto non è valido.

R6 — "Aggiungi un'idea" e integrazione locale
- C6.1 In ogni città resta un'azione "Aggiungi un'idea", sempre visibile, a testo libero.
- C6.2 Per ogni idea l'app mostra, con una stima locale deterministica (D10) etichettata "stima locale", come si integra:
  - il palazzo interessato, per parole in comune con nomi, fonti e label del grafo;
  - la milestone più vicina, oppure "nuova milestone";
  - i file del grafo da cui partire;
  - se rientra nell'MVP o viene dopo.
- C6.3 L'utente accetta o scarta. Un'idea accettata resta in `Progetto.idee` con l'esito dell'integrazione. Se va aggiunta al contesto, l'app produce una riga di milestone copiabile per `CONTESTO.md`, senza scrivere il file e senza creare piani.
- C6.4 "Proponi idee" con Claude è disattivato in questa iterazione (D10).

R7 — Tipi di città
- C7.1 Ogni città ha un tipo: progetto (codice), documenti (file/wiki) o attività (D6). Il tipo si sceglie alla creazione e si vede nella città.
- C7.2 Progetto: palazzi come oggi, da analisi deterministica. Documenti: palazzi secondo D3. Attività: monumenti secondo D7, senza quartieri e senza piani.
- C7.3 Le città esistenti ricevono un tipo con la migrazione (R11).

R8 — Scena semplice: niente nebbia, niente cerchi
- C8.1 Nessuna `THREE.Fog` in `city-scene.ts` e `world-scene.ts`. Lo sfondo resta pulito e leggibile, senza altri effetti.
- C8.2 I quartieri non sono più piazze circolari con anello stradale: gli edifici formano un tessuto continuo a griglia di isolati (D8). I quartieri si distinguono senza recinti, con colore del suolo, etichetta o lievi spazi.
- C8.3 Restano validi `zoneCitta` e il paesaggio, i collegamenti tematici, il clic sugli edifici, `distruggi`, `prefers-reduced-motion` e il budget mobile.
- C8.4 `layoutMondo` continua a posizionare le città senza sovrapporle, con l'estensione ricalcolata dal nuovo layout.

R9 — Avanzamento e punteggio senza piani
- C9.1 Altezza degli edifici, impalcature e punteggio dipendono dalle milestone di `CONTESTO.md` e dallo stato derivato (D9), non da tappe inserite a mano.
- C9.2 Il Riepilogo resta, ma solo deterministico (conteggi, milestone, attività), senza `/api/riassunto` con Claude (D10).

R10 — Sicurezza, privacy, compatibilità
- C10.1 Nessuna chiamata a Claude e nessuna chiave nei processi figli. `envFiglio` esclude `*_API_KEY`, `ANTHROPIC_*`, `OPENAI_*` e le altre variabili dei provider LLM, sia per Graphify sia per llmwiki.
- C10.2 Esecuzione dei comandi invariata: senza shell, argomenti separati, timeout, annullamento, percorso validato, solo in locale.
- C10.3 `aideacity:mondo` si carica senza perdite. `versione` resta 2 (D12). I campi nuovi sono opzionali e normalizzati.
- C10.4 Le funzioni elencate in "Resta" continuano a funzionare.

R11 — Migrazione e rianalisi delle città esistenti
- C11.1 Al caricamento, `normalizzaMondo` assegna a ogni città un tipo dedotto, senza perdere campi: dal contenuto (codice o `.md`) se ha un'origine, secondo la regola D12 se non ce l'ha.
- C11.2 Per le città con origine, l'azione "Rianalizza con il nuovo modello" (su una città o su tutte) rigenera grafo, palazzi, monumenti e contesto in locale, e mostra le differenze (`PropostaView`) prima di applicarle.
- C11.3 Idee, nomi, colori e collegamenti si preservano. Le tappe esistenti restano come storico in sola lettura (D12).
- C11.4 Le città-attività esistenti ricevono i monumenti dalla tabella D7, calcolati da nome, ambito e contenuti.

## Decisioni
D1 File di contesto — **CONFERMATA** (principio dell'utente; nome e regole sul file malformato consigliati, salvo obiezioni).
- **Nome e posizione:** `CONTESTO.md` nella radice della cartella; per un file singolo, nella sua cartella. Per i file singoli, l'architect valuta in P1 `<nome>.contesto.md`, per evitare collisioni tra più file della stessa cartella.
- **Chi lo scrive:** non l'app. L'app genera un prompt copiabile e l'utente salva il file con il proprio assistente o editor.
- **Formato rigoroso**, documentato in P1 e copiato dentro il prompt generato:
  - frontmatter YAML minimo: `aideacity: 1`, `tipo: progetto|documenti|attivita`, `nome`;
  - sezioni fisse con titoli esatti: `## Obiettivo`, `## MVP`, `## Milestone`, `## Prossimo passo`, `## Fuori MVP` (facoltativa);
  - le milestone sono una checklist ordinata, una per riga: `- [ ] M1 Titolo — criterio: … — palazzo: <id o nome>` (`palazzo` facoltativo); `- [x]` indica una milestone completata.
- **Parser:** deterministico, lato server, senza dipendenze nuove. Se il file è malformato non scrive nulla, segnala gli errori con il numero di riga, usa le parti valide, imposta lo stato "contesto incompleto" e offre il prompt di correzione (C5.4).
- **Sincronizzazione:** il file è la fonte unica. L'app ne tiene una copia letta in `Citta.contesto` con un'impronta (mtime o hash), per segnalare quando cambia.

D2 Documenti: Graphify + llmwiki — **CONFERMATA la direzione; lo strumento è DA VERIFICARE (P0c).**
- **Codice:** Graphify `extract --code-only`, invariato.
- **Documenti:** llmwiki, solo se P0c verifica tutte queste condizioni:
  - esiste ed è installato dall'utente;
  - gira in locale, senza LLM e senza chiavi;
  - scrive l'output in una cartella confinata (per esempio `graphify-out/` o `.aideacity/`).

  Il "llmwiki" citato dall'utente non è ancora verificato: nome, comando e interfaccia sono sconosciuti.
- **Fallback** (consigliato, DA CONFERMARE come comportamento predefinito): se llmwiki non è disponibile o richiede un LLM, si usa un modulo server TypeScript deterministico, senza dipendenze nuove. Il modulo:
  - legge `[[...]]`, link Markdown relativi, titoli `#` e `tags` del frontmatter;
  - produce un `graph.json` compatibile con lo schema node-link di P0b (`nodes`, `links`, `community` deterministica, per esempio per cartella o componente connessa).
- **Cartelle miste:** code-only più documenti, uniti nello stesso grafo (formato nel contratto P1).

D3 Che cosa diventa un palazzo per documenti e wiki — **DA CONFERMARE** (raccomandazione invariata).
- Fino a N note (parametro, per esempio 20): ogni nota è un palazzo e i quartieri sono le community.
- Oltre N: ogni community è un palazzo, le note sono le `fonti` e le connessioni sono i link aggregati.
- File singolo: una città con un palazzo per ogni sezione `##`.
- Id stabili da percorso e titolo.

D4 Visualizzazione del grafo dentro l'app — **CONFERMATA "dentro AIdeaCity"; opzione A consigliata, DA CONFERMARE.**
- **A (consigliata):** `graphify export html` produce `graph.html` in `graphify-out/`. Una route locale lo serve (per esempio `GET /api/progetto/grafo/html?citta=…`, nome nel contratto) e l'app lo mostra in un pannello o modale con `<iframe sandbox>` same-origin. È la vista reale, senza dipendenze.
- **B (secondaria):** `graphify export obsidian` produce un vault o canvas, con un pulsante "Apri in Obsidian" (`obsidian://`) se Obsidian è installato. Porta fuori dall'app, quindi non è la vista principale.
- **Da verificare in P0b:**
  - sintassi reale di `export html` e `export obsidian`;
  - se `graph.html` carica CDN esterni; in caso affermativo, decidere se accettarli o ripiegare su una vista minima three.js che legge `graph.json`;
  - se l'export accetta un `graph.json` prodotto dal fallback per i documenti;
  - dimensione del file su grafi grandi.
- **Protezioni della route:** header `Content-Security-Policy` restrittivo, nessun percorso arbitrario, solo file dentro `graphify-out/` dell'origine della città.

D5 Aggiornamento — **DA CONFERMARE** (raccomandazione: C).
- Pulsante "Aggiorna dalla cartella":
  - per il codice, `graphify update <path>` se P0b ne conferma la sintassi senza LLM, altrimenti `extract --code-only` incrementale;
  - per i documenti, llmwiki o il fallback.
- Aggiornamento automatico all'apertura della città, se mtime o impronta sono cambiati.
- Niente watch. Le modifiche strutturali si applicano subito; i palazzi nuovi o spariti passano dalle differenze.

D6 Tipi di città — **DA CONFERMARE** (raccomandazione invariata).
- `Citta.tipo?: "progetto" | "documenti" | "attivita"`, scelto al primo passo di "Nuova città" e proposto dal contenuto.
- "Nuova città" e "Collega un progetto" diventano un'unica azione.

D7 Monumenti per le attività — **CONFERMATA** (principio dell'utente; struttura consigliata).
- **Origine:** un'attività parte da un file o da una cartella di note. Ogni attività riconosciuta (nome della città, sezione `##`, tag, titolo) genera un monumento.
- **Disposizione:** niente piani e niente quartieri; i monumenti stanno lungo un viale o su una piazza a griglia (D8).
- **Tabella deterministica** in un modulo dedicato (file nuovo proposto: `src/lib/monumenti.ts`):
  - è ordinata dalla voce più specifica alla più generica, e ogni voce è `{ id, paroleChiave[], modello, etichetta }`;
  - vince il primo match, su parola intera, in minuscolo e senza accenti;
  - voci iniziali minime:

    | Parole chiave | Monumento |
    |---|---|
    | calcio, football, pallone | `stadio` |
    | tennis, padel | `campo-tennis` |
    | basket, pallacanestro | `campo-basket` |
    | pallavolo, volley | `campo-volley` |
    | nuoto, piscina | `piscina` |
    | bici, ciclismo, mtb | `bici` |
    | corsa, running, maratona | `pista-atletica` |
    | trekking, montagna, escursione | `montagna-bandiera` |
    | surf, mare, vela | `onda-tavola` |
    | chitarra, musica, pianoforte | `strumento` |
    | lettura, libri, diario | `libro` |
    | cucina, ricette | `pentola` |
    | palestra, pesi, fitness | `manubrio` |

  - le voci reali e i modelli definitivi li conferma P1;
  - se nessuna voce corrisponde, si usa un `obelisco` generico.
- **Modelli 3D:** costruiti solo con primitive three.js (Box, Cylinder, Sphere, Torus, Plane), una funzione per modello in un file nuovo proposto (`src/components/monumenti-scene.ts`). Nessuna dipendenza né asset esterni; si rispettano il budget mobile e `distruggi`.
- **Estensione:** basta aggiungere una voce alla tabella e, se serve un modello nuovo, una funzione nel registro dei modelli. Il contratto documenta come.
- **Scala:** il monumento cresce, entro un massimo, con le milestone completate di `CONTESTO.md` o con il numero di voci registrate (D9).

D8 Layout senza cerchi — **DA CONFERMARE** (raccomandazione: A, griglia di isolati).
- API `layoutCitta` → `LayoutCitta`, con `rPiazza` e `rAnello` sostituiti nel contratto.

D9 Avanzamento e punteggio — **DA CONFERMARE** (raccomandazione invariata, adattata).
- Altezza = `livello` derivato dalla struttura del grafo (numero di file o note).
- Impalcature = milestone aperte di `CONTESTO.md` che citano quel palazzo.
- Punteggio = milestone completate × peso + livelli + collegamenti.
- `Tappa` resta nei tipi solo per compatibilità (storico).

D10 Claude in questa iterazione — **CONFERMATA: nessuna chiamata a Claude.** Decisioni operative consigliate, DA CONFERMARE nel contratto:
- `/api/progetto/analizza`: sostituita da un'analisi deterministica. Le community e le cartelle di Graphify diventano palazzi, con il nome ricavato dal file o dalla cartella più rappresentativa. Il codice che chiama Claude non viene eseguito; l'architect sceglie se rimuoverlo o lasciarlo dietro un flag spento (raccomandazione: un flag lato server, la costante `AI_ABILITATA = false`, non letta da env).
- `/api/progetto/idee` ("Proponi idee"): disattivata; la UI nasconde il pulsante.
- `/api/riassunto`: disattivata; il Riepilogo diventa locale (C9.2).
- Integrazione di un'idea: solo stima locale (C6.2).
- `/api/costruisci`: rimossa.
- `/api/stato`: continua a riportare `ai`, ma la UI non condiziona più nessun flusso a questo valore.
- Nessun messaggio "aggiungi ANTHROPIC_API_KEY" nella UI.

D11 Destino della UI manuale — **DA CONFERMARE.**
- `EdificioForm` resta solo per nome, colore e quartiere, più "Aggiungi un'idea".
- Si rimuovono `NuovoEdificio` manuale, la modifica delle tappe, "+ Fatto oggi", "Aiutami a costruire i piani" e `ideeInPianiLocale`.
- Ancora aperto: rinominare ed eliminare un palazzo. Raccomandazione:
  - rinomina sì, preservata nelle rianalisi;
  - eliminazione come "nascondi", perché all'aggiornamento successivo il palazzo ricomparirebbe dal grafo.

D12 Dati e città esistenti — **CONFERMATA la rianalisi senza perdite (R11); dettagli DA CONFERMARE.**
- `versione` resta 2, con solo campi opzionali: `Citta.tipo`, `Citta.contesto?` (percorso, impronta, milestone lette, errori), `Progetto.monumento?`.
- Città senza origine: il tipo si deduce da ambito e nome (attività se la tabella D7 trova un match, altrimenti documenti). Sono visibili con l'invito "Collega una cartella o un file" e restano in sola lettura finché non vengono collegate.
- Tappe esistenti: restano come storico non modificabile, fuori dal punteggio (D9).
- Ancora aperto: il mondo iniziale "Città delle Idee" (`mondoIniziale` in `src/app/page.tsx`). Raccomandazione: mondo vuoto per i nuovi utenti, con l'invito "Nuova città da file". Le Città delle Idee già salvate restano e vengono migrate.

D13 Privacy dei documenti — **CONFERMATA implicitamente da D10.**
- Nessun contenuto parte verso servizi esterni.
- Il prompt di contesto (D1) contiene solo informazioni locali, che l'utente vede e copia di sua iniziativa, entro un budget nominato: nomi, struttura e titoli; niente testi interi e niente file che corrispondono a `REGEX_SEGRETI`.

## Pacchetti di lavoro (ordine e dipendenze)
P0 — Conferma delle D ancora aperte con l'utente (chat principale): D3, D5, D6, D8, D9, D11, D12 e l'opzione A di D4. Blocca solo i pacchetti che ne dipendono.

P0b — Verifica di Graphify (owner: graphify-agent). Serve un'autorizzazione esplicita a eseguire Graphify, solo su questo repository o su una cartella di prova indicata dall'utente. Non installa nulla. Con `--help` ed esecuzioni di prova verifica:
- la sintassi di `update`, `export html` ed `export obsidian`, e che non richiedano un LLM;
- se `graph.html` usa risorse esterne;
- se l'export accetta un `graph.json` esterno;
- dove scrivono gli output.

P0c — Verifica di llmwiki (owner: graphify-agent, ricerca in sola lettura). Se mancano fonti, chiede alla chat principale il riferimento esatto fornito dall'utente. Non installa nulla. Riporta:
- se lo strumento esiste, con il nome esatto e la fonte (repository o pacchetto);
- se è installato sulla macchina e con quale comando;
- input e output (formato, posizione, scritture nella cartella dell'utente);
- se usa un LLM o chiavi API, e con quale provider;
- licenza e dipendenze.

Esito atteso: `DISPONIBILE-LOCALE` | `RICHIEDE-LLM` | `NON-TROVATO`. Negli ultimi due casi, D2 usa il fallback deterministico.

P1 — Contratto (owner: architect, solo proposta). Copre R1-R11. Dipende da P0, P0b e P0c. Propone:
- i tipi opzionali e la migrazione (R11);
- il formato esatto di `CONTESTO.md`: grammatica del parser, messaggi d'errore e testo del prompt generato;
- le route nuove (per esempio `api/progetto/aggiorna`, `api/progetto/grafo/html`, `api/progetto/contesto` in sola lettura);
- il modulo per i documenti (llmwiki o fallback);
- la tabella dei monumenti e il registro dei modelli;
- la nuova `LayoutCitta`;
- la formula del punteggio;
- l'elenco esatto di file, simboli e route da rimuovere o disattivare (D10, D11);
- l'ownership dei file per pacchetto.

P2 — Server locale (owner: backend, con graphify-agent per i comandi). Copre R1, R2, R3, R4, R10 e R11 lato dati. Dipende da P1.
- `update` ed `export` senza shell, con timeout e annullamento.
- Modulo documenti (D2) e palazzi dai documenti (D3).
- Analisi deterministica al posto di Claude (D10).
- Route che serve `graph.html`, solo in locale e con CSP.
- Lettura e parsing di `CONTESTO.md`, senza scrittura.
- `envFiglio` esteso (C10.1).
- Disattivazione delle route che usano Claude (D10).

P3 — Contesto, idee e monumenti: logica pura (owner: ai-engineer, senza chiamate a modelli). Copre R5, R6, R7 e la tabella di D7. Dipende da P1; si integra con P2.
- Generatore deterministico del prompt di contesto (D1, C5.1).
- Parser e validatore di `CONTESTO.md`, insieme al backend secondo il contratto.
- Stima locale dell'integrazione di un'idea (C6.2).
- Tabella parole chiave → monumento (`src/lib/monumenti.ts`, file nuovo proposto).

P4 — UI (owner: frontend). Copre R1, R3, R4, R5, R6, R7, R9, R11 e D11. Dipende da P2 e P3.
- "Nuova città" unica, con tipo e percorso.
- "Vedi grafo" in un pannello con iframe.
- "Aggiorna dalla cartella".
- Pannello del contesto: milestone, prossimo passo, errori, "Copia prompt".
- "Aggiungi un'idea" con la stima locale e la riga di milestone copiabile.
- Rimozione della UI dei piani e dei pulsanti che usano Claude.
- "Rianalizza con il nuovo modello".
- Città senza origine secondo D12.

P5 — Scena (owner: frontend). Copre R7 (monumenti), R8 e R9 (altezza e impalcature). Dipende da P1 e, per i monumenti, da P3; il resto può procedere in parallelo.
- Rimozione della nebbia.
- Layout a isolati.
- Modelli dei monumenti con primitive (`src/components/monumenti-scene.ts`, file nuovo proposto).
- Altezza e impalcature dalle milestone.
- Aggiornamento di `zoneCitta`, `layoutMondo` e delle versioni semplificate nel mondo.

Review finale: la chat principale avvia una sola review (reviewer) sul lavoro integrato. Priorità:
- servizio di file locali e iframe (R3);
- assenza di chiamate a Claude e di chiavi nei processi figli (D10, C10.1);
- parser di `CONTESTO.md` su input malformati (C5.4);
- migrazione senza perdite (R11, C10.3).

Diagnostics: solo per errori con causa o owner incerti (per esempio processi Graphify o llmwiki su Windows).

## Punti di partenza nel codice (percorsi relativi alla radice; righe viste nella stesura, ricontrollale per nome prima di modificare)
R1/R7/R11 — creazione e migrazione delle città
1. `src/components/MondoView.tsx`: pulsante "Nuova città" (r.166) e modale con `creaCitta` (r.242-250), da sostituire con il flusso tipo + percorso; prop `onCollega` (r.15).
2. `src/app/page.tsx`: `mondoIniziale` (r.18), da rivedere con D12; render di `CollegaProgetto` (r.78).
3. `src/components/CollegaProgetto.tsx` e `src/components/progetto-client.ts`:
   - `StatoApp`, `EsitoVerifica`, `EsitoGrafo`, `confermaCartella`;
   - `motivoBlocco`, che oggi blocca senza Claude ("Serve Claude: aggiungi ANTHROPIC_API_KEY…", r.40).

   Il flusso va esteso a file singoli e documenti, e va tolto il blocco per assenza di AI.
4. `src/lib/mondo.ts`: `creaCitta` (r.204), `normalizzaCitta` (r.172), `normalizzaMondo` (r.197), `normOrigine` (r.93). Qui avviene la migrazione R11.

R2/R3/R4/R10 — Graphify, llmwiki e server
5. `src/lib/server/graphify.ts`: `envFiglio` (r.41), `trovaGraphify` (r.113), `spawn(..., ["extract", radice, "--code-only"])` (r.194). Da qui si aggiungono `update`, `export` ed eventualmente llmwiki, con lo stesso schema di sicurezza.
6. `src/lib/server/progetto-grafo.ts`: `GrafoLetto`, `relazioniFile` (r.151), `pesiTraGruppi` (r.176), `riassumiGrafo` (r.315). Il grafo dei documenti (llmwiki o fallback) deve rispettare questo formato. È anche la base dell'analisi deterministica.
7. `src/lib/progetto.ts`: `ESCLUSIONI` (r.29), `escluso` (r.53), `ESTENSIONI_CODICE` / `fileDiCodice` (r.66-73), `RuoloFile` (r.79), `REGEX_SEGRETI` (r.99), `MAX_FEATURE_MVP` (r.7).
8. `src/lib/server/percorso.ts`, `locale.ts`, `errori.ts`: validazione e protezione locale, da riusare per la route di `graph.html` e per la lettura di `CONTESTO.md`.
9. `src/app/api/progetto/{verifica,grafo,analizza,idee}/route.ts`:
   - `analizza` e `idee` importano `Anthropic` e `aiDisponibile` da `@/lib/ai` e falliscono con `ai-non-disponibile` (r.31): vanno rese deterministiche o disattivate (D10);
   - le route nuove seguono lo schema di `verifica` e `grafo`.
10. `src/lib/rianalisi.ts`: `idFeature` (r.19), `abbina` (r.53), `tappeAnalisi` (r.94). Il merge con id stabili va riusato per "Aggiorna" e per R11.
11. `src/lib/ai.ts`: `aiDisponibile` (r.7), `erroreAI`, `MODELLO`. Non va chiamato in questa iterazione. `src/app/api/stato/route.ts` lo usa solo per il flag `ai`.

R5/R6/R9/D10/D11 — contesto, idee, piani, punteggio
12. `src/components/CittaView.tsx`. Da rimuovere o sostituire:
    - `costruisciConAI` → `/api/costruisci` (r.21-33) e `costruisci` (r.99-108);
    - punti (r.130);
    - "Rianalizza" e "Proponi idee" (r.137-138);
    - `ModificaEdificio` (r.170);
    - "Aiutami a costruire i piani" (r.234-235);
    - "Tappe (piani)" e "+ Fatto oggi" (r.249-265);
    - `NuovoEdificio` (r.308-323);
    - `ModificaCitta` con `modifica-tappe` (r.362, r.386).

    Qui vanno anche il pannello del contesto e "Vedi grafo".
13. `src/components/EdificioForm.tsx`: `NuovoEdificio` (r.10), `ModificaEdificio` (r.43), testo "Aiutami a costruirlo (AI)" (r.35).
14. `src/lib/mondo.ts`: `ricalcola` (r.31), `nuovoEdificio` (r.335), `ideeInPianiLocale` (r.353), `applicaIdee` (r.372).
15. `src/app/api/costruisci/route.ts`: da rimuovere (D10).
16. `src/app/api/riassunto/route.ts` e `src/components/Riepilogo.tsx` (messaggio sulla chiave API, r.36): il Riepilogo diventa locale (C9.2).
17. `src/lib/score.ts`: `punteggio` (r.14-24), da rifare secondo D9.
18. `src/lib/types.ts`: `Tappa` (r.9), `TipoEdificio` (r.34), `OrigineCartella` (r.64), `Progetto` (r.75), `Citta` (r.103), `Mondo` (r.115), `IdeaProposta` (r.142).
19. File nuovi proposti (non esistono ancora):
    - `src/lib/contesto.ts`: formato, parser e generatore del prompt;
    - `src/lib/monumenti.ts`: tabella D7;
    - `src/components/monumenti-scene.ts`: modelli dei monumenti;
    - route nuove secondo P1.

R8 — scena
20. `src/components/city-scene.ts`: nebbia `scene.fog = new THREE.Fog(...)` (r.41), commento sul layout ad anelli (r.37), piazza `CircleGeometry` e anello `RingGeometry` (r.296-299), prato circolare (r.145).
21. `src/components/world-scene.ts`: nebbia (r.73) e nuclei circolari delle città (r.133, r.154).
22. `src/components/city-layout.ts`:
    - `raggioQ` (r.11), `layoutCitta` (r.29), `QuartiereLayout` con `rPiazza`/`rAnello` (r.25);
    - zona circolare (r.194);
    - `altezzaSemplice` calcolata dalle tappe (r.212-221);
    - `layoutMondo` (r.230).
23. `src/components/collegamenti-scene.ts` (`creaCollegamenti`, r.60) e `collegamentiCitta` (`city-layout.ts`, r.135): da preservare.
24. `src/components/landscape.ts`: `Zona` (r.33-36), `libero` (r.56).

Test: nel repository non ci sono test automatici. Si verificano C1-C11 a mano, con questi casi concreti:
- un `CONTESTO.md` valido, uno senza la sezione `## Milestone`, uno con righe di checklist errate;
- le attività "calcio", "tennis", "bici" e un nome che non corrisponde a nessuna voce;
- una città salvata prima della migrazione.

Non creare test senza una richiesta.

## Vincoli e permessi
- Modifiche solo nei file assegnati dal contratto P1.
- La cartella dell'utente resta in sola lettura, salvo `graphify-out/` e l'output confinato di llmwiki, se verificato. L'app non scrive `CONTESTO.md`, `.gitignore`, codice o note.
- In questa iterazione nessuna chiamata a Claude o ad altri LLM, e nessuna chiave nei processi figli.
- Nessuna dipendenza npm nuova e nessuna installazione (Graphify, llmwiki, Obsidian) senza approvazione esplicita dell'utente.
- Senza un'autorizzazione esplicita per questo lavoro non si eseguono: typecheck, build, lint, test, dev server, browser, né Graphify o llmwiki su cartelle dell'utente. La parola "verifica" da sola non basta. Senza autorizzazione, consegna i controlli manuali da far eseguire all'utente.
- Nessuna perdita di dati in `aideacity:mondo` e nessun cambio di chiave.
- Le relazioni `INFERRED` non sono fatti, e il grafo non si dichiara completo.

## Fuori ambito
- Qualsiasi uso di Claude o di altri LLM (analisi, Proponi idee, Riepilogo AI, estrazione semantica): rimandato a un'iterazione successiva.
- Watch permanente.
- Scrittura di `CONTESTO.md` da parte dell'app.
- Pubblicazione online e cartelle remote.
- Sincronizzazione bidirezionale con Obsidian: solo export e apertura, se verificati.
- Asset 3D esterni, nuovi stili o temi.
- Account.
- Benchmark senza richiesta esplicita.

## Comportamento per input incompleto
- Una D ancora DA CONFERMARE lascia BLOCKED nel TaskState il pacchetto che ne dipende, con il motivo. Non applicare in silenzio l'opzione consigliata.
- Se una sintassi di Graphify o di llmwiki non è confermata (P0b, P0c), il pacchetto si ferma e torna all'architect. Per i documenti il fallback deterministico vale solo dopo che D2 è confermata.
- Se una riga non corrisponde, cerca il simbolo per nome e segnala la differenza.
- Se per un'attività l'utente non ha un file da cui partire, chiediglielo; non creare città vuote.
- Un `CONTESTO.md` malformato non si corregge mai in automatico (C5.4).

## Checkpoint finale (per ogni owner)
- Pacchetto, R-ID e stato di ogni C.
- File toccati, nuovi e rimossi, con le personalizzazioni preservate.
- D applicate.
- Controlli svolti, con comando ed esito, e cosa non è stato eseguito.
- Rischi residui, blocker e prossimo destinatario.
