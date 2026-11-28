# Incarico: AIdeaCity — quartieri da una cartella di progetto (Graphify → feature → palazzi, collegamenti, idee e milestone)

<!-- Prompt scritto da prompt-agent il 2026-11-25. Le decisioni D1-D14 vanno confermate prima dei pacchetti che ne dipendono. -->

## Contesto (istruzioni stabili)
Lavori sull'app AIdeaCity nella cartella corrente: Next.js 15, React 19, TypeScript, three.js 0.170, `@anthropic-ai/sdk` e `zod` già presenti in `package.json`. Lo stato vive in localStorage alla chiave `aideacity:mondo` (`Mondo { versione: 2, citta: Citta[] }`). Le chiamate a Claude passano solo dalle route server in `src/app/api/` (modello in `MODELLO`, `src/lib/ai.ts`).
Prima di iniziare leggi `CLAUDE.md` e `agent-kit/WORKFLOW.md`. La chat principale coordina i ruoli installati (architect, backend, ai-engineer, frontend, graphify-agent, reviewer, diagnostics) e tiene un solo TaskState con R-ID, criteri, owner, stato ed evidenze. Ogni owner legge solo i file della propria consegna e verifica le conclusioni nel sorgente. Non sovrascrive e non fa revert delle modifiche già presenti nei file che tocca: il working tree ha modifiche non committate. Riporta solo i controlli che ha davvero svolto.
Il lavoro precedente "mondo unico con paesaggio" è chiuso e approvato (`agent-kit/reports/taskstate-mondo-unico.md`): la scena del mondo, il paesaggio condiviso e le funzioni elencate lì vanno preservati.

## Richiesta dell'utente (parafrasi fedele)
"Non voglio più incollare o importare nell'app il second brain o la wiki. Collego direttamente la cartella di un progetto (il codice di un'app). Al collegamento, un agente analizza la cartella con Graphify e costruisce il second brain del progetto, cioè il grafo del codice. Da lì individua le feature principali (l'MVP del progetto) e, se sono importanti, anche le pagine. Con questo l'app crea il quartiere o la città: ogni feature diventa un palazzo. Tra i palazzi ci sono collegamenti derivati dalle relazioni del grafo: tunnel, passerelle o tunnel sospesi, liane, ponti (per esempio nel tema montagna), con un tipo che dipende dal tema. Già alla creazione lo stesso agente valuta lo stato di ogni palazzo: se è finito, se è deployato, come funziona, cosa manca (cartelli, lacune, impalcature). In una seconda fase, a città creata, un agente esamina il second brain Graphify della città e propone idee implementabili. Lo scopo è aiutare a implementare le idee di un progetto e incentivare le milestone: nuove milestone portano nuovi punti e nuove impalcature, che si possono costruire o no, per completare la città."

## Obiettivo
Sostituire l'import del second brain e della wiki (note Markdown) con il collegamento di una cartella di codice. L'app:
1. analizza la cartella con Graphify (grafo del codice);
2. ricava le feature MVP (ed eventualmente le pagine) e il loro stato;
3. le costruisce come palazzi di una città, con collegamenti tematici;
4. in seguito propone idee e milestone che diventano impalcature e punti.
Tutto il resto dell'app, compresi i dati già salvati, resta funzionante.

## Cosa resta, cosa cambia
- Resta: vista mondo 3D (`MondoView` + `world-scene.ts`), vista città (`CittaView` + `city-scene.ts`), paesaggio (`landscape.ts`), Nuova città, Unisci, Elimina, Esporta, Riepilogo (`/api/riassunto`), punteggio (`score.ts`), modifica degli edifici, idee → piani locale e AI (`/api/costruisci`), normalizzazione dei dati (`mondo.ts`).
- Viene rimosso o sostituito (perimetro esatto in D10): la modale `Importa` in `page.tsx` (cartella vault .md, vault di esempio), `leggiCartella`, la route `/api/analizza` (prompt pensato per note di un second brain), `analisiLocale` in `parse-vault.ts`, i pulsanti "Importa second brain" / "Importa il tuo second brain" in `MondoView.tsx`.

## Requisiti e criteri di accettazione
R1 — Collegare una cartella di progetto
- C1.1 Dal mondo, un'azione "Collega un progetto" (testo da confermare) prende il posto di "Importa second brain" sia nell'intestazione sia nello stato vuoto (0 città). Il modo di indicare la cartella è quello deciso in D1.
- C1.2 Una cartella non valida (inesistente, non è una directory, vuota o senza codice riconosciuto) produce un messaggio d'errore comprensibile e non modifica il mondo.
- C1.3 Il percorso o il nome della cartella collegata resta associato alla città (campo opzionale, D14), così da poter rianalizzare (R9) e lanciare la fase idee (R6).

R2 — Second brain del progetto con Graphify
- C2.1 Il grafo del codice è prodotto da Graphify in modalità code-only, come deciso in D2. Senza richiesta esplicita e senza conferma (D8) non avviene alcuna estrazione semantica e non si legge nulla oltre al codice: documenti, immagini, PDF e media restano esclusi.
- C2.2 Se Graphify non è disponibile, l'utente vede i prerequisiti e il comportamento deciso in D2. L'app non installa nulla da sola.
- C2.3 L'output di Graphify si trova dove stabilisce D3 e non finisce intero in localStorage. Nel mondo si salvano solo dati derivati e un riferimento (percorso, data, impronta).
- C2.4 Il riassunto del grafo passato a Claude è deterministico e limitato da un budget nominato (nodi, archi, caratteri). Contiene solo ciò che è stato deciso in D8.

R3 — Feature MVP e pagine → palazzi
- C3.1 L'analisi produce una città (o quartiere, D4). Ogni edificio è una feature, ed è una pagina solo quando passa la regola di D5. Ogni edificio ha `nome`, `breve`, `fonti` (percorsi relativi dei file del grafo che la realizzano), `quartiere` e `collegamenti`.
- C3.2 Il numero di edifici rispetta la soglia MVP di D5, che è un parametro nominato e non un numero sparso nel codice. Le feature escluse dall'MVP vengono trattate come deciso in D5.
- C3.3 Prima di salvare, l'utente vede la proposta e la può correggere (includere o escludere, rinominare, scegliere città o quartiere di destinazione), come accade oggi con `PropostaView`.
- C3.4 Gli id degli edifici sono stabili tra un'analisi e la successiva sulla stessa cartella (necessario per R9).

R4 — Collegamenti tra palazzi dalle relazioni del grafo
- C4.1 Ogni collegamento tra due edifici deriva da relazioni reali del grafo tra i file o simboli delle due feature (per esempio import o chiamate), aggregate per coppia. I collegamenti senza riscontro nel grafo sono vietati.
- C4.2 Il tipo visivo (tunnel, passerella o tunnel sospeso, liana, ponte, …) dipende dal tema della città secondo la tabella di D6. L'intensità (per esempio spessore) dipende dal peso della relazione, se D6 lo conferma.
- C4.3 I collegamenti non coprono edifici, etichette, piazze e lotti. Restano nelle zone vietate al paesaggio (`zoneCitta`) e gli edifici restano cliccabili.
- C4.4 Le città senza origine da cartella e i dati esistenti continuano a mostrare le strade attuali, con lo stesso aspetto, salvo diversa decisione in D6.

R5 — Stato di ogni palazzo alla creazione
- C5.1 Per ogni edificio l'analisi stabilisce, secondo le regole di D7, `livello` 0-5, `tappe` (fatte, in corso, da fare, da chiarire: queste diventano piani e impalcature), `lacune` (cartelli "cosa manca"), `prossimo` e lo stato di deploy (`deployato` / `non deployato` / `non determinabile`).
- C5.2 Ogni giudizio su "finito" o "deployato" è accompagnato da evidenze, cioè file o segnali trovati. Quando non è determinabile, lo stato è `non determinabile` e c'è una lacuna `da-chiarire`: non si inventa un deploy.
- C5.3 "Come funziona" è una descrizione breve (`breve` o campo dedicato, D14) basata sui file della feature.

R6 — Seconda fase: idee dal second brain
- C6.1 Su una città collegata a una cartella, un'azione esplicita ("Proponi idee", testo da confermare) avvia un agente. L'agente legge il grafo aggiornato della cartella e lo stato della città, e propone idee implementabili.
- C6.2 Ogni idea indica l'edificio interessato (oppure "nuovo edificio", D12), una motivazione legata al grafo o alle lacune, e i file da cui partire.
- C6.3 L'utente sceglie quali idee accettare. Quelle accettate finiscono come stabilito in D12 (per esempio nelle `idee` dell'edificio, con la lampadina, pronte per "Aiutami a costruire").

R7 — Milestone, impalcature e punti
- C7.1 Una milestone accettata, da un'idea o creata dall'utente, aggiunge impalcature visibili (oggi le tappe `dafare` / `chiarire` sono impalcature in `edificio()`). La rappresentazione è quella decisa in D11.
- C7.2 Una milestone si può lasciare non costruita senza penalità: resta impalcatura finché non viene completata o rimossa.
- C7.3 Completare una milestone fa salire il punteggio secondo `punteggio()` o la regola confermata in D11, e il Riepilogo la include.

R8 — Rimozione dell'import second brain/wiki
- C8.1 Nell'interfaccia non compaiono più "second brain", "vault" o "wiki", né l'importazione di note .md.
- C8.2 `lacuneLocali`, `livelloAttivita` e `slug` restano disponibili, perché li usano `mondo.ts` e `import-legacy.ts`. Si rimuove solo ciò che decide D10, senza lasciare codice morto né import rotti.

R9 — Rianalisi quando la cartella cambia
- C9.1 La città collegata si può rianalizzare secondo D9. Le modifiche manuali dell'utente (idee, registro, tappe aggiunte a mano, nomi e colori cambiati, milestone) non si perdono.
- C9.2 Le differenze (edifici nuovi, spariti, cambi di stato) si mostrano come proposta prima di essere applicate.

R10 — Sicurezza, privacy, preservazione
- C10.1 La chiave API non arriva mai al client. Le chiamate a Claude restano nelle route server con `erroreAI` per gli errori.
- C10.2 Non si leggono, non si mostrano e non si inviano a Claude `.env*`, chiavi, `node_modules`, `.git`, build output o file binari. L'elenco esatto delle esclusioni è un parametro nominato. La UI dice in chiaro che cosa viene inviato a Claude (come oggi la nota in fondo alla modale Importa).
- C10.3 Se c'è esecuzione di comandi lato server (D1, D2), avviene senza shell (argomenti separati), con timeout, solo su un percorso validato e solo quando l'app gira in locale (D1). Nessun input dell'utente finisce interpolato in un comando.
- C10.4 Tutti i dati in `aideacity:mondo` si caricano senza perdite. I campi nuovi sono opzionali e gestiti da `normalizzaMondo` / `normalizzaCitta` / `normalizzaProgetto`. `versione` resta 2, salvo che D14 decida diversamente.
- C10.5 Le funzioni elencate in "Cosa resta" continuano a funzionare. Anche il flusso dopo la creazione resta quello attuale: con una sola città nuova si apre quella città, altrimenti si torna al mondo.

## Decisioni (consigliate, DA CONFERMARE dall'utente prima del pacchetto interessato)
D1 Collegamento della cartella.
- Opzione A: File System Access API (`showDirectoryPicker`) o `webkitdirectory` nel browser. I file vengono letti dal client e caricati sul server, che li scrive in una cartella temporanea per Graphify. È supportata bene solo nei browser Chromium e richiede di caricare l'intero codice sul server dell'app.
- Opzione B: percorso locale scritto dall'utente e letto da una route server (runtime `nodejs`), attiva solo quando l'app gira in locale (per esempio host `localhost` più un flag d'ambiente).
- Consigliata: B. Graphify è un CLI che lavora su un percorso del filesystem: con B il codice non viene copiato né caricato, la rianalisi (R9) e la fase idee (R6) ritrovano la cartella dal percorso salvato, e localStorage non si riempie. Effetti da accettare: funziona solo con l'app in locale; serve una validazione rigorosa del percorso (C10.3). Se l'app verrà pubblicata online, B va disattivata e servirà A o un agente locale: è fuori scope ora.

D2 Dove gira Graphify, prerequisiti, fallback.
- Consigliato: CLI Graphify già installato sulla macchina dell'utente (Python), invocato dalla route server con `execFile` in modalità code-only. Per la versione corrente la sintassi documentata è `graphify extract <radice> --code-only`; il comando va verificato con `graphify --version` / `--help` sulla versione installata, senza inventare flag. Timeout nominato. `/api/stato` riporta anche se Graphify è disponibile e in quale versione.
- Fallback consigliato: nessuna analisi alternativa in questa iterazione. Si mostrano i prerequisiti e il link alla quickstart ufficiale, e il pulsante resta disattivato.
- Alternativa: un'analisi strutturale minima in TypeScript (import e route Next) senza Graphify. È più autonoma, ma reimplementa un parser e dà un grafo diverso.
- L'installazione di Graphify è una dipendenza esterna: richiede l'approvazione dell'utente e va fatta da lui, mai dall'app.

D3 Dove finisce l'output di Graphify e cosa si conserva.
- Opzione A: `graphify-out/` dentro la cartella dell'utente (comportamento predefinito di Graphify). È semplice, ma scrive nel progetto dell'utente.
- Opzione B: una cartella dati dell'app fuori dal progetto (per esempio sotto la cartella dell'app o una temp dedicata, una sottocartella per impronta del percorso). È possibile solo se la versione di Graphify supporta un output diverso; altrimenti si copia l'output e si ripulisce.
- Consigliata: A, se l'utente accetta che `graphify-out/` compaia nel suo progetto (va suggerito di aggiungerlo al `.gitignore`, ma l'app non lo modifica). Altrimenti B, dopo aver verificato il supporto nella versione installata.
- In ogni caso, in localStorage vanno solo i dati derivati e `origine { percorso, analizzato, impronta }`.

D4 Unità di mappatura.
- Consigliato: una cartella diventa una città (ambito `lavoro`, stile `tech` predefinito, modificabili nella proposta). I quartieri sono le aree funzionali del progetto (comunità o cluster del grafo, se Graphify le fornisce, altrimenti raggruppate da Claude), da 1 a 4. Ogni feature MVP è un edificio di tipo `progetto`.
- Alternativa: la cartella diventa un quartiere dentro una città esistente scelta dall'utente. È già possibile con la destinazione "città esistente" della proposta (`applicaProposta`), quindi basta lasciare quella scelta disponibile.

D5 Soglia MVP, pagine, feature escluse.
- Consigliato: Claude riceve il riassunto del grafo e sceglie al massimo `MAX_FEATURE_MVP` feature (parametro, default proposto 8, da confermare), ordinate per centralità nel grafo e per ruolo nel flusso principale dell'utente.
- Una pagina diventa edificio solo se è il punto d'ingresso di un flusso non coperto da un'altra feature. Altrimenti entra nelle `fonti` della feature che serve.
- Le feature importanti ma fuori dall'MVP diventano lotti a livello 0 (cartello "?"), escluse di default nella proposta. In questo modo sono i "pezzi mancanti" che l'utente può decidere di costruire.

D6 Relazioni → collegamenti per tema.
- Consigliato: un tipo visivo per stile di città.

  | Stile | Collegamento |
  |---|---|
  | `montagna` | ponte sospeso |
  | `tech` | tunnel o passerella vetrata sopraelevata |
  | `citta` | passerella sospesa |
  | `mare` | pontile o ponte basso |
  | `campagna` | liana o sentiero con staccionata |
  | `arte` | arco o ponte decorato |

- Il peso (numero di relazioni aggregate) decide lo spessore, entro 3 classi nominate. Il tipo di relazione (import, chiamata, dati) non cambia la forma in questa iterazione.
- Nelle città fuse, il tipo è quello dello stile dell'edificio di partenza.
- Le città esistenti restano con le strade a terra di oggi.
- Da confermare: a quale stile vanno le "liane" (non esiste uno stile giungla; aggiungerlo è fuori scope senza conferma).

D7 Come si stabilisce "finito" e "deployato".
- Consigliato: segnali deterministici letti dalla route server, con elenco nominato:
  - configurazioni di deploy: `vercel.json`, `.vercel/`, `netlify.toml`, `Dockerfile`, `fly.toml`, workflow in `.github/workflows` con passi di deploy;
  - URL di produzione in `package.json` o README;
  - test presenti per i file della feature;
  - `TODO` / `FIXME` / `throw new Error("not implemented")` nei file della feature;
  - route o pagine stub.
- Claude usa questi segnali come evidenza per `livello` (5 = deployato e in uso, 4 = funziona e si può provare, 3 = in sviluppo, …), `tappe` e `lacune`. Il deploy è a livello di progetto: una feature è "deployata" solo se il progetto lo è e la feature non ha segnali di incompletezza.
- Se manca un'evidenza: `non determinabile` più una lacuna `da-chiarire` ("È online? Indica l'URL"). Non ci sono controlli di rete sugli URL in questa iterazione.

D8 Cosa si invia a Claude, modello e costi.
- Consigliato: si inviano il riassunto del grafo (nodi e archi aggregati per file e feature, comunità), l'elenco dei percorsi, `package.json` (senza script segreti), README troncato e i segnali di D7. Non si invia codice sorgente completo; al massimo estratti brevi dei file più centrali entro un budget di caratteri nominato.
- Modello: `MODELLO` attuale (`src/lib/ai.ts`), con output strutturato zod come in `/api/analizza`. Valutare un modello più economico per la fase idee (R6). Id e prezzi vanno verificati nella documentazione Anthropic corrente, non dichiarati a memoria.
- La UI indica che cosa parte verso Claude e chiede conferma alla prima analisi di ogni cartella.
- L'estrazione semantica (LLM) di Graphify resta disattivata.

D9 Rianalisi.
- Consigliato: pulsante manuale "Rianalizza" sulla città collegata, senza watch né hook. Gli edifici si abbinano per id stabile (slug del nome della feature più l'insieme delle `fonti`).
- Si aggiornano solo i campi derivati dall'analisi: `breve`, `fonti`, `collegamenti`, `livello`, stato di deploy, `lacune` dell'analisi, tappe marcate come provenienti dall'analisi.
- Si preservano: `idee`, `registro`, `colore`, `nome` se rinominato, tappe e milestone dell'utente.
- Le differenze vengono mostrate come proposta (R9).
- Per distinguere le tappe dell'analisi da quelle dell'utente serve un marcatore opzionale (D14).

D10 Destino del vecchio sistema.
- Consigliato:
  - città già importate e "Città delle Idee" iniziale: restano intatte e modificabili (C10.4);
  - rimossi: modale vault .md, vault di esempio (`public/esempio/`), `/api/analizza`, `analisiLocale`;
  - "Importa .json" (città esportata, data.json dell'artefatto) resta come "Ripristina da file .json" accanto a Esporta, perché è backup e non un second brain;
  - `PropostaView` viene riusata per la proposta delle feature.
- Da confermare anche: il mondo iniziale con "Città delle Idee" resta o diventa vuoto con l'invito "Collega un progetto"?

D11 Modello delle milestone.
- Opzione A, consigliata: una milestone è una `Tappa` (stato `dafare`, oppure `chiarire` se è una decisione), quindi un'impalcatura sopra l'edificio. Una milestone "grande" che è una nuova feature diventa un nuovo lotto a livello 0. I punti restano quelli di `punteggio()` (10 per tappa fatta, 4 per tappa in corso, 25 per livello). Non ci sono punti per la sola creazione, per non premiare impalcature vuote.
- Opzione B: un nuovo tipo `Milestone` con più tappe e un bonus al completamento. Richiede campi nuovi, UI dedicata e una modifica a `score.ts`.

D12 Dove finiscono le idee della fase 2.
- Consigliato: le idee accettate vanno in `Progetto.idee` dell'edificio indicato (lampadina gialla). Poi il flusso esistente "Aiutami a costruire" (`/api/costruisci`) o "idee → piani" locale le trasforma in tappe, cioè milestone (D11).
- Le idee "nuovo edificio" creano un lotto a livello 0 con l'idea già dentro.
- La fase 2 si avvia solo su richiesta, mai in automatico.

D13 Cosa vede l'utente durante l'analisi.
- Consigliato: una modale con passi espliciti:
  1. verifica cartella e Graphify;
  2. costruzione del grafo;
  3. riassunto;
  4. analisi con Claude;
  5. proposta.
- Lo stato è aggiornato con richieste separate per passo, oppure con stream: da decidere nel contratto P1.
- Annulla è disponibile, con interruzione del processo lato server.
- Nessun obiettivo numerico di durata senza misure.

D14 Schema dati.
- Consigliato: `versione` resta 2 e si aggiungono solo campi opzionali, normalizzati se assenti. Per esempio:
  - `Citta.origine?: { tipo: "cartella"; percorso: string; nome: string; analizzato: string; impronta?: string; deploy?: "si" | "no" | "non-determinabile"; evidenze?: string[] }`;
  - `Progetto.relazioni?: { verso: string; peso: number }[]` (accanto a `collegamenti`, che resta la lista degli id);
  - `Progetto.analisi?` con campi derivati ed evidenze;
  - `Tappa.origine?: "analisi" | "utente"`.
- Firme e nomi definitivi li propone l'architect in P1.
- Alternativa: `versione: 3` con migrazione esplicita, sconsigliata perché meno reversibile.

## Pacchetti di lavoro (ordine e dipendenze)
P0 — Conferma decisioni D1-D14 (chat principale con l'utente). Blocca P1-P6.

P0b — Grafo di esempio (owner: graphify-agent). Facoltativo, solo su richiesta esplicita dell'utente e con il CLI già disponibile. Genera in `graphify-out/` il grafo code-only di questo repository per osservare lo schema reale di `graph.json` (nodi, archi, etichette `EXTRACTED`/`INFERRED`/`AMBIGUOUS`, comunità) e la versione del CLI. Non installa nulla. Se non è autorizzato, P1 lavora sulla documentazione ufficiale e segna lo schema "da verificare".

P1 — Contratto (owner: architect, solo proposta). Copre R1-R10. Dipende da P0 (e da P0b se eseguito). Propone:
- i tipi opzionali (D14) e le modifiche a `normalizza*`;
- le route server, file nuovi proposti, per esempio:
  - `src/app/api/progetto/verifica/route.ts` (percorso + disponibilità Graphify);
  - `src/app/api/progetto/grafo/route.ts` (esecuzione Graphify + riassunto);
  - `src/app/api/progetto/analizza/route.ts` (Claude → proposta);
  - `src/app/api/progetto/idee/route.ts` (fase 2);
  - in alternativa un unico modulo con passi;
- un modulo server nuovo proposto, per esempio `src/lib/progetto-grafo.ts` (lettura di `graph.json`, aggregazione per file e feature, segnali D7, esclusioni C10.2);
- il formato del riassunto inviato a Claude, l'algoritmo di id stabile e merge (D9), la tabella stile → collegamento (D6), le firme per le scene, l'estensione di `Proposta` per riusare `PropostaView`;
- le minacce e mitigazioni per C10.3.

P2 — Analisi della cartella lato server (owner: backend). Copre R1, R2, R5 (segnali), R9 (merge deterministico), R10. Dipende da P1. Implementa validazione del percorso, invocazione di Graphify senza shell con timeout e annullamento, lettura del grafo, riassunto con budget, segnali di deploy e completezza, esclusioni, estensione di `/api/stato`. Il merge di D9 diventa una funzione pura in `src/lib/`.

P3 — Agenti Claude (owner: ai-engineer). Copre R3, R5, R6. Dipende da P1; si integra con P2.
- Prompt e schema zod dell'analisi: feature MVP, pagine, quartieri, livello, tappe, lacune, stato e evidenze, collegamenti solo tra feature con relazioni nel grafo.
- Prompt e schema della fase idee.
- Stesso schema d'errore di `erroreAI`, gestione di `refusal` e `max_tokens`, nessuna invenzione di deploy (C5.2).
- Indica a Evaluation (se l'utente lo chiede) 2-3 cartelle rappresentative su cui confrontare i risultati: questo repository, un progetto piccolo, un progetto senza deploy.

P4 — Integrazione UI (owner: frontend). Copre R1, R3, R6, R7, R8, R9, R10. Dipende da P2 e P3.
- Sostituisce la modale `Importa` e i pulsanti con "Collega un progetto": percorso, avanzamento D13, nota privacy, prerequisiti Graphify.
- Riusa `PropostaView` per la proposta e per le differenze della rianalisi.
- Aggiunge su `CittaView` le azioni "Rianalizza" e "Proponi idee" (solo per città con `origine`) e la scelta delle idee.
- Mostra lo stato di deploy e le evidenze nella scheda edificio.
- Rimuove il codice del vecchio import secondo D10.

P5 — Collegamenti tematici nella scena (owner: frontend). Copre R4 e la parte visiva di R5. Dipende da P1 (può procedere in parallelo a P2-P4).
- Sostituisce, solo per le città con `origine`, le strade tra collegamenti di `city-scene.ts` con i tipi di D6 e lo spessore per peso.
- Aggiorna le zone vietate in `city-layout.ts`.
- Decide con l'architect se la vista mondo (`world-scene.ts`) mostra versioni semplificate.
- Liberazione delle risorse in `distruggi`, `prefers-reduced-motion` e budget mobile come oggi.

Review finale: la chat principale avvia una sola review (reviewer) sul lavoro integrato, con TaskState e checkpoint. Priorità della review: sicurezza della route che esegue comandi (C10.3), privacy (C10.2), compatibilità dei dati (C10.4).

Diagnostics: solo se compaiono errori con causa o owner incerti (per esempio il processo Graphify su Windows).

## Punti di partenza nel codice (percorsi relativi alla radice; righe verificate al momento della stesura, ricontrollale prima di modificare)

R1/R8/R10 — import da sostituire e flusso dati
1. `src/app/page.tsx`
   - `CHIAVE` (r.14), `Schermata` (r.16), `mondoIniziale` con la "Città delle Idee" (r.18-21, D10).
   - `leggiCartella` (r.23-35): legge solo .md con `webkitdirectory`; è da rimuovere.
   - fetch di `/api/stato` (r.51), `salva` (r.52-57), routing a `PropostaView` con `onFatto` (r.65-77, C10.5).
   - render della modale (r.82-89) e componente `Importa` (r.94-151). Al suo interno: `analisiLocale` (r.102), POST `/api/analizza` (r.107), import .json (r.136-137, D10), vault di esempio (r.139-143), nota privacy (r.147), da riscrivere per il codice.
   - Osserva: qui entra il nuovo flusso "Collega un progetto" senza cambiare chiave né salvataggio.
2. `src/components/MondoView.tsx`: prop `onImporta` (r.18), pulsanti "Importa second brain" (r.135) e "Importa il tuo second brain" (r.161). Da preservare il resto: lista città, unione, eliminazione, Esporta (r.110-116), Riepilogo (r.229).
3. `src/lib/parse-vault.ts`
   - Da preservare: `slug` (r.11), `livelloAttivita` (r.59), `lacuneLocali` (r.68-82). Sono usati da `src/lib/mondo.ts:3` e `src/lib/import-legacy.ts:3`.
   - Da rimuovere secondo D10: `analisiLocale` (r.89-141) e gli helper usati solo lì (`frontmatter`, `tappe`, `livello`, `breve`), dopo averne verificato i riferimenti.
4. `src/lib/import-legacy.ts`: `importaJson` (r.45-52) e `daLegacy` (r.13-42). Restano se D10 conserva "Ripristina da .json".
5. `public/esempio/` (`indice.json` e note .md): vault di esempio, da rimuovere secondo D10.

R2/R3/R5/R6 — AI e route server
6. `src/lib/ai.ts`: `MODELLO` (r.5), `aiDisponibile` (r.7), `erroreAI` (r.9-20). Riusali; non mettere la chiave nel client.
7. `src/app/api/analizza/route.ts`: modello da seguire e poi rimuovere (D10). Contiene:
   - `runtime = "nodejs"`, `maxDuration` (r.12-13), `MAX_CARATTERI` (r.15);
   - schema zod (r.17-36), `SYSTEM` (r.38-52), stream con `zodOutputFormat` (r.64-71);
   - gestione di `refusal` e `max_tokens` (r.73-74);
   - post-elaborazione con id, collegamenti filtrati, `lacuneLocali` (r.80-100).
8. `src/app/api/costruisci/route.ts`: idee → tappe (schema r.13-20, `SYSTEM` r.22-32), chiamato da `src/components/CittaView.tsx:18`. È il ponte tra le idee della fase 2 e le milestone (D11, D12): non cambiarne il contratto senza P1.
9. `src/app/api/stato/route.ts`: `GET` restituisce `{ ai }` (r.6-8). Da estendere con la disponibilità di Graphify (D2).
10. `src/app/api/riassunto/route.ts`: deve continuare a funzionare con i campi nuovi (C10.5).

R3/R7/R9/R10 — dati
11. `src/lib/types.ts`: `Tappa` (r.6-9), `Lacuna` (r.13-16), `Idea` (r.18-23), `Progetto` (r.29-47), `Citta` (r.55-64), `Mondo` (r.66-69), `Proposta` (r.78-83, oggi con `nomeVault`), `LIVELLI` (r.85-92, significato dei livelli usato da D7).
12. `src/lib/mondo.ts`
    - `ricalcola` (r.14-23): ricalcola le lacune locali; attenzione al merge D9.
    - `normalizzaProgetto` (r.26-46), `normalizzaCitta` (r.48-66), `normalizzaMondo` (r.68-73): qui vanno i campi opzionali di D14.
    - `applicaProposta` (r.89-113), `ideeInPianiLocale` (r.187-200).
13. `src/components/PropostaView.tsx`: `PropostaView` (r.9). Da riusare per proposta e differenze.
14. `src/lib/score.ts`: `punteggio` (r.14-25). Formula attuale da riusare per D11.

R4/R5 — scena
15. `src/components/city-scene.ts`
    - `creaScena` (r.20); `edificio()` (r.150-285): cartello "?" del lotto vuoto (r.166-170), impalcature per tappe `dafare` / `chiarire` (r.201-221), gru (r.236-246), tetto e antenna per livelli 4-5 (r.247-258), sprite delle lacune (r.264-277), lampadina delle idee (r.279-283).
    - Strade tra collegamenti (r.324-337): è il punto da sostituire con i collegamenti tematici (D6).
    - Paesaggio con `zoneCitta` (r.341-349).
16. `src/components/city-layout.ts`: `layoutCitta` (r.28); `zoneCitta` (r.48-60) trasforma i collegamenti in segmenti vietati (r.55-60); `altezzaSemplice` (r.69).
17. `src/components/world-scene.ts`: `creaMondo` (r.41); strade tra città (r.109-129); cartelli semplificati (r.217).
18. `src/components/landscape.ts`: tipo `Zona` (r.33-36), `COLORI_PAESAGGIO.ponte` (r.172), helper `ponte` (r.560). Riusa questi elementi per i ponti, senza introdurre una palette nuova.
19. `src/lib/stili.ts`: `STILI` e `AMBITI`, la palette di riferimento per i collegamenti tematici.

Graphify
20. `.claude/agents/graphify-agent.md`: regole su code-only, esclusioni, niente installazioni automatiche, comandi da verificare con `--help`. Nel repository non esiste `graphify-out/`: lo schema reale di `graph.json` e la disponibilità del CLI su questa macchina NON sono verificati (vedi P0b).

Test: nel repository non ci sono test automatici. Il comportamento da verificare è quello di C1-C10. Non creare test senza una richiesta esplicita.

## Vincoli
- Aree modificabili, secondo l'ownership del contratto P1:
  - `src/app/page.tsx`, `src/components/` (MondoView, CittaView, PropostaView, EdificioForm, city-scene, city-layout, world-scene se confermato, file nuovi proposti);
  - `src/app/api/` (route nuove, `stato`; rimozione di `analizza` secondo D10);
  - `src/lib/` (types, mondo, parse-vault solo per la rimozione di `analisiLocale`, moduli nuovi proposti);
  - `src/app/*.css`, `public/esempio/` (rimozione secondo D10).
- La cartella collegata dall'utente si apre solo in lettura, salvo l'output di Graphify secondo D3. L'app non modifica il codice dell'utente, `.gitignore` o configurazioni.
- Nessuna perdita o riscrittura dei dati in localStorage, nessuna migrazione distruttiva, nessun cambio della chiave.
- Nessuna dipendenza npm nuova e nessuna installazione di Graphify senza approvazione esplicita dell'utente. Per i processi usa i moduli Node integrati.
- Non eseguire `npm run dev`, `build`, `lint`, typecheck, test, né Graphify su cartelle dell'utente, senza un'autorizzazione esplicita dell'utente: la parola "verifica" da sola non basta (WORKFLOW.md). Se l'autorizzazione manca, consegna un elenco di controlli manuali da far eseguire all'utente.
- Non modificare l'istanza dell'app in esecuzione.
- Non dichiarare il grafo completo né le relazioni `INFERRED` come fatti.

## Fuori scope
- Pubblicazione online dell'app con collegamento di cartelle remote (GitHub, upload).
- Watch automatico della cartella.
- Verifica di rete degli URL di deploy.
- Estrazione semantica di Graphify su documenti o media.
- Nuovi stili o temi (per esempio "giungla") senza conferma.
- Account o backend dati.
- Modifica del codice dell'utente da parte dell'app.
- Classifica o premi oltre la formula `punteggio()` (salvo D11-B).
- Benchmark, che si fanno solo su richiesta esplicita.

## Comportamento per input incompleto
Se una decisione D1-D14 non è confermata, il pacchetto che ne dipende resta BLOCKED nel TaskState con il motivo. Non applicare l'opzione consigliata in silenzio. Se un riferimento di riga non corrisponde più, cerca il simbolo per nome e segnala la differenza. Se lo schema reale di Graphify contraddice il contratto, fermati e torna all'architect.

## Checkpoint finale (per ogni owner, poi integrato dalla chat principale)
- Pacchetto e R-ID coperti; stato READY / DONE / BLOCKED per ogni criterio C.
- File toccati (esistenti, nuovi, rimossi), con una sintesi per file e le personalizzazioni preesistenti preservate.
- Decisioni applicate (D-ID e opzione).
- Controlli svolti: comando o metodo ed esito. Dichiara esplicitamente cosa non è stato eseguito per mancanza di autorizzazione.
- Rischi residui (sicurezza dei processi, privacy, dimensione dei grafi, compatibilità dei dati, Windows/percorsi), blocker e prossimo destinatario.
