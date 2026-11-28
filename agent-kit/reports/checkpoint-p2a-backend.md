# Checkpoint P2a — backend (2026-11-25)

Stato: DONE, solo codice. Non compilato, nessun controllo eseguito.

## File toccati (soltanto questi)
- `src/lib/types.ts`: aggiunte del §1 del contratto. `Proposta.nomeVault` diventa `nome`. `Nota` resta (lo rimuove P4).
- `src/lib/mondo.ts`:
  - normalizzazione dei campi opzionali (i dati esistenti escono identici);
  - `ricalcola` unisce le lacune dell'analisi;
  - `applicaProposta` (a–d, con il remap F4);
  - `eliminaProgetto` filtra anche `relazioni`;
  - nuova funzione `applicaIdee`;
  - nuova funzione esportata `unisciLacune(a, b)` (dedup per tipo+testo, prevale il primo elenco).
- `src/lib/progetto.ts` (nuovo, isomorfo):
  - costanti del §2.1 più `MAX_EVIDENZE`;
  - `ESCLUSIONI`, `escluso` (true anche per percorsi vuoti, assoluti o con `..`), `fileDiCodice`, `ESTENSIONI_CODICE`, `RuoloFile`, `ESTENSIONI_RUOLO`, `ruoloFile`;
  - `REGEX_SEGRETI` (senza flag g), `contieneSegreto`, `redigiSegreti`;
  - `CodiceErrore`;
  - schemi zod con il tipo omonimo: `RichiestaPercorso`, `RichiestaAnalisi`, `StatoEdificioIdee`, `RichiestaIdee`;
  - interfacce `RelazioneFile`, `FileRiassunto`, `CommunityRiassunto`, `SegnaliProgetto`, `InfoPacchetto` (`dipendenze`, `dipendenzeSviluppo`, `script: string[]`), `RiassuntoGrafo`.
- `src/lib/rianalisi.ts` (nuovo, puro): `hash36` (FNV-1a su UTF-8, base 36), `idFeature`, `confrontaRianalisi`, `applicaRianalisi`, `riassociaOrigine`.
- `src/components/PropostaView.tsx`: solo r.17, `nomeVault` → `nome`.

## Convenzioni per P4
- Id di `Differenza`: `nuovo:<id nella proposta>`, `aggiornato:<id nella città>`, `sparito:<id nella città>`. `accettate` contiene questi id.
- `abbinamenti`: id nella proposta → id nella città.

## Deviazioni prudenti
- `applicaProposta`:
  - (c) `analisi` vale `"ai"` solo se c'è `prop.origine`;
  - (b) collegamenti limitati allo stesso gruppo;
  - (d) il percorso si confronta in modo esatto.
- `applicaRianalisi`:
  - aggiorna anche `analisi.genere` e `analisi.mvp`;
  - toglie i collegamenti dell'analisi precedente, in entrata e in uscita;
  - agli id già occupati aggiunge un suffisso `-2`, `-3`…;
  - la lacuna `fermo` per gli edifici spariti va anche in `analisi.lacune`;
  - `origine` si aggiorna sempre.
- `applicaIdee`: ignora gli edifici che non esistono più; raggruppa le idee per `nomeNuovo`; un nome vuoto diventa "Nuovo lotto".
- `REGEX_SEGRETI` copre tutti i prefissi GitHub. La regola base64 da 32 caratteri può colpire anche identificatori lunghi: scelta a favore della privacy.

## Errori di tipo noti finché P4 non applica D10
- `src/lib/parse-vault.ts:140` (`nomeVault` in `analisiLocale`)
- `src/app/api/analizza/route.ts:84` (`nomeVault`)
- Usi di `Nota`: `types.ts:119`, `api/analizza/route.ts:8,55`, `page.tsx:7,23,24,99`, `parse-vault.ts:9,89`

## Rischi
- Non verificati dal compilatore: i type guard in `normTappa`/`normIdea`, `normAnalisi` e le variabili `_x` in `rianalisi.ts`.
- Le tappe riformulate perdono il marcatore `origine` (il confronto normalizza il testo, ma non tollera riformulazioni).
