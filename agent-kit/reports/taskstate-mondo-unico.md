# TaskState — Mondo unico con paesaggio ricco

Prompt: `agent-kit/prompts/mondo-unico-paesaggio.md` (requisiti R1–R5, criteri C*, decisioni D1–D7, pacchetti P0–P4).
Coordinatore: chat principale. Aggiornato: 2026-11-25.

## Decisioni (P0 — DONE)
Confermate dall'utente il 2026-11-21 ("tutto come consigliato"): D1–D7 tutte nell'opzione consigliata.
- D1 vista mondo sostituisce le card; clic = volo sulla città; "Entra" apre CittaView.
- D2 posizioni calcolate deterministicamente dall'ordine di `mondo.citta`, nessun campo nuovo.
- D3 seme da hash di `citta.id` (città) e degli id (mondo).
- D4 edifici semplificati/istanziati nella vista mondo.
- D5 istanziazione, budget ridotto sotto 760 px, ombre solo edifici, nebbia al bordo; nessun obiettivo numerico dichiarato.
- D6 modulo paesaggio condiviso (`src/components/landscape.ts`), firma confermata da architect.
- D7 tema = ambito + stili.

## Autorizzazioni
Nessuna autorizzazione esplicita a eseguire dev server, build, lint, typecheck o test: non eseguirli. Nessuna dipendenza npm nuova.

## Requisiti
| ID | Owner | Pacchetto | Stato | Evidenze |
|---|---|---|---|---|
| R1 Paesaggio ricco | frontend | P2, P3 | DONE (solo codice, non compilato) | checkpoint-frontend-p2-p4.md |
| R2 Un solo mondo | frontend | P3, P4 | DONE (solo codice, non compilato) | checkpoint-frontend-p2-p4.md |
| R3 Tema riconoscibile | frontend | P2, P3 | DONE (solo codice, non compilato) | checkpoint-frontend-p2-p4.md |
| R4 Edifici = progetti della città | frontend | P2, P3 | DONE (solo codice, non compilato) | checkpoint-frontend-p2-p4.md |
| R5 Preservare funzioni e dati | frontend | P4 | DONE (solo codice, non compilato) | checkpoint-frontend-p2-p4.md |

## Pacchetti
| Pacchetto | Owner | Dipende da | Stato | Checkpoint |
|---|---|---|---|---|
| P1 Contratto | architect | P0 | DONE | agent-kit/reports/contratto-p1-mondo-unico.md |
| P2 Paesaggio condiviso | frontend | P1 | DONE (solo codice) | checkpoint-frontend-p2-p4.md |
| P3 Scena del mondo | frontend | P2 | DONE (solo codice) | checkpoint-frontend-p2-p4.md |
| P4 Integrazione UI | frontend | P3 | DONE (solo codice) | checkpoint-frontend-p2-p4.md |
| Review finale | reviewer | P4 | APPROVED (dopo correzioni e recheck) | sezione Review qui sotto |

## Ownership dei file
frontend: `src/components/city-scene.ts`, `src/components/landscape.ts` (nuovo), `src/components/world-scene.ts` (nuovo), `src/components/MondoView.tsx`, `src/components/CittaView.tsx` (solo ritorno al mondo), `src/app/page.tsx`, `src/app/mondo.css`, `src/app/globals.css`.
Fuori perimetro: `src/app/api/`, `src/lib/ai.ts`, `src/lib/parse-vault.ts`, `src/lib/import-legacy.ts`, `src/data/`, `src/lib/types.ts`, `src/lib/mondo.ts` (salvo helper puri approvati).

## Review
- Review finale (2026-11-21): CHANGES_REQUIRED, nessun blocker. Rilievi I1, I2, M1, M2, M4, M5 corretti dal frontend in una passata.
- Recheck mirato del reviewer (2026-11-25), sola lettura: **APPROVED**.
  - I1 RISOLTO `src/app/page.tsx:18-21` (id stabile "citta-delle-idee").
  - I2 RISOLTO `world-scene.ts:322-328`, `:383`; `city-scene.ts:374`, `:421` (camera mai sotto quota 2, target orizzontale su mobile).
  - M1 RISOLTO `world-scene.ts:22-36` (costanti nominate, usate a 144-170, 327, 383).
  - M2 RISOLTO `landscape.ts:642-662` (pontili senza `rnd()`, prima di "colline basse e massi").
  - M4 RISOLTO `landscape.ts:342` (`tieni`; estrazioni prima del filtro; conteggi indipendenti da `scala`).
  - M5 RISOLTO `MondoView.tsx:36-37`, `57-62`, `69`, `71-76`.
  - Rischio TS (narrowing di `s`, `landscape.ts:645-646`): valutato compilabile in strict mode, solo staticamente.
  - Nessun nuovo difetto. Note non bloccanti: valore 2 diretto in `city-scene.ts:421` invece di costante condivisa; eliminando un'altra città lo slot della città selezionata può spostarsi senza nuovo volo (preesistente, rientra in D2).
- Limiti accettati e non corretti: M3 (paesaggio locale cambia con le strade, D2), M6 (possibile z-fighting tra piani), M7 (densità boschi nei mondi grandi), M8 (lago, fiume e catena best-effort).

## Controlli effettivi
Autorizzati dall'utente il 2026-11-25: `npx tsc --noEmit` e apertura dell'app nel browser (dev server `npm run dev`, localhost:3000).
- `npx tsc --noEmit`: exit 0, nessun errore (conferma anche il rischio TS sul narrowing di `s`).
- Browser desktop: il mondo appare con montagne, laghi, fiumi, boschi e la città; selezione dalla lista → anello evidenziato e "Entra in …"; ingresso nella città OK; "Vista città" OK; console senza errori.
- Browser mobile (375×812): il mondo si vede, la lista sta in basso; console senza errori.
- DIFETTO TROVATO A SCHERMO (R2): "← Mondo" in CittaView non era cliccabile, perché ereditava `pointer-events: none` da `.top` e il canvas riceveva il clic. Corretto dal frontend con `globals.css:44` `.titolo .mini { pointer-events: auto; }`. Riverificato: `elementFromPoint` restituisce il BUTTON, la fascia vuota resta al canvas, il clic riporta al mondo con la città ancora selezionata.
- Note minori non corrette: su mobile "Importa second brain" è tagliato a destra nella riga dei pulsanti; nel dev server il badge "N" di Next copre in parte "Vista mondo" (solo in sviluppo).
- Non eseguiti: build, lint, test.
