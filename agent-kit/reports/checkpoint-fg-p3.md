# Checkpoint P3 — Piano e idee (ai-engineer) — 2026-11-29

Contratto: `contratto-p1-focus-graphify.md` §5–§6. Requisiti R3 (frase città, livello effettivo), R5, R7, più la formula di D7.

## File
- `src/lib/piano.ts` (nuovo): `pianoCitta(c)`, e gli helper esportati `livelloPalazzo`, `misuraPalazzo`, `pianiPalazzo`, `ideaNelContesto`, `sogliaTest`, `FRASE_PAUSA`.
- `src/lib/idee-locali.ts`: aggiunti `collocaIdea` e l'interfaccia `CollocazioneIdea`. `stimaIdea` non è cambiata.
- `src/lib/contesto.ts`: aggiunti `percorsoSicuro` (export dell'attuale `percorsoOk`) e `promptPiano(c, piano)`. Grammatica e `promptContesto` non sono cambiati.

## Sintesi
- I passi seguono C5.1 nell'ordine fisso, con al massimo 8 passi per palazzo e 5 file per passo. I file passano per `percorsoSicuro`; se un passo non ha file, prende i `principali`.
- Gli id dei passi sono `palazzo:origine:indice`.
- Il passo `deploy` si aggiunge dopo il calcolo dell'ordine, solo sul primo palazzo e solo se nessun palazzo ha passi aperti. In quel caso quel palazzo diventa `adesso`.
- Stato del palazzo, ordine C5.2, `adesso`, impalcature D6 e piani D7 seguono il contratto.
- Livello effettivo: `livelloUtente ?? contesto ?? stima`.
  - `contesto` è non nullo solo con un `CONTESTO.md` valido.
  - Senza `segnali` vale la stima `p.livello`, con motivo "stima precedente: aggiorna dalla cartella".
- Frase D4: `k` conta i palazzi con stima ≥ 1, `t` quelli con `coperti > 0`. Per una città in pausa il piano è vuoto e la frase è quella di pausa.
- `collocaIdea` controlla in quest'ordine: passo con almeno 2 parole in comune, poi MVP senza passi, poi nuovo (MVP), poi dopo. La riga copiabile usa `— palazzo: <nome>`.
- `promptPiano` usa la grammatica di `CONTESTO.md` e chiede `— palazzo: <nome>`. Contiene:
  - gli edifici, con livello effettivo, stato e al massimo 5 file;
  - al massimo 3 passi aperti per palazzo;
  - l'ordine di lavoro e "ADESSO".

  Per stare nel budget toglie, in quest'ordine: i file dei passi, poi i file degli edifici portati a 2, poi i passi portati a 1, poi tutti i file, infine i palazzi dal fondo. Il limite resta 8000 caratteri.

## Controlli
- `npx tsc --noEmit` dà 0 errori, con `types.ts`, `livello.ts` e `funzioni.ts` di P2 presenti.
- Ho compilato i moduli in una cartella temporanea (`tsc --outDir <scratchpad> --module commonjs`) ed eseguito uno script `node` su una città sintetica di 4 palazzi, con e senza un `CONTESTO.md` di prova letto in memoria. Il file dell'utente non è stato toccato. Esiti tutti OK:
  - il piano è deterministico (lo stesso JSON in due chiamate);
  - `adesso` non è nullo;
  - i piani previsti sono 12, 4, 8, 4: tutti tra 2 e 12, e il più grande vale 12;
  - un'idea integrata produce un passo `chiarire` e `rossa = true`;
  - con il contesto, impalcature = min(3, 4 milestone aperte) = 3;
  - il livello viene dal contesto (2, fonte "contesto");
  - un'idea già nel contesto non genera più il passo;
  - la milestone attiva ha stato `parziale`;
  - `promptPiano` è lungo 1819 caratteri, senza percorsi assoluti;
  - una città di tipo documenti produce il piano vuoto.
- **Non eseguito:** il controllo su un oggetto `Citta` reale di IdeasCity preso dalla proposta, perché serve la proposta di P2 dal server. Va rifatto in P4/P6.

## Rischi
- D7, misure miste: se alcuni palazzi hanno `segnali` (misura = nodi) e altri no (misura = fonti), le scale si mescolano dentro una città. Succede solo con città salvate prima di P2 e parzialmente rianalizzate.
- Con `segnali` presenti ma `nodi = 0`, la misura ricade su `segnali.file`.
- Il deploy per palazzo usa `analisi.deploy`, con fallback su `origine.deploy`. La città usa `origine.deploy`.
- Il passo `idea` usa il testo dell'idea troncato a 140 caratteri.

## Blocker
Nessuno. Nessuna richiesta di cambio ai tipi di P2.

Prossimo destinatario: chat principale, poi P5 (consuma `pianoCitta`, `piani`, `impalcature`) e P4 (`pianoCitta`, `collocaIdea`, `promptPiano`).
