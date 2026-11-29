# Checkpoint P2 — Server (backend) · Focus Graphify: DONE (controlli runtime da fare in P6)

Contratto: `contratto-p1-focus-graphify.md` §1, §3, §4, §9. Nessun commit, nessuna dipendenza nuova, nessuna chiamata a Claude, nessun revert.

## File
- `src/lib/types.ts` (solo aggiunte, riga `Stile` non toccata): `Livello`, `SegnaliEdificio` (con `incompletiN`), `AnalisiEdificio.segnali?`, `Progetto.livelloUtente?`, `IntegrazioneIdea.collocazione?/passo?`, `OriginePasso`, `PassoPiano`, `LivelloPalazzo`, `StatoPalazzo`, `PianoPalazzo`, `PianoCitta`. Consegnati per primi a P3.
- `src/lib/livello.ts` (nuovo, puro): `livelloDaSegnali` (soglie D3, motivo deterministico), `livelloDaContesto` (C3.3), `livelloCitta` (D4, mediana bassa, tetto 4 senza deploy).
- `src/lib/funzioni.ts` (nuovo): `FUNZIONI`, `tipoAttivo`, `cittaInPausa`, `MESSAGGIO_SOLO_CODICE`.
- `src/lib/progetto.ts`: `CodiceErrore` + `"in-pausa"`.
- `src/lib/server/errori.ts`: `"in-pausa": 410`; helper `controllaTipoAttivo(tipo)`.
- `src/app/api/progetto/{verifica,analizza,aggiorna,contesto,grafo,grafo/html}/route.ts`: `controllaTipoAttivo` subito dopo `leggiRichiesta`, prima di `validaOrigine`. `grafo/obsidian`: `in-pausa` come prima istruzione con `!FUNZIONI.obsidian`.
- `src/lib/server/graphify.ts`: `eseguiGraphify` lancia `in-pausa` per `export-obsidian` con il flag spento.
- `src/lib/server/percorso.ts`: con documenti e attività in pausa, file singolo → `tipo-non-supportato` "Per ora AIdeaCity lavora solo con cartelle di codice."; cartella con `fileCodice === 0` → `senza-codice` con `MESSAGGIO_SOLO_CODICE`; `tipoProposto` sempre `"progetto"`.
- `src/lib/server/progetto-grafo.ts`: `ProgettoPreparato.nodiPerFile` + `contaNodiPerFile(grafo)`.
- `src/lib/server/analisi-locale.ts`: `segnaliEdificio(fonti, prep)` esportata; livello D3 in `analisiDeterministica`; `propostaProgetto` ricalcola segnali e livello sulle fonti finali dopo `postAnalisi` e scrive `analisi.segnali` e `analisi.base.livello`. `livelloDaConteggio` non è più usato qui (resta in `progetto.ts` per i documenti).
- `src/lib/server/prompt-progetto.ts`: `postAnalisi(out, ctx, { locale })`; con `locale` non azzera i palazzi fuori MVP. Ramo AI invariato.
- `src/lib/mondo.ts`: normalizzazione di `segnali` (scartati se un numero non è finito/≥0 o un array non è di stringhe; liste troncate a 5), `livelloUtente` via `livello05`, `collocazione` su insieme chiuso e `passo` stringa.
- `src/lib/rianalisi.ts`: `applicaRianalisi` copia sempre i `segnali` nuovi (anche se l'aggiornamento non è accettato); `livelloUtente` e `idee` restano da `v` (spread già esistente). `confrontaRianalisi` invariata (confronta `base.livello`).
- `src/lib/server/grafo-citta.ts`, `src/app/api/{idee,riassunto,stato}`: non modificati (non serviva).
- `.next/types`: già assente; nessun riferimento a `costruisci` nel perimetro di `tsc` (restano solo chunk di build in `.next/server`, fuori da tsc, si rigenerano al prossimo build/dev).

## Controlli
- `npx tsc --noEmit` → 0 errori (con i file di P3 nello stato attuale del working tree).
- `graphify update .` → grafo ricostruito: 1496 nodi, 3685 link, 91 community (graphify-out aggiornato).
- NON eseguiti (non autorizzati in questo incarico, che consentiva solo tsc e graphify update): chiamate HTTP locali a `verifica`/`analizza` con `documenti`/`attivita` (410), `obsidian` (410), cartella senza codice (422), proposta di IdeasCity con `segnali`/`nodi` e livelli 1–3, persistenza di `livelloUtente` dopo "Aggiorna dalla cartella". Da fare in P6 con dev server.

## Rischi
- `deploy` per D3 = `prep.segnali.deployProgetto` (progetto), non il deploy della feature: equivalente per la regola 5 perché gli incompleti bloccano già il 5.
- `segnali` aggiornati anche quando l'utente rifiuta "aggiornato:<id>": interpretazione di "copia sempre".
- `verifica` con città già salvate di tipo `documenti` che chiamano `aggiorna`/`contesto`/`grafo` ora riceve 410: la UI (P4) deve disabilitare quei pulsanti (§2).
- `in-pausa` lanciato dentro `eseguiGraphify` è un throw, non un `EsitoGraphify`: oggi lo chiama solo la route obsidian, già bloccata prima.

## Blocker
Nessuno. Prossimo destinatario: chat principale (P3 può usare types.ts/livello.ts; P4 può usare `cittaInPausa`, `FUNZIONI`, codice `in-pausa`).
