# Checkpoint correzioni review P6 (contesto-gantt) — ai-engineer + frontend — 2026-11-30

Destinatario: chat principale. Nessuna dipendenza nuova, nessun commit, nessun revert.

## IMPORTANTE-1 — stato dell'agente vs modifiche nell'app
- `src/lib/types.ts`: `Gantt.base?: Record<string, StatoVoce>` (stati come sono in piano-gantt.json al download / all'ultima rilettura).
- `src/lib/lavoro.ts`: nuova `baseAgente(g)`; `applicaStatoAgente` ora restituisce anche `conflitti`. Regole: voce applicata solo se stato nel file ≠ base; se anche lo stato nell'app ≠ base (utente l'ha cambiata dopo il download) non si tocca e va in `conflitti`. Dopo la rilettura `base` = stati del file letto (il conflitto non si ripete alla rilettura successiva). Senza `base` (download fatto prima di questa versione): non sovrascrive le voci con `modificata` che include "stato" e `statoDa: "app"`, segnalate come conflitto.
- `src/lib/gantt.ts`: `dopoAggiornamento` aggiunge l'avviso "Conflitto su N voci (id…): stato cambiato sia nell'app sia dall'agente, tenuto quello dell'app"; `rigeneraGantt` conserva `base`.
- `src/lib/mondo.ts`: `normGantt` legge `base` validata (≤500 voci, id ≤200, solo `STATI_VOCE`).
- `src/components/PannelloAgente.tsx`: "Scarica agente" salva `base: baseAgente(g)` insieme a `scaricato`.

## Minori
- MINORE-1 `src/lib/rianalisi.ts`: `origine` riparte da `senzaScript(c.origine)`; `script` solo se la nuova lettura li ha.
- MINORE-2 `src/components/Gantt.tsx`: `onPointerCancel` sulle due maniglie (azzera `drag` e `anteprima`).
- MINORE-3 `src/components/altezza.ts`: diagonali a piani alterni anche su mobile (§10), tolta la regola "ogni 4 piani".
- MINORE-4 `src/components/city-scene.ts` (traverse in `distruggi`): `InstancedMesh.dispose()` esplicito prima di geometria/materiali. Toccato city-scene.ts e non altezza.ts perché è lì che la scena libera le mesh.
- MINORE-5 `src/lib/mondo.ts` `datiPianoGantt`: stati ≤500, id ≤200 caratteri, errori ≤50, messaggi ≤300.
- `src/lib/agente.ts`: AGENTS.md passo 6 "Commit (se il progetto usa git), …".

## Dal browser
- Mesi sovrapposti (`Gantt.tsx`): si calcolano gli inizi dei mesi; un'etichetta si salta se il mese successivo inizia a meno di 64 px (vince il mese pieno). 
- Conferma della copia: `progetto-client.ts` nuova `copiaNegliAppunti` (false se clipboard assente, rifiutata o senza risposta entro 2 s: probabile causa dell'assenza di conferma era una promessa `writeText` mai risolta); `copiaTesto` ora la usa. Nuovo componente `EsitoCopia` in `ui.tsx` (`role="status"`): "Istruzioni copiate" oppure area di testo in sola lettura già selezionata con il contenuto. Usato in `PannelloAgente` (Copia istruzioni per la prossima voce) e in `CittaView` sotto "Copia istruzioni" della scheda del palazzo (prima il messaggio andava nell'avviso in cima alla pagina, fuori vista).

## Controlli
- `npx tsc --noEmit`: 0 errori.
- `npm run lint`: 0 errori, 2 warning preesistenti in `VistaGrafo.tsx` (non toccato).
- Prova node (lavoro.ts compilato con tsc in scratchpad): base al download; utente X→fatto, Z→da-chiarire; agente Y→fatto, Z→in-corso, X invariata. Esito: X fatto (non riportata a da-fare, `modificata` intatta), Y fatto con `statoDa: agente`, Z conflitto e resta da-chiarire; rilettura successiva senza conflitto ripetuto; stessa impronta = nessun cambio; caso senza base. Tutte le asserzioni OK.

## Rischi / non verificato
- Nessuna prova nel browser (etichette mesi, EsitoCopia, maniglie al tocco, impalcature mobile).
- Diagonali su mobile raddoppiate rispetto a prima: più istanze nella stessa InstancedMesh (una draw call per palazzo), costo basso ma da guardare a 375×812.
- `base` copre solo le voci presenti al download; voci accettate dopo non hanno base e lo stato dell'agente su di esse viene ignorato (l'agente non le ha nel file, quindi caso atteso).
- L'avviso di conflitto elenca gli id (max 5), non i titoli.
