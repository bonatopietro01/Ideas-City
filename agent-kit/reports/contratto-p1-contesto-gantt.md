# P1 — Contratto "Contesto, Gantt e agente" (architect): READY

Prompt: `agent-kit/prompts/contesto-agente-gantt.md` (R13–R19, D1–D7 confermate il 2026-11-30; R13 già fatto). Restano in vigore `contratto-p1-focus-graphify.md` e `contratto-p1-second-brain.md` dove questo non li modifica.
Vincoli per tutti gli owner: nessuna chiamata a Claude, nessuna dipendenza npm nuova (lo ZIP è scritto a mano, D6), nessun commit, nessun revert (il working tree non è committato: modificare sopra, non sostituire file interi), nessun test nuovo nel repo senza richiesta (le prove si fanno con script nello scratchpad). L'app non scrive nella cartella dell'utente oltre `graphify-out/`.

## P0 — Verifica dei formati sulle fonti primarie (2026-11-30)

### Anthropic, "Effective harnesses for long-running agents"
Fonte: <https://anthropic.com/engineering/effective-harnesses-for-long-running-agents> (pubblicato il 2025-11-26, Anthropic Engineering).

Cosa dice davvero l'articolo:
- **Due ruoli con lo stesso harness.** Un *initializer agent* alla prima sessione prepara l'ambiente: lista delle feature, script `init.sh`, file di progresso e un primo commit. Poi un *coding agent* in ogni sessione successiva. Secondo una nota dell'articolo differiscono solo per il prompt iniziale.
- **Lista delle feature.** È in JSON, nell'esempio `feature_list.json` (una volta compare anche "tests.json"). Il JSON è scelto perché il modello tende meno a modificarlo o sovrascriverlo in modo improprio rispetto al Markdown. Campi di ogni voce: `category`, `description`, `steps` (passi di test manuale), `passes` (all'inizio `false`). L'agente può cambiare solo il campo `passes`; il prompt dice che è "unacceptable to remove or edit tests".
- **File di progresso.** Si chiama `claude-progress.txt`: è un log testuale in cui gli agenti riassumono il lavoro, insieme a messaggi di commit descrittivi. Progresso e `git log` sono il modo in cui una sessione nuova si rimette al passo.
- **Routine di sessione del coding agent.**
  1. `pwd`.
  2. Lettura di `git log` e del file di progresso.
  3. Lettura della lista e scelta della feature non completata a priorità più alta.
  4. Avvio del server con `init.sh`.
  5. Un test end-to-end di base, prima del lavoro nuovo, per scoprire difetti lasciati dalle sessioni precedenti.
  6. Una sola feature alla volta.
  7. A fine sessione commit e aggiornamento del progresso, con il codice pronto per un merge.
- **Verifica.** Con soli unit test e `curl`, le feature risultavano spesso rotte end-to-end. Chiedere esplicitamente di provare come un utente, con browser automation (Puppeteer MCP), migliora molto i risultati. Limite: gli alert nativi del browser non si vedono via Puppeteer.

Cosa **non** dice l'articolo (viene da terzi o da noi):
- Non c'è un passo esplicito "fermati" dopo commit e progresso. "Una voce per sessione, poi fermati" è una regola nostra (R17, D1) coerente con "una feature alla volta".
- Il nome `PROGRESSO.md` e il formato Markdown sono una scelta nostra (D1). L'articolo usa un `.txt`. Il principio "il JSON resiste meglio alle modifiche casuali" vale per `piano-gantt.json`, non per il file di progresso.
- Il campo unico modificabile si chiama `passes` nell'articolo; da noi è `stato`, con 4 valori invece di un booleano (D1, C18.1).

Conseguenze nel contratto:
- L'app fa da *initializer*: genera piano, progresso iniziale e istruzioni.
- L'agente scaricato fa da *coding agent*.
- La routine in AGENTS.md e nelle istruzioni (§8, §9) riprende i passi 1–7, più "fermati".
- `init.sh` non si genera: lo sostituiscono i comandi letti da `package.json` (§9.3).

### Claude Code: subagent
Fonte: <https://code.claude.com/docs/en/sub-agents>.
- Posizioni: `.claude/agents/` nel progetto, `~/.claude/agents/` per l'utente. La visita è ricorsiva e l'identità viene solo dal campo `name`.
- Formato: Markdown con frontmatter YAML; il corpo è il system prompt del subagent.
- Campi obbligatori:
  - `name`: al massimo 256 caratteri, senza `:` e senza `-` iniziale (la pagina non impone minuscole, ma gli esempi sono `kebab-case`);
  - `description`: dice quando delegare.
- Campi facoltativi:
  - `tools`: allowlist come stringa separata da virgole o lista YAML. **Se manca, il subagent eredita tutti gli strumenti disponibili ai subagent.**
  - `model`: `sonnet`, `opus`, `haiku`, `fable`, un id completo oppure `inherit`.
  - Altri: `disallowedTools`, `permissionMode`, `skills`, `color` e altri.
  - I campi sconosciuti sono ignorati senza errori.
- Esempio ufficiale (forma):
  ```markdown
  ---
  name: code-improver
  description: Scans files and suggests improvements ... Use after writing or modifying code.
  tools: Read, Grep, Glob
  model: sonnet
  ---
  You are a code improvement specialist. ...
  ```

### Claude Code: skill
Fonte: <https://code.claude.com/docs/en/skills>.
- Posizioni:
  - progetto: `.claude/skills/<nome-skill>/SKILL.md`;
  - utente: `~/.claude/skills/<nome-skill>/SKILL.md`.
- Frontmatter: **tutti i campi sono facoltativi**.
  - `name`: nome nel menu `/`; se manca vale il nome della cartella.
  - `description`: raccomandato, serve per l'attivazione automatica. Insieme a `when_to_use` viene troncato a 1.536 caratteri.
  - Altri: `argument-hint`, `disable-model-invocation`, `user-invocable`, `allowed-tools`, `model`, `effort`, `context`, `agent`, `paths` e altri.
- Nomi: vietati caratteri di controllo e `<`/`>`; riservati `anthropic-skills*` e la cartella `synced`. Nessuna regola esplicita su minuscole o lunghezza.
- Invocazione: `/nome-skill`, oppure automatica in base alla `description`. Si consiglia `SKILL.md` sotto le 500 righe.

### Claude Code: `CLAUDE.md`, `AGENTS.md` e `@AGENTS.md`
Fonte: <https://code.claude.com/docs/en/memory> (sezioni "Import additional files" e "AGENTS.md").
- Import: `@percorso`, relativo al file che lo contiene, al massimo 4 salti ricorsivi; un percorso tra backtick non viene importato. Gli import esterni alla cartella chiedono un'approvazione: per `@AGENTS.md` nella stessa cartella non serve.
- Dalla v2.1.277 Claude Code legge `AGENTS.md` da solo **solo se non c'è un `CLAUDE.md`** (o `CLAUDE.local.md`) nella cartella o sopra. Se c'è un `CLAUDE.md`, legge solo quello. La documentazione indica `@AGENTS.md` in un `CLAUDE.md` come modo per condividere un solo file tra gli strumenti. Tenere l'import "non fa mai leggere AGENTS.md due volte".
- Su Windows la documentazione sconsiglia il symlink `CLAUDE.md → AGENTS.md` e consiglia l'import.
- Dimensione consigliata: sotto le 200 righe per `CLAUDE.md`, coerente con D2. Gli import non riducono il costo di contesto.

Esito P0: D1 e D7 sono confermati dalle fonti. `CLAUDE.md` con `@AGENTS.md` è il formato documentato. Agente e skill seguono i formati sopra (§8). La fonte DEV del prompt è superata dalla documentazione ufficiale, che va citata al suo posto.

## 0. Fatti verificati nel sorgente (2026-11-30)
- Il parser `leggiContesto` (`src/lib/contesto.ts`) ignora senza errori le sezioni `##` sconosciute (riga 159). Le sezioni obbligatorie sono Obiettivo, MVP, Milestone e Prossimo passo. Il limite è 64 KB. Non esiste un limite di righe.
- `MilestoneLetta` non ha un collegamento ai passi. `PassoPiano.id` è `${palazzo}:${origine}:${indice}`: con un indice posizionale non è stabile se cambiano le milestone, quindi non basta per riconciliare il Gantt (§1.3).
- `leggiContestoOrigine` legge con `leggiDentroRadice(base, file, MAX+1)`: realpath sotto la radice, file regolare, niente NUL. È lo schema da riusare per i nuovi file (§4).
- `firmaOrigine` include il file di contesto ed esclude da documenti e firma i file per cui `fileContesto(rel)` è vero (`documenti.ts:60`). Oggi `PROGRESSO.md` verrebbe contato come documento.
- `applicaRianalisi` conserva gli id dei palazzi abbinati. I palazzi "spariti" restano con la lacuna "Non trovato nell'ultima analisi" e non vengono cancellati. Ricostruisce `origine` campo per campo e restituisce `normalizzaCitta({...c, …})`.
- `normalizzaCitta` costruisce un oggetto **esplicito**: un campo nuovo di `Citta` sparisce se non vi è aggiunto. Lo stesso vale per `aggiornaOrigine`. `unisci` (fusione) crea una città senza `origine`.
- `pilaPiani` (`altezza.ts`) disegna le impalcature solo su `[fatti, fatti+imp)` con `imp ≤ 3`, con una mesh per palo e per traverso. I piani `[fatti+imp, previsti)` sono solo spenti: R14 non è soddisfatto.
- `stili.ts` ha `amplificato.attrezzi` solo per `savana` (legno) e `polo` (ghiaccio). `city-scene.ts:363` ha la tabella `ATTREZZI`.
- Il mondo è in `localStorage["aideacity:mondo"]` (`app/page.tsx`), con `Mondo.versione: 2`.
- IdeasCity ha già `AGENTS.md` e `CLAUDE.md` nella radice: lo ZIP non deve sovrascriverli alla cieca (§8.1).

## 1. Tipi (P2, solo aggiunte in `src/lib/types.ts`; `Mondo.versione` resta 2)
```ts
// ---------- Gantt (R16) ----------
export type StatoVoce = "da-fare" | "in-corso" | "fatto" | "da-chiarire";
export const STATI_VOCE: readonly StatoVoce[] = ["da-fare", "in-corso", "fatto", "da-chiarire"];
export type CampoVoce = "titolo" | "inizio" | "durata" | "dipende" | "stato" | "note" | "ordine" | "criteri" | "milestone";

export interface VoceGantt {
  id: string;                 // §1.3: "p:<palazzo>", "s:<palazzo>:<chiave>", "u:<nuovoId>"
  titolo: string;             // 1..120
  madre: string | null;       // id della voce madre (un solo livello di sotto-voci)
  origine: { tipo: "palazzo" | "passo" | "utente"; palazzo?: string; chiave?: string }; // chiave = chiavePasso (§1.3)
  inizio: number;             // giorni da Gantt.inizio, intero 0..3650
  durata: number;             // giorni di calendario, intero 1..365
  dipende: string[];          // id di voci (fine→inizio), senza cicli (§2.4)
  stato: StatoVoce;
  note: string;               // 0..2000
  ordine: number;             // intero; ordinamento di visualizzazione e di "prossima voce"
  criteri: string[];          // criteri di completamento modificabili, max 5 × 200
  milestone?: string;         // "M<n>" di CONTESTO.md collegata
  proposta?: true;            // aggiunta da un aggiornamento del grafo, da accettare
  sparita?: true;             // la sua origine non è più nel piano; non si cancella da sola
  modificata?: CampoVoce[];   // campi toccati dall'utente: la riconciliazione non li sovrascrive
  statoDa?: "app" | "agente" | "codice"; // chi ha impostato l'ultimo stato
}
export interface Gantt {
  formato: 1;
  inizio: string;             // YYYY-MM-DD del giorno 0 (oggi alla generazione)
  creato: string; aggiornato: string; // ISO
  voci: VoceGantt[];          // max 300
  rifiutate?: string[];       // id di proposte scartate: non tornano (come AnalisiEdificio.rifiutate)
  impronta?: string;          // impronta di piano-gantt.json già applicata (§4.3)
  scaricato?: string;         // ISO dell'ultimo "Scarica agente" (passo 4)
}

// ---------- file di lavoro dell'agente (R18, D1) ----------
export type CodiceErroreLavoro =
  | "file-assente" | "troppo-grande" | "frontmatter-assente" | "versione-non-supportata" | "sezione-mancante"
  | "sezione-vuota" | "riga-ignorata" | "file-lungo" | "json-non-valido" | "formato-non-valido"
  | "voce-sconosciuta" | "stato-non-valido" | "troppe-voci";
export interface ErroreLavoro { riga: number; codice: CodiceErroreLavoro; gravita: "errore" | "avviso"; messaggio: string }
export interface ProgressoLetto {
  formato: 1;
  milestone: string | null;   // "M<n>" se la riga di "Milestone attiva" inizia con un id valido
  voce: string | null;        // primo token di "Voce in corso", null se "nessuna"
  prossimo: string;           // max 500
  checkpoint: { data: string | null; testo: string }; // data YYYY-MM-DD se la riga inizia così; testo max 300
  bloccanti: string[];        // max 10 × 200
  errori: ErroreLavoro[]; valido: boolean;
}
export interface PianoGanttLetto { formato: 1; stati: { id: string; stato: StatoVoce }[]; errori: ErroreLavoro[]; valido: boolean }
export interface FileLavoro<T> { file: string; impronta: string | null; letto: string; dati: T | null }
export interface LavoroCitta {
  progresso: FileLavoro<ProgressoLetto>;        // file "PROGRESSO.md"
  piano: FileLavoro<PianoGanttLetto>;           // file "piano-gantt.json"
  presenti: { agents: boolean; claude: boolean }; // AGENTS.md / CLAUDE.md già nella radice (§8.1)
}
// In Citta:          gantt?: Gantt; lavoro?: LavoroCitta;
// In Proposta:       lavoro?: LavoroCitta;
// In OrigineCartella: script?: string[];   // nomi degli script di package.json, max 20, /^[\w:.-]{1,40}$/
// In PassoPiano:     milestone?: string;   // id "M<n>" quando origine = "milestone"
// In ContestoLetto (facoltativi): vincoli?: string[]; decisioni?: string[]; convenzioni?: string[]; righe?: number;
// In CodiceErroreContesto: | "file-lungo" | "file-troppo-lungo" | "sezione-lunga" | "ripete-dipendenze" | "ripete-struttura" | "blocco-codice"
```

### 1.1 Normalizzazione e migrazione (P2, `src/lib/mondo.ts`)
- Non serve una migrazione di versione: `gantt` e `lavoro` sono campi facoltativi, come nei contratti precedenti. Le città salvate prima restano valide e il Gantt si genera alla prima apertura del passo 3.
- `normalizzaCitta` aggiunge esplicitamente `...(g ? { gantt: g } : {})` e `...(l ? { lavoro: l } : {})`. Lo stesso fa `aggiornaOrigine`, che riceve anche `lavoro?`. `applicaRianalisi` copia `nuova.lavoro` quando c'è e `o.script` nella fusione di `origine`.
- `normGantt(x)`:
  - Se `formato !== 1`, se `inizio` non è `YYYY-MM-DD` o se `voci` non è un array, restituisce `undefined`: il Gantt si rigenera.
  - Altrimenti scarta le singole voci non valide: id che non è una stringa da 1 a 200 caratteri, id duplicati, `stato` fuori da `STATI_VOCE`, numeri non interi.
  - Riporta nei limiti con un clamp `inizio`, `durata`, le lunghezze, `criteri` e `ordine`.
  - Toglie da `dipende` gli id inesistenti, se stessa e i legami madre↔figlia.
  - Rompe i cicli con il controllo di §2.4, togliendo l'arco che chiude il ciclo nell'ordine `id` crescente.
  - Mette `madre` a `null` se punta a una voce assente o a una sotto-voce.
  - Tiene al massimo 300 voci, scartando prima quelle con `ordine` più alto.
- `normLavoro(x)`: struttura come `normContesto`, con `file` uguale esattamente a `"PROGRESSO.md"` / `"piano-gantt.json"`. Se i dati non sono validi diventano `dati: null` e il resto resta.
- `datiContestoValidi` accetta i nuovi campi facoltativi solo se sono `strArr` o numeri finiti, altrimenti li omette. `prossimo` resta una stringa e può essere `""`.
- La fusione (`unisci`) non porta né `gantt` né `lavoro`: la città fusa non ha `origine`.

### 1.2 Generazione del Gantt (C16.1, D3) — `src/lib/gantt.ts` (nuovo, puro, isomorfo) — owner P2
```ts
export const MAX_VOCI = 300, DURATA_MAX = 365, INIZIO_MAX = 3650;
export function chiavePasso(x: PassoPiano): string;          // §1.3
export function durataD3(pp: PianoPalazzo): number;            // D3
export function generaGantt(c: Citta, piano: PianoCitta, oggi: string /* YYYY-MM-DD */, adesso: string /* ISO */): Gantt;
```
- **Voci madre.** Una per palazzo `id` in `piano.ordine` con `pp.livello.effettivo < 4 || pp.passi.length > 0`. Hanno `ordine` = posizione (1, 2, …), titolo = nome del palazzo (120) e `origine: {tipo: "palazzo", palazzo}`. I `criteri` vengono dai criteri delle milestone dei passi `milestone` (max 5); se non ce ne sono, `["I controlli del progetto passano", "<testo del primo passo>"]`.
- **Stato iniziale della voce madre**, da `pp.stato`: `in-corso` → `in-corso`, `da-chiarire` → `da-chiarire`, altrimenti `da-fare`. `statoDa: "app"`.
- **D3.** `durataD3 = clamp(1 + passiAperti + round((previsti − fatti) / 2), 1, 10)`, con `passiAperti = pp.passi.length`. `round` è `Math.round`.
- **Programmazione in serie** (un agente fa una voce per sessione): `inizio(1) = 0`, `inizio(i) = inizio(i−1) + durata(i−1)`. `Gantt.inizio = oggi`.
- **Sotto-voci.** Una per passo (max 8), `id = s:<palazzo>:<chiave>`, `madre = p:<palazzo>`, `origine: {tipo: "passo", palazzo, chiave}`. Titolo = `passo.testo`; stato da `passo.stato` (`dafare` → `da-fare`, `parziale` → `in-corso`, `chiarire` → `da-chiarire`); `milestone = passo.milestone`; `criteri = []`; `ordine = k`. Sono distribuite in serie dentro la madre: con `D` = durata della madre e `n` passi, `base = floor(D/n)` e le prime `D mod n` ricevono `+1`. D3 garantisce `D ≥ n+1`, quindi ognuna ha almeno 1 giorno.
- **Dipendenze dal grafo.** La voce di A dipende dalla voce di B se `A.relazioni` contiene `B` con `peso > 0` (A usa B) e B viene **prima** di A in `ordine`: per costruzione non ci sono cicli. Se mancano le relazioni si usa `collegamenti` con la stessa regola. Massimo 5 dipendenze per voce, per peso decrescente e poi per id.
- **Voce "adesso".** Non si salva: la UI la ricava da `piano.adesso` (`p:<piano.adesso>`).
- Determinismo: stessi `c`, `piano`, `oggi` e `adesso` danno lo stesso JSON.

### 1.3 Identità stabili delle voci
- `chiavePasso(x)`:
  - `x.origine === "milestone"` → `m-${x.milestone}`;
  - `"idea"` → `i-${x.idea}`;
  - altrimenti `x.origine`, che è unica per palazzo.
- P2 aggiunge `milestone` a `PassoPiano` in `piano.ts` (passo 1 di `passiPalazzo`: `m.id`).
- Le voci utente hanno `u:` + `nuovoId("v")`.

### 1.4 Riconciliazione dopo un aggiornamento (C16.2, C16.4) — `gantt.ts`
```ts
export function riconciliaGantt(g: Gantt, c: Citta, piano: PianoCitta, adesso: string): { gantt: Gantt; nuove: string[]; sparite: string[]; chiuse: string[] };
```
La riconciliazione confronta `g` con le voci candidate `G = generaGantt(c, piano, g.inizio, adesso).voci`.
1. **Candidata assente da `g`** (e non presente in `g.rifiutate`): si aggiunge con `proposta: true`.
   - Una voce madre va in coda, con `ordine = max+1`, `inizio = max(fine)` delle voci non sparite e durata D3.
   - Una sotto-voce va dentro la madre esistente, all'ultimo giorno della madre, con `durata = 1`. La madre non si allarga finché la proposta non è accettata.
   - Se la madre non c'è, la sotto-voce arriva insieme alla madre proposta.
2. **Voce di `g` con origine `palazzo`/`passo` senza candidata.**
   - Se il palazzo è ancora in `piano.palazzi` (cioè il passo si è chiuso, o il palazzo ha `stato === "fatto"`), il codice conferma il lavoro: `stato = "fatto"`, `statoDa = "codice"`, ma solo se `"stato"` non è in `modificata`. La voce va in `chiuse`.
   - Se il palazzo non c'è più (nascosto o eliminato), si mette `sparita: true`. Nessuna voce viene mai cancellata in automatico. Una voce sparita che ritorna perde il flag.
3. **Voce presente in entrambi.** Si aggiornano dalla candidata `titolo`, `criteri` e `milestone`, tranne i campi elencati in `modificata`. `inizio`, `durata`, `ordine`, `dipende`, `note` e `stato` non si toccano mai, salvo il punto 2.
4. Le voci `utente` non si toccano.
5. Le azioni dell'utente:
   - "Accetta" toglie `proposta`;
   - "Scarta" elimina la voce e ne aggiunge l'id a `rifiutate`;
   - "Elimina" su una voce sparita o utente la toglie e rimuove il suo id da tutti i `dipende`;
   - eliminare una madre elimina anche le sue figlie.
6. `aggiornato = adesso`. Il risultato è deterministico.

Helper unico per P4: `dopoAggiornamento(c: Citta, adesso: string): { citta: Citta; avvisi: string[] }`.
- Se `c.gantt` esiste, applica in ordine `riconciliaGantt(c.gantt, c, pianoCitta(c), adesso)` e `applicaStatoAgente` (§4.3).
- Gli avvisi sono frasi brevi, per esempio "2 voci nuove da accettare", "1 voce sparita", "L'agente ha aggiornato 3 voci", "3 voci chiuse dal codice".

### 1.5 Coerenza voce ↔ palazzo ↔ impalcature (C16.4)
- Lo stato della voce **non** guida la scena. La scena segue il piano, cioè codice e contesto:
  - l'agente segna `[x]` sulla milestone in `CONTESTO.md`, e così cambiano `livelloDaContesto` e le impalcature (C6.3);
  - il codice cambia i segnali, e così cambiano passi e livello.
  - È questo che chiude il cerchio di C18.2.
- Una voce `fatto` il cui palazzo ha ancora passi o un livello effettivo sotto 4 è mostrata come "fatto · da confermare dal codice" (`daConfermare`, calcolato con `voceDaConfermare(v, piano)`), finché il punto 2 di §1.4 o `Aggiorna dalla cartella` non la confermano.
- **Regola sui piani (P2 in `piano.ts`):** se `stato === "fatto"` (nessun passo ed effettivo ≥ 4), allora `piani.fatti = piani.previsti`. Un palazzo completato quindi non ha piani da implementare, né impalcature (R14). Il livello 5 (deploy) resta riconoscibile da antenna e bandiera.

## 2. Modifiche del Gantt (C16.2, C16.3) — funzioni pure in `gantt.ts`, owner P2
```ts
type Esito = { ok: true; gantt: Gantt } | { ok: false; motivo: string };
export function aggiungiVoce(g: Gantt, v: { titolo: string; madre?: string | null; inizio?: number; durata?: number }, adesso: string): Gantt;
export function modificaVoce(g: Gantt, id: string, campi: Partial<Pick<VoceGantt, "titolo" | "note" | "stato" | "criteri" | "milestone">>, adesso: string): Gantt; // aggiunge i campi a `modificata`; stato → statoDa "app"
export function spostaVoce(g: Gantt, id: string, inizio: number, durata: number, adesso: string): { gantt: Gantt; dipendenti: string[] }; // clamp; la madre contiene sempre le figlie
export function spostaDipendenti(g: Gantt, id: string, adesso: string): Gantt;       // spinge avanti, mai indietro
export function impostaDipendenze(g: Gantt, id: string, dipende: string[], adesso: string): Esito;
export function riordina(g: Gantt, id: string, verso: "su" | "giu", adesso: string): Gantt; // scambia `ordine` tra fratelli
export function eliminaVoce(g: Gantt, id: string, adesso: string): Gantt;
export function accettaProposta(g: Gantt, id: string, adesso: string): Gantt;
export function scartaProposta(g: Gantt, id: string, adesso: string): Gantt;
export function trovaCiclo(g: Gantt, id: string, dipende: string[]): string[] | null;  // percorso, es. ["p:a","p:b","p:a"]
```
1. **Limiti.** `inizio ∈ [0, 3650]`, `durata ∈ [1, 365]`, titolo non vuoto. Ogni modifica scrive il campo in `modificata`.
2. **Madre e figlie.** Dopo `spostaVoce` di una figlia, la madre si allarga per contenere `[min inizio, max fine]` delle figlie (non si restringe da sola). Spostando una madre, le figlie si spostano con lo stesso delta.
3. **Dipendenti (C16.3).** `spostaVoce` restituisce `dipendenti`: le voci che dipendono, anche in modo transitivo, dalla voce spostata e che ora iniziano prima della sua fine. La UI chiede "Sposta anche N voci che dipendono da questa?". Con "Sì" applica `spostaDipendenti`, che in ordine topologico imposta `inizio = max(inizio, max fine delle dipendenze)`.
4. **Cicli (C16.3).** `impostaDipendenze` rifiuta, con `ok: false`, in questi casi:
   - un id inesistente;
   - la voce stessa;
   - la sua madre o una sua figlia (motivo: "Una voce non può dipendere dalla sua voce madre o da una sua sotto-voce");
   - un ciclo trovato da `trovaCiclo` (visita in profondità sui `dipende`, con vicini in ordine di id crescente). Il motivo indica il percorso con i titoli, per esempio "Si creerebbe un giro: Login → API → Login. Togli una delle due dipendenze."

   Il Gantt non cambia.
5. **Conflitti di calendario.** Una voce che inizia prima della fine di una sua dipendenza non viene rifiutata: si segnala in rosso (freccia e avviso nel modulo).
6. **Rigenera.** `generaGantt` sostituisce tutto (la UI chiede conferma: "Perdi le modifiche al Gantt") e tiene `rifiutate`.

## 3. Grammatica dei file

### 3.1 `CONTESTO.md`, solo contesto stabile più le milestone (D1, C15.3) — `contesto.ts`, owner P2
È retrocompatibile: ogni file valido oggi resta valido. Frontmatter invariato (`aideacity: 1`, `tipo`, `nome`).
```markdown
---
aideacity: 1
tipo: progetto
nome: <nome>
---
## Obiettivo
<2-4 frasi: a cosa serve e per chi>
## MVP
- <3-7 voci>
## Vincoli            (facoltativa: limiti tecnici, legali, di budget o di piattaforma non deducibili dal codice)
- …
## Decisioni          (facoltativa: scelta — motivo; solo quelle non ovvie dal codice)
- …
## Convenzioni        (facoltativa: solo le regole non standard)
- …
## Milestone
- [ ] M1 Titolo — criterio: … — palazzo: <nome>
## Fuori MVP          (facoltativa)
- …
## Prossimo passo     (facoltativa, deprecata: lo stato vive in PROGRESSO.md)
```
- **Sezioni obbligatorie:** Obiettivo, MVP, Milestone. `## Prossimo passo` diventa facoltativa: se c'è si legge come oggi e la UI la mostra solo se manca `PROGRESSO.md`. Vincoli, Decisioni e Convenzioni sono elenchi letti come `MVP` (`riga-ignorata` per le righe non in elenco; una sezione vuota non è un errore).
- **D2, sulle righe totali del file** (`righe.length`, senza l'ultima riga vuota finale), salvate in `ContestoLetto.righe`:
  - oltre 200 righe: `file-lungo` (avviso), "Il file ha N righe: sotto 200 l'agente lo segue meglio. Togli ciò che si ricava dal codice.";
  - oltre 400 righe: `file-troppo-lungo` (**errore**, `valido = false`), "Oltre 400 righe: accorcialo prima di usarlo.".
- **C15.4, sezioni troppo lunghe o che ripetono il codice** (tutti avvisi, con la riga del titolo della sezione):
  - `sezione-lunga`: una sezione diversa da Milestone con più di 40 righe non vuote.
  - `ripete-dipendenze`: in una sezione, almeno 5 righe che citano come parola intera, senza distinguere maiuscole, un nome di `noti.dipendenze`, oppure almeno 3 righe nella forma `nome@1.2`, `"nome": "^1.2"` o `nome 1.2.3`. Messaggio: "Elenca dipendenze già in package.json: l'agente le legge da lì."
  - `ripete-struttura`: almeno 8 righe che sono percorsi di file presenti in `noti.file`, oppure righe con `├──`/`└──`. Messaggio: "Descrive la struttura delle cartelle, che l'agente vede da solo."
  - `blocco-codice`: un blocco ``` di più di 15 righe.
- **Firma:** `leggiContesto(testo: string, noti?: { dipendenze?: string[]; file?: string[] })`. Senza `noti` si fanno solo i controlli testuali.
  - Il server (P3) passa `dipendenze` (nomi di `dependencies` e `devDependencies`, max 300) e `file` (percorsi relativi di `prep.file`).
  - Gli avvisi entrano in `errori`, quindi la UI li mostra già con la riga (C15.4).
- **`AVVISI`** riceve `file-lungo`, `sezione-lunga`, `ripete-dipendenze`, `ripete-struttura` e `blocco-codice`.

### 3.2 `PROGRESSO.md`, stato di lavoro (D1) — `src/lib/lavoro.ts` (nuovo, puro), owner P2
```markdown
---
aideacity: 1
file: progresso
---
## Milestone attiva
M2 Titolo della milestone            (oppure: nessuna)
## Voce in corso
p:abc123 — Titolo della voce         (oppure: nessuna)
## Prossimo passo
Una sola azione concreta (max 500 caratteri).
## Ultimo checkpoint
2026-12-03 — Fatta la voce p:abc123, test verdi.
## Bloccanti                          (facoltativa)
- …
```
- `leggiProgresso(testo)`:
  - massimo 16 KB, oltre `troppo-grande`;
  - frontmatter con `aideacity: 1` e `file: progresso` obbligatori;
  - sezioni obbligatorie: Prossimo passo e Ultimo checkpoint;
  - oltre 80 righe: `file-lungo` (avviso), "Il progresso guarda avanti: la storia è in git.";
  - le sezioni sconosciute si ignorano.
- **Estrazione dei campi:**
  - id di milestone con `^M[1-9]\d{0,2}\b`;
  - id di voce = primo token con `^[a-z]:[\w:.-]{1,200}`;
  - data con `^\d{4}-\d{2}-\d{2}`.
- Il testo letto è solo da mostrare: l'app non lo esegue e non lo inserisce nei prompt, salvo il "prossimo passo" mostrato in UI (testo semplice, niente HTML).

### 3.3 `piano-gantt.json`, piano strutturato (C16.6, C18.1) — `lavoro.ts`, owner P2
Serializzazione deterministica: `JSON.stringify(obj, null, 2) + "\n"`, con le chiavi nell'ordine qui sotto e le voci per `ordine`, prima le madri e poi le loro figlie.
```json
{
  "aideacity": "piano-gantt",
  "formato": 1,
  "progetto": "<nome città>",
  "generato": "2026-11-30",
  "inizio": "2026-11-30",
  "regola": "Modifica solo il campo \"stato\" delle voci (da-fare, in-corso, fatto, da-chiarire). Non aggiungere, togliere o riordinare voci: lo fa l'app.",
  "voci": [
    {
      "id": "p:abc123",
      "titolo": "Login",
      "madre": null,
      "palazzo": "Login",
      "ordine": 1,
      "inizio": "2026-11-30",
      "fine": "2026-12-02",
      "giorni": 3,
      "dipende": [],
      "milestone": "M2",
      "criteri": ["…"],
      "file": ["src/app/login/page.tsx"],
      "note": "",
      "stato": "da-fare"
    }
  ]
}
```
- `serializzaPianoGantt(c, piano, g, oggi): string`. `file` contiene al massimo 5 file della voce (unione dei `file` dei passi, poi `segnali.principali`, filtrati con `percorsoSicuro`). `fine = inizio + giorni − 1`. Escluse le voci `proposta`; le `sparita` restano con `"stato"` invariato. Nessun percorso assoluto.
- `leggiPianoGantt(testo): PianoGanttLetto`:
  - massimo 256 KB, oltre `troppo-grande`;
  - `JSON.parse` dentro `try`, se fallisce `json-non-valido` (errore, riga 0);
  - `aideacity`/`formato` diversi danno `formato-non-valido`;
  - `voci` deve essere un array di al massimo 500 elementi, altrimenti `troppe-voci`;
  - di ogni voce si leggono **solo** `id` (stringa, 1–200) e `stato`; uno stato fuori dall'insieme dà `stato-non-valido` (avviso, voce ignorata);
  - tutti gli altri campi sono ignorati, perché la fonte di verità del piano è l'app.
- `tabellaGanttMarkdown(c, g, oggi): string`, il secondo export di C16.6:
  `| # | Voce | Palazzo | Inizio | Fine | Giorni | Dipende da | Stato |`, una riga per voce (le figlie con il prefisso `↳ `). I `|` nei testi diventano `\|`.

## 4. Rilettura in "Aggiorna dalla cartella" e all'apertura (C18.2) — owner P3
### 4.1 Server (`src/lib/server/grafo-citta.ts`)
```ts
export const NOME_PROGRESSO = "PROGRESSO.md", NOME_PIANO_GANTT = "piano-gantt.json"; // in src/lib/lavoro.ts (P2), importati da P3
export async function leggiLavoroOrigine(o: Pick<OrigineValida, "base" | "origine">): Promise<LavoroCitta | undefined>;
```
- **Quando legge.** Solo se `o.origine === "cartella"` e la città è di tipo `progetto`; altrimenti `undefined`.
- **Come legge.**
  - Stessi controlli di `leggiContestoOrigine`: `leggiDentroRadice(o.base, NOME, MAX+1)`, cioè realpath sotto la radice, file regolare, niente NUL, nessun symlink in uscita. Si legge in sola lettura e non si scrive nulla.
  - Limiti: `MAX_BYTES_PROGRESSO = 16_384`, `MAX_BYTES_PIANO_GANTT = 262_144`. I parser segnalano `troppo-grande` quando ricevono MAX+1 byte.
  - Esito per file: assente → `impronta: null`, `dati: { … errori: [file-assente] }`; presente → `impronta: sha16(testo)`.
- **`presenti`**: `dentroRadice(o.base, "AGENTS.md") !== null` e lo stesso per `CLAUDE.md`. Si controlla solo l'esistenza, senza leggere il contenuto.
- **Dove entra.**
  - `analizzaCitta` aggiunge `lavoro` alla proposta e `origine.script` (nomi degli script da `leggiPacchetto(o.base)`, filtrati come in §1).
  - `contestoPerOrigine` restituisce anche `lavoro`.
  - Le due route (`aggiorna`, `contesto`) non cambiano schema di richiesta né controlli (`richiediLocale`, `controllaTipoAttivo`, `validaOrigine`). La risposta di `contesto` diventa `{ contesto, prompt, firma, lavoro? }`.
- **`noti` per `leggiContesto`.** `leggiContestoOrigine` riceve un `noti` facoltativo:
  - `analizzaCitta` lo costruisce da `leggiPacchetto` e `prep.file`;
  - il ramo di ripiego di `contestoPerOrigine` passa solo `dipendenze`.
### 4.2 Firma e documenti (`percorso.ts`, `documenti.ts`)
- `fileContesto(rel)` resta com'è. Si aggiunge `fileLavoro(rel)`, vero per i nomi `progresso.md` e `piano-gantt.json`, solo nella radice. La visita dei documenti e il preflight li escludono come i file di contesto: `PROGRESSO.md` non diventa un documento né un palazzo.
- `firmaOrigine` aggiunge sempre le righe di `PROGRESSO.md` e `piano-gantt.json` (assenti → `|assente`). Quando l'agente li cambia, all'apertura compare "La cartella è cambiata".
### 4.3 Applicazione dello stato (P2, `lavoro.ts`)
```ts
export function applicaStatoAgente(g: Gantt, piano: FileLavoro<PianoGanttLetto> | undefined, adesso: string): { gantt: Gantt; cambiate: string[] };
```
- Se `piano?.impronta` è null, se i dati mancano o se `piano.impronta === g.impronta`, non cambia niente: lo stato è già applicato.
- Altrimenti, per ogni `{id, stato}` di una voce esistente con stato diverso: `stato = stato` e `statoDa = "agente"`, e `"stato"` esce da `modificata`. Il file è più recente dell'ultima modifica letta; una modifica successiva nell'app torna a vincere.
- Gli id sconosciuti diventano avvisi in UI.
- Alla fine `g.impronta = piano.impronta`.
- **Disallineamento.** Una voce `fatto` con `milestone` ancora aperta in `CONTESTO.md` produce in UI l'avviso "Segna [x] su M<n> in CONTESTO.md, o lascia che lo faccia l'agente con aggiorna-contesto".
### 4.4 Client (P4)
- In `CittaView.aggiorna` e nella rilettura all'apertura:
  1. `aggiornaOrigine(x, { contesto, lavoro })`;
  2. dopo `applicaRianalisi`, `dopoAggiornamento(c, adesso)`;
  3. gli avvisi si uniscono al messaggio "Città aggiornata dalla cartella".
- `progetto-client.ts`: `EsitoContesto` riceve `lavoro?: LavoroCitta`.

## 5. Differenze contesto ↔ grafo (C15.5) e prompt — `contesto.ts`, owner P2
```ts
export interface DifferenzeContesto {
  nuovi: { palazzo: string; nome: string }[];          // palazzi con passi o effettivo < 4 e nessuna milestone che li risolve
  spariti: { milestone: string; palazzo: string }[];   // milestone aperte con palazzo non risolto, nascosto o con lacuna "Non trovato nell'ultima analisi"
  livelli: { palazzo: string; nome: string; stima: Livello; contesto: Livello }[]; // |contesto − stima| ≥ 2
  disallineate: { voce: string; milestone: string }[]; // voce fatto ↔ milestone aperta (§4.3)
}
export function differenzeContesto(c: Citta, piano: PianoCitta): DifferenzeContesto; // [] se il contesto non è valido
export function promptPiano(c: Citta, piano: PianoCitta): string;                     // C15.2, aggiornato in place
export function promptAggiornaContesto(c: Citta, piano: PianoCitta, d: DifferenzeContesto): string; // C15.5
```
Il confronto è senza stato, ricalcolato a ogni render e deterministico. Non servono istantanee salvate.

**`promptPiano` e `promptContesto` (C15.2).** La grammatica di §3.1 sta in una costante condivisa `FORMATO_CONTESTO`. Le regole aggiunte sono queste:
- "Scrivi solo ciò che il codice non dice: scopo, utenti, vincoli, decisioni e motivi, definizione di MVP, convenzioni non standard";
- "Non elencare dipendenze, struttura delle cartelle o comandi: l'agente li legge da package.json e dal codice";
- "Massimo 200 righe, meglio 60–120";
- "Non scrivere il prossimo passo: va in PROGRESSO.md".

I dati restano quelli di oggi: palazzi, file principali, livelli, passi aperti e ordine. Budget di 8.000 caratteri, con la stessa sequenza di tagli.

**`promptAggiornaContesto` (C15.5).**
- Contiene il formato ridotto alle sole regole delle milestone, più solo le differenze:
  - "palazzi senza milestone", con righe pronte `rigaMilestone(prossimoIdMilestone, nome palazzo, "da definire", nome)`, numerate in sequenza;
  - "milestone su palazzi che non ci sono più";
  - "livelli da rivedere";
  - "voci del Gantt fatte con milestone aperta".
- Chiede di restituire il file completo e di cambiare solo le righe interessate.
- Budget di 6.000 caratteri.
- Se tutte le liste sono vuote, la UI mostra "Il contesto è allineato al grafo" e il pulsante non c'è.

## 6. Percorso a quattro passi (C15.1) — `src/lib/passi-citta.ts` (nuovo, puro), owner P2
```ts
export type IdPasso = "grafo" | "contesto" | "gantt" | "agente";
export interface PassoPercorso { id: IdPasso; numero: 1 | 2 | 3 | 4; stato: "fatto" | "attivo" | "da-fare"; motivo: string }
export function passiCitta(c: Citta, piano: PianoCitta): PassoPercorso[];
```
- **grafo:** `fatto` se c'è `c.origine?.grafo` e il piano ha almeno un palazzo. Altrimenti il motivo è "Aggiorna dalla cartella per costruire il grafo".
- **contesto:** `fatto` se `statoContesto === "valido"`, cioè nessun errore, anche dopo D2. Altrimenti il motivo è "Manca CONTESTO.md", oppure "N errori nel contesto", oppure "Contesto oltre 400 righe".
- **gantt:** `fatto` se `c.gantt` ha almeno una voce e nessuna `proposta`.
- **agente:** `fatto` se `c.gantt?.scaricato` esiste ed è successivo o uguale a `c.gantt.aggiornato`. Altrimenti il motivo è "Scarica l'agente aggiornato".
- **attivo:** il primo passo non `fatto`; gli altri non fatti sono `da-fare`. Finché il contesto non è valido, il passo attivo è il 2 (o l'1). Tutti i passi restano cliccabili.

## 7. Istruzioni da copiare (R17, D5) — `src/lib/istruzioni.ts` (nuovo, puro), owner P2
```ts
export const MAX_ISTRUZIONI = 6_000;
export function istruzioniVoce(c: Citta, piano: PianoCitta, g: Gantt, id: string): string;
export function voceProssima(g: Gantt): VoceGantt | null;
export function istruzioniProssima(c: Citta, piano: PianoCitta, g: Gantt): { voce: VoceGantt | null; testo: string };
```
**`voceProssima` (C17.2).** Si considerano solo le voci madre, senza `proposta` né `sparita`, con stato diverso da `fatto` e `da-chiarire` e con tutte le `dipende` in stato `fatto`.
- Vince per prima una voce `in-corso` (ripresa); poi la prima `da-fare`.
- A parità decidono `ordine`, poi `inizio`, poi `id`.
- Se nessuna voce è pronta, il testo è "Nessuna voce pronta: completa le dipendenze, chiarisci le voci rosse o aggiungi voci al Gantt." e non c'è niente da copiare.

**Template** (italiano, deterministico, solo percorsi relativi già filtrati con `percorsoSicuro`, nome di progetto filtrato con `sicura`):
```
# <Progetto> — voce <id>: <titolo>

Regola: UNA voce per sessione. Implementa solo questa voce, verificala, aggiorna lo stato e fermati.

## Prima di iniziare
1. Leggi AGENTS.md, CONTESTO.md, PROGRESSO.md e la voce <id> in piano-gantt.json.
2. Guarda `git log --oneline -20` e `git status`.
3. Avvia il progetto e lancia i controlli qui sotto PRIMA di cambiare codice: se qualcosa è già rotto, sistemalo o segnalalo e fermati.

## Obiettivo
<titolo> — palazzo «<nome>» (livello <e>/5, <stato palazzo>).
<note della voce, se ci sono>
Sotto-voci: - <titolo> (<stato>) … [solo per una voce madre]
[per una sotto-voce: "Fa parte di <id madre> «<titolo madre>»: lavora solo su questa sotto-voce."]

## Criteri di completamento (verificabili)
- <criteri della voce> · <criterio della milestone collegata, da CONTESTO.md> · <testi delle sotto-voci aperte>
- I controlli qui sotto passano senza errori.

## File da cui partire
- <max 8: file dei passi, poi segnali.principali>

## Dipendenze (già completate: non romperle)
- <id> «<titolo>» — fatto            | "Nessuna."
[se una non è fatto: "ATTENZIONE: <id> non è completata. Fermati e segnalalo."]

## Cosa non toccare
- Le altre voci del piano: niente lavoro fuori da questa voce se non è indispensabile; in quel caso spiegalo nel commit.
- graphify-out/ (la genera AIdeaCity).
- piano-gantt.json, tranne il campo "stato" della voce <id>.
- La parte stabile di CONTESTO.md, salvo una decisione davvero cambiata (proponila, non riscriverla).
- Nessuna dipendenza nuova senza chiederlo.

## Controlli da eseguire
- <per ogni script presente tra typecheck, lint, test, build: `npm run <x>`>
- <se ci sono file .ts/.tsx e non c'è uno script typecheck: `npx tsc --noEmit`>
- <se non si conosce nessuno script: "i controlli del progetto (tipi, lint, test)">
- <se la voce tocca un'interfaccia, cioè file .tsx/.jsx/.vue/.svelte/.html/.css oppure genere "pagina": "Prova end-to-end: apri l'app nel browser e prova il flusso come un utente (con uno strumento di automazione del browser se lo hai).">

## Alla fine
1. Se il progetto usa git, fai un commit che cita <id>.
2. In piano-gantt.json cambia solo "stato" di <id>: "fatto" se tutti i criteri sono verificati, altrimenti "in-corso" o "da-chiarire".
3. Aggiorna PROGRESSO.md (milestone attiva, voce in corso, prossimo passo, ultimo checkpoint con la data). [se c'è una milestone: "Se la voce chiude <M>, segna [x] sulla riga <M> di CONTESTO.md."]
4. Fermati: non iniziare la voce successiva.
```
**Budget D5 (C17.3).** Se il testo supera 6.000 caratteri si taglia in quest'ordine:
1. note a 300 caratteri;
2. file a 5;
3. criteri a 5;
4. sotto-voci a 5;
5. dipendenze a 5;
6. note tolte.

Le sezioni "Regola", "Controlli" e "Alla fine" non si tagliano mai. Se il testo resta lungo, i titoli si accorciano a 80 caratteri.

Il testo non contiene mai `c.origine.percorso`; il controllo di P2 verifica anche l'assenza di righe che iniziano con `/` o `X:\`.

## 8. File dell'agente (R18, D1, D6, D7) — `src/lib/agente.ts` (nuovo, puro), owner P2
```ts
export interface FileAgente { percorso: string; contenuto: string }
export function nomeAgente(c: Pick<Citta, "nome">): string;   // "aideacity-" + slug(nome).slice(0, 30), poi /[^a-z0-9-]/ tolti; fallback "aideacity-progetto"
export function fileAgente(c: Citta, piano: PianoCitta, g: Gantt, oggi: string): FileAgente[];
```
### 8.1 Elenco dei file e collisioni (in base a `c.lavoro?.presenti`)
| File nello ZIP | Quando | Contenuto |
|---|---|---|
| `AGENTS.md` | se `presenti.agents === false` | §8.2 |
| `AGENTS.aideacity.md` | se `presenti.agents === true` | stesso contenuto di §8.2 |
| `CLAUDE.md` | se `presenti.claude === false` | `@AGENTS.md\n`, oppure `@AGENTS.md\n@AGENTS.aideacity.md\n` se esiste già un AGENTS.md |
| `.claude/agents/<nome>.md` | sempre | §8.3 |
| `.claude/skills/verifica-voce/SKILL.md`, `.claude/skills/aggiorna-contesto/SKILL.md`, `.claude/skills/prossima-voce/SKILL.md` | sempre | §8.4 |
| `piano-gantt.json` | sempre | §3.3 |
| `PROGRESSO.md` | se `c.lavoro?.progresso.impronta` è null (file assente) | §8.5 |

- Se `CLAUDE.md` esiste già, la UI mostra la riga da aggiungere a mano: `@AGENTS.md`, oppure `@AGENTS.aideacity.md` se lo ZIP contiene quel file.
- Se `AGENTS.md` esiste già, la UI suggerisce: "Aggiungi in AGENTS.md: Leggi anche AGENTS.aideacity.md".
- `CONTESTO.md` non è mai nello ZIP: lo scrive l'utente con il prompt del passo 2.
- Prima del download, se `c.lavoro.piano.impronta` è diversa da `g.impronta`, l'agente ha scritto stati non ancora letti. La UI blocca con "Aggiorna dalla cartella prima di scaricare, o perdi gli stati scritti dall'agente".

### 8.2 `AGENTS.md` (sotto le 60 righe, generico per tutti gli strumenti)
```markdown
# <Progetto> — istruzioni per agenti di codice
<!-- Generato da AIdeaCity il <oggi>. Per cambiarlo rigeneralo dall'app. -->

## Da leggere a ogni sessione
- CONTESTO.md — scopo, MVP, vincoli, decisioni, convenzioni e milestone (stabile).
- PROGRESSO.md — milestone attiva, voce in corso, prossimo passo (si aggiorna ai checkpoint).
- piano-gantt.json — voci, ordine e dipendenze. Modifica solo il campo "stato".

## Routine di una sessione
1. `pwd`, poi leggi PROGRESSO.md e `git log --oneline -20`.
2. Scegli UNA voce: quella delle istruzioni incollate, oppure la prima pronta in piano-gantt.json (stato non "fatto", dipendenze fatte).
3. Avvia il progetto e lancia i controlli prima di cambiare codice.
4. Implementa solo quella voce.
5. Verifica i criteri, anche end-to-end se tocca l'interfaccia.
6. Commit, stato della voce in piano-gantt.json, PROGRESSO.md; poi fermati.

## Controlli
- <stessa lista di §7>

## Regole
- Una voce per sessione, poi fermati.
- Non aggiungere, togliere o riordinare voci in piano-gantt.json: lo fa AIdeaCity.
- Non modificare graphify-out/.
- PROGRESSO.md guarda avanti: la storia sta in git.
- CONTESTO.md cambia solo se cambia una decisione, e le milestone si segnano [x] quando sono fatte.
```
### 8.3 `.claude/agents/<nome>.md` (formato P0)
```markdown
---
name: <nome>
description: Implementa una voce alla volta del piano di <Progetto> (piano-gantt.json), la verifica, aggiorna stato e PROGRESSO.md, poi si ferma. Usalo per la prossima voce o per le istruzioni copiate da AIdeaCity.
model: inherit
---
Sei l'agente di sviluppo di <Progetto>. Segui AGENTS.md.
<routine di §8.2 in 6 passi; usa le skill /prossima-voce, /verifica-voce e /aggiorna-contesto; una voce per sessione, poi fermati e riassumi in 3 righe cosa hai fatto e cosa resta>
```
`tools` si omette di proposito: l'agente eredita gli strumenti, compresi Bash e un eventuale MCP di browser per la prova end-to-end che l'articolo raccomanda. I permessi restano quelli dell'harness dell'utente. `description` resta sotto i 300 caratteri e il nome non contiene `:`.

### 8.4 Skill (frontmatter con `name` uguale alla cartella e `description` sotto i 400 caratteri; corpo sotto le 60 righe)
- **`verifica-voce`.** "Controlla se una voce di piano-gantt.json è davvero completa: criteri, controlli, prova end-to-end." Passi:
  1. leggi la voce (id da argomento o da PROGRESSO.md) e i criteri;
  2. lancia i controlli di AGENTS.md;
  3. se la voce tocca l'interfaccia, prova il flusso nel browser;
  4. per ogni criterio dai esito ✓ o ✗ con la prova (comando ed esito);
  5. conclusione `fatto` solo se tutti i criteri sono ✓; non cambia file.
- **`aggiorna-contesto`.** "Aggiorna lo stato ai checkpoint: piano-gantt.json (solo stato), PROGRESSO.md, milestone in CONTESTO.md." Passi:
  1. cambia solo `"stato"` della voce;
  2. riscrivi PROGRESSO.md con la grammatica di §3.2 (riportata nella skill), al massimo 40 righe;
  3. segna `[x]` sulla milestone solo se il suo criterio è verificato;
  4. **non** riscrivere la parte stabile di CONTESTO.md: se una decisione è cambiata, proponi la modifica all'utente in chat;
  5. non raccontare le diff, la storia sta in git.
- **`prossima-voce`.** "Legge piano-gantt.json e sceglie la prossima voce da fare." Regola identica a `voceProssima` (§7), scritta in parole. Restituisce id, titolo, criteri e file, oppure il motivo per cui nessuna voce è pronta. Non modifica file.

Le tre skill richiamano la grammatica di §3.2/§3.3 senza duplicare AGENTS.md. Le date sono `YYYY-MM-DD`.

### 8.5 `PROGRESSO.md` iniziale
Grammatica di §3.2 con questi valori:
- **Milestone attiva** = `milestoneAttiva` di CONTESTO.md, oppure "nessuna";
- **Voce in corso** = "nessuna";
- **Prossimo passo** = "Esegui la voce <id> «<titolo>» (vedi piano-gantt.json)." con `voceProssima`, oppure "Completa il piano in AIdeaCity.";
- **Ultimo checkpoint** = "<oggi> — piano generato da AIdeaCity."

### 8.6 Scrittore ZIP "store" (D6) — `src/components/zip-store.ts` (nuovo, puro, senza DOM), owner P4
```ts
export const ZIP_MAX_FILE = 64, ZIP_MAX_BYTE = 2 * 1024 * 1024;
export function crc32(dati: Uint8Array): number;
export function creaZip(file: { percorso: string; contenuto: string | Uint8Array }[], data?: Date): Uint8Array; // lancia Error su input non valido
```
- **Formato** (PKWARE APPNOTE, senza compressione e senza ZIP64). Per ogni file, nell'ordine ricevuto:
  - *local file header* `0x04034b50`: version 20, flag `0x0800` (nomi UTF-8), method 0, ora e data DOS, CRC-32, dimensioni compressa e non compressa uguali, lunghezza del nome, extra 0. Segue il contenuto.
  - *central directory* `0x02014b50`: version made by 20, version needed 20, stessi campi, attributi 0, offset del local header.
  - *EOCD* `0x06054b50`: numero di voci e dimensione e offset della central directory.
  - Interi little-endian con `DataView`; testo con `TextEncoder`; CRC-32 standard (polinomio `0xEDB88320`, tabella calcolata una volta).
- **Determinismo.** La data predefinita è `new Date(1980, 0, 1)`; P4 passa la data di `oggi` a mezzogiorno. Stessi input danno gli stessi byte.
- **Limiti e validazione.** Si rifiuta l'input se:
  - ci sono più di 64 file o più di 2 MB in totale;
  - un percorso è vuoto, assoluto, inizia con `/`, contiene `\`, `..`, `:` o NUL, supera 200 caratteri o non rispetta `^[A-Za-z0-9._/-]+$`;
  - ci sono percorsi duplicati.

  Non si scrivono voci per le cartelle.
- **Download (P4, nel componente).**
  - `new Blob([bytes], { type: "application/zip" })`, poi `<a download="agente-<slug>.zip">`, poi `URL.revokeObjectURL` subito dopo il clic.
  - Lo stesso meccanismo serve per `piano-gantt.json` (`application/json`) e per `piano-gantt.md` (`text/markdown`).
  - Dopo il download: `gantt.scaricato = adesso`.

## 9. UI (P4)
### 9.1 Percorso (C15.1) — `src/components/Percorso.tsx` (nuovo)
- Barra con 4 pulsanti numerati **1 Grafo → 2 Contesto → 3 Gantt → 4 Agente** sotto la testata di `CittaView`, al posto della riga dei pulsanti "Vedi grafo" e "Contesto", che restano accessibili da qui. Ogni pulsante mostra lo stato (✓ fatto, ● attivo, ○ da fare) e il `motivo` nel `title` e in testo per gli screen reader. Il passo attivo è in evidenza (classe `attivo`).
- Su mobile la barra scorre in orizzontale dentro sé stessa, senza scroll della pagina, con target di almeno 44 px.
- Clic sui passi:
  - **1** apre `VistaGrafo`;
  - **2** apre `PannelloContesto`;
  - **3** apre il pannello Gantt;
  - **4** apre `PannelloAgente`.
- Le città in pausa o senza `origine` non mostrano la barra.
### 9.2 `PannelloContesto.tsx` (esteso)
- Mostra gli errori e gli avvisi D2/C15.4 con la riga (già ordinati), più il conteggio "N righe (consigliate < 200)".
- Pulsanti:
  - **"Copia prompt per creare il contesto"** (`promptPiano`), in evidenza se il file manca o non è valido;
  - **"Copia prompt per aggiornare il contesto"** (`promptAggiornaContesto`), visibile solo se le differenze non sono vuote, con l'elenco delle differenze (C15.5).
- Il "Prossimo passo" mostrato viene da `PROGRESSO.md` se il file c'è ed è valido, altrimenti da `CONTESTO.md`.
### 9.3 Gantt (R16, D4) — `src/components/Gantt.tsx` (nuovo)
- **Contenitore.** Pannello in basso, `pannello-gantt` (non `Modale`), alto circa il 45% su desktop, così la città resta visibile sopra (C16.4). Su mobile è un foglio a tutta altezza che si riduce quando si seleziona un palazzo.
- Se `c.gantt` manca: "Genera il Gantt dal piano" → `generaGantt(c, piano, oggi, adesso)`.
- **Barra degli strumenti:**
  - Aggiungi voce;
  - Copia istruzioni per la prossima voce;
  - Scarica `piano-gantt.json`;
  - Scarica tabella `.md`;
  - Rigenera, con conferma;
  - Vista tabella ↔ Vista barre.
- **SVG a mano.**
  - A sinistra una colonna di etichette HTML: 200 px su desktop, 132 px su mobile, con titolo, badge e pulsante "Copia istruzioni" per riga.
  - A destra l'SVG scorrevole in orizzontale nel suo contenitore. Larghezza del giorno: 28 px su desktop e 20 su mobile; riga di 30 px; intestazione con giorni e mesi; linea "oggi".
  - Colori delle barre da token CSS per stato (da-fare neutro, in-corso accento, fatto verde, da-chiarire rosso).
  - Contorni particolari: `proposta` tratteggiato con "Accetta/Scarta"; `sparita` grigio a righe con "Elimina"; `daConfermare` con contorno verde tratteggiato; la voce "adesso" in grassetto con l'etichetta "adesso". Le madri sono barre sottili di riepilogo.
  - Frecce delle dipendenze a gomito dalla fine della dipendenza all'inizio della voce; rosse se c'è conflitto (§2.5).
- **Trascinamento** (pointer events con `setPointerCapture`, soglia di 4 px, scatto al giorno):
  - corpo della barra → sposta, maniglia destra → durata;
  - con il tocco, le maniglie dedicate (⋮⋮ all'inizio e ▸ alla fine, 24 px, `touch-action: none` solo lì) permettono di trascinare, mentre il resto della barra lascia scorrere il contenitore;
  - al rilascio: `spostaVoce`; se ci sono `dipendenti`, un banner chiede "Sposta anche N voci che dipendono da questa?" [Sì] [No] e "Sì" applica `spostaDipendenti`.
- **Tastiera.**
  - Ogni barra è `role="button"`, `tabIndex=0`, con `aria-label` "<titolo>, dal <data> per <n> giorni, <stato>".
  - ← e → spostano di 1 giorno; Shift+← e Shift+→ cambiano la durata di 1; Invio e Spazio aprono il modulo.
- **Modulo della voce**, accessibile e usabile anche al tocco:
  - campi: titolo, inizio (`input type=date`, convertito in giorni da `Gantt.inizio`), durata (number, da 1 a 365), stato (select), dipendenze (checkbox delle altre voci, con l'errore di `impostaDipendenze` mostrato in `role="alert"` e la modifica non applicata), criteri (fino a 5 righe), milestone (select tra le milestone del contesto), note, pulsanti Su e Giù, Elimina;
  - "Copia istruzioni" e "Vedi palazzo".
- **Collegamento con la città (C16.4).** Il clic su una voce (o su "Vedi palazzo") chiama `seleziona(palazzo)`. La scheda del palazzo in `CittaView` ha la sezione "Nel Gantt": titolo, stato, giorni, "Apri nel Gantt" e "Copia istruzioni".
- **Salvataggio.** Ogni modifica passa da `onMondo(aggiornaCitta(…, c => ({ ...c, gantt })))`, quindi da `localStorage` attraverso il flusso esistente.
- **Movimento.** Con `prefers-reduced-motion` niente transizioni.
### 9.4 Agente (R18, C18.4) — `src/components/PannelloAgente.tsx` (nuovo, `Modale`)
- **Tre righe:**
  1. "Estrai lo ZIP nella cartella del progetto <nome>: aggiunge AGENTS.md, .claude/ e piano-gantt.json."
  2. "Apri il tuo harness (per esempio Claude Code) in quella cartella."
  3. "Incolla le istruzioni della prossima voce: l'agente fa una voce, la verifica, aggiorna lo stato e si ferma. Poi torna qui e usa «Aggiorna dalla cartella»."
- **Pulsanti:**
  - "Scarica agente" (`creaZip(fileAgente(...))`), disabilitato senza Gantt o con proposte da accettare;
  - "Copia istruzioni per la prossima voce".
- Gli avvisi di collisione di §8.1, l'elenco dei file nello ZIP e un riassunto di `PROGRESSO.md` letto (voce in corso, prossimo passo, ultimo checkpoint).
### 9.5 Legenda (C14.4, `CittaView.tsx`)
"Piano illuminato: implementato · Piano con impalcatura: da implementare · Impalcatura rossa: da chiarire · Solaio giallo: fin qui è fatto". Il pannello "Piano" resta, e il suo "Copia" di passo resta com'è.

## 10. Impalcature (R14) — owner P5 (`src/components/altezza.ts`, chiamata in `city-scene.ts`)
- **Zona di cantiere** = piani `[fatti, cima)` con `cima = max(previsti, fatti + imp)` (`imp` = `pp.impalcature.piani`). Niente cantiere se `cima === fatti`: con §1.5 succede ai palazzi `fatto`.
  - I piani `[fatti, previsti)` restano con la facciata spenta e in più sono avvolti dall'impalcatura (C14.1).
  - Sopra `previsti`, fino a `cima`, ci sono solo i telai, come oggi.
- **Geometria** (C14.5), al massimo 3 oggetti di disegno per palazzo:
  1. **Una `InstancedMesh`** su un box unitario condiviso per scena (creato in `creaScena`, liberato con la scena, come `GEO`), con colore per istanza (`setColorAt`):
     - montanti ai 4 angoli, più un montante centrale per lato se `w > 4`;
     - traversi orizzontali a ogni piano sui 4 lati;
     - tavole a ogni piano su 2 lati opposti (0.5 × 0.06);
     - diagonali (box ruotati) a piani alterni.
     - Su mobile: tavole e diagonali a piani alterni.
  2. **Una mesh di rete:** `BufferGeometry` costruita a mano con 4 quad verticali su tutta la zona, `MeshLambertMaterial` trasparente con opacità 0.3, `side: DoubleSide`, `depthWrite: false`.
  3. **Un solaio di cantiere** (C14.2): box `(w+0.6) × 0.14 × (w+0.6)` a `BASE_PIANI + FH × fatti`, colore giallo di sicurezza `#f2b632` con bordo scuro nella texture o solo colore. È presente solo se `fatti > 0` e c'è cantiere; se `fatti === 0` sta sopra le fondamenta.
- **Colori per stile** (C14.3), `export function coloriImpalcatura(stile: Stile, rossa: boolean): { tubo: string; tavola: string; rete: string }`:
  | Stili | Tubo | Tavola | Rete |
  |---|---|---|---|
  | predefinito (gli stili non elencati) | `#c9a46a` (legno) | `#9b7653` | `#4f8f5f` |
  | `savana` | `#9b7653` | `#7a5634` | `#c9a46a` (stuoia) |
  | `polo` | `#cfeefa` (ghiaccio) | `#9fd6ee` | `#e8f6ff` |
  | `cinese` | `#b8b04a` (bambù) | `#8a7a3a` | `#6f8f3a` |
  | `rossa` (vince sullo stile) | `#d0453a` | resta quella dello stile | `#d0453a` |

  La tabella è un `Partial<Record<Stile, …>>` più il predefinito: un nuovo stile non rompe `tsc`. `city-scene.ts` passa `stile` al posto di `coloreImpalcatura`. `ATTREZZI.imp` non serve più, mentre `ATTREZZI.gru` resta.
- La firma di `pilaPiani` cambia solo nell'ultimo argomento (`{ tondo?; stile: Stile }`). Il valore restituito (la quota della cima) resta uguale. Gli elementi che seguono `effettivo` (gru, tetto, coni) non cambiano.
- Il mondo (`world-scene.ts`) non cambia.

## 11. Ownership (un owner per file; nessuna sovrapposizione)
| Pacchetto | Owner | File |
|---|---|---|
| P2 Logica | ai-engineer | `src/lib/types.ts` (aggiunte di §1), `src/lib/gantt.ts` (nuovo), `src/lib/lavoro.ts` (nuovo), `src/lib/istruzioni.ts` (nuovo), `src/lib/agente.ts` (nuovo), `src/lib/passi-citta.ts` (nuovo), `src/lib/contesto.ts` (§3.1, §5), `src/lib/piano.ts` (`PassoPiano.milestone`, `fatti = previsti` se fatto), `src/lib/mondo.ts` (§1.1), `src/lib/rianalisi.ts` (copia di `lavoro` e `origine.script`) |
| P3 Server | backend | `src/lib/server/grafo-citta.ts` (§4.1), `src/lib/server/percorso.ts` (firma §4.2), `src/lib/server/documenti.ts` (`fileLavoro`, esclusioni), `src/app/api/progetto/contesto/route.ts` (risposta con `lavoro`), `src/app/api/progetto/aggiorna/route.ts` (solo se serve: la proposta porta già `lavoro`) |
| P4 UI | frontend | `src/components/CittaView.tsx`, `PannelloContesto.tsx`, `progetto-client.ts`, `Percorso.tsx` (nuovo), `Gantt.tsx` (nuovo), `PannelloAgente.tsx` (nuovo), `zip-store.ts` (nuovo), `src/app/mondo.css` |
| P5 Scena | frontend | `src/components/altezza.ts`, `src/components/city-scene.ts` (solo la chiamata a `pilaPiani`, il box unitario condiviso e `ATTREZZI`) |

`PianoCitta.tsx`, `Edifici.tsx`, `AggiungiIdea.tsx`, `VistaGrafo.tsx`, `stili.ts`, `world-scene.ts`, `landscape.ts` e `city-layout.ts` non cambiano. P4 e P5 sono lo stesso ruolo, ma i loro file sono disgiunti.

## 12. Ordine di lavoro
1. **P2**. Primo deliverable: `types.ts`, `lavoro.ts` (parser e costanti dei nomi) e la nuova firma di `leggiContesto`, che sbloccano P3. Poi `gantt.ts`, `contesto.ts`, `istruzioni.ts`, `agente.ts`, `passi-citta.ts`, `mondo.ts`, `piano.ts`.
2. **P5** in parallelo a P2 da subito: usa solo `pp.stato`, `pp.piani` e `pp.impalcature`, che esistono già. La regola `fatti = previsti` di P2 si vede solo nei dati.
3. **P3** dopo il primo deliverable di P2.
4. **P4** dopo P2 e P3.
5. **P6**: review e prova nel browser.

## 13. Controlli per pacchetto (autorizzati dal prompt; script di prova solo nello scratchpad)
- **P2:**
  - `npx tsc --noEmit` e `npm run lint`;
  - con `npx tsx` su una `Citta` di IdeasCity (da `localStorage` o dalla proposta):
    - `generaGantt` dà due volte lo stesso JSON, le durate sono tra 1 e 10 e le sotto-voci stanno nella madre;
    - `impostaDipendenze` che crea un ciclo dà `ok: false` con il percorso;
    - `riconciliaGantt`, dopo aver nascosto un palazzo, lo segna `sparita` (non cancellato) e una voce utente resta;
    - `istruzioniVoce` per ogni voce è sotto 6.000 caratteri, contiene "fermati" e nessuna riga con `/` iniziale o `X:\`, e non contiene `origine.percorso`;
    - `leggiContesto` su testi di prova da 250 e 450 righe dà un avviso e un errore; un elenco di 6 dipendenze di `package.json` dà `ripete-dipendenze`;
    - `leggiProgresso` e `leggiPianoGantt` restituiscono gli errori attesi su JSON rotto, stato non valido e file sopra il limite;
  - i file di `fileAgente` hanno il frontmatter di P0.
- **P3:**
  - `tsc` e `lint`;
  - `POST /api/progetto/contesto` su una cartella temporanea nello scratchpad (mai quella dell'utente) con `PROGRESSO.md`, `piano-gantt.json`, `AGENTS.md`:
    - restituisce `lavoro` con le impronte e `presenti.agents = true`;
    - un `piano-gantt.json` di 300 KB dà `troppo-grande`;
    - un symlink o una junction `PROGRESSO.md` verso fuori dà file assente;
    - la firma cambia modificando `PROGRESSO.md`;
    - `PROGRESSO.md` non compare tra i documenti.
- **P4:**
  - `tsc` e `lint`;
  - nel browser del pannello, desktop e 375×812:
    - percorso a 4 passi con il passo 2 in evidenza senza contesto;
    - prompt copiato;
    - Gantt generato, trascinato, modificato da tastiera e dal modulo;
    - ciclo rifiutato con il messaggio;
    - "sposta anche le dipendenti";
    - clic voce → palazzo e scheda → voce;
    - export `.json` e `.md`;
    - "Copia istruzioni" e "prossima voce";
  - ZIP scaricato ed estratto in una cartella dello scratchpad con `Expand-Archive` e con `tar -tf`: file e contenuti attesi, i byte di due download identici a parità di dati.
- **P5:**
  - `tsc`;
  - screenshot desktop e mobile di IdeasCity e di città di prova negli stili `citta`, `savana`, `polo` e `cinese`: impalcature su tutti i piani da fare, solaio giallo visibile da lontano, rosse dopo un'idea, nessuna impalcatura su un palazzo `fatto`;
  - `renderer.info.render.calls` prima e dopo, che non deve crescere più di 3 per palazzo con cantiere.
- **P6:** review integrata e prova del cerchio completo con l'utente: scarica, estrai in una copia di prova, usa l'agente su una voce, poi "Aggiorna dalla cartella" e controlla che lo stato sia aggiornato.

## 14. Decisioni prese qui (riesaminabili) e rischi
- **`## Prossimo passo` facoltativa in `CONTESTO.md`** (§3.1).
  - Alternativa scartata: tenerla obbligatoria con "vedi PROGRESSO.md", che duplicherebbe lo stato nel file stabile (contro D1).
  - Retrocompatibile: i file di oggi restano validi.
- **Collisioni con `AGENTS.md` e `CLAUDE.md` esistenti** (§8.1): `AGENTS.aideacity.md` più la riga da aggiungere a mano. Riguarda anche IdeasCity, che li ha già.
  - Alternativa scartata: sovrascrivere, perché fa perdere istruzioni dell'utente.
  - Si riesamina se l'utente preferisce un unico `AGENTS.md` unito a mano.
- **`tools` omesso nell'agente**: eredita Bash e MCP. Serve per controlli e browser, e i permessi restano quelli dell'harness. Con un allowlist il browser MCP verrebbe escluso.
- **Commit nella routine dell'agente**: viene dall'articolo Anthropic, con la condizione "se il progetto usa git". L'utente può toglierlo dal template.
- **Lo stato della voce non muove la scena**: le impalcature seguono codice e milestone (§1.5). Una voce "fatto" senza conferma resta "da confermare". Così la città non mente, al costo di un passo in più (l'agente segna la milestone).
- **Giorni di calendario** senza weekend né festivi: D3 è solo un punto di partenza.
- **Rischi:**
  - un agente può riscrivere `piano-gantt.json` oltre lo stato: l'app legge solo `id`/`stato` e segnala gli id sconosciuti, senza perdite;
  - la crescita di `localStorage` è limitata da 300 voci con note da 2.000 caratteri;
  - le euristiche di C15.4 possono dare falsi positivi: sono solo avvisi, con soglie alte (5 righe di dipendenze, 8 percorsi);
  - con le community di Graphify instabili, la riconciliazione produce proposte e voci sparite invece di perdere dati;
  - nomi di skill uguali a skill già presenti nel progetto sarebbero sovrascritti all'estrazione, che di solito chiede conferma.
- **Nessuna decisione blocca il lavoro.** I tre punti da confermare con l'utente in P6 sono la gestione delle collisioni, `tools` omesso e il commit nella routine.

## Copertura R (sintesi; il dettaglio di stato resta nel TaskState)
R13 → fatto (chat principale) · R14 → §10, §1.5 (P5, P2), §9.5 (P4) · R15 → §3.1, §5, §6 (P2), §4 (P3), §9.1–9.2 (P4) · R16 → §1–§2, §3.3 (P2), §9.3 (P4) · R17 → §7 (P2), §9.3–9.4 (P4) · R18 → §8 (P2), §4 (P3), §8.6 e §9.4 (P4), P0 · R19 → §13 (tutti).

Prossimo destinatario: chat principale → ai-engineer (P2) e frontend (P5) in parallelo; backend (P3) dopo il primo deliverable di P2; frontend (P4) dopo P2 e P3.
