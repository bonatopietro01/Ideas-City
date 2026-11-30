# TaskState — Contesto, Gantt e agente

Prompt: `agent-kit/prompts/contesto-agente-gantt.md` (R13–R19, D1–D7). Coordinatore: chat principale. Branch: focus-graphify. Aggiornato: 2026-11-30.

## Decisioni (P0)
Il 2026-11-30 l'utente ha scritto "implementa tutto il piano": D1–D7 confermate nell'opzione consigliata.

## Pacchetti
| Pacchetto | Owner | Dipende da | Stato | Checkpoint |
|---|---|---|---|---|
| R13 Grafo completo in pausa | chat principale | — | DONE (tsc ok; browser da riprovare) | — |
| P0 Decisioni | chat principale | — | DONE | sopra |
| P0 Verifica formati | architect | — | DONE (articolo Anthropic + doc Claude Code sub-agents/skills/memory lette con WebFetch) | `contratto-p1-contesto-gantt.md` §P0 |
| P1 Contratto | architect | P0 | DONE — READY | `contratto-p1-contesto-gantt.md` |
| P2 Logica | ai-engineer | P1 | DONE — P2 tipi pronti; tutto §1–§8 (tsc 0, eslint src/lib 0, 57/57 prove sintetiche) | `checkpoint-cg-p2.md` |
| P3 Server | backend | P1 | DONE (codice) — tsc 0, eslint 0; prove HTTP §13 non eseguite: dev server su 127.0.0.1:3001 non risponde | `checkpoint-cg-p3.md` |
| P4 UI | frontend | P2, P3 | DONE (codice) — tsc 0, lint 0 errori, zip-store provato in node (byte identici, apribile con tar/Expand-Archive/zipfile); prove nel browser per P6 | `checkpoint-cg-p4.md` |
| P5 Scena (impalcature) | frontend | P1 | DONE | checkpoint-cg-p5.md (tsc ok, prova visiva in P6) |
| P6 Verifica | chat principale + reviewer | P2–P5 | IN CORSO — review CHANGES_REQUIRED (IMPORTANTE-1 + 5 minori) | `review-cg-p6.md` |
| P6 Correzioni review | ai-engineer + frontend | review P6 | DONE (codice) — tsc 0, lint 0 errori, prova node IMPORTANTE-1 ok; browser da riprovare | `checkpoint-cg-correzioni.md` |

## Copertura R (owner e sezione del contratto)
| R | Owner | Contratto | Stato |
|---|---|---|---|
| R13 | chat principale | — | DONE |
| R14 Impalcature | P5 (scena), P2 (`fatti = previsti` se fatto), P4 (legenda) | §10, §1.5, §9.5 | TODO |
| R15 Contesto | P2 (grammatica, D2, C15.4, differenze, prompt, passi), P3 (rilettura, `noti`), P4 (percorso, pannello) | §3.1, §4, §5, §6, §9.1–9.2 | TODO |
| R16 Gantt | P2 (tipi, generazione D3, riconciliazione, cicli, export), P4 (SVG D4, modulo) | §1–§3.3, §9.3 | TODO |
| R17 Istruzioni | P2 (template D5, prossima voce), P4 (pulsanti) | §7, §9.3–9.4 | TODO |
| R18 Agente | P2 (file agente), P3 (lettura PROGRESSO/piano, presenti), P4 (ZIP D6, pannello) | §8, §4, §9.4 | TODO |
| R19 Regressioni | tutti | §13 | TODO |

Da confermare con l'utente in P6 (non bloccanti): collisioni AGENTS.md/CLAUDE.md esistenti (`AGENTS.aideacity.md`), `tools` omesso nell'agente, commit nella routine dell'agente.

## P6 — prova nel browser della chat principale (2026-11-30)
- Review: CHANGES_REQUIRED (1 IMPORTANTE, 5 MINORI), tutti corretti (checkpoint-cg-correzioni.md).
- Correzione della chat principale: Gantt.tsx e PannelloContesto.tsx usano `EsitoCopia` (area di testo selezionata se la clipboard fallisce). Prima il prompt del contesto e le istruzioni del Gantt dicevano "seleziona il testo" senza mostrarlo. tsc 0 errori, eslint pulito.
- Verificato nel pannello (IdeasCity ricreata, stile Tech):
  - percorso 1 Grafo ✓ → 2 Contesto (attivo) → 3 Gantt → 4 Agente;
  - impalcature sui piani non fatti, legenda nuova;
  - "Genera il Gantt dal piano": voci in serie con sotto-voci, dipendenze, voce "adesso";
  - "Copia istruzioni per la prossima voce": clipboard non disponibile nel pannello → area di testo con 1827 caratteri, regola "una voce per sessione", nessun percorso assoluto;
  - pannello Agente: tre righe, AGENTS.md/CLAUDE.md esistenti rilevati con la riga da aggiungere, 7 file nello ZIP.
- Non verificati: trascinamento e tastiera nel Gantt, ciclo rifiutato, export .json/.md, ZIP scaricato ed estratto (nessun download fatto), mobile 375×812, prove HTTP di P3, rilettura di uno stato scritto dall'agente.
