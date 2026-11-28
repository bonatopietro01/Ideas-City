# Checkpoint P2b — backend (2026-11-26)

Stato: DONE, solo codice. Non compilato. Graphify non è stato eseguito su nessuna cartella; sono stati usati solo `--version` e `--help`.

## File
- **Nuovi in `src/lib/server/`:**
  - `errori.ts`: `ErroreProgetto(codice, messaggio, extra?)`, `STATUS_ERRORE`, `rispostaErrore`, `leggiRichiesta`, `controllaAnnullato`, `erroreAnnullamento`.
  - `locale.ts`: `HOST_LOCALI`, `cartelleLocaliAbilitate`, `richiediLocale`.
  - `percorso.ts`: `validaPercorso(input, { signal? })` → `{ reale, nome, fileCodice, gitignore, graphifyOut, avvisi }`; inoltre `dentroRadice`, `leggiDentroRadice`, `chiavePercorso`.
  - `graphify.ts`: `trovaGraphify`, `envFiglio`, `eseguiGraphify`, `statoGraphify`, `graphifyInCorso`.
  - `segnali.ts`: `raccogliSegnali`, `leggiPacchetto`, `leggiReadme`.
  - `progetto-grafo.ts`: `leggiGrafo`, `relazioniFile`, `pesiTraGruppi`, `riassumiFile`, `riassumiCommunity`, `riassumiGrafo`, `serializza`, `impronta`, `preparaProgetto`.
- **Nuove route:** `src/app/api/progetto/verifica/route.ts` (maxDuration 60), `src/app/api/progetto/grafo/route.ts` (maxDuration 300).
- **Modificati:**
  - `src/app/api/stato/route.ts`: `GET(req)` → `{ ai, cartelleLocali, graphify }`.
  - `package.json`: `dev` → `next dev --turbopack -H 127.0.0.1` (U1).

## Firme usate da P3
Le firme sono compatibili con P3:
- `preparaProgetto(radice, { signal? })` → `{ riassunto, impronta, testo, relazioni (tutte), file (tutti), segnali, nome, graphify, invio }`;
- `pesiTraGruppi(...)` → `Record<A, Record<B, peso>>`.

P3 non passa `signal` a `preparaProgetto`.

## Esclusioni (§2.5)
Graphify 0.9.71 non ha un'opzione da riga di comando per escludere cartelle. Rispetta `.gitignore` e `.git/info/exclude` e ha anche un `.graphifyignore`, che però non viene usato perché toccherebbe il progetto dell'utente. Per questo il preflight restituisce un 422 `esclusioni-mancanti` bloccante, e il post-filtro in `leggiGrafo` resta sempre attivo.

## Deviazioni
- Timeout e annullamento sono gestiti nel modulo, per poter chiudere i processi con `taskkill /T`.
- Campi in più: `PercorsoValido`, `invio`, `ErroreProgetto.extra` (`cartelle`, `stderr`).
- `annullato` restituisce 499.
- Vengono rifiutati i percorsi che risolvono in UNC.
- "placeholder" seguito da `=` o `:` non conta come stub.
- `homepage` conta come URL dichiarato se non punta a host di codice o a localhost.
- `leggiGrafo` accetta anche `edges`.
- Nel riassunto i tagli procedono a passi del 10%.

## Rischi da verificare
- Typecheck: gli overload di `execFile` e `leggiRichiesta` generica con zod v4.
- `.gitignore` in una cartella che non è un repository git.
- Il wrapper uv con l'env ridotto (forse servono `SystemDrive`/`ComSpec`).
- `req.signal` in Next 15.
- Nomi di file non ASCII.
- La calibrazione del timeout.
- Il 422 scatta anche quando `node_modules` è ignorato da un `.gitignore` in una sottocartella.
- **Falsi positivi di stub:** la regola delle 12 righe colpisce anche route brevi legittime, e per le feature collegate il deploy diventa "no".
- `scripts/avvia.ps1` controlla `localhost:3000`, che deve risolvere su IPv4 (file fuori dal perimetro).
