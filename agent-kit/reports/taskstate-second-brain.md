# TaskState — Second brain semplice

Prompt: `agent-kit/prompts/second-brain-semplice.md` (R1–R11, D1–D13, P0–P5). Coordinatore: chat principale. Aggiornato: 2026-11-28.

## Decisioni (P0 — DONE)
Il 2026-11-28 l'utente ha confermato "Tutto come consigliato". D1–D13 sono confermate nell'opzione consigliata del prompt:
- **D2:** fallback deterministico per i documenti se llmwiki non è locale.
- **D4-A:** `graph.html` in un iframe; Obsidian come azione secondaria.
- **D5-C:** pulsante e aggiornamento all'apertura; niente watch.
- **D8-A:** griglia di isolati.
- **D10:** nessuna chiamata a Claude; flag fisso `AI_ABILITATA = false`.
- **D11:** i palazzi si possono rinominare; "elimina" diventa "nascondi".
- **D12:** mondo iniziale vuoto per i nuovi utenti; le città salvate restano e vengono migrate.
- **D1:** il nome del file per i file singoli lo valuta l'architect in P1.

## Autorizzazioni
- **P0b:** eseguire Graphify (`--help`, `update`, `export html`, `export obsidian`) solo su questo repository. Rientra nel piano confermato.
- **P0c:** sola ricerca, nessuna installazione.
- Non autorizzati senza una nuova richiesta: typecheck, build, test, dev server, browser.

## Pacchetti
| Pacchetto | Owner | Dipende da | Stato | Checkpoint |
|---|---|---|---|---|
| P0 Decisioni | chat principale | — | DONE | sopra |
| P0b Verifica Graphify | graphify-agent | P0 | DONE | checkpoint-p0b-second-brain.md |
| P0c Verifica llmwiki | graphify-agent | P0 | DONE (RICHIEDE-LLM → fallback deterministico) | checkpoint-p0c-llmwiki.md |
| P1 Contratto | architect | P0b, P0c | DONE | contratto-p1-second-brain.md |
| P2 Server locale (P2a+P2b) | backend | P1 | DONE | checkpoint-sb-p2-p3-p5.md |
| P3 Contesto, idee, monumenti | ai-engineer | P1 | DONE | checkpoint-sb-p2-p3-p5.md |
| P4 UI | frontend | P2, P3 | DONE | (resoconto in chat) |
| P5 Scena | frontend | P1 (P3 per i monumenti) | DONE | checkpoint-sb-p2-p3-p5.md |
| Review finale | reviewer | P2–P5 | CHANGES_REQUIRED → corretti tutti i rilievi; recheck sostituito da prova nel browser | sotto |

## Note dopo le verifiche (2026-11-28)
- **D2:** llmwiki non è installato, e i candidati trovati richiedono un LLM. Per i documenti si usa il fallback deterministico (già confermato).
- **D4:** `graph.html` carica `vis-network@9.1.6` da unpkg. Il coordinatore ha scelto l'opzione consigliata: mostrare `graph.html` in un iframe; senza rete compare un messaggio chiaro. La CSP della route deve consentire solo `https://unpkg.com/vis-network@9.1.6/`. Il 2026-11-28 l'utente ha chiesto di "continuare e finire".
- **Graphify:**
  - `update <path>` funziona solo via AST, senza LLM;
  - `export html --graph P` scrive l'HTML accanto al grafo e legge `.graphify_analysis.json` dalla cwd, quindi per i grafi esterni serve una cwd pulita;
  - `export obsidian --dir`;
  - il `graph.json` di IdeasCity contiene anche nodi `document`: per le città di tipo progetto serve il filtro `file_type`.

## Review, correzioni e controlli effettivi (2026-11-28; l'utente ha chiesto di "continuare e finire")
- Review finale: CHANGES_REQUIRED, nessun BLOCKER. Corretti:
  - IMPORTANTE: all'apertura di una città non si apre più da sola la finestra delle differenze; resta solo l'avviso;
  - ReDoS nel parser di `CONTESTO.md`: righe oltre 1000 caratteri rifiutate e lettura senza regex lazy;
  - "Rianalizza tutte": Salta / Annulla tutto;
  - nel mondo il disco sotto ogni città è diventato un quadrato.
- Difetti trovati nel browser e corretti:
  - nomi dei palazzi tipo "Components 2": ora il nome viene dal file più rappresentativo (`analisi-locale.ts`);
  - Giardinaggio → libro per via del nome della città: corretto in `monumenti.ts`; la stessa regola è stata applicata dalla chat principale in `documenti.ts:475` e `rianalisi.ts:237`; aggiunti sinonimi;
  - avviso "Grafo da aggiornare" che restava dopo un aggiornamento (`VistaGrafo.tsx`);
  - insegna di quartiere nelle città di attività (`city-scene.ts`).
- Correzioni della chat principale: nessuna oltre alle due righe sopra, che sono solo l'allineamento di una regola già decisa.
- `npx tsc --noEmit`: nessun errore nei sorgenti. Resta solo `.next/types/validator.ts`, generato da Next, che cita la route `costruisci` eliminata.
- Prove nel browser (pannello; localStorage del pannello vuoto, le città vere dell'utente stanno nel suo browser e non sono state toccate):
  - Mondo iniziale vuoto con "Nuova città", senza nebbia.
  - Nuova città da IdeasCity (progetto): verifica (57 file di codice, 25 documenti), Graphify, proposta con 14 palazzi (8 MVP, 6 esclusi), città a isolati con collegamenti. Nessuna chiamata a Claude.
  - Nuova città da `prova-attivita/diario.md` (attività), file creato e poi eliminato: stadio (Calcio), campo da tennis, bicicletta. Dopo la correzione, Giardinaggio diventa obelisco (verificato via `/api/progetto/aggiorna`).
  - Pannello contesto:
    - senza file: "Manca il file" con "Copia prompt";
    - con `diario.contesto.md` valido: "Valido", 1 di 3 milestone, milestone attiva e prossimo passo;
    - punti saliti da 40 a 70.
  - Vedi grafo: la POST restituisce il token (200), ma nel pannello del browser l'iframe è bloccato dal client (`ERR_BLOCKED_BY_CLIENT`). La GET diretta senza iframe viene rifiutata con 403 (Sec-Fetch-Site), come previsto. **La vista del grafo va verificata nel browser dell'utente.**
- Non verificati:
  - vista del grafo dentro l'iframe e caricamento di vis-network da unpkg;
  - export Obsidian dall'app;
  - "Aggiungi un'idea" a schermo;
  - "Rianalizza tutte" e la migrazione delle città vere dell'utente;
  - grafo di documenti con molte note.
- Nessun commit. La cancellazione di `src/app/api/costruisci/` è già nell'indice di git (`git rm` del backend).
