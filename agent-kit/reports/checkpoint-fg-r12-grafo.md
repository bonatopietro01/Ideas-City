# Checkpoint R12 — Grafo veloce e collegamenti nel grafo (backend + frontend)

Destinatario: chat principale. Criteri: C12.1, C12.2, C12.3, C12.4, C12.6 (C12.5 è dell'altro agente, `collegamenti-scene.ts` non toccato).

## File
- `src/lib/server/grafo-veloce.ts` (nuovo): legge `graphify-out/aideacity/graph.json` (o la cartella del file singolo), produce
  - la **sintesi per file** (nodi, grado, 4 simboli principali per grado, archi orientati tra file con peso = numero di link);
  - il **layout deterministico** (`calcolaLayout`): force-directed dentro ogni community con RNG a seme fisso (mulberry32), poi community come dischi (attrazione per peso dei link tra community, repulsione senza sovrapposizione). Salvato in `<cartella grafo app>/aideacity-layout.json` con `impronta` = sha256 del testo di graph.json; riusato se l'impronta coincide (tmp + rename, niente symlink, solo sotto `graphify-out/`);
  - la **pagina leggera** del grafo completo: vis-network@9.1.6 da unpkg, `physics:false`, `smooth:false`, `hideEdgesOnDrag/Zoom`, frecce `scaleFactor 0.35`, spessore e opacità per peso (log), colore del palazzo di partenza, archi con peso 1 attenuati (opacità 0,14), clic = evidenzia vicini e attenua il resto, ricerca con Invio, pannello info scritto con `textContent`. Dati in `<script type="application/json">` con `<`, `>`, `&` escapati; nessun gestore inline, quindi la CSP usa gli hash (niente `unsafe-inline`).
  - `preparaLayout(base, dirRel)`: calcolo dopo l'aggiornamento del grafo, errori ignorati.
- `src/lib/server/vista-grafo.ts`: `creaTokenPagina(html)` registra una pagina generata in memoria con gli stessi token (scadenza 10 min, max 32); `rispostaVista` la serve con gli stessi header e `cspPerHtml`. Logica dei token esistente fattorizzata in `registra`, comportamento invariato.
- `src/app/api/progetto/grafo/html/route.ts`: accetta `palazzi` opzionale (zod: max 500, nome ≤ 200, colore `#rrggbb`, fonti ≤ 5000); risponde con `url` della pagina leggera + `sintesi` + `layout {calcolato, ms}`. Se il graph.json dell'app non si legge, ripiega sul `graph.html` di Graphify come prima.
- `src/lib/server/grafo-citta.ts`: `await preparaLayout(o.base, dirRel)` subito dopo la scrittura di graph.json (C12.3 "calcolate una volta dopo l'aggiornamento").
- `src/components/progetto-client.ts`: tipi `SintesiGrafoVista`, `PalazzoGrafo`; `apriVistaGrafo(..., palazzi?)`.
- `src/components/GrafoPalazzi.tsx` (nuovo): grafo per palazzi in SVG. Palazzi su un cerchio (ordine per nodi desc, poi nome), raggio ~ √nodi, archi curvi orientati (A→B e B→A da lati opposti), spessore/opacità per peso, colore e freccia del palazzo di partenza, deboli attenuati, hover/clic evidenziano i vicini. Clic = pannello con i file principali (per grado, max 8, con simboli), "Usa" e "Usato da" con i pesi.
- `src/components/VistaGrafo.tsx`: parte dalla vista per palazzi; pulsanti "Grafo completo" / "Vista per palazzi"; l'iframe (sandbox `allow-scripts`, invariato) si monta solo per il grafo completo; avviso offline solo per il grafo completo.

## Controlli
| Comando | Esito |
|---|---|
| `npx tsc --noEmit` | 0 errori |
| `npx eslint` sui 7 file toccati | 0 problemi |
| script node (copia di `grafo-veloce.ts` con import sostituiti) su `graphify-out/aideacity/graph.json` (984 nodi, 1249 link) | layout 408 ms a freddo (JIT), 96–102 ms a caldo; deterministico (due calcoli identici) |
| stesso script su `graphify-out/graph.json` (1611 nodi, 4077 link) | 120–343 ms, deterministico |
| `vistaVeloce` completa | 125 ms primo calcolo (scrive `aideacity-layout.json`, 49 KB), 45 ms con cache (layout 4 ms); pagina 253 KB (prima 686 KB/1,7 MB) |
| ricerca di percorsi assoluti in pagina e sintesi | nessuno |
| richieste HTTP alla porta 3001 | **non riuscite**: ECONNREFUSED su localhost e 127.0.0.1 dalla sandbox. Route e resa nel browser non provate. |

Effetto collaterale della misura: creato `graphify-out/aideacity/aideacity-layout.json` di questo repo (cache valida, si può lasciare).

## Rischi e cose da verificare
- Da provare nel browser: apertura della vista per palazzi (attesa < 1 s: la POST fa validaOrigine + ~45 ms), clic sul palazzo, "Grafo completo" (vis-network si scarica ancora da unpkg, ma senza simulazione).
- Le fonti dei palazzi devono avere lo stesso formato relativo dei `source_file` del grafo (lo stesso usato da `pesiTraGruppi`); palazzi senza file nel grafo appaiono piccoli e senza archi.
- Layout a cerchio dei palazzi: con molti palazzi (> 30) le etichette possono affollarsi.
- Le pagine generate restano in memoria (max 32 × ~250 KB).
- Con la vecchia risposta (ripiego su graph.html, senza `sintesi`) la UI apre direttamente il grafo completo di Graphify.
