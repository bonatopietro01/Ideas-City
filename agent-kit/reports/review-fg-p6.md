# Review P6 — Focus Graphify — reviewer, 2026-11-29

Profondità: DEEP mirata (route, sicurezza, persistenza, risorse three.js). Sola lettura; non ripetuti tsc/lint (puliti nei checkpoint). Nessun controllo eseguito a runtime.

## Controlli confermati nel sorgente
- **Route e `in-pausa`:** `verifica`, `analizza`, `aggiorna`, `contesto`, `grafo`, `grafo/html` chiamano `controllaTipoAttivo(tipo)` subito dopo `leggiRichiesta` e prima di `validaOrigine`, `preparaProgetto` o `costruisciGrafoCitta`: con tipo in pausa non parte né preflight né Graphify. `grafo/obsidian:22` lancia `in-pausa` prima di leggere la richiesta. `analizza` ha `tipo` con default `"progetto"`; `verifica` ha `tipo` facoltativo, ma `validaOrigine` (percorso.ts:145-174), con `soloCodice`, rifiuta i file singoli, richiede codice e propone sempre `"progetto"`.
- **Niente shell:** `graphify.ts` usa `execFile`/`spawn` con `shell: false` e argomenti separati; `taskkill` ha un percorso assoluto di System32.
- **Percorsi nel piano:** `piano.ts:19` filtra i file di passi ed edifici con `percorsoSicuro`. Non c'è `v.reale` nel piano né nel prompt.
- **Persistenza:** `rianalisi.ts:225` (non accettato) cambia solo `segnali`; il ramo accettato parte da `...senzaRelazioni` di `v`, quindi `livelloUtente` e `idee` restano. `mondo.ts:279` normalizza `livelloUtente` con `livello05`.
- **Livello effettivo:** `piano.ts:67-70`: utente > contesto > stima, puro e deterministico.
- **Reduced-motion:** city-scene e world-scene chiamano `aggiorna` (aurora compresa) solo con `!RIDUCI`.
- **Dispose:** la traversata di city-scene libera geometrie, materiali e `map`; `emissiveMap` di vetro-specchio è la stessa texture di `map`. Landscape libera `istanze`, `geos` e `propri` (compresi gli ShaderMaterial dell'aurora). I materiali clonati da `evidenzia` vengono liberati in `coll.dispose`.
- **Regressioni sugli stili esistenti:** `tettoDi` restituisce `def.tetto` senza `amplificato`; `sagoma`/`decoriLotto` non vengono chiamati.

## Rilievi
1. **MINORE — city-layout.ts:445-446 (owner: frontend).** Se `rete.percorso` restituisce `null` (un palazzo senza accessi in `indice`, o una rete disconnessa), il collegamento sparisce senza traccia. Scenario: una relazione del grafo non viene disegnata e `collisioniRete` resta 0, quindi il problema non si vede. Correzione: ripiegare su `percorso: "diretto"` oppure contare i tratti scartati in una diagnostica di sviluppo.
2. **MINORE — city-scene.ts:198 (`ripeti` con `InstancedMesh`) (owner: frontend).** Le InstancedMesh si liberano solo tramite la traversata generica (geometria e materiale), non con `im.dispose()`. Con three ≥ r150 il buffer dell'istanziamento si rilascia col GC: non è un leak confermato, ma conviene allinearsi a landscape (`istanze.forEach(im => im.dispose())`).
3. **MINORE — checkpoint-fg-p5c, rischi aperti (owner: frontend / chat principale).** Le sovrapposizioni paifang/coni, la boma fuori da `zoneCitta`, gli artefatti di trasparenza del ghiaccio e la confusione fra calotta e tetto del livello 4 non sono verificate.

## Limiti (non verificati, a carico di P6 runtime)
- Risposte HTTP 410 reali, screenshot desktop/mobile dei sei stili, aurora ferma con reduced-motion, `collisioniRete(l, c) === 0` in console, vista mondo con `accento` di uno stile nuovo, prova del piano su una proposta reale di IdeasCity. Il budget mobile (`dimezza`, taxi 30/14, 2 nastri d'aurora) l'ho controllato solo nel codice.

## Verdetto
**APPROVED** per il codice: nessun BLOCKER né IMPORTANTE. L'accettazione di R8/R11 resta condizionata ai controlli runtime elencati sopra. Prossimo destinatario: chat principale.
