# Checkpoint P5 — Impalcature (R14, contratto §10)

Stato: DONE (in attesa di prova visiva in P6).

## Modifiche
- `src/components/altezza.ts`: `pilaPiani` ora disegna la zona di cantiere `[fatti, cima)`, `cima = max(previsti, fatti + imp)`; nessun cantiere se `cima === fatti` (palazzi `fatto`). Tre oggetti per palazzo:
  1. una `InstancedMesh` sul box unitario condiviso (`GEO.cubo`), colore per istanza: montanti (4 angoli + centrale per lato se `w > 4`), traversi a ogni piano sui 4 lati, tavole 0.5 × 0.06 su 2 lati opposti, diagonali a piani alterni. Mobile: tavole a piani alterni, diagonali ogni 4 piani;
  2. rete: `BufferGeometry` con 4 quad verticali, Lambert trasparente 0.3, `DoubleSide`, `depthWrite: false`;
  3. solaio di cantiere giallo `#f2b632` `(w+0.6) × 0.14 × (w+0.6)` a `BASE_PIANI + FH × fatti` (sopra le fondamenta se `fatti = 0`).
- Nuovo `export function coloriImpalcatura(stile, rossa)` con tabella `Partial<Record<Stile, …>>` (savana legno, polo ghiaccio, cinese bambù, predefinito legno); "da chiarire" rende rossi tubo e rete.
- Ultimo argomento di `pilaPiani`: `FormaPila { tondo?; stile; geoBox? }`. Valore restituito invariato.
- `src/components/city-scene.ts`: solo la chiamata (`stile, geoBox: GEO.cubo`) e `ATTREZZI` senza `imp`.

## Dispose
Geometrie e materiali del cantiere sono figli della scena: li libera il `scene.traverse` di `distruggi()` (anche `GEO.cubo`; dispose doppio innocuo).

## Controlli
- `npx tsc --noEmit`: pulito. `eslint` su altezza.ts e city-scene.ts: pulito.
- Non verificato nel browser.
