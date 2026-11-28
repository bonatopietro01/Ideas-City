# TaskState — Quartieri da una cartella di progetto

Prompt: `agent-kit/prompts/quartieri-da-cartella.md` (requisiti R1–R10, criteri C*, decisioni D1–D14, pacchetti P0–P5).
Coordinatore: chat principale. Aggiornato: 2026-11-25.

## Decisioni (P0 — DONE)
Confermate dall'utente il 2026-11-25 ("Tutto come consigliato"): D1–D14 tutte nell'opzione consigliata. In particolare:
- D1 percorso locale letto da una route server, attiva solo in locale.
- D2 Graphify CLI già installato dall'utente, `execFile` senza shell, code-only; nessun fallback alternativo.
- D3 opzione A: `graphify-out/` dentro la cartella analizzata (l'app non tocca `.gitignore`). Nota: la 0.9.71 supporta anche `--out DIR`, che rende possibile la B in futuro.
- D4 una cartella = una città (lavoro/tech di default), 1–4 quartieri; resta la destinazione "città esistente".
- D5 `MAX_FEATURE_MVP` = 8; pagine solo se punto d'ingresso di un flusso non coperto; extra-MVP come lotti livello 0 esclusi di default.
- D6 tabella stile → collegamento del prompt; liane = `campagna`; città esistenti con strade attuali.
- D7 segnali deterministici; altrimenti `non determinabile` + lacuna da-chiarire; nessun controllo di rete.
- D8 riassunto del grafo + segnali, niente codice intero; `MODELLO` attuale; conferma alla prima analisi.
- D9 "Rianalizza" manuale con proposta delle differenze.
- D10 città esistenti e "Città delle Idee" restano; rimossi vault .md, vault di esempio, `/api/analizza`, `analisiLocale`; "Ripristina da .json" resta.
- D11 milestone = Tappa (opzione A), nessun punto alla sola creazione.
- D12 idee accettate in `Progetto.idee`; fase 2 solo su richiesta.
- D13 modale a passi con Annulla.
- D14 solo campi opzionali, `versione` 2.

## Autorizzazioni
- 2026-11-25: U1 confermata dall'utente (opzione consigliata): attivazione automatica con `next dev`, script `dev` in `package.json` → `next dev --turbopack -H 127.0.0.1` (modifica a carico di P2b). Rischio da verificare: `scripts/avvia.ps1` controlla `http://localhost:3000`; con il bind su 127.0.0.1 `localhost` deve risolvere su IPv4.
- 2026-11-25: P0b autorizzato — graphify-agent può eseguire `graphify extract . --code-only` su questo repository (crea `graphify-out/` in IdeasCity).
- Graphify presente: `C:\Users\bonat\.local\bin\graphify`, versione 0.9.71 (`graphify --version`). `extract` supporta `--code-only`, `--out DIR`, `--no-cluster`.
- Nessuna autorizzazione per dev server, build, lint, typecheck o test in questo lavoro finché l'utente non la dà. Nessuna dipendenza npm nuova.

## Requisiti
| ID | Owner | Pacchetto | Stato | Evidenze |
|---|---|---|---|---|
| R1 Collegare una cartella | backend, frontend | P2, P4 | SODDISFATTO (statico, non compilato) | review-quartieri.md |
| R2 Second brain con Graphify | backend | P0b, P2 | SODDISFATTO (statico, non compilato) | review-quartieri.md |
| R3 Feature MVP → palazzi | ai-engineer, frontend | P3, P4 | SODDISFATTO (statico, non compilato) | review-quartieri.md |
| R4 Collegamenti tematici | frontend | P5 | SODDISFATTO (statico, non compilato) | review-quartieri.md |
| R5 Stato dei palazzi | backend, ai-engineer | P2, P3 | SODDISFATTO (statico, non compilato) | review-quartieri.md |
| R6 Idee (fase 2) | ai-engineer, frontend | P3, P4 | SODDISFATTO (statico, non compilato) | review-quartieri.md |
| R7 Milestone | frontend | P4 | SODDISFATTO (statico, non compilato) | review-quartieri.md |
| R8 Rimozione import | frontend | P4 | SODDISFATTO (statico, non compilato) | review-quartieri.md |
| R9 Rianalisi | backend, frontend | P2, P4 | SODDISFATTO (statico, non compilato) | review-quartieri.md |
| R10 Sicurezza e preservazione | tutti | P1–P5 | SODDISFATTO (statico, non compilato) | review-quartieri.md |

## Pacchetti
| Pacchetto | Owner | Dipende da | Stato | Checkpoint |
|---|---|---|---|---|
| P0 Decisioni | chat principale | — | DONE | sopra |
| P0b Grafo di esempio | graphify-agent | P0 | DONE | checkpoint-p0b-graphify.md |
| P1 Contratto | architect | P0, P0b | READY | contratto-p1-quartieri.md |
| P2a Tipi, mondo, rianalisi | backend | P1 | DONE (solo codice) | checkpoint-p2a-backend.md |
| P2b Route e moduli server | backend | P2a | DONE (solo codice) | checkpoint-p2b-backend.md |
| P3 Agenti Claude | ai-engineer | P2a | DONE (solo codice) | checkpoint-p3-p5.md |
| P4 Integrazione UI | frontend | P2b, P3 | DONE (solo codice) | checkpoint-p4-frontend.md |
| P5 Collegamenti in scena | frontend | P2a | DONE (solo codice) | checkpoint-p3-p5.md |
| Review finale | reviewer | P2–P5 | CHANGES_REQUIRED → correzioni → recheck: restano solo 2 LOW (N1, N2) | review-quartieri.md |

## Review e recheck (2026-11-27)
- Review finale: CHANGES_REQUIRED, nessun BLOCKER. Rilievi 1–8 e 10 corretti dagli owner in una sola passata.
- Recheck: rilievi 1–8 e 10 RISOLTI; il 9 resta aperto per scelta (decisione U1). Restano due residui LOW, non corretti:
  - **N1** `rianalisi.ts:109-111`: una tappa "fatto" che l'analisi non propone più genera a ogni rianalisi la differenza "tappe", ma applicarla non cambia nulla.
  - **N2** `segnali.ts:37, 207`: `placeholder` dentro identificatori o proprietà (`props.placeholder`, `{ placeholder }`, commenti) può ancora segnare una pagina come stub, e il deploy diventa "no".
- Letto staticamente il `cli.py` di Graphify: senza `--out`, `graphify-out/` viene scritto sotto la cartella passata come argomento, indipendentemente dalla cwd. Da confermare alla prima esecuzione reale.
- Mai eseguiti: typecheck, build, lint, test, browser, Graphify su una cartella tramite l'app.

## Controlli effettivi (2026-11-28, autorizzati dall'utente: "Sì, prova tutto")
- `npx tsc --noEmit`:
  - primo tentativo: 1 errore, `graphify.ts:42` (TS2741, `NODE_ENV` obbligatorio nel tipo `ProcessEnv` di Next);
  - corretto dalla chat principale con una modifica di solo tipo (`{} as NodeJS.ProcessEnv`), senza effetti sul comportamento;
  - secondo tentativo: exit 0.
- Dev server: era già in ascolto solo su `127.0.0.1:3000`, quindi con il nuovo script (avviato dall'utente). Non è stato riavviato.
- Browser, `localhost:3000`:
  - mondo caricato con i dati esistenti; console senza errori;
  - pulsanti nuovi: "Collega un progetto", "Ripristina da file .json".
- `/api/stato` → `{ ai: false, cartelleLocali: true, graphify: { disponibile: true, versione: "0.9.71", verificata: true } }`. `ai: false` perché nel server manca `ANTHROPIC_API_KEY`.
- Modale "Collega un progetto": con `ai: false` è bloccata dal primo passo e lo dice ("Serve Claude: aggiungi ANTHROPIC_API_KEY in .env.local").
- Route provate con `fetch` dalla pagina (stessa origin):
  - `verifica` su IdeasCity → 200, 42 file di codice, `.gitignore` presente, due avvisi su `graphify-out/`;
  - `verifica` su `C:\Windows` → 403 `percorso-vietato`;
  - `verifica` con il percorso relativo `src` → 400 `percorso-non-valido`.
- `grafo` su IdeasCity → 200 in circa 27,5 s (Graphify eseguito dall'app):
  - 45 file, 602 nodi, 758 link, 25 community, 81 esclusi;
  - invio a Claude: 42.714 caratteri e 136 relazioni;
  - nessun percorso assoluto nel riassunto.
- `graphify-out/graph.json` è stato aggiornato dentro IdeasCity e non in `%TEMP%`: il rischio legato a `cwd` tmpdir è chiuso. Nessun processo graphify o python rimasto appeso.
- Città esistente: vista uguale a prima, legenda con la riga sui collegamenti; "Rianalizza" assente perché la città non ha `origine`; "← Mondo" funziona.

## Non verificato
- Analisi con Claude, proposta, rianalisi e idee: servono `ANTHROPIC_API_KEY` in `.env.local` e il riavvio del server.
- Resa visiva dei collegamenti tematici: nessuna città con `relazioni`, e non è stato modificato `aideacity:mondo` per crearne una di prova.
- Build, lint, test.

## Nuovo limite osservato
- **N3:** i segnali `todo` e `non-implementato` contano anche parole dentro stringhe e commenti descrittivi. Su IdeasCity escono 5 evidenze false, tra cui "numero di TODO" nella UI e "segnali non implementato" in un commento. Si aggiunge a N2. Qui non cambia l'esito, perché il deploy è "non-determinabile", ma per le feature di un progetto con deploy "si" potrebbe produrre un "no" falso.

## Correzione N2/N3 (2026-11-28)
- Backend, solo `src/lib/server/segnali.ts`:
  - un lexer per riga separa codice, stringhe e commenti;
  - TODO, FIXME, XXX e HACK contano solo come primo token di un commento;
  - "non implementato" conta solo nelle forme di codice (`Error("Not implemented")`, `NotImplementedError`, `unimplemented!(`, `todo!(`), senza frasi italiane;
  - "placeholder" conta solo nel testo visibile, mai in attributi, proprietà o commenti.
- Controlli effettivi:
  - `npx tsc --noEmit` → exit 0;
  - `/api/progetto/grafo` su IdeasCity → 200, 0 evidenze (prima erano 5 false);
  - progetto di prova `Desktop/AIdeaCity/prova-segnali` (creato e poi eliminato):
    - rilevati: stub «coming soon», `throw new Error("Not implemented")`, `// TODO:`;
    - ignorati: `placeholder="cerca"`, TODO a metà commento, la stringa "numero di TODO".
- N2 e N3: RISOLTI. Limiti noti dichiarati dal backend:
  - il lexer non riconosce le regex literal;
  - sono falsi negativi voluti: TODO a metà commento, docstring Python, "placeholder" in JSX su più righe.
- Resta aperto solo N1 (LOW): una differenza "tappe" ripetuta per le tappe fatte.
