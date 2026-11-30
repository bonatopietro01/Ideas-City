# Checkpoint P2 — Logica (contesto, Gantt, agente) — ai-engineer — 2026-11-30

Contratto: `contratto-p1-contesto-gantt.md` (§1–§8, §11, §13). Destinatario: chat principale. Nessun commit, nessun revert, nessuna dipendenza nuova, nessuna chiamata a Claude.

## File
| File | Modifica |
|---|---|
| `src/lib/types.ts` | Aggiunte di §1: Gantt, VoceGantt, StatoVoce/STATI_VOCE, CampoVoce, tipi di lavoro (ProgressoLetto, PianoGanttLetto, FileLavoro, LavoroCitta, ErroreLavoro); `Citta.gantt/lavoro`, `Proposta.lavoro`, `OrigineCartella.script`, `PassoPiano.milestone`, campi facoltativi di `ContestoLetto`, nuovi codici di `CodiceErroreContesto`. `Mondo.versione` resta 2. |
| `src/lib/lavoro.ts` (nuovo) | `NOME_PROGRESSO`, `NOME_PIANO_GANTT`, `MAX_BYTES_*`; `leggiProgresso`, `progressoAssente`, `leggiPianoGantt`, `pianoGanttAssente`; `serializzaPianoGantt`, `tabellaGanttMarkdown`, `applicaStatoAgente`; helper `piuGiorni`, `vociOrdinate`, `fileVoce`, `NOMI_STATO_VOCE`. |
| `src/lib/contesto.ts` | `leggiContesto(testo, noti?)` + `NotiContesto`; `Prossimo passo` facoltativa; sezioni Vincoli/Decisioni/Convenzioni; D2 (`righe`, `file-lungo`, `file-troppo-lungo`); C15.4 (`sezione-lunga`, `ripete-dipendenze`, `ripete-struttura`, `blocco-codice`); errori ordinati per riga; `FORMATO_CONTESTO` con regole C15.2 usata da `promptContesto` e `promptPiano`; `differenzeContesto`, `differenzeVuote`, `promptAggiornaContesto`. |
| `src/lib/gantt.ts` (nuovo) | `chiavePasso`, `durataD3`, `generaGantt`, `riconciliaGantt`, `dopoAggiornamento`, `voceDaConfermare`, `aggiungiVoce`, `modificaVoce`, `spostaVoce`, `spostaDipendenti`, `impostaDipendenze`, `trovaCiclo`, `riordina`, `eliminaVoce`, `accettaProposta`, `scartaProposta`, più `rigeneraGantt` (§2.6, tiene `rifiutate`) e `conflitti` (§2.5, per le frecce rosse). |
| `src/lib/istruzioni.ts` (nuovo) | `MAX_ISTRUZIONI`, `voceProssima`, `istruzioniVoce` (template §7, tagli D5), `istruzioniProssima`, `NESSUNA_VOCE_PRONTA`, `controlliProgetto` (condiviso con AGENTS.md). |
| `src/lib/agente.ts` (nuovo) | `nomeAgente`, `fileAgente` (§8.1–§8.5, collisioni AGENTS/CLAUDE/PROGRESSO). |
| `src/lib/passi-citta.ts` (nuovo) | `passiCitta` (§6). |
| `src/lib/piano.ts` | `PassoPiano.milestone` sui passi milestone; `piani.fatti = previsti` per i palazzi `fatto` (R14). |
| `src/lib/mondo.ts` | `normGantt`, `rompiCicli`, `normLavoro`, `scriptValidi`; `normalizzaCitta` porta `gantt`/`lavoro`; `aggiornaOrigine` accetta `lavoro`; `normOrigine` porta `script`; `datiContestoValidi` accetta i campi facoltativi; creazione/legame da proposta porta `prop.lavoro`. |
| `src/lib/rianalisi.ts` | `applicaRianalisi` copia `nuova.lavoro` e `o.script`. |

`altezza.ts` e `city-scene.ts` non toccati.

## Note per P3 e P4
- P3: per un file assente usare `{ file, impronta: null, letto, dati: progressoAssente() }` / `pianoGanttAssente()`; per un file presente `dati: leggiProgresso(testo)` / `leggiPianoGantt(testo)`. Passare `noti` a `leggiContesto`; validare gli script con `scriptValidi` (esportato da `mondo.ts`).
- P4: `applicaStatoAgente` restituisce anche `sconosciute` (id non nel Gantt) per l'avviso; `dopoAggiornamento` lo include già negli avvisi. `rigeneraGantt` è il "Rigenera" con conferma. `conflitti(g)` dà le coppie in rosso. `voceDaConfermare(v, piano)` per "fatto · da confermare". `differenzeVuote(d)` decide se mostrare il pulsante "aggiorna contesto".

## Controlli
| Comando | Esito |
|---|---|
| `npx tsc --noEmit` | 0 errori |
| `npx eslint src/lib` | 0 errori, 0 avvisi |
| `node build.cjs <repo>` (transpila `src/lib` con il `typescript` del progetto in CommonJS nello scratchpad) + `node prove.cjs` con `NODE_PATH=<repo>/node_modules` | 57/57 OK su una città sintetica di 4 palazzi |

Le prove coprono: `generaGantt` due volte identico, madri 1..10 giorni in serie, sotto-voci nella madre; `normGantt` idempotente e rompe i cicli; `impostaDipendenze` rifiuta il ciclo ("Si creerebbe un giro: API → Login → API…") e madre↔figlia; `trovaCiclo` dà `[a,b,a]`; `spostaVoce` elenca i dipendenti e `spostaDipendenti` li spinge senza conflitti; `riconciliaGantt` con palazzo nascosto → `sparita` (non cancellata), voce utente conservata, titolo modificato non sovrascritto, palazzo nuovo → proposta, proposta scartata non torna; `eliminaVoce` pulisce i `dipende`; `istruzioniVoce` per ogni voce ≤ 6.000 caratteri (anche con note di 2.000 e 5 criteri da 200), contiene "fermati", nessuna riga con `/` o `X:\` iniziale, nessun `origine.percorso`; `leggiContesto` 250 righe → avviso, 450 → errore, 6 dipendenze → `ripete-dipendenze`, albero → `ripete-struttura`, blocco di 20 righe → `blocco-codice`, file senza `Prossimo passo` valido; `leggiProgresso`/`leggiPianoGantt` su campi, frontmatter assente, >16 KB, JSON rotto, >256 KB, stato non valido; `serializzaPianoGantt` deterministico senza percorsi assoluti; `applicaStatoAgente` e impronta già applicata; `fileAgente`: frontmatter dell'agente (`name` = `nomeAgente`, senza `:`, `description` < 300, `model: inherit`, niente `tools`), skill con `name` = cartella, `description` < 400, < 60 righe, AGENTS.md < 60 righe, `CLAUDE.md` = `@AGENTS.md`, PROGRESSO.md iniziale e piano-gantt.json rileggibili dai parser, collisioni, determinismo; `passiCitta`; `promptAggiornaContesto` ≤ 6.000; `dopoAggiornamento`; `normalizzaCitta` conserva `gantt` e `lavoro`.
Script: `C:\Users\bonat\AppData\Local\Temp\claude\27138599435d959a\22b19fd9-ba81-41f9-9fe0-9d6443a54f82\scratchpad\prove.cjs` (fuori dal repo).

Non provato: una `Citta` reale di IdeasCity da `localStorage` (non accessibile da qui; si fa in P6). La regola `fatti = previsti` non ha avuto un palazzo `fatto` nei dati sintetici: verificata solo leggendo il codice.

## Scelte interpretative (riesaminabili)
- I `description` nel frontmatter di agente e skill sono tra virgolette doppie (stringa JSON, YAML valido): contengono `:` che in un valore YAML semplice romperebbe il parsing.
- `applicaStatoAgente` non cambia `Gantt.aggiornato`: lo stato scritto dall'agente è già nel suo `piano-gantt.json`, quindi non obbliga a riscaricare l'agente (passo 4).
- `riconciliaGantt` toglie una voce ancora `proposta` la cui candidata non esiste più (non è mai stata accettata, quindi non è lavoro dell'utente). Le voci accettate non si cancellano mai.
- `eliminaVoce` su una voce generata (palazzo/passo) aggiunge il suo id a `rifiutate`, così non ritorna come proposta.
- `differenzeContesto.nuovi`: un palazzo è "risolto" da qualunque milestone (aperta o fatta) che lo nomina.
- `FORMATO_CONTESTO` è una funzione `(tipo, nome, palazzo) => string[]`, non una costante, perché il formato include tipo e nome della città.

## Rischi
- Le euristiche C15.4 (versione `nome@1.2`, percorsi noti) possono dare falsi positivi: sono solo avvisi.
- Gli errori del contesto ora sono ordinati per riga: chi si aspettava l'ordine di scoperta vede un ordine diverso (nessun uso trovato che ne dipenda).
- `aggiungiVoce` usa `nuovoId` (non deterministico per costruzione, come da contratto §1.3).

## Blocker
Nessuno. P3 può partire (tipi, parser e firma di `leggiContesto` pronti); P4 ha tutte le funzioni di §1–§8.
