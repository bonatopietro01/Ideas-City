# Checkpoint P3 — Server (contesto, lavoro dell'agente, firma) — backend — 2026-11-30

Contratto: `contratto-p1-contesto-gantt.md` §4.1, §4.2, §13; note P3 di `checkpoint-cg-p2.md`. Destinatario: chat principale. Nessun commit, nessun revert, nessuna dipendenza nuova, nessuna chiamata a Claude. `src/lib/*.ts` e componenti non toccati.

## File
| File | Modifica |
|---|---|
| `src/lib/server/grafo-citta.ts` | `leggiContestoOrigine(o, noti?)` passa `noti` a `leggiContesto`. Nuove: `leggiFileLavoro` (privata, `leggiDentroRadice(base, NOME, MAX+1)`, assente → `impronta: null`, `dati: progressoAssente()`/`pianoGanttAssente()`; presente → `sha16(testo)` e `leggiProgresso`/`leggiPianoGantt`), `leggiLavoroOrigine(o, tipo)` (solo `cartella` + `progetto`, altrimenti `undefined`; `presenti` con `dentroRadice` su `AGENTS.md`/`CLAUDE.md`, senza leggerli), `datiPacchetto` (privata: nomi di dependencies+devDependencies e `scriptValidi(info.script)` da `leggiPacchetto`). `analizzaCitta` (progetto): `noti = { dipendenze, file: prep.file.map(f => f.p) }`, `proposta.lavoro`, `origine.script` (solo se non vuoto). `contestoPerOrigine` restituisce `{ contesto, prompt, firma, lavoro? }`; il ripiego passa solo `dipendenze`. |
| `src/lib/server/documenti.ts` | `fileLavoro(rel)`: vero per `progresso.md` e `piano-gantt.json` (case-insensitive) solo nella radice. `elencaDocumenti` li esclude. |
| `src/lib/server/percorso.ts` | `firmaOrigine` (cartelle) aggiunge sempre le righe di `PROGRESSO.md` e `piano-gantt.json` (`rel|size|mtimeMs` o `rel|assente`, solo `lstat`); la visita li salta per non contarli due volte. `preflight` non li conta come documenti; `validaOrigine` rifiuta di collegarli come file singolo (come i file di contesto). |
| `src/app/api/progetto/contesto/route.ts` | Invariata: restituisce già l'oggetto di `contestoPerOrigine`, quindi la risposta diventa `{ contesto, prompt, firma, lavoro? }` senza cambiare schema di richiesta né controlli. |
| `src/app/api/progetto/aggiorna/route.ts` | Invariata: la proposta di `analizzaCitta` porta già `lavoro` e `origine.script`. |

## Contratto della risposta (per P4)
- `lavoro` presente solo per città `progetto` collegate a una cartella. `lavoro.progresso.file = "PROGRESSO.md"`, `lavoro.piano.file = "piano-gantt.json"`: nomi relativi, nessun percorso assoluto (il percorso assoluto resta solo nel già esistente `origine.percorso`).
- File assente, symlink/junction che esce dalla radice, non regolare o con byte NUL → `impronta: null` e `dati` con l'errore `file-assente` (stesso comportamento di `leggiDentroRadice` per CONTESTO.md).
- Sopra il limite: il server legge MAX+1 byte (16 KB / 256 KB) e il parser dà `troppo-grande`.

## Controlli
| Comando | Esito |
|---|---|
| `npx tsc --noEmit` | 0 errori |
| `npx eslint src/lib/server src/app/api/progetto` | 0 errori, 0 avvisi |
| `GET http://127.0.0.1:3001` | connessione rifiutata: dev server non attivo. Non avviato (come da istruzioni). |

**Non eseguito (§13 P3):** `POST /api/progetto/contesto` sulla cartella di prova nello scratchpad — impronte e `presenti.agents`, piano da 300 KB → `troppo-grande`, junction `PROGRESSO.md` verso fuori → assente, firma che cambia modificando `PROGRESSO.md`, `PROGRESSO.md` fuori dai documenti. Il comportamento è verificato solo leggendo il codice. Da fare con il dev server su 3001 (in P4/P6 o rilanciando P3 solo per le prove). Nota: `controllaTipoAttivo`/`validaOrigine` con `tipo: "progetto"` richiedono una cartella con file di codice, quindi la cartella di prova deve contenere almeno un sorgente (es. `index.ts`) e un `package.json`.

## Scelte interpretative (riesaminabili)
- Le righe di firma dei file di lavoro si aggiungono solo per origine `cartella`: per un file singolo non esistono file di lavoro.
- `fileLavoro` è applicato anche al rifiuto del collegamento di un file singolo, per coerenza con `fileContesto`.
- `origine.script` si omette quando non ci sono script validi (campo facoltativo).

## Rischi
- `datiPacchetto` rilegge `package.json` (già letto da `preparaProgetto`): costo trascurabile, nessuna modifica a `progetto-grafo.ts`.
- La firma di città già salvate cambia una volta (nuove righe): alla prima apertura comparirà "La cartella è cambiata". Atteso per §4.2.

## Bisogni verso P2
Nessuno.

## Blocker
Nessuno per P4. Restano da eseguire le prove HTTP di §13 quando il dev server è attivo.