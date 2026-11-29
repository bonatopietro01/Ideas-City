# TaskState — Focus Graphify (solo codice)

Prompt: `agent-kit/prompts/focus-graphify-codice.md` (R1–R11, D1–D8, P0–P6). Coordinatore: chat principale. Aggiornato: 2026-11-29.

## Decisioni (P0 — DONE)
Il 2026-11-29 l'utente ha confermato "Sì, tutto consigliato": D1–D7 nell'opzione consigliata del prompt.

## Pacchetti
| Pacchetto | Owner | Dipende da | Stato | Checkpoint |
|---|---|---|---|---|
| P0 Decisioni | chat principale | — | DONE | sopra |
| P1 Contratto | architect | P0 | DONE (READY, 2026-11-29) | contratto-p1-focus-graphify.md — flag FUNZIONI, D3/D4 con soglie, piano.ts, D6, D7 su `segnali.nodi`, rete stradale + LATO_LOTTO 8.5, spiaggia a Shape, 6 stili, ownership P2–P5c. Nessun controllo eseguito (sola analisi). |
| P2 Server | backend | P1 | DONE (2026-11-29) | checkpoint-fg-p2.md — funzioni.ts, livello.ts, tipi §3, in-pausa 410 su route progetto/* e obsidian, percorso solo codice, segnali+nodi+livello D3 in proposta, normalizzazione e rianalisi. tsc OK, graphify update OK; controlli HTTP non eseguiti (P6). |
| P3 Piano e idee | ai-engineer | P1 | DONE (2026-11-29) | checkpoint-fg-p3.md — piano.ts (pianoCitta, D5–D7), collocaIdea, promptPiano; tsc OK, prova node su città sintetica OK; prova su proposta reale IdeasCity da fare in P4/P6. |
| P4 UI | frontend | P2, P3 | DONE (2026-11-29, statico) | checkpoint-fg-p4.md — Edifici.tsx, PianoCitta.tsx, CittaView (livello+frase, Vedi grafo, scheda con correzione e idea per palazzo, legenda C6.2, in pausa), VistaGrafo (no Obsidian, iframe 8 s), CollegaProgetto solo codice, MondoView in pausa. lint OK; tsc OK sui file P4 (errori residui solo in file P5b); browser non eseguito (P6). |
| P5 Scena (impalcature, altezza) | frontend | P1, P3 | DONE (2026-11-29) | checkpoint-fg-p5.md — altezza.ts (pila D7 accesi/spenti, impalcature rosse, budget mobile, altezzaSemplice), city-scene e world-scene su pianoCitta/effettivo; tsc OK; screenshot da fare in P6. |
| P5b Layout (collegamenti, spiaggia) | frontend | P1 | DONE (2026-11-29, statico) | checkpoint-fg-p5b.md — LATO_LOTTO 8.5, anello, `rete` (vicoli+strade+anello+4 accessi per palazzo), Dijkstra con svolte e condivisione, corsie, `percorso`/`corsia`/`stile`, `collisioniRete`; nastri a terra (grafo pieno con bordo, deboli tratteggiati), `evidenzia` collegata in `seleziona`; spiaggia a Shape continua con coste unite; `inCosta` per monti/laghi/alberi; rimosse `pianiDi`/`altezzaSemplice`. tsc OK; screenshot e controllo `collisioniRete` in console da fare in P6. |
| P5c Stili nuovi | frontend | P1, P5 | DONE (2026-11-29, statico) | checkpoint-fg-p5c.md — savana, polo, cinese, russo, americano, italiano in `Stile`/`STILI` con `amplificato` (forma e tetto per fascia, facciata su canvas, decori, alberi, aurora, neve, terreno2, attrezzi); sagome e decori istanziati in city-scene, piani tondi e colore impalcature in altezza.ts, 6 forme in collegamenti-scene, 8 alberi + decori + aurora in landscape, `TETTO_MONDO` in world-scene, campioni dei tetti in ui.tsx. tsc OK; screenshot desktop/mobile per stile e aurora con reduced-motion da fare in P6. |
| P6 Verifica | chat principale + reviewer | P2–P5c | TODO | — |

## Note
- Il lavoro "second brain" (taskstate-second-brain.md) non è committato: va preservato.

## P6 — Review e prova nel browser (2026-11-29)
- Review: APPROVED, 3 rilievi MINORI (vedi review-fg-p6.md): collegamenti che spariscono senza segnalazione se manca un percorso; InstancedMesh senza dispose esplicito; rischi visivi degli stili nuovi.
- Prova nel pannello del browser (dev server, porta 3001):
  - "Nuova città" chiede solo la cartella del codice. IdeasCity → verifica OK (64 file di codice), Graphify OK, proposta con 14 palazzi (8 MVP, tutti L3: nessun test, come previsto).
  - Città creata in stile Italiano: palazzi in pietra con colonne, guglie e rosoni; pannello Edifici con "adesso" (Errori), stato, file, test; chip con il livello; legenda nuova; nessun errore in console.
  - Problemi visti:
    - testo di stato della città in alto a sinistra sovrapposto ai chip;
    - etichetta "Cantiere · 3/5 piani" coperta dalla barra dei pulsanti;
    - "Vista città" e la rotella non allontanano la camera: con palazzi alti la città non si vede intera;
    - il messaggio della pagina iniziale dice ancora "da una cartella o da un file".
  - "Vedi grafo": iframe vuoto nel pannello (stesso limite di prima); il ripiego "Apri in una scheda" non è comparso nei 6 s osservati.
- Non verificati: altri 5 stili, mobile, reduced-motion, 410 dalle route, livelloUtente dopo l'aggiornamento, idea per palazzo, screenshot di collegamenti e spiaggia dall'alto.

## Correzioni della chat principale dopo P6 (2026-11-29)
- `city-scene.ts`: la distanza della vista d'insieme tiene conto del palazzo più alto (piani previsti + impalcature); `maxDistance` cresce di conseguenza.
- `mondo.css`: la frase della città ha uno sfondo e non si confonde più con la scena e i chip.
- `MondoView.tsx`: testo iniziale "dalla cartella di un progetto di codice".
- `npx tsc --noEmit`: 0 errori. Nel browser la frase leggibile è verificata. La camera no: il pannello del browser era nascosto, quindi la scena 3D non si ridisegnava (l'animazione si ferma quando il pannello è nascosto). Resta da guardare con il pannello visibile o nel browser dell'utente.

- R12 / C12.5 collegamenti (frontend, 2026-11-29): nastri in rilievo smussati, raccordi 0,75, frecce animate lente (ferme con reduced-motion), deboli leggeri, evidenziazione con alzata e bagliore. Solo collegamenti-scene.ts; tsc 0 errori; resa non vista. Vedi checkpoint-fg-r12-collegamenti.md.
- R12 / C12.1–C12.4, C12.6 grafo veloce (backend + frontend, 2026-11-29): "Vedi grafo" apre la vista per palazzi in SVG (nessuna rete, nessuna simulazione); "Grafo completo" = pagina leggera generata dal server con layout deterministico salvato in graphify-out/aideacity/aideacity-layout.json (ricalcolo solo se cambia l'impronta di graph.json), physics spenta, archi dritti, nascosti in drag/zoom. Layout 96–137 ms a caldo (984 e 1611 nodi), cache 4 ms. tsc e lint 0 errori; route HTTP e resa nel browser non provate (dev server non raggiungibile dalla sandbox). Vedi checkpoint-fg-r12-grafo.md.

## R12 — prova nel browser (2026-11-29, chat principale)
- `npx tsc --noEmit`: 0 errori dopo R12 e le correzioni sotto.
- Vista per palazzi: si apre subito (8 palazzi, 984 nodi, 1249 collegamenti); clic su "Errori" mostra 11 file con simboli e collegamenti evidenziati. Verificato.
- Grafo completo: la POST risponde 200, ma il pannello del browser blocca l'iframe (ERR_BLOCKED_BY_CLIENT), come prima. Non verificato a schermo.
- Correzione: un iframe bloccato scatta comunque "load", quindi il ripiego non compariva. Ora la pagina generata manda `postMessage({tipo:'aideacity-grafo-pronto'})` e `VistaGrafo.tsx` lo ascolta (controllando `e.source`); senza segnale entro 8 s compare "Apri in una scheda". Verificato: il ripiego ora compare.
- "Apri in una scheda" nel pannello risponde 403 (Sec-Fetch-Site): il pannello apre i link in nuova scheda come navigazione propria. Tolto `noreferrer` dal link; resta 403 nel pannello. Da verificare nel browser dell'utente; se resta 403, ammettere `sec-fetch-site: none` con `sec-fetch-user: ?1` per i soli token validi.
- Collegamenti della città (C12.5): solo controllo statico; lo schermo non era visibile.
