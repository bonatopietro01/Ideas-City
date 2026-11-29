# Checkpoint P4 — UI (frontend) · Focus Graphify: DONE (statico; browser da fare in P6)

Contratto: `contratto-p1-focus-graphify.md` §1, §2, §9 (dettagli UI). Nessun commit, nessuna dipendenza nuova, nessuna chiamata a Claude, nessun revert. Non toccati: city-scene.ts, world-scene.ts, altezza.ts, city-layout.ts, collegamenti-scene.ts, landscape.ts, src/lib/**.

## File
- `src/components/Edifici.tsx` (nuovo): pannello Edifici da `PianoCitta` (riga: nome, `L{effettivo}` + badge stima locale/dal contesto/corretto, stato, file, test sì/no, TODO, primo passo, "adesso"); ordine Piano (`piano.ordine`) o Livello; esclude `nascosto`; clic → selezione.
- `src/components/PianoCitta.tsx` (nuovo, export `PannelloPiano`, `testoPasso`): "Adesso: <palazzo>", ordine di lavoro, passi con file e "Copia" (testo + file) per ogni passo.
- `CittaView.tsx`: `pianoCitta` in `useMemo`; testata con livello città + frase D4 e data `origine.grafo.aggiornato`; "Vedi grafo" in evidenza; chip con livello effettivo; pannello Edifici/Piano (aside a schede); scheda palazzo con livello effettivo, fonte, motivo, scarto "stima dal codice: X · dal contesto: Y", "Correggi il livello" (scrive `livelloUtente`) e "Ripristina stima", prossimi passi con file, "Aggiungi un'idea" con palazzo fissato; legenda C6.2; città in pausa: badge, pulsanti disabilitati con title "In pausa" (Aggiorna, Rianalizza, Contesto, Vedi grafo, Aggiungi idea, Modifica città/palazzo, Collega), banner "cartella cambiata" nascosto, nessuna lettura del contesto remoto; il prompt del Contesto ora è `promptPiano` (C5.3).
- `AggiungiIdea.tsx`: prop `palazzo`/`piano`; con palazzo usa `collocaIdea` e salva `integrazione.{palazzo, collocazione, passo, file}`; senza palazzo resta `stimaIdea`.
- `VistaGrafo.tsx`: Obsidian solo con `FUNZIONI.obsidian`; iframe con `onLoad`/`onError` e timeout 8 s → "Apri in una scheda" (stesso URL del token); errori con `messaggioErrore`.
- `CollegaProgetto.tsx`: `SCELTA_TIPO = FUNZIONI.documenti || FUNZIONI.attivita`; spento → niente scelta del tipo, niente file singolo né suggerimento di tipo, `tipo` sempre `"progetto"`; errori via `messaggioErrore`.
- `MondoView.tsx`: badge "In pausa" nella lista; "Rianalizza tutte" salta le città in pausa e le conta; "Unisci" disabilitato (title "In pausa").
- `Riepilogo.tsx`: "· in pausa" accanto al nome.
- `progetto-client.ts`: `messaggioErrore(e)` (graphify-assente → "Installa Graphify e riavvia l'app."; graphify-errore → "Graphify si è fermato: riprova o guarda il log del server.").
- `src/app/mondo.css`: stili di badge, pannello, righe, passi (in fondo al file). `page.tsx`, `PannelloContesto.tsx`, `PropostaView.tsx` non modificati (non serviva).

## Controlli
- `npm run lint` → 0 errori (1 warning `FH` in city-scene.ts, di P5).
- `npx tsc --noEmit` → 0 errori nei file P4; restano errori in `city-layout.ts` (percorso/corsia) e `collegamenti-scene.ts` (`dest`), file di P5b in lavorazione parallela.
- NON eseguiti: tutti i controlli nel browser di §11 P4 (nessun dev server autorizzato). Resa visiva, layout mobile del pannello e sincronizzazione con la scena non osservati.

## Rischi / note per P5 e P6
- Selezione: riusa `sel` + `scena.seleziona(id)` esistente; nessun metodo nuovo richiesto alla scena.
- Badge "In pausa" sull'etichetta 3D del mondo: è in `world-scene.ts` (P5) — da aggiungere lì se richiesto; in P4 c'è solo nella lista HTML.
- Pannello Edifici aperto di default in basso a sinistra sopra la legenda: su schermi bassi può sovrapporsi; su mobile si nasconde con la scheda aperta.
- `livelloUtente` scritto via `salvaProgetto`: la sopravvivenza dopo "Aggiorna dalla cartella" dipende da `applicaRianalisi` (P2), da verificare in P6.
- "Elimina idea" resta attivo anche in città in pausa (non è nell'elenco §2).

## Blocker
Nessuno. Prossimo destinatario: chat principale (P6 verifica nel browser).
