# Checkpoint P5 — Scena (altezza D7, impalcature D6) — frontend, 2026-11-29

## Fatto
- `src/components/altezza.ts` (nuovo): `datiPila(p, pp, aperte)`, `pilaPiani(kit, corpo, w, dati, materiali, mobile)`, `altezzaSemplice(p, pp?)`, costanti `BASE_PIANI`, colori impalcatura.
  - piani `[0, fatti)` facciata accesa, `[fatti, previsti)` facciata spenta (`finestraSpenta`); un materiale acceso e uno spento per palazzo (lo spento creato solo se serve);
  - impalcature su `[fatti, fatti+imp)`, `#c9a46a` o `#d0453a` se `rossa`; oltre `previsti` solo telai, con solaio provvisorio sopra l'ultimo piano previsto;
  - cima = `0.68 + FH × max(previsti, fatti+imp)`;
  - mobile con più di 6 piani: tratti consecutivi nello stesso stato fusi in un box, texture clonata con `repeat.y = n`;
  - fallback senza `PianoPalazzo` (città in pausa/documenti): un piano per livello tutti accesi, impalcature = min(3, milestone aperte) come prima.
- `city-scene.ts`: `pianoCitta(citta)` una volta; `edificio()` usa `datiPila`/`pilaPiani`; gru (=3), tetto (≥4), antenna e bandiera (5), coni (≤2), alberi e colore del lotto seguono `livello.effettivo` (C8.5). Etichetta: nome del livello effettivo; sottotitolo milestone se il contesto ne ha, altrimenti `fatti/previsti piani`. Impalcature anche senza contesto (R6) perché vengono da `pianoCitta` (passi aperti). Non importa più `pianiDi`.
- `world-scene.ts`: `pianoCitta(c)` una volta per città; `altezzaSemplice(p, pp)` da `altezza.ts`; tetto/antenna/lotto vuoto su `effettivo`.
- `seleziona(id)` esiste già nell'interfaccia `Scena`: nessun cambio, P4 può usarla.

## Controlli
- `npx tsc --noEmit`: 0 errori.
- **Non eseguiti:** screenshot desktop e mobile (375×812) di IdeasCity richiesti dal contratto §11 — vanno fatti in P6 (o dopo P4) con il server attivo.

## Per P5b
- `pianiDi` e `altezzaSemplice` in `city-layout.ts` non sono più usate da scena e mondo: rimuoverle (P5b, come da contratto). Controllare che nessun altro file le importi.
- La riga `coll.evidenzia(id)` va aggiunta in `seleziona` di `city-scene.ts`.

## Rischi
- Su mobile i cloni della texture sono uno per tratto (al massimo 2–3 per palazzo).
- `milestonePerPalazzo` resta usata per monumenti ed etichette.

## Blocker
Nessuno. Prossimo destinatario: chat principale.
