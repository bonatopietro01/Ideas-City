# Checkpoint P5b — Layout (collegamenti R9, spiaggia C9.2) — frontend, 2026-11-29

## Fatto
- `src/components/city-layout.ts`
  - `LATO_LOTTO` 7 → 8.5 (lotto 7, vicolo 1.5).
  - `strade` ha in più l'anello perimetrale a `STRADA_ISOLATI/2` (entra in `zoneCitta` e viene disegnato da city-scene come le altre strade).
  - Nuovo `LayoutCitta.rete { nodi, archi }`: bordi delle celle (bordi d'isolato prolungati nella fascia libera di colonna/riga fino a strade e anello), strade, anello e 4 accessi per palazzo (dal centro di ogni facciata a `STACCO_FACCIATA` fino alla linea della cella). Gli incroci vengono spezzati in modo deterministico (`costruisciRete`).
  - `collegamentiCitta`: con relazioni prova prima la forma tematica (retta/curva, come prima) → `percorso: "diretto"`. Se fallisce, o se non ci sono relazioni, usa Dijkstra tra gli accessi di A e B (lunghezza + 2 per svolta + 1.5 × uso dell'arco, heap con parità sull'indice minore) → `percorso: "rete"`. Gli archi che toccano le insegne (allargate di mezzo vicolo) o un corpo vengono esclusi. Il fallback centro-centro è stato eliminato: senza percorso il tratto non si disegna.
  - Corsie: 0/1/2 per arco nell'ordine di elaborazione, raggruppamento oltre 3, spostamento `(corsia − (n−1)/2)(2hw+0.15)` limitato a `0.75 − hw − 0.05`. Nuovi campi `percorso`, `corsia`, `stile`. Nuovi export: `LARGHEZZA_DEBOLE = 0.35`, `mezzaLarghezza`, `collisioniRete(l, c)`. Quest'ultima conta i tratti `rete` che toccano, senza margine, lotti di altri palazzi, insegne o corpi, e deve restituire 0.
  - Rimosse `pianiDi` e `altezzaSemplice` (grep: nessun import residuo; `altezza.ts` ha la sua).
- `src/components/collegamenti-scene.ts`: un gruppo per tratto. I tratti `rete` diventano un nastro a terra (y 0.12, raccordi di 0.6). Quelli dal grafo hanno il colore `bordo` dello stile di partenza con un bordo chiaro sotto; i deboli sono grigi, larghi 0.35 e tratteggiati (0.8/0.5), in un'unica geometria. I tratti `diretto` restano invariati. Nuova `evidenzia(id)`: opacità 1/0.2, `null` ripristina; alla prima chiamata clona i materiali del Kit per ogni tratto e li libera in `dispose`.
- `src/components/city-scene.ts`: una sola riga in `seleziona`, `coll.evidenzia(id && registro[id] ? id : null)`.
- `src/components/landscape.ts`: `LARGHEZZA_SPIAGGIA = 4`. L'acqua è una Shape per settore (arco r0 con raccordi di raggio 2, lati radiali, arco rE). La sabbia è una Shape per costa, con i mari a meno di 2W uniti anche a cavallo di 0/2π (ring completo se coprono tutto il giro): arco a r0−W, lati spostati di W/r campionati ogni ≤2, estremità con smoothstep, y 0.02 sotto l'acqua per tutta la larghezza. `inCosta` (mare + spiaggia) sostituisce `inMare` in `liberoTerra`, monti e laghi; i laghi restano controllati con il raggio 1.45·r (> riva 1.14) contro `zoneCitta`, che include anello e tratti `rete`.

## Controlli
- `npx tsc --noEmit`: 0 errori (anche nei file di P4).
- **Non eseguiti** (servono server e browser, P6): screenshot prima/dopo desktop e mobile, evidenziazione al clic, spiaggia su città `mare` e su fusione con due mari, `collisioniRete` = 0 in console.

## Rischi
- Gli accessi sud dei palazzi in ultima riga sono spesso esclusi perché l'insegna copre il bordo inferiore; i percorsi passano dagli altri lati. Se un palazzo resta senza accessi liberi, il collegamento non viene disegnato: va controllato in P6.
- I tratti `diretto` usano ancora il controllo con margine sui cerchi dei lotti, come prima.
- Il "lotto" escluso dal controllo è solo quello dei due palazzi collegati, perché il tratto parte dalla loro facciata.
- Le città sono circa il 20% più larghe e gli screenshot del mondo cambiano.

## Blocker
Nessuno. Prossimo destinatario: chat principale (poi P5c).
