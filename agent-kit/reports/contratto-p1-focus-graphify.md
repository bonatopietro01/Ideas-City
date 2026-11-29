# P1 — Contratto "Focus Graphify (solo codice)" (architect): READY

Prompt: `agent-kit/prompts/focus-graphify-codice.md` (R1–R11, D1–D8 confermate il 2026-11-29). Contratto precedente ancora in vigore dove questo non lo modifica: `contratto-p1-second-brain.md`.
Vincoli per tutti gli owner: nessuna chiamata a Claude, nessuna dipendenza npm nuova, nessun commit, nessun revert del working tree (il lavoro "second brain" non è committato: modificare sopra, non sostituire file interi). Nessun test nuovo senza richiesta esplicita.

## 0. Fatti verificati nel sorgente (2026-11-29)
- Il livello oggi è `livelloDaConteggio(fonti.length)` (`analisi-locale.ts:208`), cioè dal numero di file, non dai segnali. `postAnalisi` (`prompt-progetto.ts:391-395`) lo limita a 4 senza deploy e lo azzera per i palazzi fuori MVP.
- I segnali per file esistono già: `FileRiassunto { todo, ni, stub, test, grado }` in `ProgettoPreparato.file`. Nel `Progetto` salvato restano solo `analisi.evidenze` (id) e `fonti`. Mancano i conteggi per palazzo e il numero di nodi.
- `stub` vale solo per i file con ruolo `pagina`/`route` (`segnali.ts:656`). `deployProgetto` è solo `"si"` oppure `"non-determinabile"`.
- IdeasCity non ha file `*.test.*`/`*.spec.*`, quindi con D3 nessun palazzo supera il livello 3. È il comportamento atteso, non un difetto.
- In `graphify-out/graph.json` ci sono 1410 nodi (887 `code`, 474 `document`, 42 `concept`, 7 `rationale`), tutti con `_origin: "ast"`. I nodi `code` sotto `src/` sono 764 in 53 file, da 2 a 55 nodi per file. Per community vanno da 1 a 57 nodi e da 1 a 13 file.
- I piani di un palazzo sono oggi `p.livello` (`city-layout.ts:247`). La facciata è sempre accesa (`city-scene.ts:199`, `facciata(..., true, ...)`). Le impalcature compaiono solo con le milestone di `CONTESTO.md` (`city-scene.ts:205`).
- `l.strade` contiene solo le strade tra isolati, senza anello esterno. Dentro un isolato i lotti (`wBase+3 = 7`) coincidono con la cella (`LATO_LOTTO = 7`), quindi un palazzo al centro di un isolato 3×3 non ha accesso a nessuna strada.
- La sabbia (`landscape.ts:423`) è una fetta da `rI+3` a `r0+1.2` per ogni settore di mare. L'acqua ha bordi radiali netti in `a0`/`a1`.
- Le route `progetto/*` validano `tipo` con `SchemaTipoCitta` (3 valori). `analizza` usa `default("progetto")`, `verifica` lo rende opzionale. Obsidian ha la sua route e il suo pulsante in `VistaGrafo.tsx:81`.
- `Record<Stile, …>` compare in `STILI` (`stili.ts`) e in `FORMA_PER_STILE` (`city-layout.ts:88`). `PROFILI` (`landscape.ts:202`) è `Partial`. Se si aggiunge un id a `Stile` senza le due voci, `tsc` fallisce.

## 1. Flag delle funzioni (D1, R1) — `src/lib/funzioni.ts` (nuovo, isomorfo) — owner P2
```ts
export const FUNZIONI = { documenti: false, attivita: false, obsidian: false } as const;
export function tipoAttivo(t: TipoCitta): boolean;            // "progetto" sempre true; altri = FUNZIONI[t]
export function cittaInPausa(c: Pick<Citta, "tipo">): boolean; // c.tipo !== undefined && !tipoAttivo(c.tipo)
export const MESSAGGIO_SOLO_CODICE = "Nessun file di codice: per ora AIdeaCity lavora solo con progetti di codice.";
```
Cosa si nasconde o si blocca quando il flag vale `false` (il codice resta, nessun file viene spostato o cancellato):
- **Server (P2).**
  - Nuovo `CodiceErrore` `"in-pausa"`, HTTP 410, in `progetto.ts` ed `errori.ts`.
  - In ogni route `progetto/{verifica,analizza,aggiorna,contesto,grafo,grafo/html}`, subito dopo `leggiRichiesta` e prima di `validaOrigine` o di qualsiasi processo: se `tipo` è presente e `!tipoAttivo(tipo)`, si lancia `ErroreProgetto("in-pausa", "Le città di tipo «…» sono in pausa: per ora AIdeaCity lavora solo con progetti di codice.")`.
  - `verifica` senza `tipo` lavora come `"progetto"`.
  - `grafo/obsidian/route.ts` restituisce `in-pausa` come prima istruzione se `!FUNZIONI.obsidian`.
  - In `graphify.ts`, `export-obsidian` lancia `in-pausa` con il flag spento (difesa in profondità).
  - In `percorso.ts`:
    - un file singolo con documenti in pausa produce `tipo-non-supportato` con il messaggio "Per ora AIdeaCity lavora solo con cartelle di codice.";
    - una cartella con `fileCodice === 0` produce `senza-codice` con `MESSAGGIO_SOLO_CODICE`;
    - `tipoProposto` è sempre `"progetto"` quando documenti e attività sono in pausa.
  - `idee`, `riassunto` e `stato` non cambiano.
- **UI (P4).**
  - `CollegaProgetto.tsx`: niente scelta del tipo (`NOMI`/opzioni righe 24-25 non renderizzate) e niente "file singolo". Invia sempre `tipo: "progetto"`.
  - `VistaGrafo.tsx`: il pulsante "Esporta per Obsidian" e il suo stato si renderizzano solo se `FUNZIONI.obsidian`.
  - Il ramo `LIVELLI_ATTIVITA` resta nel codice ma non si raggiunge per le città nuove.
- **Scena:** invariata. Monumenti e città di attività già salvate si disegnano ancora (D2).

## 2. Città in pausa (D2, C1.4) — owner P4, helper P2
- `cittaInPausa(c)` vale `true` per le città salvate di tipo `documenti` o `attivita` (il tipo è dedotto da `normalizzaCitta`, invariata).
- Restano nel mondo e si possono aprire. Hanno un badge "In pausa" nel mondo (etichetta) e nella testata della città.
- Sono in sola lettura: disabilitati con il title "In pausa" i pulsanti Aggiorna dalla cartella, Rianalizza, Contesto, Vedi grafo, Aggiungi un'idea, Modifica città e palazzo, Nascondi, Fusione e l'avviso "cartella cambiata". "Rianalizza tutte" le salta e le conta come "in pausa".
- Non si cancellano. "Elimina città" resta l'unica azione distruttiva, come oggi, con la conferma esistente.
- Pannelli Edifici e Piano: per queste città non si calcolano. Si mostra "Città in pausa: livello e piano valgono solo per i progetti di codice".

## 3. Tipi (P2 in `src/lib/types.ts`, solo aggiunte; `Mondo.versione` resta 2)
```ts
export type Livello = Progetto["livello"]; // 0..5

// Segnali aggregati per palazzo, calcolati dal server sui file di codice di `fonti` (senza test e config).
export interface SegnaliEdificio {
  file: number;        // file di codice tra le fonti
  nodi: number;        // nodi "code" del grafo filtrato appartenenti a quei file (misura D7)
  grado: number;       // somma dei gradi dei file (FileRiassunto.grado)
  todo: number;        // somma dei marcatori TODO/FIXME/XXX/HACK
  ni: number;          // somma dei "non implementato"
  stub: number;        // file con stub
  coperti: number;     // file con test (perFile.test)
  incompleti: string[]; // file con stub o ni>0, al massimo 5, ordinati per (ni+stub) desc, poi percorso
  conTodo: string[];    // file con todo>0, al massimo 5, per todo desc, poi percorso
  senzaTest: string[];  // file senza test, al massimo 5, per grado desc, poi percorso
  principali: string[]; // file per grado desc, al massimo 5 (punto di partenza dei passi, C5.4)
}
// in AnalisiEdificio:  segnali?: SegnaliEdificio;
// in Progetto:         livelloUtente?: Livello;   // correzione dell'utente (C3.4), sopravvive alla rianalisi
// in IntegrazioneIdea: collocazione?: "passo" | "nuovo" | "mvp" | "dopo"; passo?: string; // id PassoPiano
```
Tipi del piano. Li dichiara P2 in `types.ts` perché sono condivisi da P3, P4 e P5; li calcola P3.
```ts
export type OriginePasso = "milestone" | "non-implementato" | "stub" | "todo" | "test" | "isolato" | "idea" | "deploy";
export interface PassoPiano {
  id: string;          // `${palazzoId}:${origine}:${indice}`, stabile a parità di dati
  palazzo: string;
  testo: string;       // frase d'azione, max 140 caratteri
  stato: Exclude<StatoTappa, "fatto">; // "dafare" | "parziale" | "chiarire"
  origine: OriginePasso;
  file: string[];      // file da cui partire, max 5 (C5.4)
  idea?: string;       // Idea.id quando origine = "idea"
}
export interface LivelloPalazzo {
  stima: Livello;            // D3, "stima locale"
  contesto: Livello | null;  // da CONTESTO.md valido (C3.3)
  effettivo: Livello;        // livelloUtente ?? contesto ?? stima
  motivo: string;            // es. "12 file, 4 TODO, nessun test"
  fonte: "stima" | "contesto" | "utente";
}
export type StatoPalazzo = "fatto" | "in-corso" | "da-fare" | "da-chiarire";
export interface PianoPalazzo {
  livello: LivelloPalazzo; stato: StatoPalazzo; passi: PassoPiano[]; // ordinati, max 8
  impalcature: { piani: 0 | 1 | 2 | 3; rossa: boolean };
  piani: { previsti: number; fatti: number }; // D7
}
export interface PianoCitta {
  palazzi: Record<string, PianoPalazzo>;   // solo palazzi visibili (non `nascosto`)
  ordine: string[];                          // ordine di lavoro (C5.2)
  adesso: string | null;                     // primo di `ordine` con passi aperti
  livello: Livello; frase: string;           // D4, C3.2
}
```
Normalizzazione (P2, `mondo.ts`):
- `segnali` si accetta solo se tutti i campi numerici sono finiti e ≥ 0 e gli array sono di stringhe (troncati a 5); altrimenti si scarta.
- `livelloUtente` passa per `livello05`; si scarta se non è un numero.
- `collocazione` e `passo` si validano su un insieme chiuso.

Rianalisi (P2, `rianalisi.ts`):
- `applicaRianalisi` copia sempre `analisi.segnali` nuovi e conserva sempre `livelloUtente` e `idee` del palazzo abbinato.
- `confrontaRianalisi` considera "livello" cambiato confrontando `base.livello`, come oggi.

## 4. Livello (D3, D4, C3.1–C3.4) — `src/lib/livello.ts` (nuovo, isomorfo, puro) — owner P2
```ts
export function livelloDaSegnali(s: SegnaliEdificio, deploy: StatoDeploy): { livello: Livello; motivo: string };
export function livelloDaContesto(m: { aperte: number; fatte: number } | undefined, deploy: StatoDeploy): Livello | null;
export function livelloCitta(livelli: { livello: Livello; mvp: boolean }[], deployProgetto: StatoDeploy): Livello;
```
**D3, soglie esatte** (si applica la prima regola vera, a tutti i palazzi, MVP o no; `F = s.file`, `I = s.incompletiN`, file con stub o con ni>0):
| Liv. | Regola |
|---|---|
| 0 | `F === 0` |
| 1 | `I === F` (ogni file è stub o "non implementato") |
| 2 | `I / F >= 0.25` oppure (`s.todo >= 3` e `s.todo >= F`) |
| 3 | `I > 0` oppure `s.todo >= 3` oppure `s.coperti < max(1, ceil(F × 0.25))` |
| 4 | altrimenti, se `deploy !== "si"` |
| 5 | altrimenti (test sufficienti, nessun incompleto, deploy `"si"`) |

Per avere il conteggio esatto, `SegnaliEdificio` ha anche il campo `incompletiN: number` (file con stub o ni>0). P2 lo aggiunge accanto a `incompleti`, e la regola usa `incompletiN`.

Il `motivo` è deterministico e in italiano: `"${F} file · ${todo} TODO · ${incompletiN} incompleti · test su ${coperti}/${F} · deploy ${si|non rilevato}"`. Le parti a zero si omettono, tranne il test.

**Server.** In `analisi-locale.ts` (`analisiDeterministica` e `propostaProgetto`) si calcolano `segnali` per feature da `prep.file` e `prep.segnali.perFile`. `nodi` si conta da `GrafoLetto.nodi` per `file`: P2 espone in `ProgettoPreparato` un campo `nodiPerFile: Record<string, number>` da `progetto-grafo.ts`. Poi `livello = livelloDaSegnali(...)`.

**`postAnalisi` (`prompt-progetto.ts`).** Per `analisi === "locale"` non si azzera più il livello dei palazzi fuori MVP e non si ri-limita oltre D3: la regola 5 contiene già il vincolo del deploy. Il ramo AI resta com'è, ma non si raggiunge (`AI_ABILITATA = false`).

**C3.3.**
- `livelloDaContesto`:
  - `undefined` o `aperte + fatte === 0` → `null`;
  - `aperte === 0` → 5 se `deploy === "si"`, altrimenti 4;
  - altrimenti `clamp(1 + round(3 × fatte / (aperte + fatte)), 1, 4)`.
- L'UI mostra lo scarto quando `contesto !== null && contesto !== stima`, nella forma "stima dal codice: X · dal contesto: Y".

**C3.4.**
- `effettivo = livelloUtente ?? contesto ?? stima`.
- La UI scrive `Progetto.livelloUtente` (e "Ripristina stima" lo rimuove).
- `p.livello` salvato resta uguale a `base.livello`, cioè la stima del server, per compatibilità con punteggio e rianalisi. Scena e UI leggono `PianoPalazzo.livello.effettivo`, non `p.livello`.

**D4.**
- Si parte dai palazzi visibili con `analisi?.mvp === true`. Se non ce ne sono, si usano tutti i visibili; se non c'è nessun palazzo, il livello è 0.
- Si ordinano i livelli effettivi in modo crescente e si prende la mediana bassa: l'elemento di indice `floor((n-1)/2)`.
- Se `deployProgetto !== "si"`, il risultato si limita a 4.
- La frase (P3) è `"${LIVELLI[l].nome}: ${k} palazzi su ${n} hanno codice, ${t} hanno test, ${deploy ? "deploy rilevato" : "nessun deploy"}"`. Qui `k` sono i palazzi con stima ≥ 1 e `t` quelli con `coperti > 0`.

## 5. Piano, ordine, impalcature, idee (D5, D6, C5, C6, C7) — `src/lib/piano.ts` (nuovo, isomorfo) — owner P3
```ts
export function pianoCitta(c: Citta): PianoCitta; // puro, deterministico; se cittaInPausa(c) → piano vuoto con frase di pausa
```
**Passi per palazzo (C5.1).** L'ordine di generazione è fisso; si tengono al massimo 8 passi.
1. `milestone`: milestone aperte di `CONTESTO.md` valido risolte sul palazzo (`risolviPalazzo`). Il testo è il titolo; lo stato è `parziale` per la milestone attiva (`milestoneAttiva`), `dafare` per le altre.
2. `non-implementato` / `stub`: un passo con il testo "Completa i punti non implementati" o "Sostituisci i testi segnaposto", con `file = segnali.incompleti`, stato `dafare`.
3. `todo`: "Chiudi i ${todo} TODO aperti", con `file = conTodo`, stato `dafare`, solo se `todo > 0`.
4. `test`: "Aggiungi test ai file principali", con `file = senzaTest`, solo se `coperti < max(1, ceil(F×0.25))` e `F > 0`.
5. `isolato`: "Chiarisci come si collega al resto del progetto", con `file = principali`, stato `chiarire`, se il palazzo non ha `relazioni` con peso > 0 né `collegamenti`.
6. `idea`: una per ogni `Idea` del palazzo con `!usata && integrazione` che non è ancora "nel contesto", stato `chiarire`, con `file = integrazione.file` (C7.3). Un'idea è "nel contesto" se il contesto è valido e il titolo o il criterio di una milestone del palazzo, normalizzati (`normTestoTappa`), contengono i primi 40 caratteri normalizzati del testo dell'idea.
7. `deploy`: solo sul primo palazzo di `ordine`, se `deployProgetto !== "si"` e non ci sono altri passi aperti in città. Testo "Configura e verifica il deploy".

Se `file` è vuoto si usa `principali`. I percorsi passano per il filtro `percorsoOk` già usato in `contesto.ts`.

**Stato del palazzo (C4.1).**
- `da-chiarire` se c'è un passo `chiarire`;
- altrimenti `fatto` se non ci sono passi e `effettivo >= 4`;
- altrimenti `in-corso` se `effettivo >= 2` o c'è un passo `parziale`;
- altrimenti `da-fare`.

**Ordine di lavoro (C5.2).** Il confronto procede in quest'ordine:
- (a) MVP con passi aperti;
- (b) non MVP con passi aperti;
- (c) senza passi;
- dentro ogni gruppo, `effettivo` crescente, poi `segnali.grado` decrescente, poi `id`.

`adesso` è il primo palazzo del gruppo (a), oppure di (b); `null` se nessuno ha passi.

**Impalcature (D6, C6.1–C6.3).**
- Con contesto valido e milestone per il palazzo: `piani = min(3, milestone aperte)` (C6.3).
- Altrimenti: `piani = min(3, numero di passi aperti)`.
- `rossa = esiste un passo con stato "chiarire"` (idee non integrate o palazzo isolato).
- Il valore 0 non mostra impalcature.

**Piani (D7).** `piani` si calcola qui (con le regole di §6) perché serve il massimo della città; P5 lo consuma.

**Idee per palazzo (C7.1–C7.2), `src/lib/idee-locali.ts`.**
```ts
export function collocaIdea(testo: string, c: Citta, palazzoId: string, piano: PianoCitta): {
  collocazione: "passo" | "nuovo" | "mvp" | "dopo"; passo: string | null; motivo: string; riga: string; file: string[] };
```
- La collocazione si decide nell'ordine seguente:
  1. `"passo"` se i token dell'idea condividono almeno 2 parole con il testo o con i basename dei file di un passo aperto: si sceglie il passo con più parole in comune, a parità il primo;
  2. `"mvp"` se il palazzo è MVP e non ha passi;
  3. `"nuovo"` se il palazzo è MVP;
  4. `"dopo"` negli altri casi.
- `riga` = `rigaMilestone(prossimoIdMilestone(contesto), titolo, "da definire", nome palazzo)`, con il titolo ricavato dal testo dell'idea (max 80 caratteri).
- `stimaIdea` resta per le idee senza palazzo. L'UI non la usa più per "Aggiungi un'idea" dentro un palazzo.

**Prompt orientato al piano (C5.3), `src/lib/contesto.ts`.**
```ts
export function promptPiano(c: Citta, piano: PianoCitta): string;
```
- È deterministico e lungo al massimo `BUDGET_PROMPT_CONTESTO.caratteri`.
- Contiene: la grammatica attuale di `CONTESTO.md`, invariata; la lista degli edifici (nome, livello effettivo, stato, max 5 file principali); i passi aperti (max 3 per palazzo); l'ordine di lavoro.
- Chiede milestone per palazzo nella forma `— palazzo: <nome>`.
- Non include contenuti di file e filtra i segreti come `promptContesto`.
- L'app non scrive `CONTESTO.md`.

## 6. Altezza dal grafo (D7, R8) — formula in `piano.ts` (P3), disegno in P5
- **Misura scelta: `segnali.nodi`**, cioè i nodi `code` AST dei file del palazzo nel grafo filtrato. È deterministica a parità di file (l'origine dei nodi è solo AST) e copre da 1 a 57 su IdeasCity, contro i soli 1–13 dei file.
  - Si è scartato il grado, che dipende dagli altri file e dalla scelta dei link ignorati.
  - Si è scartato il numero di file, troppo grossolano.
  - Fallback: `segnali.file`, poi `fonti.length`, se `nodi` manca (città salvate prima di P2).
- `m = misura`; `M = max(m)` sui palazzi visibili non monumento con `m > 0`.
- `previsti = m === 0 ? 0 : clamp(2 + round(10 × sqrt(m) / sqrt(M)), 2, 12)`.
- `fatti = previsti === 0 ? 0 : clamp(round(previsti × effettivo / 5), effettivo >= 1 ? 1 : 0, previsti)`.
- Disegno (P5):
  - un palazzo con `previsti === 0` mostra il cartello (come il livello 0 di oggi);
  - i piani `[0, fatti)` usano la facciata accesa, i piani `[fatti, previsti)` la facciata spenta (`finestraSpenta`);
  - le impalcature avvolgono i piani `[fatti, fatti + imp)`; se `fatti + imp > previsti` si aggiungono sopra solo i telai mancanti;
  - colore delle impalcature: `#c9a46a`, rosso `#d0453a` se `rossa`;
  - altezza del corpo: `0.68 + FH × max(previsti, fatti + imp)`.
- Gru (`effettivo === 3`), tetto (≥ 4), antenna e bandiera (5) e coni (≤ 2) seguono `effettivo`, non l'altezza (C8.5).
- Budget mobile (C8.3): con `MOBILE` e più di 6 piani, i piani consecutivi nello stesso stato diventano un solo box con la texture ripetuta (`map.repeat.y = n`, materiale clonato per gruppo). Si usa al massimo un materiale acceso e uno spento per palazzo.
- Vista mondo (C8.4): `altezzaSemplice(p, pp?: PianoPalazzo)` = `0.68 + FH × previsti` (0 → lotto vuoto). `world-scene.ts` calcola `pianoCitta(c)` una volta per città.

## 7. Collegamenti e paesaggio (R9) — owner P5b
**Layout (`city-layout.ts`).**
- `LATO_LOTTO` passa da 7 a **8.5**: il lotto resta `wBase+3 = 7`, e tra i lotti di uno stesso isolato resta un vicolo di 1.5.
- Nuovo campo `LayoutCitta.rete: { nodi: [number, number][]; archi: [number, number][] }`. È il grafo ortogonale costruito su tre tipi di linee:
  - le linee di mezzo dei vicoli tra le celle;
  - le strade tra isolati (`strade`);
  - un anello perimetrale a `STRADA_ISOLATI/2` fuori dagli isolati esterni.
- I nodi sono gli incroci. Ogni palazzo ha 4 accessi, uno al centro di ogni facciata, proiettati perpendicolarmente sulla linea di rete adiacente.
- `strade` resta come oggi, più l'anello, che entra anche in `zoneCitta`.

**Percorso (`collegamentiCitta`).**
1. Con relazioni, si prova prima la forma tematica diretta o curva, come oggi.
2. Se la forma fallisce, o se mancano le relazioni, si usa il **percorso su rete**: Dijkstra tra i 4 accessi di A e i 4 di B. Costo = lunghezza + 2 per ogni svolta + 1.5 × numero di tratti già passati sullo stesso arco. A parità di costo vince l'indice minore. I tratti si elaborano nell'ordine attuale (deterministico).
3. Il fallback "centro-centro" si elimina.

Nuovi campi di `TrattoCollegamento`: `percorso: "diretto" | "rete"`, `corsia: number`.
- Sullo stesso arco, i tratti ricevono corsie `0, 1, 2` con spostamento laterale `(corsia − (n−1)/2) × (2·hw + 0.15)`, limitato alla metà della larghezza del vicolo.
- Oltre 3 tratti condividono la corsia 2 (raggruppati).
- Gli estremi stanno sempre sulla facciata, a `STACCO_FACCIATA`.
- Controllo: nessun punto di un tratto `rete` cade dentro un lotto (`wBase+3`), un'insegna o il corpo di un palazzo. Va verificato con la funzione `colpisce` esistente sugli ostacoli senza margine, in un controllo manuale in console o con screenshot.

**Scena (`collegamenti-scene.ts`).**
- I tratti `rete` si disegnano come nastro a terra (y 0.12) lungo la spezzata, con raccordi agli angoli di raggio 0.6. Larghezza: `LARGHEZZA_CLASSE[classe]`.
- I tratti dal grafo (`peso > 0`) hanno colore pieno dello stile di partenza e bordo chiaro. I deboli (`peso === 0`) sono grigi, sottili (0.35) e tratteggiati: segmenti di 0.8 con pause di 0.5.
- I tratti `diretto` mantengono la forma tematica attuale.
- Nuova API `CollegamentiScena.evidenzia(id: string | null)`: opacità 1 per i tratti con `da === id || a === id`, 0.2 per gli altri, `null` per ripristinare. Si collega in `city-scene.ts` dentro `seleziona` (P5b fa questa modifica di una riga, dopo P5).

**Spiaggia (`landscape.ts`, C9.2).**
- Nuova costante `LARGHEZZA_SPIAGGIA = 4`.
- La forma del mare di ogni settore diventa una `THREE.Shape` con questo contorno: l'arco a `r0` da `a0` ad `a1`, i lati radiali fino a `rE` e l'arco a `rE`. Gli angoli a `r0` sono raccordati con un raggio di 2. L'acqua si disegna come ShapeGeometry al posto della RingGeometry.
- La sabbia è un'unica Shape per ogni regione di mare contigua, ottenuta offsettando la forma del mare di `LARGHEZZA_SPIAGGIA` verso terra:
  - arco a `r0 − W`, esteso di `W/r0` in angolo a ogni lato;
  - lati radiali spostati di `W/r` per ogni raggio campionato, almeno ogni 2 unità;
  - estremità raccordate con smoothstep.
- La sabbia sta a y 0.02, l'acqua a y 0.04 con sovrapposizione di 0.6, così non resta nessuna fessura.
- Se due regioni di mare distano a `r0` meno di `2W`, la sabbia si unisce in un'unica fascia.
- `inMare` e `liberoTerra` considerano la fascia di sabbia come non-terra per alberi, monti e laghi.
- C9.3: i laghi si controllano con il raggio della riva (`formaLago(lago, 1.14)`) contro `zoneCitta`; monti e alberi usano le zone, che includono già anello e tratti `rete`. Nessun taglio netto: i tratti di terreno restano `RingGeometry` per settore (sono invariati e si toccano già).

## 8. Stili nuovi (D8, R11) — owner P5c, uno alla volta, con uno screenshot per stile
Id definitivi: **`savana`, `polo`, `cinese`, `russo`, `americano`, `italiano`**, in questo ordine, dopo gli esistenti. Si toccano:
- `types.ts`: la sola riga `Stile`. P5c può modificare solo quella riga.
- `stili.ts`:
  - `Tetto` riceve `"paglia" | "igloo" | "ghiaccio" | "pagoda" | "cipolla" | "gradoni" | "timpano"`;
  - `DefStile.albero` riceve `"acacia" | "baobab" | "pino-neve" | "bambu" | "ciliegio" | "betulla" | "cipresso" | "pino-marittimo"`;
  - nuovo campo facoltativo `DefStile.amplificato?: Amplificato`; i sei stili esistenti non lo hanno e restano identici;
  - 6 voci nuove in `STILI` con `nome`, `desc` e i colori:
```ts
export type FormaPalazzo = "blocco" | "capanna" | "igloo" | "torre-ghiaccio" | "pagoda" | "isba" | "cremlino" | "grattacielo" | "romano" | "gotico" | "rinascimentale";
export interface Amplificato {
  forma: [basso: FormaPalazzo, medio: FormaPalazzo, alto: FormaPalazzo]; // livello effettivo 0-1 / 2-3 / 4-5
  tetto: [Tetto, Tetto, Tetto];
  facciata: "fango" | "ghiaccio" | "legno-rosso" | "fasce" | "vetro-specchio" | "pietra";
  decori: ("boma" | "granaio" | "iceberg" | "lanterna" | "paifang" | "stagno" | "lampione" | "taxi" | "insegna" | "statua" | "fontana")[];
  alberi: DefStile["albero"][];       // il primo è quello di default
  cielo?: "aurora";                   // ferma con prefers-reduced-motion
  neve?: boolean; terreno2?: string;  // seconda tinta del terreno (savana: rosso)
  attrezzi?: "legno" | "ghiaccio";    // variante di gru e impalcature (C11.7)
}
```
- `city-layout.ts`: `FormaCollegamento` riceve `"sentiero" | "ponte-ghiaccio" | "ponte-curvo" | "viale" | "skybridge" | "acquedotto"`, e `FORMA_PER_STILE` riceve `savana: "sentiero", polo: "ponte-ghiaccio", cinese: "ponte-curvo", russo: "viale", americano: "skybridge", italiano: "acquedotto"`. P5c le disegna in `collegamenti-scene.ts`.
- `city-scene.ts`:
  - `facciata()` riceve un `case` per `amplificato.facciata` (texture su canvas come oggi);
  - `edificio()` sceglie la forma da `amplificato.forma[fascia(effettivo)]` e mantiene la stessa pila di piani: altezza, piani fatti e spenti, impalcature (rosse comprese), gru, tetto, antenna e bandiera di §6;
  - i dettagli ripetuti (lanterne, colonne, merli, finestre di vetro) sono `InstancedMesh` con geometrie condivise da `kit`;
  - su mobile i decori si dimezzano.
- `landscape.ts`: `PROFILI` riceve i 6 stili; i decori di paesaggio per stile vanno nello switch esistente (iceberg e lastre in acqua per `polo`, stagni e ponti per `cinese`, griglia di parchi per `americano`); l'aurora è un piano con shader semplice o con un gradiente animato, statico se `riduci`; budget `BUDGET`.
- `world-scene.ts`: usa `def.amplificato?.forma` per il corpo semplificato solo se serve la sagoma (facoltativo) e `accento` funziona su `STILI[p.accento]` senza codice nuovo.
- UI (P4 già fatto, nessun cambio): gli stili compaiono in `ELENCO_STILI`. Se un selettore li elenca a mano, P5c aggiunge le voci.
- Ogni stile deve compilare da solo: si aggiunge l'id a `Stile` solo insieme a tutte le voci `Record` necessarie. Le 6 voci di `FORMA_PER_STILE` e `STILI` si possono aggiungere insieme alla prima, con l'aspetto dettagliato in passi successivi.

## 9. Ownership dei file (un owner per file per pacchetto; i pacchetti dello stesso owner sono sequenziali)
| Pacchetto | Owner | File |
|---|---|---|
| P2 | backend | `src/lib/funzioni.ts` (nuovo), `src/lib/livello.ts` (nuovo), `src/lib/types.ts` (aggiunte §3), `src/lib/progetto.ts` (codice `in-pausa`, messaggi), `src/lib/mondo.ts` (normalizzazione §3), `src/lib/rianalisi.ts`, `src/lib/server/{errori,percorso,graphify,analisi-locale,progetto-grafo,prompt-progetto,grafo-citta}.ts`, `src/app/api/progetto/**/route.ts`, `.next/types` (eliminare la cartella generata o rigenerare con `next build`/dev per togliere `costruisci`, C10.3) |
| P3 | ai-engineer | `src/lib/piano.ts` (nuovo), `src/lib/idee-locali.ts` (`collocaIdea`), `src/lib/contesto.ts` (`promptPiano`, nessun cambio alla grammatica) |
| P4 | frontend | `CollegaProgetto.tsx`, `CittaView.tsx`, `MondoView.tsx`, `VistaGrafo.tsx`, `PannelloContesto.tsx`, `AggiungiIdea.tsx`, `PropostaView.tsx`, `Riepilogo.tsx`, `progetto-client.ts`, `src/components/Edifici.tsx` (nuovo), `src/components/PianoCitta.tsx` (nuovo), `src/app/mondo.css` |
| P5 | frontend | `city-scene.ts`, `world-scene.ts`, `src/components/altezza.ts` (nuovo: disegno dei piani e `altezzaSemplice(p, pp)`); P5 smette di importare `pianiDi` e `altezzaSemplice` da `city-layout.ts` |
| P5b | frontend | `city-layout.ts` (layout, rete, collegamenti; rimuove `pianiDi` e `altezzaSemplice` non più usate), `collegamenti-scene.ts`, `landscape.ts`; una riga in `city-scene.ts` (`coll.evidenzia` in `seleziona`) dopo P5 |
| P5c | frontend | riga `Stile` in `types.ts`, `stili.ts`, `FORMA_PER_STILE`/`FormaCollegamento` in `city-layout.ts`, `city-scene.ts`, `collegamenti-scene.ts`, `landscape.ts`, `world-scene.ts` |

Dettagli UI (P4):
- Il pannello "Edifici" (C4.1–C4.2) legge `pianoCitta` con `useMemo`. Le righe mostrano nome, `effettivo` con il badge "stima locale" o "dal contesto" o "corretto", stato, `segnali.file`, test sì/no, TODO e primo passo. L'ordine è "Piano" (default `ordine`) oppure "Livello".
- Il clic su una riga chiama la selezione esistente della scena e viceversa. Sono esclusi i palazzi `nascosto` (C4.3).
- Il pannello "Piano" mostra "Adesso: <palazzo>", i passi con i file e "Copia" per ogni passo (testo + file, da passare a un agente, C5.4).
- Il livello della città compare con la frase in testata (C3.2), insieme a "Vedi grafo" in evidenza e alla data `origine.grafo.aggiornato` (C2.1).
- Se l'iframe è bloccato (`error` o timeout di 8 s senza `load`), il messaggio offre "Apri in una scheda" con lo stesso URL del token (C2.4).
- La scheda del palazzo ha la correzione del livello, scritta in `livelloUtente`, e "Aggiungi un'idea" con il palazzo già fissato (`collocaIdea`). L'idea si salva con `integrazione.{palazzo, collocazione, passo, file}`.
- Legenda (C6.2): piano illuminato = fatto · piano spento = in corso · impalcatura = da fare · impalcatura rossa = da chiarire.
- I messaggi d'errore di Graphify (C2.3) usano il `codice` della risposta (`graphify-assente` → "Installa Graphify e riavvia l'app"; `graphify-errore` → "Graphify si è fermato: riprova o guarda il log del server"), senza percorsi assoluti.

## 10. Ordine di lavoro
1. **P2 e P3 in parallelo.** P3 lavora sui tipi di §3 e sulle firme di §4. Se P2 non ha ancora consegnato `types.ts` e `livello.ts`, P3 aspetta quei due file: sono il primo deliverable di P2 e P2 li consegna per primi.
2. **P5**, che dipende da P3 per `piano.ts`, poi **P4**, che dipende da P2 e P3. P4 e P5 possono andare in parallelo perché i file sono disgiunti.
3. **P5b** dopo P5, **P5c** dopo P5b.
4. **P6.**

## 11. Controlli per pacchetto (solo quelli autorizzati dal prompt)
- **P2:**
  - `npx tsc --noEmit` senza errori nei sorgenti, dopo aver rimosso o rigenerato `.next/types` (C10.3);
  - chiamate locali a `/api/progetto/verifica` e `/analizza` con `tipo: "documenti"` e `"attivita"` → 410 `in-pausa`, senza processi Graphify avviati;
  - `obsidian` → 410;
  - cartella senza codice → 422 `senza-codice` con `MESSAGGIO_SOLO_CODICE`;
  - IdeasCity → 57 file di codice, proposta con `segnali` e `nodi` > 0 su ogni palazzo, livelli tra 1 e 3 (nessun test nel repo), motivo presente;
  - una città salvata con `livelloUtente` sopravvive a "Aggiorna dalla cartella".
- **P3:**
  - `tsc`;
  - con `node`/`tsx` su un oggetto `Citta` di IdeasCity preso dalla proposta, `pianoCitta` è deterministico (due chiamate danno lo stesso JSON), `adesso` non è nullo, i `piani.previsti` sono tra 2 e 12 e il più grande vale 12;
  - un'idea aggiunta produce un passo `chiarire` e `impalcature.rossa = true`;
  - con un `CONTESTO.md` di prova (in una cartella temporanea, non nella cartella dell'utente) impalcature e livello seguono le milestone;
  - `promptPiano` resta sotto 8000 caratteri e senza percorsi assoluti.
- **P4:**
  - `tsc`;
  - nel browser del pannello: "Nuova città" senza scelta del tipo; IdeasCity con livello e frase, pannello Edifici, Piano con "Adesso", selezione sincronizzata con la scena, correzione del livello che persiste dopo l'aggiornamento, idea per palazzo, città in pausa (iniettata in localStorage del pannello) in sola lettura, niente pulsante Obsidian.
- **P5:**
  - `tsc`;
  - screenshot desktop e mobile (375×812) di IdeasCity: altezze diverse, parte accesa coerente con il livello, impalcature senza contesto e impalcatura rossa dopo un'idea;
  - `prefers-reduced-motion` emulato senza animazioni;
  - vista mondo con le stesse altezze relative.
- **P5b:**
  - screenshot prima e dopo, desktop e mobile: nessun collegamento sopra lotti, palazzi o insegne; evidenziazione al clic; spiaggia continua su una città con stile `mare` e su una fusione con due settori di mare;
  - in console, il controllo `colpisce` sui tratti `rete` restituisce 0 collisioni.
- **P5c:** uno screenshot desktop e uno mobile per ogni stile, una città di prova per stile; aurora ferma con riduzione del movimento; `tsc` dopo ogni stile.
- **P6:** review e prova di "Vedi grafo" nel browser dell'utente (C2.4), da fare con l'utente.

## 12. Rischi e decisioni minori prese qui (riesaminabili)
- **D3 senza test nel repo:** IdeasCity resta al massimo al livello 3 e la città al massimo a 3. È coerente con la regola ma può sembrare severo. Si riesamina dopo P6 se l'utente lo trova poco utile.
- **D3 su tutti i palazzi:** cambia la regola precedente "fuori MVP = 0". I palazzi extra ora mostrano il loro livello reale. Il livello della città resta basato sugli MVP (D4).
- **`LATO_LOTTO` 7 → 8.5:** le città diventano circa il 20% più larghe. Il layout del mondo usa `estensione`, quindi non ci sono sovrapposizioni, ma gli screenshot cambiano. È necessario per il criterio "nessun attraversamento".
- **Community instabili tra le esecuzioni di Graphify:** la composizione dei palazzi può cambiare. L'altezza è stabile solo "se il grafo non cambia" (C8.4), come richiesto. La rianalisi con le differenze resta il meccanismo per assorbire i cambi.
- **Città salvate prima di P2:** non hanno `segnali`. Il livello stimato ricade su `p.livello` con il motivo "stima precedente: aggiorna dalla cartella", e l'altezza sul numero di file. P3 gestisce il fallback.
- **Prestazioni:** `pianoCitta` è O(palazzi × passi), trascurabile. Dijkstra lavora su una rete con meno di 400 nodi per città, e i tratti sono al massimo `4 × 14`.
- **Nessuna decisione aperta richiede l'utente.** Le varianti di dettaglio degli stili (D8) si rivedono sugli screenshot di P5c.

## Copertura R (sintesi; il dettaglio di stato resta nel TaskState)
R1 → §1 e §2 (P2, P4) · R2 → §9 UI e §1 (P2 aggiorna; P4 Vedi grafo e iframe) · R3 → §4 (P2), §5 (P3), UI (P4) · R4 → §9 (P4) · R5 → §5 (P3), §9 (P4) · R6 → §5 e §6 (P3, P5) · R7 → §5 (P3), §9 (P4) · R8 → §6 (P3, P5) · R9 → §7 (P5b) · R10 → §11 (tutti) · R11 → §8 (P5c).

Prossimo destinatario: chat principale → backend (P2) e ai-engineer (P3) in parallelo.
