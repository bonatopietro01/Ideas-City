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
| P0b Verifica Graphify | graphify-agent | P0 | IN_PROGRESS | |
| P0c Verifica llmwiki | graphify-agent | P0 | IN_PROGRESS | |
| P1 Contratto | architect | P0b, P0c | TODO | |
| P2 Server locale | backend | P1 | TODO | |
| P3 Contesto, idee, monumenti | ai-engineer | P1 | TODO | |
| P4 UI | frontend | P2, P3 | TODO | |
| P5 Scena | frontend | P1 (P3 per i monumenti) | TODO | |
| Review finale | reviewer | P2–P5 | TODO | |
