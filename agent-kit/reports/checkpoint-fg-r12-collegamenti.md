# Checkpoint R12 / C12.5 — Collegamenti più belli nella città — frontend, 2026-11-29

Destinatario: chat principale. File toccato: solo `src/components/collegamenti-scene.ts` (city-layout.ts, VistaGrafo.tsx e server non toccati).

## Cosa cambia (tratti `rete`)
- **Nastro in rilievo con bordi smussati:** `estrudi()` estrude lungo la spezzata una sezione a 6 punti (bordo chiaro inclinato, smusso, piano). Una geometria per tratto con due gruppi di materiale (stile + bordo `#f4f1ea`), normali smussate (`computeVertexNormals`). Rilievo per classe 0,07 / 0,10 / 0,13; base a quota 0,06.
- **Larghezza esterna invariata:** `larg + BORDO_NASTRO` per i tratti dal grafo, `larg` per i deboli, come prima. `collisioniRete` e il routing non cambiano.
- **Curve:** raggio di raccordo 0,6 → 0,75 (maggiore della mezza larghezza esterna massima 0,675, quindi il lato interno non si ripiega ai giunti); 8 punti per raccordo su desktop, 4 su mobile. Normali dalla media delle tangenti vicine.
- **Direzione:** fascia centrale sottile con chevron da una CanvasTexture (64x32, creata una volta), UV in metri, animata lenta (`offset.x`) da `da` verso `a`. Con prefers-reduced-motion `aggiorna` esce subito e le frecce restano ferme. Solo sui tratti dal grafo.
- **Spessore e colore:** larghezza da `mezzaLarghezza` (peso) e rilievo da classe; colore `STILI[t.stile].bordo` (stile del palazzo di partenza).
- **Incroci e corsie:** quota sfalsata di 0,008 a rotazione su 4 livelli tra tratti, niente z-fighting dove si sovrappongono.
- **Deboli:** grigi, bassi (0,035), semitrasparenti (0,75, depthWrite off), tratteggiati, senza frecce.
- **evidenzia(id):** i nastri del palazzo scelto si alzano di 0,07 e ricevono emissivo = colore × 0,4; gli altri vanno a opacità 0,2 come prima. Gestiti anche i materiali multipli; ripristino di emissivo e trasparenza originali con `null`.
- **Dispose:** geometrie (già in `geos`), texture e materiale delle frecce, copie dei materiali.
- Tratti diretti (forme tematiche) e strada grigia invariati.

## Prove
- `npx tsc --noEmit`: 0 errori.
- Non verificati a schermo (pannello browser nascosto): resa visiva, verso delle frecce, bagliore, mobile.

## Rischi
- Il raccordo più ampio taglia l'angolo interno di circa 0,27 invece di 0,21 lungo la diagonale: `collisioniRete` controlla i punti non raccordati, come prima; da guardare nelle svolte strette accanto ai lotti.
- Il verso presuppone `punti` ordinati da `da` ad `a`.
