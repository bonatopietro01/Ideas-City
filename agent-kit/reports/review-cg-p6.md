# Review P6 — contesto, Gantt, agente (R13–R19) — reviewer — 2026-11-30

Profondità: DEEP (letture da disco, dati persistiti, file consegnati a un agente esterno). Sola lettura del codice; tsc/lint non ripetuti. Destinatario: chat principale.

## Verdetto: CHANGES_REQUIRED (1 IMPORTANTE da correggere; nessun BLOCKER)

## Rilievi

### IMPORTANTE-1 — Lo stato scritto dall'agente sovrascrive le modifiche fatte nell'app dopo il download
- File: `src/lib/lavoro.ts:284-303` (`applicaStatoAgente`), richiamata da `src/lib/gantt.ts:165` (`dopoAggiornamento`).
- Scenario: l'utente scarica lo ZIP (piano-gantt.json contiene lo stato di tutte le voci). Poi segna nell'app la voce X come `fatto` (o `da-chiarire`). L'agente lavora sulla voce Y e riscrive piano-gantt.json cambiando solo Y. Alla rilettura l'impronta cambia e la funzione applica lo stato di **tutte** le voci del file: X torna `da-fare`, `statoDa: "agente"` e "stato" esce da `modificata`. La modifica dell'utente si perde senza avviso (l'avviso conta X tra le "aggiornate dall'agente").
- Correzione mirata: applicare solo le voci il cui stato nel file è diverso dallo stato serializzato al momento del download (salvare una base, ad esempio gli stati in `Gantt` al download), oppure non toccare le voci con `modificata` che include "stato" ed è successiva a `scaricato`, segnalandole come conflitto.
- Owner: ai-engineer (P2).

### MINORE-1 — `origine.script` obsoleto dopo la rianalisi
- `src/lib/rianalisi.ts:299`: `...(o.script ? { script: o.script } : {})` su `...c.origine`. Se gli script spariscono da package.json, restano quelli vecchi e l'AGENTS.md (`controlliProgetto`) elenca comandi che non esistono più. Owner: ai-engineer.

### MINORE-2 — Maniglie del Gantt senza `onPointerCancel`
- `src/components/Gantt.tsx:221,225`: solo il corpo della barra (riga 215) azzera `drag`/`anteprima` su pointercancel. Al tocco (scroll di sistema, gesto interrotto) l'anteprima può restare sospesa fino al tocco successivo. Owner: frontend.

### MINORE-3 — Impalcature su mobile: diagonali ogni 4 piani
- `src/components/altezza.ts` (cantiere): il contratto §10 chiede tavole e diagonali "a piani alterni" su mobile; il checkpoint P5 dichiara diagonali ogni 4 piani. Scostamento estetico/di prestazioni da confermare o allineare. Owner: P5.

### MINORE-4 — `InstancedMesh` non liberata con `dispose()`
- `src/components/altezza.ts:132` e `city-scene.ts:780-787`: il traverse libera geometria e materiale ma non chiama `InstancedMesh.dispose()` (buffer `instanceMatrix`/`instanceColor`). Con `renderer.dispose()` a fine scena l'impatto è limitato; diventa un leak reale solo se in futuro i palazzi si ricostruiscono senza distruggere la scena. Owner: P5.

### MINORE-5 — `normLavoro` non limita i dati letti da localStorage
- `src/lib/mondo.ts:300-305`: `datiPianoGantt` non tronca `stati` (≤500) né le stringhe `id`/`messaggio`, diversamente da `datiProgresso`. Rischio basso (dati locali), ma incoerente con i limiti del parser. Owner: ai-engineer.

## Verificato senza rilievi
- **Letture PROGRESSO.md / piano-gantt.json** (`grafo-citta.ts:167-185`, `percorso.ts:410-445`): `leggiDentroRadice` con realpath dentro la radice (symlink e junction risolti, uscita → null), solo file regolari, niente NUL, letti MAX+1 byte (16 KB / 256 KB) → `troppo-grande`; nomi fissi relativi, nessun percorso assoluto nella risposta; solo origini `cartella` di tipo `progetto`. AGENTS.md/CLAUDE.md solo testati con `dentroRadice`, mai letti. Resta un TOCTOU teorico tra realpath e open, accettabile in locale.
- **File dell'agente** (`agente.ts`): frontmatter valido (`name` = slug `[a-z0-9-]`, `description` come stringa JSON, `model: inherit`, niente `tools`); skill con `name` = cartella; nessun percorso assoluto (né `origine.percorso`), nome progetto filtrato con `contieneSegreto`; "una voce per sessione, poi fermati" ripetuto in AGENTS.md, agente e skill; skill di sola lettura dichiarate; collisioni AGENTS/CLAUDE gestite. Piccola incoerenza testuale: AGENTS.md passo 6 "Commit" vs agente "Commit (se il progetto usa git)" — non bloccante.
- **zip-store** (`zip-store.ts`): local header, central directory ed EOCD con offset e dimensioni corretti, flag UTF-8 0x0800, CRC-32 standard, data DOS limitata 1980–2107; nomi validati (whitelist, niente `/` iniziale, `\`, `:`, `.`/`..`, vuoti, duplicati), limiti 64 file / 2 MB; contatori 16 bit sicuri entro i limiti.
- **Riconciliazione** (`gantt.ts:102-162`): voci utente intatte; campi in `modificata` non sovrascritti; voci accettate mai cancellate (sparite → `sparita`); proposte rifiutate non tornano; nuove voci dipendono solo da voci esistenti (nessun ciclo nuovo). I `dipende` verso proposte rimosse restano pendenti ma vengono puliti da `normGantt` al salvataggio, che rompe anche i cicli (`rompiCicli`).
- **Migrazione** (`mondo.ts:438-456`, `rianalisi.ts:305-310`, `aggiornaOrigine`): `gantt` e `lavoro` sopravvivono a `normalizzaCitta`; la rianalisi conserva `gantt` via `...c` e sostituisce `lavoro` solo se riletto; `Mondo.versione` invariata, campi facoltativi.
- **Gantt ↔ scena**: per contratto le impalcature derivano dal piano (`pp.impalcature`), non dagli stati del Gantt; un `fatto` scritto dall'agente si vede in scena solo dopo la rianalisi (`voceDaConfermare` lo segnala). Coerente con §10.
- **Accessibilità**: barre `role=button`, `tabIndex`, `aria-label` completo, frecce/Maiusc+frecce/Invio; maniglie `aria-hidden` con alternativa da tastiera; Percorso con `aria-current` e testo `sr-only`.

## Non verificato
Nessuna prova nel browser (desktop e 375×812), né le prove HTTP §13 di P3 (junction, 300 KB, firma), né lo ZIP generato da `fileAgente` reale estratto: restano da eseguire in P6.
