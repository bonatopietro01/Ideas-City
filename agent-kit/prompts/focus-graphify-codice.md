# Incarico: AIdeaCity — solo progetti di codice con Graphify (pianificare l'app, livello, palazzi, idee, impalcature)

<!-- Prompt preparato il 2026-11-29 dalla richiesta dell'utente. Il 2026-11-29 l'utente ha confermato D1–D7 nell'opzione consigliata ("Sì, tutto consigliato"). -->

## Contesto (istruzioni stabili)
Lavori sull'app AIdeaCity nella cartella corrente: Next.js 15, React 19, TypeScript, three.js, `zod`. Lo stato è in localStorage alla chiave `aideacity:mondo`. Graphify 0.9.71 è installato dall'utente ed è invocato da `src/lib/server/graphify.ts` senza shell.

Prima di iniziare leggi:
- `CLAUDE.md` e `agent-kit/WORKFLOW.md`;
- `agent-kit/reports/taskstate-second-brain.md` (stato attuale, cosa è verificato e cosa no);
- `agent-kit/reports/contratto-p1-second-brain.md` (contratto in vigore);
- `agent-kit/prompts/second-brain-semplice.md`, solo per capire le decisioni D1–D13 che questo prompt modifica.

La chat principale coordina i ruoli installati (architect, backend, graphify-agent, ai-engineer, frontend, reviewer, diagnostics) e tiene un solo TaskState, `agent-kit/reports/taskstate-focus-graphify.md`, con R-ID, criteri, owner, stato ed evidenze. Ogni owner:
- legge solo i file della propria consegna e verifica le conclusioni nel sorgente;
- preserva le modifiche non committate presenti nel working tree (il lavoro "second brain" non è ancora committato), senza revert;
- riporta solo i controlli svolti davvero.

## Richiesta dell'utente (parafrasi fedele)
"Per ora concentriamoci solo sul caricamento di un progetto con Graphify. Voglio incentivare l'uso di Graphify, quindi metti in pausa e togli le parti con altre feature, come Obsidian o le attività. Disattiva documenti e attività e verifichiamo che tutto funzioni e che sia utile per il codice. L'idea è incentivare ad avere un piano per il codice e far concentrare le persone, ora che si lavora con gli agenti, sulla pianificazione dell'applicazione. Dentro ogni città, una volta presentato un progetto, bisogna capire a che livello è il progetto, presentare la lista degli edifici, pianificare come svilupparli ed eventualmente aggiungere idee per ogni palazzo. Vedo che sono state tolte le impalcature: servono anche quelle, per capire su cosa bisogna lavorare."

## Obiettivo
Una città nasce solo da una cartella di codice analizzata con Graphify. Appena creata, la città risponde a tre domande:
1. **A che livello è il progetto?** Il livello (0–5, `LIVELLI` in `src/lib/types.ts`) si stima in locale dai segnali del codice e si motiva.
2. **Quali sono gli edifici?** È una lista leggibile dei palazzi (feature o moduli), ognuno con livello, stato e file principali.
3. **Su cosa si lavora e in che ordine?** È un piano di sviluppo per palazzo. Le impalcature mostrano a colpo d'occhio dove c'è lavoro aperto.

Per ogni palazzo si possono aggiungere idee e collocarle nel piano. Tutto il resto (documenti, attività, Obsidian) è in pausa: non si vede e non si raggiunge, ma il codice resta recuperabile.

## Cosa resta, cosa va in pausa, cosa cambia
- **Resta:**
  - mondo 3D e paesaggio;
  - "Nuova città" da cartella, verifica del percorso, Graphify (`update`, `export html`), proposta dei palazzi, rianalisi con le differenze;
  - "Vedi grafo" (iframe di `graph.html`), perché è il modo di incentivare Graphify;
  - collegamenti tra palazzi presi dal grafo;
  - idee (`Progetto.idee`, "Aggiungi un'idea") e lettura di `CONTESTO.md`;
  - sicurezza delle route: percorso validato, niente shell, env ripulito, esclusioni, protezione locale.
- **In pausa** (nascosto dall'interfaccia e non raggiungibile dalle route, codice tenuto; D1):
  - tipo di città "documenti": `src/lib/server/documenti.ts` e i rami `tipo === "documenti"`;
  - tipo di città "attività": monumenti (`monumenti.ts`, `monumenti-scene.ts`, `LIVELLI_ATTIVITA`) e i rami `tipo === "attivita"`;
  - export Obsidian: `src/app/api/progetto/grafo/obsidian/route.ts`, pulsante "Apri in Obsidian" in `VistaGrafo.tsx`, `export obsidian` in `graphify.ts`;
  - scelta del tipo di città in "Nuova città": il tipo è sempre `progetto`.
- **Cambia:**
  - livello del progetto e dei palazzi stimato in locale, con il motivo (R3);
  - lista degli edifici e piano di sviluppo nella città (R4, R5);
  - impalcature visibili anche senza `CONTESTO.md`, ricavate dal lavoro aperto (R6);
  - idee per palazzo collocate nel piano (R7).

## Requisiti e criteri di accettazione
R1 — Solo progetti di codice
- C1.1 "Nuova città" chiede solo una cartella di codice. Non mostra più la scelta del tipo né l'opzione file singolo o documenti.
- C1.2 Una cartella senza file di codice riconosciuti (`fileDiCodice` in `src/lib/progetto.ts`) produce un messaggio chiaro, ad esempio "Nessun file di codice: per ora AIdeaCity lavora solo con progetti di codice". Il mondo non cambia.
- C1.3 Le route accettano solo `tipo: "progetto"`. Una richiesta con `documenti` o `attivita` risponde con un errore chiaro (codice in `src/lib/server/errori.ts`) e non avvia processi.
- C1.4 Le città salvate di tipo documenti o attività non si perdono: restano nel mondo con l'etichetta "in pausa", in sola lettura (D2). Non vengono rianalizzate e non vengono cancellate.

R2 — Graphify al centro
- C2.1 Dopo la creazione, la città mostra in evidenza "Vedi grafo" e quando il grafo è stato aggiornato l'ultima volta.
- C2.2 "Aggiorna dalla cartella" rigenera il grafo con `graphify update` (senza LLM) e ricalcola palazzi, collegamenti, livello, piano e impalcature.
- C2.3 Se Graphify manca o fallisce, l'errore spiega cosa fare (installazione, percorso, log), senza dettagli interni o percorsi assoluti inutili.
- C2.4 Il grafo nell'iframe e vis-network da unpkg si verificano nel browser dell'utente (era rimasto non verificato). Se il client blocca l'iframe, il messaggio lo dice e offre di aprire `graph.html` in una scheda.

R3 — Livello del progetto
- C3.1 Ogni palazzo ha un livello 0–5 stimato in modo deterministico dai segnali già raccolti in `src/lib/server/segnali.ts` (test, TODO/FIXME, "non implementato", stub, deploy) e dalla struttura del grafo (numero di file, collegamenti). Le regole sono in D3.
- C3.2 La città ha un livello complessivo (D4) con una frase che lo motiva, ad esempio "Cantiere: 8 palazzi su 14 hanno codice, 3 hanno test, nessun deploy".
- C3.3 Se `CONTESTO.md` è valido, le milestone possono alzare o abbassare il livello stimato. Lo scarto si mostra ("stima dal codice: 3 · dal contesto: 4").
- C3.4 Il livello stimato è etichettato "stima locale". L'utente può correggerlo per palazzo e la correzione sopravvive agli aggiornamenti.

R4 — Lista degli edifici
- C4.1 Nella città c'è un pannello "Edifici" con una riga per palazzo: nome, livello, stato (fatto / in corso / da fare / da chiarire), numero di file, segnali principali (test sì/no, TODO aperti) e prossimo passo.
- C4.2 Si ordina per priorità del piano (default) o per livello. Un clic su una riga seleziona l'edificio nella scena e viceversa.
- C4.3 I palazzi nascosti restano esclusi, come oggi (`nascosto`).

R5 — Piano di sviluppo
- C5.1 Per ogni palazzo l'app propone i prossimi passi, ricavati in locale (D5): TODO e stub trovati nei file, test mancanti, palazzi isolati nel grafo, milestone aperte di `CONTESTO.md` collegate al palazzo.
- C5.2 La città mostra un ordine di lavoro: prima i palazzi MVP con lavoro aperto, poi gli altri. Indica il palazzo su cui lavorare adesso.
- C5.3 Il prompt copiabile per creare `CONTESTO.md` resta, ma è orientato al piano. Include la lista degli edifici, i livelli stimati e i passi aperti, così che l'assistente dell'utente (o i suoi agenti) produca milestone per palazzo. L'app non scrive `CONTESTO.md`.
- C5.4 Ogni passo del piano indica i file da cui partire (dal grafo), così si può passare direttamente a un agente di codice.

R6 — Impalcature
- C6.1 Le impalcature tornano visibili anche senza `CONTESTO.md`. Si montano sui palazzi con lavoro aperto secondo D6.
- C6.2 Il significato è coerente con la legenda: piano illuminato = fatto, piano spento = in corso, impalcatura = da fare, impalcatura rossa = da chiarire (come nell'INDICE della città originale). La legenda in `CittaView.tsx` va aggiornata di conseguenza.
- C6.3 Con un `CONTESTO.md` valido le impalcature seguono le milestone aperte del palazzo (comportamento attuale in `city-scene.ts` e `contesto.ts`), con un massimo di 3 piani.
- C6.4 Il budget mobile e `prefers-reduced-motion` restano rispettati.

R7 — Idee per palazzo
- C7.1 In ogni palazzo c'è "Aggiungi un'idea". L'idea si collega a quel palazzo, non a un'ipotesi da indovinare.
- C7.2 L'app stima in locale dove va nel piano: passo esistente, nuovo passo, MVP o dopo. Produce anche la riga copiabile per `CONTESTO.md`.
- C7.3 Un'idea accettata compare nel piano del palazzo come passo "da chiarire" (impalcatura rossa) finché non entra nel contesto.

R8 — Altezza dei palazzi dal grafo (D7)
- C8.1 Oggi i piani sono il livello (`pianiDi` in `src/components/city-layout.ts:247` restituisce `p.livello`), quindi ogni palazzo ha al massimo 5 piani. L'altezza deve invece dipendere da due misure:
  - **quanto è sviluppato** il palazzo: il livello stimato (R3), che decide quanti piani sono "fatti" (illuminati);
  - **quanto è grande** quella parte del progetto nel grafo di Graphify: nodi o file del palazzo, grado e collegamenti (`progetto-grafo.ts`, `grafo-citta.ts`). Questa misura decide l'altezza totale prevista.
- C8.2 Un palazzo grande e poco sviluppato è alto ma per lo più spento o con impalcature. Uno piccolo e finito è basso e tutto illuminato. Il rapporto tra piani fatti e piani previsti si vede a colpo d'occhio.
- C8.3 La scala è relativa alla città (dimensione rispetto al palazzo più grande), con un minimo e un massimo di piani fissati in D7, così che un progetto enorme non produca torri illeggibili e uno piccolo non resti piatto. Il budget mobile resta rispettato (meno dettagli per piano sopra una certa altezza).
- C8.4 La stessa regola vale nella vista mondo (`altezzaSemplice`) e nella vista città. L'altezza è deterministica e stabile tra un aggiornamento e l'altro se il grafo non cambia.
- C8.5 Gru, tetto, antenna e bandiera restano legati al livello (`LIVELLI`), non all'altezza.

R9 — Layout della città: collegamenti e paesaggio
Gli stili vanno bene come sono e non si cambiano. Si migliora la leggibilità dello spazio.
- C9.1 **Collegamenti tra palazzi.** Oggi `collegamentiCitta` (`city-layout.ts:171`) prova una linea retta e alcune curve; se tutte colpiscono un ostacolo ripiega su una "strada" retta da centro a centro che attraversa gli altri edifici. Da migliorare:
  - nessun collegamento attraversa un edificio, un lotto o un'insegna: se la forma tematica non passa, il percorso segue la griglia delle strade tra gli isolati (`l.strade`) invece di tagliare in diagonale;
  - i collegamenti partono e arrivano a una facciata, non al centro del palazzo;
  - i collegamenti paralleli o sovrapposti tra le stesse zone si raggruppano o si scostano, senza intrecci illeggibili;
  - lo spessore resta legato al peso (`classePeso`), e i collegamenti che vengono dal grafo di Graphify si distinguono a colpo d'occhio da quelli deboli;
  - al clic su un palazzo i suoi collegamenti si evidenziano e gli altri si attenuano.
- C9.2 **Spiaggia continua.** Oggi in `landscape.ts:423` la sabbia è un anello per ogni settore di mare, da `rI + 3` a `mare.r0 + 1.2`, e risulta spezzata tra un settore e l'altro e staccata dalla riva. La spiaggia deve essere una fascia continua che segue tutta la linea di costa: niente buchi tra i settori, niente sabbia che finisce prima dell'acqua, raccordi morbidi dove il mare finisce.
- C9.3 Si controlla allo stesso modo il resto del paesaggio: rive dei laghi, montagne e alberi non si sovrappongono a strade, collegamenti e lotti (`zoneCitta`) e non lasciano tagli netti.
- C9.4 Restano validi `prefers-reduced-motion`, il budget mobile, il clic sugli edifici e il layout del mondo senza sovrapposizioni.

R11 — Nuovi stili di città (D8)
Si aggiungono sei stili a quelli esistenti (`Stile` in `src/lib/types.ts:34`: citta, tech, mare, montagna, campagna, arte), che restano invariati. Ogni stile nuovo è "amplificato": non basta cambiare colore, servono forme dei palazzi, tetti, decorazioni, terreno, vegetazione, collegamenti tematici (`FORMA_PER_STILE`) e qualche dettaglio di paesaggio riconoscibile.
- C11.1 **Savana:** capanne di fango e paglia, tetti conici di paglia, recinti di rami (boma), terreno ocra e rosso, acacie a ombrello, baobab, erba alta. Livelli alti: case di fango a più piani con mura decorate e granai. Collegamenti: sentieri di terra battuta o ponti di corda.
- C11.2 **Polo Nord:** palazzi di ghiaccio traslucido, igloo per i livelli bassi, torri di ghiaccio con riflessi azzurri per quelli alti, terreno di neve, iceberg e lastre di ghiaccio nell'acqua, pini innevati, aurora boreale leggera nel cielo (ferma se `prefers-reduced-motion`). Collegamenti: ponti di ghiaccio.
- C11.3 **Cinese:** pagode a più tetti con gronde curve all'insù, tegole rosse o verdi, colonne rosse, lanterne, archi d'ingresso (paifang), giardini con stagni e ponti a schiena d'asino, bambù e ciliegi. Collegamenti: ponticelli curvi o muraglie basse.
- C11.4 **Russo:** cupole a cipolla colorate, torri a tenda, facciate a fasce rosse e bianche come le mura del Cremlino, isbe di legno intagliato per i livelli bassi, betulle e neve leggera. Collegamenti: viali con lampioni.
- C11.5 **Americano:** grattacieli di vetro a specchio con riflessi, profili a gradoni art déco, guglie e antenne, insegne luminose, piani illuminati di notte, griglia di strade larghe, taxi gialli e qualche parco alberato. Collegamenti: skybridge di vetro.
- C11.6 **Italiano:** palazzi in pietra con elementi romani (colonne, archi, timpani), gotici (archi a sesto acuto, rosoni, guglie) e rinascimentali (cupole, logge, facciate simmetriche), statue e sculture di pietra nelle piazze, fontane, cipressi e pini marittimi. La variante segue il livello: romano e gotico per i livelli bassi e medi, cupola rinascimentale per quelli alti. Collegamenti: archi e acquedotti di pietra.
- C11.7 Le regole di R8 valgono anche qui: l'altezza viene dal grafo e il livello decide piani fatti, impalcature, gru, tetto, antenna e bandiera. Ogni stile ha la sua versione di questi segnali (ad esempio una gru di legno nella savana), ma restano riconoscibili e coerenti con la legenda.
- C11.8 Tutto è fatto con primitive three.js e texture generate (come `facciata` in `city-scene.ts`), senza modelli o immagini esterne e senza dipendenze nuove. Il budget mobile resta rispettato: meno dettagli e geometrie condivise (instancing) per i particolari ripetuti.
- C11.9 I sei stili si scelgono come gli altri quando si crea o si modifica una città, e funzionano anche nella vista mondo e nelle fusioni (`accento`).

R10 — Nessuna regressione
- C10.1 Restano valide la creazione da IdeasCity (57 file di codice), la proposta, la rianalisi con le differenze e il mondo iniziale vuoto.
- C10.2 Nessuna dipendenza npm nuova e nessuna scrittura nella cartella dell'utente oltre a `graphify-out/`.
- C10.3 `npx tsc --noEmit` senza errori nei sorgenti. Va eliminato o rigenerato il riferimento alla route `costruisci` in `.next/types/validator.ts`.

## Decisioni
- **D1 Pausa: nascondere o cancellare — CONFERMATA (2026-11-29).** Consiglio: nascondere con un flag unico (es. `FUNZIONI = { documenti: false, attivita: false, obsidian: false }` in `src/lib/`), con le route che rifiutano i tipi in pausa. Il codice resta e si riattiva cambiando un valore. Alternativa: spostare i file in una cartella `in-pausa/`.
- **D2 Città salvate di tipo documenti o attività — CONFERMATA (2026-11-29).** Consiglio: restano visibili nel mondo, con l'etichetta "in pausa" e in sola lettura. Alternativa: nasconderle dal mondo senza cancellarle.
- **D3 Regole del livello per palazzo — CONFERMATA (2026-11-29).** Consiglio:
  - 0 = nessun file di codice;
  - 1 = solo stub o "non implementato";
  - 2 = codice con molti TODO o stub;
  - 3 = codice senza stub ma senza test;
  - 4 = codice con test;
  - 5 = test più segnale di deploy.

  L'architect fissa le soglie esatte in P1.
- **D4 Livello della città — CONFERMATA (2026-11-29).** Consiglio: la mediana dei livelli dei palazzi MVP, limitata a 4 se non c'è deploy.
- **D5 Claude per il piano — CONFERMATA (2026-11-29).** Consiglio: in questa iterazione tutto resta deterministico e senza chiave API (come D10 del prompt precedente). Il piano viene da segnali, grafo e `CONTESTO.md`. Un'eventuale analisi con Claude si valuta dopo aver verificato che il piano locale è utile.
- **D6 Impalcature senza contesto — CONFERMATA (2026-11-29).** Consiglio: il numero di piani di impalcatura per palazzo è il minimo tra 3 e il numero di passi aperti del piano (C5.1). Diventano rosse se il palazzo ha idee non integrate o passi "da chiarire".

- **D7 Altezza dei palazzi — CONFERMATA (2026-11-29).** Consiglio:
  - piani previsti = da 2 a 12, in proporzione alla radice quadrata dei nodi del palazzo nel grafo rispetto al palazzo più grande della città;
  - piani fatti = piani previsti × livello stimato / 5, arrotondato;
  - i piani non fatti sono spenti, e sopra l'ultimo piano fatto si montano le impalcature (D6).

  L'architect verifica in P1 quale misura del grafo è stabile (nodi, file o grado) e fissa le soglie.

- **D8 Nuovi stili — CONFERMATA nei contenuti (richiesta dell'utente, 2026-11-29).** Le proposte di dettaglio (collegamenti, varianti per livello, aurora) sono consigli del prompt e si possono rivedere guardando gli screenshot. L'architect fissa in P1 gli id (`savana`, `polo`, `cinese`, `russo`, `americano`, `italiano`).

## Pacchetti
| Pacchetto | Owner | Dipende da | Contenuto |
|---|---|---|---|
| P0 Decisioni | chat principale | — | Confermare D1–D7 con l'utente prima del resto. |
| P1 Contratto | architect | P0 | Flag delle funzioni, tipi per livello stimato, piano, passi e impalcature; regole di D3, D4, D6; perimetro dei file da toccare. |
| P2 Server | backend | P1 | Route che rifiutano i tipi in pausa; Obsidian disattivato; calcolo di livello e passi da `segnali.ts` e dal grafo; aggiornamento da cartella. |
| P3 Piano e idee | ai-engineer | P1 | Piano deterministico, ordine di lavoro, collocazione delle idee, prompt `CONTESTO.md` orientato al piano. |
| P4 UI | frontend | P2, P3 | "Nuova città" solo codice; pannello "Edifici"; piano; "Vedi grafo" in evidenza; idee per palazzo; città in pausa; legenda. |
| P5 Scena | frontend | P1, P3 | Impalcature senza contesto (D6), impalcatura rossa, coerenza con la legenda; altezza dal grafo (R8, D7). |
| P5b Layout | frontend | P1 | Collegamenti senza attraversamenti, lungo la griglia, con evidenziazione al clic; spiaggia continua; controllo del paesaggio (R9). Gli stili non cambiano. |
| P5c Stili nuovi | frontend | P1, P5 | Sei stili di R11, uno alla volta con screenshot a ogni stile. |
| P6 Verifica | chat principale + reviewer | P2–P5c | Review finale; prova nel browser su IdeasCity e su un secondo progetto di codice reale; prova di "Vedi grafo" nel browser dell'utente. |

## Verifica (cosa deve risultare vero alla fine)
- Creando una città da IdeasCity si vedono: livello complessivo motivato, lista degli edifici con livelli, piano con il palazzo "su cui lavorare adesso" e impalcature sui palazzi con lavoro aperto, il tutto senza `CONTESTO.md`.
- Con un `CONTESTO.md` valido livello, piano e impalcature seguono le milestone.
- "Aggiungi un'idea" su un palazzo la colloca nel piano e monta l'impalcatura rossa.
- I palazzi hanno altezze diverse in base alla grandezza nel grafo, e la parte illuminata segue il livello.
- Nessun collegamento attraversa un edificio e la spiaggia è continua lungo tutta la costa (screenshot prima e dopo, su desktop e mobile).
- I sei stili nuovi sono riconoscibili a colpo d'occhio, su desktop e mobile (uno screenshot per stile).
- Documenti, attività e Obsidian non compaiono nell'interfaccia, le route li rifiutano e le città vecchie restano "in pausa".
- "Vedi grafo" funziona nel browser dell'utente.
- Il TaskState riporta per ogni R-ID i comandi o le prove fatte e il loro esito. Ciò che non è stato verificato si scrive come non verificato.

## Autorizzazioni
- Consentiti: lettura e modifica del codice del repository; `graphify update` ed `export html` solo su IdeasCity e sulle cartelle che l'utente indica; `npx tsc --noEmit`; dev server e browser del pannello per le prove.
- Non consentiti senza una nuova richiesta: commit, installazione di pacchetti, chiamate a Claude, scrittura nelle cartelle dell'utente oltre a `graphify-out/`.

## Aggiunta del 2026-11-29 — R12 Grafo veloce e collegamenti più belli
Richiesta dell'utente: "C'è un modo per vedere il grafo più velocemente? Ci mette un sacco. Vai, e fai anche graficamente meglio i collegamenti."
Causa misurata: `graph.html` di Graphify (1,7 MB, 1611 nodi, 4081 archi) calcola il layout nel browser a ogni apertura (forceAtlas2Based, 200 iterazioni, `avoidOverlap: 0.8`, archi `smooth: continuous`) e scarica vis-network da unpkg. Il server serve il file già pronto.
- C12.1 **Vista per palazzi (iniziale):** "Vedi grafo" apre subito un grafo con un nodo per palazzo (colore e nome del palazzo, dimensione = nodi nel grafo) e archi pesati tra palazzi. Si apre in meno di un secondo.
- C12.2 **Dettaglio:** un clic su un palazzo mostra i suoi file e simboli principali, con i collegamenti verso gli altri palazzi.
- C12.3 **Grafo completo leggero:** resta raggiungibile ("Grafo completo"). Le posizioni sono calcolate una volta sul server dopo l'aggiornamento del grafo e salvate in `graphify-out/` accanto al grafo (ricalcolate solo se `graph.json` cambia). Nel browser niente simulazione all'apertura, niente `avoidOverlap`, archi dritti, archi nascosti durante trascinamento e zoom.
- C12.4 **Collegamenti più belli nel grafo:** spessore e opacità in base al peso, colore del palazzo di partenza (o sfumato tra i due), frecce piccole, archi deboli attenuati, evidenziazione dei vicini al passaggio o al clic.
- C12.5 **Collegamenti più belli nella città:** i nastri di `collegamenti-scene.ts` diventano più curati: bordi morbidi, curve raccordate, freccia o segno di direzione discreto, spessore secondo il peso, colore dello stile; i tratti deboli restano leggeri. Restano valide le regole di R9 (nessun attraversamento) e il budget mobile.
- C12.6 Stessa sicurezza della vista attuale: solo in locale, nessun percorso assoluto esposto, CSP invariata (unpkg solo per vis-network@9.1.6), nessuna dipendenza nuova, nessuna chiamata a Claude.
