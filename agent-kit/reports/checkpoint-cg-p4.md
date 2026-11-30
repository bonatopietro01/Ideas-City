# Checkpoint P4 — UI (percorso, contesto, Gantt, agente) — frontend — 2026-11-30

Contratto: `contratto-p1-contesto-gantt.md` §4.4, §8.1, §8.6, §9, §13; note P4 di `checkpoint-cg-p2.md`, risposta `lavoro?` di `checkpoint-cg-p3.md`, legenda dopo `checkpoint-cg-p5.md`. Destinatario: chat principale. Nessun commit, nessun revert, nessuna dipendenza nuova, nessuna chiamata a Claude. `src/lib/**`, `altezza.ts`, `city-scene.ts` non toccati.

## File
| File | Modifica | R |
|---|---|---|
| `src/components/zip-store.ts` (nuovo) | `ZIP_MAX_FILE`, `ZIP_MAX_BYTE`, `crc32`, `creaZip` (store, flag UTF-8, DOS date, CD + EOCD, validazione dei percorsi, duplicati, limiti). Puro, senza DOM. | R18 |
| `src/components/Percorso.tsx` (nuovo) | Barra 1 Grafo → 2 Contesto → 3 Gantt → 4 Agente da `passiCitta`; ✓/●/○, motivo in `title` e testo `sr-only`, `aria-current="step"` sul passo attivo, target 44 px, scorrimento orizzontale interno. | R15 C15.1 |
| `src/components/Gantt.tsx` (nuovo) | Pannello `pannello-gantt`: "Genera il Gantt dal piano"; barra strumenti (Aggiungi voce, Copia istruzioni per la prossima voce, Scarica `piano-gantt.json`, Scarica tabella `.md`, Rigenera con conferma, Vista tabella/barre); colonna etichette HTML (200/132 px) con badge e "Copia istruzioni" per voce, Accetta/Scarta per le proposte, Elimina per le sparite; SVG con giorni/mesi, linea "oggi", barre per stato (token CSS), madri con figlie come barre sottili, proposta tratteggiata, sparita a righe, "da confermare" con contorno verde tratteggiato, voce "adesso" in grassetto; frecce a gomito, rosse sui `conflitti`. Trascinamento con pointer events, `setPointerCapture`, soglia 4 px, scatto al giorno (corpo = sposta solo con mouse/penna; maniglie ⋮⋮/▸ 24 px con `touch-action: none` per il tocco); banner "Sposta anche N voci che dipendono da questa?" → `spostaDipendenti`. Tastiera: barre `role=button`, `tabIndex=0`, `aria-label` completo; ←/→ sposta, Maiusc+←/→ durata, Invio/Spazio apre il modulo. Modulo (`Modale`): titolo, inizio (date), durata, stato, milestone, dipendenze (checkbox; rifiuto di `impostaDipendenze` in `role="alert"` e modifica non applicata), criteri (max 5), note, Su/Giù, Elimina con conferma, Copia istruzioni, Vedi palazzo, avvisi di conflitto e di milestone aperta (§4.3). Esporta `voceDiPalazzo`, `etichettaStato`. | R16, R17 |
| `src/components/PannelloAgente.tsx` (nuovo) | `Modale` con le tre righe C18.4, "Scarica agente" (`creaZip(fileAgente(...), oggi 12:00)`, nome `agente-<slug>.zip`, poi `gantt.scaricato`), bloccato senza Gantt, con proposte o con `lavoro.piano.impronta ≠ gantt.impronta` (messaggio §8.1); "Copia istruzioni per la prossima voce"; avvisi di collisione AGENTS.md/CLAUDE.md con la riga da aggiungere; elenco dei file; riassunto di PROGRESSO.md letto. | R18 |
| `src/components/PannelloContesto.tsx` | Prop `piano`; conteggio "N righe (consigliate < 200)"; errori e avvisi D2/C15.4 già ordinati per riga; sezione "Contesto e grafo" con le differenze C15.5 e "Copia prompt per aggiornare il contesto" (solo se non vuote, altrimenti "Il contesto è allineato al grafo"); "Copia prompt per creare il contesto" in evidenza se il contesto non è valido; "Prossimo passo" da PROGRESSO.md se valido, altrimenti da CONTESTO.md. | R15 |
| `src/components/CittaView.tsx` | Barra `Percorso` sotto la testata (solo città con origine e non in pausa; sostituisce "Vedi grafo" e "Contesto", che restano per le città senza percorso); stati `gantt`, `agente`; `aggiorna` passa `lavoro` ad `aggiornaOrigine` e applica `dopoAggiornamento` dopo `applicaRianalisi`, unendo gli avvisi al messaggio; la rilettura all'apertura applica `lavoro` (anche se cambia solo PROGRESSO/piano/presenti) e `dopoAggiornamento`; scheda: sezione "Nel Gantt" (titolo, stato, giorni, Apri nel Gantt, Copia istruzioni); clic su voce → `seleziona(palazzo)`; legenda C14.4. | R14 C14.4, R15–R18 |
| `src/components/progetto-client.ts` | `EsitoContesto.lavoro?`; helper `scaricaFile` (Blob + `<a download>` + `revokeObjectURL`) e `copiaTesto`. | R16, R18 |
| `src/app/mondo.css` | Stili di percorso, pannello Gantt (desktop 45vh; mobile a tutta altezza, 40vh con scheda aperta), barre per stato, maniglie, frecce, tabella, modulo, agente, `.sr-only`, `.sw.solaio`, `prefers-reduced-motion`. | — |

## Controlli
| Comando / metodo | Esito |
|---|---|
| `npx tsc --noEmit` | 0 errori |
| `npm run lint` | 0 errori; 2 avvisi preesistenti in `VistaGrafo.tsx` (non nel perimetro) |
| `npx eslint` sui 7 file P4 | pulito |
| Prova node di `zip-store.ts` (transpilato nello scratchpad): CRC-32 di "123456789" = `cbf43926`; due ZIP con stessi file e data → byte identici; `tar.exe -tvf` (bsdtar di Windows), `Expand-Archive` e `python zipfile.testzip()` aprono lo ZIP con i 3 file attesi (anche `.claude/skills/x/SKILL.md`), CRC validi; rifiutati `/x`, `a/../b`, `a\b`, `c:x`, vuoto e duplicati | OK |

**Non eseguito:** nessuna prova nel browser (dev server non avviato, come da istruzioni). Restano per P6 tutte le prove §13 P4 in browser (desktop e 375×812): percorso col passo 2 in evidenza, prompt copiati, Gantt generato/trascinato (mouse e tocco)/tastiera/modulo, ciclo rifiutato, "sposta anche le dipendenti", voce ↔ palazzo, export `.json`/`.md`, ZIP scaricato dall'app ed estratto. Lo ZIP è stato provato con file sintetici, non con l'output reale di `fileAgente`.

## Scelte interpretative (riesaminabili)
- Il modulo della voce applica ogni campo subito (select, checkbox, date) o all'uscita dal campo (titolo, durata, criteri, note), senza un "Salva" globale: le dipendenze rifiutate non toccano nient'altro.
- Clic (senza trascinamento) su una barra seleziona il palazzo; doppio clic o Invio apre il modulo; clic sul titolo nella colonna fa entrambe le cose.
- Le maniglie sono disegnate fuori dalla barra (margine SVG di 24 px a sinistra) per restare usabili anche su voci di 1 giorno.
- `scaricaFile` sta in `progetto-client.ts` perché `zip-store.ts` deve restare senza DOM.
- Con il Gantt aperto su desktop si nascondono pannello Edifici/Piano, legenda e "Vista città" per lasciare visibile la città.

## Rischi
- Resa visiva, drag al tocco e scroll orizzontale non osservati.
- La rilettura all'apertura ora scrive la città anche quando cambia solo `lavoro`: atteso (§4.4), ma genera un salvataggio in più in `localStorage`.

## Blocker
Nessuno. Nessun cambio richiesto in `src/lib/**`, `altezza.ts`, `city-scene.ts`.

Prossimo destinatario: chat principale → P6 (review + prova nel browser).
