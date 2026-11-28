# Checkpoint P4 — frontend (2026-11-26)

Stato: DONE, solo codice. Non compilato e non visto nel browser.

## Creati
- `src/components/progetto-client.ts`
  - Stato e blocchi: `StatoApp`, `STATO_SPENTO`, `leggiStato`, `motivoBlocco`.
  - Chiamate alle route: `verificaCartella`, `costruisciGrafo`, `analizzaProgetto`, `proponiIdee`, `statoEdifici`.
  - Errori: `ErroreRichiesta` (`status`, `codice`, `cartelle`), `annullata`.
  - Consenso: `cartellaConfermata` e `confermaCartella`, salvati in `aideacity:cartelle-confermate`.
- `src/components/CollegaProgetto.tsx`
  - Una sola modale con tre modi: collega, rianalizza, idee.
  - Passi D13, un solo `AbortController`, Annulla, Esc e ×.
  - Avviso su `graphify-out/` prima di costruire il grafo.
  - "Vedi cosa parte verso Claude", elenco ESCLUSIONI e consenso alla prima analisi.
  - Errori:
    - `esclusioni-mancanti` mostra le cartelle da escludere;
    - `grafo-cambiato` riporta al passo del grafo.
  - Prerequisiti: link a https://github.com/Graphify-Labs/graphify e comando `graphify --help`.
  - Rianalisi con impronta invariata: messaggio "Nessun cambiamento", con la possibilità di procedere comunque.
  - Idee: nessuna selezionata all'inizio; per i nuovi lotti si sceglie il quartiere.

## Modificati
- `src/app/page.tsx`: stato preso da `leggiStato`; `<CollegaProgetto>`; rimossi `Importa`, `leggiCartella`, `analisiLocale` e `Nota`; il comportamento C10.5 resta.
- `src/app/layout.tsx`: description senza "second brain".
- `src/components/MondoView.tsx`
  - "Collega un progetto" al posto del vecchio import.
  - "Ripristina da file .json".
  - Avviso sui percorsi delle cartelle al momento di Esporta.
- `src/components/PropostaView.tsx`
  - Edifici esclusi deselezionati all'inizio.
  - Città collegate a un'altra cartella disattivate.
  - Righe nel formato Feature/Pagina · L · online.
  - Modalità differenze che chiama `applicaRianalisi`.
- `src/components/CittaView.tsx`
  - Props `stato` e `onProposta`.
  - Pulsanti "Rianalizza" e "Proponi idee".
  - Scheda edificio: genere, MVP, stato online con evidenze, "File", "Collegato a" con il peso.
  - `riassociaOrigine`.
  - Legenda aggiornata.
- `src/components/EdificioForm.tsx`: se cambia il testo di una tappa, `origine` viene tolta.
- `src/app/mondo.css`: classi nuove. `globals.css` non è stato toccato: la correzione `.titolo .mini` resta.

## Rimozioni D10
- Eliminati:
  - `src/app/api/analizza/route.ts`;
  - `public/esempio/` (indice e 8 file .md);
  - in `parse-vault.ts`: `analisiLocale` e i suoi helper (il file resta con `slug`, `livelloAttivita`, `lacuneLocali`);
  - `indovinaAmbito` e `indovinaStile`;
  - il tipo `Nota`.
- Grep in `src`: nessun residuo di `nomeVault`, `Nota`, `analisiLocale`, `/api/analizza`, `esempio/`. Nell'interfaccia nessun "second brain", "vault" o "wiki"; "vault" resta solo nel nome del modulo `parse-vault`.

## Deviazioni
- "Collega un progetto" è sempre attivo: il motivo del blocco compare dentro la modale.
- Rianalizza e Idee chiedono il consenso se la cartella non è confermata.

## Richiesta facoltativa
Rinominare `parse-vault.ts` (lo toccano `mondo.ts`, `rianalisi.ts` e `prompt-progetto.ts`).

## Rischi
Da guardare al typecheck:
- l'unione `ModoProgetto`;
- `delete n.origine`;
- `j.tappe` non tipizzato.

Altri rischi:
- la barra `.strumenti` può non entrare sul mobile;
- il focus nella modale non segue il cambio di passo;
- `zod` finisce nel bundle client.
