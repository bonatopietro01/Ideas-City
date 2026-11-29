# AIdeaCity

Trasforma un **progetto di codice** in una città 3D da pianificare. AIdeaCity legge la cartella con
Graphify: ogni parte del progetto diventa un palazzo, e la città
mostra a che livello è il progetto, su cosa lavorare adesso e in che ordine.

L'obiettivo è incentivare un piano per il codice: oggi, con gli agenti, conta soprattutto sapere cosa costruire e
in che ordine.

Tutto funziona in locale e senza chiamate a Claude: i file non escono dal computer.

## Avvio

Serve Graphify installato e raggiungibile dal terminale (`graphify --help`).

```powershell
npm install
npm run dev
```

Apri http://127.0.0.1:3000, premi **Nuova città** e incolla il percorso della cartella del progetto.

## Come si legge la città

| Nella città | Da dove viene |
|---|---|
| palazzo | una parte del progetto (feature o modulo), ricavata dal grafo di Graphify |
| altezza del palazzo | quanto è grande quella parte nel grafo (da 2 a 12 piani) |
| piani illuminati / spenti | quanto è sviluppata: livello stimato dal codice |
| impalcatura | lavoro da fare (TODO, codice incompleto, test mancanti, milestone aperte) |
| impalcatura rossa | qualcosa da chiarire (idea non integrata, palazzo isolato) |
| gru, tetto, antenna, bandiera | livello del palazzo: 0 Terreno → 5 Inaugurato |
| strade e collegamenti | dipendenze tra le parti, più spesse quanto più forte è il legame |

Il **livello** è una stima locale, che si può correggere a mano e che sopravvive agli aggiornamenti:

| Livello | Quando |
|---|---|
| 0 | nessun file |
| 1 | tutto incompleto |
| 2 | molti stub o TODO |
| 3 | codice senza test |
| 4 | codice con test |
| 5 | test e deploy |

Nella città trovi:
- il pannello **Edifici**, con livello, stato, file, test e prossimo passo di ogni palazzo;
- il **Piano**, con l'ordine di lavoro, il palazzo su cui lavorare adesso e i file da cui partire;
- **Aggiungi un'idea** per ogni palazzo: l'app la colloca nel piano e produce la riga da copiare nel contesto;
- **Vedi grafo**, che apre subito il grafo per palazzi; da lì si passa al grafo completo, con le posizioni dei nodi già
  calcolate sul server;
- **Aggiorna dalla cartella**, che rilegge il progetto con `graphify update` e mostra le differenze prima di applicarle.

### Contesto con milestone

Se nella radice del progetto c'è un `CONTESTO.md` valido, le sue milestone guidano il livello, il piano e le
impalcature. L'app non lo scrive: genera un prompt da copiare nel tuo assistente, che produce il file nel formato giusto.

### Stili

Città, Tech, Mare, Montagna, Campagna e Arte, più sei stili "amplificati":
- **Savana:** capanne di fango;
- **Polo Nord:** ghiaccio e aurora;
- **Cinese:** pagode;
- **Russo:** cupole a cipolla;
- **Americano:** grattacieli di vetro;
- **Italiano:** pietra romana, gotica e rinascimentale.

### In pausa

Le città di documenti e di attività e l'export per Obsidian sono in pausa (`src/lib/funzioni.ts`). Le città già salvate di
questi tipi restano visibili in sola lettura.

## Struttura

| Percorso | Contenuto |
|---|---|
| `src/lib/server/` | verifica del percorso, Graphify, analisi locale, segnali, vista del grafo (`grafo-veloce.ts`) |
| `src/lib/livello.ts`, `src/lib/piano.ts` | livello stimato, piano, ordine di lavoro, impalcature |
| `src/lib/idee-locali.ts`, `src/lib/contesto.ts` | collocazione delle idee, lettura di `CONTESTO.md` e prompt |
| `src/components/city-scene.ts`, `altezza.ts` | scena 3D della città e pila dei piani |
| `src/components/city-layout.ts`, `collegamenti-scene.ts` | isolati e rete dei collegamenti |
| `src/components/landscape.ts` | paesaggio |
| `src/components/world-scene.ts` | vista del mondo |
| `src/components/GrafoPalazzi.tsx`, `VistaGrafo.tsx` | grafo per palazzi e grafo completo |
| `agent-kit/` | prompt, contratti e report del lavoro con gli agenti |

## Roadmap

1. **Fatto:** pianificare un progetto di codice con Graphify (livello, edifici, piano, idee, impalcature).
2. **Prossimo:** riattivare documenti e wiki, e le attività.
3. **Città condivise:** account, città pubblicate con link, visita alle città degli altri.
4. **Punteggi e classifica annuale:** i premi di fine anno in Italia rientrano nei *concorsi a premio*
   (DPR 430/2001), quindi va verificato con un consulente prima del lancio.
