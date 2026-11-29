# Checkpoint P5c — Stili nuovi (R11, D8) — frontend, 2026-11-29

## Base comune (vale per i sei stili)
- `src/lib/types.ts`: è cambiata solo la riga `Stile`. Contiene ora `savana | polo | cinese | russo | americano | italiano`.
- `src/lib/stili.ts`:
  - `Tetto` ha 7 valori nuovi.
  - Nuovi tipi: `FormaPalazzo`, `Decoro`, `TipoAlbero` (8 alberi nuovi) e `Amplificato`, come da contratto §8. Il campo `DefStile.amplificato` è facoltativo e i sei stili esistenti restano identici.
  - Nuovi helper: `fascia(lv)`, `formaDi(def, lv)`, `tettoDi(def, lv)`, `TETTO_MONDO` (mappa i tetti nuovi sulle 5 geometrie della vista mondo).
- `city-layout.ts`: 6 nuove `FormaCollegamento` e le relative voci in `FORMA_PER_STILE`. Il file non era nell'elenco del perimetro, ma il contratto §8 lo richiede.
- `altezza.ts`: `pilaPiani` ha un parametro facoltativo `{ tondo, coloreImpalcatura }`. Disegna piani cilindrici per capanna e igloo e impalcature in legno o ghiaccio, sempre rosse se "da chiarire". La regola R8 non cambia: altezza, piani fatti/spenti e impalcature dipendono solo da `DatiPila`.
- `city-scene.ts`:
  - `facciataAmplificata` produce texture su canvas per fango, ghiaccio, legno-rosso, fasce, isba, vetro-specchio e pietra (archi a tutto sesto o a sesto acuto). La fascia nel colore del progetto resta.
  - `sagoma()` aggiunge la forma sopra e intorno alla pila e restituisce l'altezza in più. `decoriLotto()` disegna i decori sul lotto.
  - `tetto()` usa `tettoDi` e restituisce `{g, h}`. `tettoNuovo()` disegna i 7 tetti nuovi e la cupola rinascimentale.
  - Gru e impalcature cambiano colore con `attrezzi`; antenna e asta della bandiera hanno un colore per stile. Restano la luce rossa, la bandiera, i coni e la gru rotante, quindi la legenda vale ancora.
  - I particolari ripetuti (colonne, merli, torri, gronde, punte, lanterne, travi toron, pali della boma, guglie, taxi) usano `InstancedMesh` su geometrie unitarie condivise (`GEO`). Su mobile `dimezza` ne disegna la metà.
  - Gli stili esistenti passano dagli stessi rami di prima: `tettoDi` restituisce `def.tetto` e `sagoma`/`decoriLotto` non vengono chiamati senza `amplificato`.
- `landscape.ts`:
  - 8 alberi nuovi in `COLORI_ALBERO` e `geoAlbero`, usati sia dai boschi istanziati sia da `Kit.albero`, con geometrie in cache nel kit.
  - Nuove voci per i 6 stili in `PROFILI` e in `tipoBosco`.
  - Nuova funzione `decoriAmplificati` per i decori di paesaggio, istanziati con `extraIst`. Disegna anche le chiazze di `terreno2` e di neve.
  - `aurora()` crea nastri con uno ShaderMaterial additivo, animati da `aggiorna`. City e mondo non chiamano `aggiorna` con prefers-reduced-motion, quindi l'aurora resta ferma.
- `collegamenti-scene.ts`: 6 forme nuove e i loro materiali, presi dalla cache del Kit. Ci sono anche due helper nuovi: `rampa` (pezzi inclinati) e `lungo` (pali equidistanti, al massimo `maxPali`).
- `world-scene.ts`: il tetto viene da `TETTO_MONDO[tettoDi(defT, lv)]`. Senza questa modifica la vista mondo si sarebbe rotta con i tetti nuovi. L'`accento` funziona senza codice in più, perché `defTetto` arriva già da `STILI[p.accento]`.
- `ui.tsx`: `SceltaStile` elenca `ELENCO_STILI`, quindi i sei stili compaiono senza modifiche. In `Campione` ho aggiunto l'icona SVG dei 6 tetti nuovi.

## Per stile (forme per fascia 0-1 / 2-3 / 4-5)
- **Savana:**
  - Palazzi: capanna tonda di fango con cono di paglia e porta, poi casa di fango a più piani con travi toron e pinnacoli. Ai livelli 4-5 tetto di paglia.
  - Lotto: boma di rami (livello ≤ 1) e granaio (livello ≥ 2).
  - Paesaggio: acacie e baobab, chiazze di terra rossa, boma con due capanne ed erba alta.
  - Attrezzi: gru e impalcature di legno, antenna di legno.
  - Collegamenti: sentiero di terra battuta; nella classe forte diventa un ponte di corda.
- **Polo Nord:**
  - Palazzi: igloo (piani tondi di ghiaccio, calotta, tunnel d'ingresso), poi torre di ghiaccio traslucida con punte di cristallo. Ai livelli 4-5 tetto a cristallo.
  - Paesaggio: pini innevati, pozze d'acqua con iceberg e lastre di ghiaccio, aurora boreale.
  - Attrezzi: gru e impalcature color ghiaccio.
  - Collegamenti: ponte di ghiaccio ad arco.
- **Cinese:**
  - Palazzi: pagoda con una gronda per piano (su mobile una ogni due), punte all'insù, colonne rosse e lanterne. Tetto pagoda a due falde con pinnacolo.
  - Lotto: paifang e stagno.
  - Paesaggio: bambù e ciliegi, stagni con ponte a schiena d'asino, paifang.
  - Collegamenti: ponticello curvo con parapetti rossi.
- **Russo:**
  - Palazzi: isba di tronchi con finestre intagliate, poi mura a fasce del Cremlino con merli e torri a tenda. Ai livelli 4-5 cupola a cipolla nel colore del progetto, con quattro cupolette d'oro.
  - Lotto: lampioni.
  - Paesaggio: betulle, neve a chiazze, isbe sparse.
  - Collegamenti: viale lastricato con lampioni.
- **Americano:**
  - Palazzi: blocco, poi grattacielo a specchio con montanti d'acciaio, insegna luminosa e piani illuminati (emissiveMap). Ai livelli 4-5 tetto a gradoni art déco con guglia.
  - Strade: taxi gialli istanziati, al massimo 30 su desktop e 14 su mobile.
  - Paesaggio: griglia di parchi con viali e cartelloni luminosi.
  - Collegamenti: skybridge di vetro.
- **Italiano:**
  - Palazzi: romano (portico di colonne con trabeazione), poi gotico (finestre a sesto acuto, guglie, rosone). Ai livelli 4-5 rinascimentale, con loggia ad archi e cupola su tamburo con lanterna.
  - Tetti: timpano per le fasce 0 e 1; nella pratica il tetto si vede solo ai livelli 4-5 (R8).
  - Lotto: statua.
  - Paesaggio: cipressi e pini marittimi, fontane, rovine con filare di cipressi.
  - Collegamenti: acquedotto di pietra ad archi.

## Controlli
- `npx tsc --noEmit` ha dato 0 errori a ogni passo. Ho però proceduto per strati: base con tutte le voci, poi landscape, city-scene, collegamenti, paesaggio e UI. Non ho fatto un passo per ogni stile, perché i sei stili condividono gli stessi switch nei file.
- **Non eseguiti** (nessun dev server, come da consegna; si fanno in P6): uno screenshot desktop e uno mobile per stile, l'aurora ferma con prefers-reduced-motion, la vista mondo e una fusione con `accento` di uno stile nuovo.

## Rischi da guardare negli screenshot (P6)
- Proporzioni delle sagome stimate senza vederle: lunghezza delle gronde, raggio delle cipolle, sporgenza del portico romano (z = w/2 + 0.45, dentro il lotto w+3).
- La paifang davanti al lotto e i coni dei livelli ≤ 2 possono sovrapporsi sui lotti stretti.
- La boma ha un varco solo sul lato +z del lotto ruotato. Può toccare insegne o collegamenti `rete`, perché non è nelle `zoneCitta`.
- Su capanna, igloo e isba, la calotta o la cornice fanno parte della forma e non sono il "tetto" della legenda. Verificare che non si confondano con il segnale del livello 4.
- Su torri di ghiaccio e ponti di ghiaccio la trasparenza può dare artefatti di ordinamento.

## Blocker
Nessuno. Prossimo destinatario: chat principale (P6).
