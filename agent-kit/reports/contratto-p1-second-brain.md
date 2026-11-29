# P1 — Contratto "Second brain semplice" (architect): READY

Ho lavorato in sola lettura. Non ho modificato file e non ho eseguito comandi. Le decisioni D1–D13 sono applicate nell'opzione consigliata, come confermato nel TaskState (D2 con il fallback deterministico, D4-A, D5-C, D8-A, D10 `AI_ABILITATA = false`, D11 nascondi, D12 mondo vuoto). Le sintassi di Graphify vengono da `checkpoint-p0b-second-brain.md`. Per llmwiki vale `checkpoint-p0c-llmwiki.md` (RICHIEDE-LLM), quindi llmwiki non si usa. Le righe di codice citate le ho ricontrollate oggi.

Da salvare in `agent-kit/reports/contratto-p1-second-brain.md`.

---

## 0. Fatti verificati nel sorgente (vincolano il contratto)

| # | Fatto | Conseguenza |
|---|---|---|
| F1 | `leggiGrafo` (`src/lib/server/progetto-grafo.ts` r.122) scarta già i nodi con `file_type` diverso da `code` e quelli che corrispondono a `escluso`. | Il filtro `file_type` per i progetti c'è già. I documenti vanno letti da un modulo separato (§3). |
| F2 | `postAnalisi(out: UscitaAnalisi, ctx: ContestoAnalisi): Proposta` (`prompt-progetto.ts` r.269) è una post-elaborazione deterministica: fonti, id, quartieri, deploy, collegamenti. | L'analisi senza Claude produce una `UscitaAnalisi` sintetica e riusa `postAnalisi` così com'è (§4). |
| F3 | `envFiglio` (`graphify.ts` r.41-54) è un'allowlist, quindi `ANTHROPIC_*` e `OPENAI_*` non passano già oggi. `ENV_SEGRETA` controlla però solo il suffisso (r.38). | Va aggiunta una denylist esplicita, come difesa in profondità (§5.1). |
| F4 | `eseguiGraphify` lancia `extract <radice> --code-only` con `cwd: os.tmpdir()` (r.194-197). | `update` ha bisogno di una cwd decisa nel contratto (§5.1). |
| F5 | `validaPercorso` rifiuta i file (r.102, `non-directory`) e le cartelle senza codice (r.115, `senza-codice`). | Serve `validaOrigine`, che accetta file `.md` e cartelle di documenti (§5.2). |
| F6 | `world-scene.ts` r.193-194 usa `qq.rPiazza` e `qq.rAnello`. r.73 imposta la nebbia. r.187-188 disegnano il disco e l'anello di ogni città. | Diversamente dal contratto precedente, P5 deve modificare anche `world-scene.ts`. |
| F7 | `city-scene.ts` imposta la nebbia a r.41 e disegna piazza e anello a r.296-299. L'edificio prende piani, impalcature ed etichetta dalle tappe (r.164-231, r.310-313). | L'altezza va riscritta secondo D9 (§7). |
| F8 | `altezzaSemplice` (`city-layout.ts` r.212-221) dipende dalle tappe. | Va sostituita con una funzione che usa `pianiDi` (§7). |
| F9 | `punteggio` (`score.ts` r.14-24) somma `collegamenti.length` per ogni edificio, quindi conta due volte le coppie, e premia le tappe. | Va riscritta secondo D9 (§7.4). |
| F10 | `aiDisponibile` (`ai.ts` r.7). `motivoBlocco` blocca se `!s.ai` (`progetto-client.ts` r.40). `analizza/route.ts` r.30-31 fallisce con `ai-non-disponibile`. | Va disattivato come descritto in §4.3. |
| F11 | `applicaRianalisi` sostituisce `nome` solo se coincide con `analisi.base.nome` (contratto precedente §5). | La rinomina D11 viene già preservata, a patto che anche i palazzi dei documenti e delle attività abbiano `analisi`. |
| F12 | `CittaView` r.5 importa `ideeInPianiLocale` e `nuovoEdificio`. `MondoView` r.8 importa `creaCitta`. | Si rimuovono insieme alle rispettive UI (§8.3). |

## 1. Tipi e migrazione (`src/lib/types.ts`, `src/lib/mondo.ts`; solo aggiunte, `versione: 2`)

```ts
export type TipoCitta = "progetto" | "documenti" | "attivita";
export type ContenutoOrigine = "codice" | "documenti" | "misto";

export interface StatoGrafo {
  motore: "graphify" | "documenti" | "misto";
  file: string;        // relativo alla cartella base, sempre "graphify-out/aideacity/…/graph.json" (§3.1)
  aggiornato: string;  // ISO
  impronta: string;    // sha256(graph.json scritto).slice(0,16)
  nodi: number; link: number;
  html?: string;       // ISO dell'ultimo export html riuscito; assente = nessuna vista
}

export interface OrigineCartella {           // nome invariato per compatibilità
  tipo: "cartella" | "file";                 // "file" è nuovo
  percorso: string; nome: string; analizzato: string;
  impronta?: string; graphify?: string; deploy?: StatoDeploy; evidenze?: Evidenza[];
  contenuto?: ContenutoOrigine;              // nuovo
  firma?: string;                            // nuovo: firma veloce della cartella (§5.5), per l'aggiornamento all'apertura
  grafo?: StatoGrafo;                        // nuovo
}

export type CodiceErroreContesto =
  | "file-assente" | "troppo-grande" | "frontmatter-assente" | "frontmatter-non-chiuso" | "frontmatter-riga-non-valida"
  | "versione-non-supportata" | "tipo-non-valido" | "nome-mancante" | "sezione-mancante" | "sezione-duplicata"
  | "sezione-vuota" | "milestone-non-valida" | "milestone-duplicata" | "riga-ignorata" | "troppe-milestone"
  | "palazzo-sconosciuto" | "tipo-diverso";
export interface ErroreContesto { riga: number /* 1-based; 0 = intero file */; codice: CodiceErroreContesto; gravita: "errore" | "avviso"; messaggio: string }
export interface MilestoneLetta { id: string /* "M1" */; titolo: string; criterio: string; palazzo?: string; fatta: boolean; riga: number }
export interface ContestoLetto {
  formato: 1; tipo?: TipoCitta; nome?: string;
  obiettivo: string; mvp: string[]; milestone: MilestoneLetta[]; prossimo: string; fuoriMvp: string[];
  errori: ErroreContesto[]; valido: boolean;   // valido = nessun errore con gravita "errore"
}
export interface ContestoCitta {
  file: string;            // nome del file relativo alla cartella base: "CONTESTO.md" oppure "<base>.contesto.md"
  impronta: string | null; // sha256(testo).slice(0,16); null = file assente
  letto: string;           // ISO
  dati: ContestoLetto | null;
}

export interface MonumentoProgetto { voce: string /* VoceMonumento.id */; modello: ModelloMonumento; etichetta: string }
export interface IntegrazioneIdea { palazzo: string | null; milestone: string | null /* id oppure "nuova" */; mvp: boolean; file: string[]; stimata: string /* ISO */ }

// Progetto: aggiunte
  monumento?: MonumentoProgetto;  // solo negli edifici delle città "attivita"
  nascosto?: true;                // D11: "nascondi"
// AnalisiEdificio: aggiunta
  etichette?: string[];           // al massimo 20 label del grafo (filtrate con contieneSegreto), per la stima delle idee
// Idea: aggiunta
  integrazione?: IntegrazioneIdea;
// Citta: aggiunte
  tipo?: TipoCitta;
  contesto?: ContestoCitta;
  idee?: Idea[];                  // idee senza palazzo (stima "nessun palazzo")
  modello?: 2;                    // presente dopo "Rianalizza con il nuovo modello" o se la città è creata con il nuovo flusso
// Proposta: aggiunte
  tipo?: TipoCitta; contesto?: ContestoCitta; prompt?: string;  // prompt = prompt di contesto (§2.4), non persistito
```
`ModelloMonumento` si importa con `import type` da `src/lib/monumenti.ts` (§6). `Tappa`, `tappe`, `LIVELLI_ATTIVITA` e `STATI` restano nel codice come storico.

### 1.1 Normalizzazione (P2a, `mondo.ts`)
- **`normOrigine`:**
  - accetta `tipo` uguale a `"cartella"` o `"file"`;
  - `contenuto` resta solo se fa parte dell'enum;
  - `firma` resta solo se è una stringa;
  - `grafo` resta solo con `motore` valido, `file` che inizia con `graphify-out/aideacity/` e non contiene `..`, e `nodi`/`link` finiti. In tutti gli altri casi il campo si scarta e il resto dell'origine si conserva.
- **`normContesto(x)`:** richiede `file` uguale a `"CONTESTO.md"` o che termina con `.contesto.md`, senza `/` né `\`. `dati` si conserva solo se è un oggetto con `formato === 1` e array validi; altrimenti diventa `null`. Si scarta solo `dati`, mai l'intero contesto.
- **`normalizzaProgetto`:**
  - `nascosto: true` resta solo se `=== true`;
  - `monumento` resta solo se `modello` è un modello noto (`MODELLI_NOTI` di `monumenti.ts`);
  - in `normIdea` passa `integrazione` solo se è valida;
  - `analisi.etichette` ammette solo stringhe, al massimo 20.
- **`normalizzaCitta` (R11, C11.1):**
  - `tipo = tipoValido(c.tipo) ?? deduciTipo(c)`;
  - `idee` normalizzate con `normIdea`;
  - `modello: 2` resta solo se vale `2`;
  - se `tipo === "attivita"`, ogni edificio senza `monumento` riceve `monumentoDi(p, c)` (§6.1). Il calcolo è deterministico, quindi non provoca perdite.
```ts
export function deduciTipo(c: Pick<Citta, "nome" | "ambito" | "progetti" | "origine">): TipoCitta;
```
  1. Con `origine`:
     - `origine.tipo === "file"` oppure `origine.contenuto === "documenti"` → `"documenti"`;
     - altrimenti `"progetto"`. Tutte le origini esistenti vengono da cartelle di codice.
  2. Senza `origine` (D12): se `monumentoPer([c.nome, c.ambito, ...c.progetti.map(p => p.nome)]).modello !== "obelisco"` → `"attivita"`, altrimenti `"documenti"`.
- `creaCitta` si rimuove (F12). Il mondo iniziale lo decide `page.tsx` (§8).
- **Funzioni nuove in `mondo.ts`:**
```ts
export function nascondiProgetto(m: Mondo, cittaId: string, pid: string, nascosto: boolean): Mondo; // non tocca collegamenti né relazioni
export function aggiornaOrigine(c: Citta, x: { origine?: OrigineCartella; contesto?: ContestoCitta; tipo?: TipoCitta; modello?: 2 }): Citta; // aggiornamenti strutturali immediati (D5)
export function aggiungiIdeaCitta(c: Citta, idea: Idea, palazzo: string | null): Citta; // palazzo null → Citta.idee
```
- **`applicaProposta`:**
  - per `destinazione === "nuova"` passa `tipo: prop.tipo`, `contesto: prop.contesto` e `modello: 2`;
  - per una città esistente senza origine imposta `tipo`, `contesto` e `modello` insieme all'origine.
- **`ideeInPianiLocale`:** si rimuove (D11).
- **`nuovoEdificio`, `applicaIdee`:** restano perché non creano piani. La UI non li usa.

### 1.2 Rianalisi (`src/lib/rianalisi.ts`, P2a)
- **Sempre preservati**, oltre a quelli del §5 del contratto precedente: `nascosto`, `idee`, `integrazione`.
- **`monumento`:**
  - si sostituisce con quello della proposta;
  - se l'utente aveva rinominato il palazzo, si ricalcola con `monumentoPer([nomeAttuale, …])`.
- **`etichette`:** sostituite.
- **Palazzi nascosti:**
  - un nascosto non abbinato non produce una differenza `sparito`;
  - un nascosto abbinato resta nascosto.
- **`Differenza.campi`:** si aggiunge `"monumento"`.
- **Tappe:** le nuove proposte non hanno tappe (`tappe: []`). Le tappe esistenti restano tutte come storico (C11.3). La regola "le vecchie analisi sparite restano solo se `fatto`" non si applica più: le tappe si conservano tutte.

## 2. `CONTESTO.md` (P3, `src/lib/contesto.ts`, isomorfo, senza import di Node)

### 2.1 Nome e posizione (D1)
```ts
export const NOME_CONTESTO = "CONTESTO.md";
export function nomeFileContesto(o: { tipo: "cartella" | "file"; nome: string }): string;
// cartella → "CONTESTO.md" nella radice; file "note.md" → "note.contesto.md" nella stessa cartella
```
Per i file singoli ho scelto `<base>.contesto.md`, così due file della stessa cartella non collidono.

`CONTESTO.md` e `*.contesto.md` sono **esclusi** dai documenti e dai palazzi (§3.2).

### 2.2 Grammatica esatta
```
---
aideacity: 1
tipo: progetto|documenti|attivita
nome: <testo, 1–120 caratteri>
---
[righe libere, per esempio un "# Titolo"; ignorate]
## Obiettivo
<testo, almeno una riga non vuota>
## MVP
- <voce>                     (almeno una)
## Milestone
- [ ] M1 <titolo> — criterio: <testo> — palazzo: <id o nome>     ("— palazzo: …" è facoltativo)
- [x] M2 <titolo> — criterio: <testo>
## Prossimo passo
<testo, almeno una riga non vuota>
## Fuori MVP                  (facoltativa)
- <voce>
```
**Regole del lettore:**
- **Codifica e dimensione:** UTF-8, con BOM tollerato; righe separate da `\r?\n`. Limite `MAX_BYTES_CONTESTO = 65_536`. Oltre il limite: un solo errore `troppo-grande` e nessun parsing.
- **Frontmatter:**
  - la riga 1 deve essere esattamente `---`, altrimenti `frontmatter-assente`;
  - la chiusura `---` deve arrivare entro la riga 30, altrimenti `frontmatter-non-chiuso`;
  - ogni riga deve rispettare `^([a-z]+):\s*(.*)$`, altrimenti `frontmatter-riga-non-valida` (avviso);
  - i valori tra `"…"` o `'…'` si tolgono dalle virgolette;
  - `aideacity` deve valere `1`, altrimenti `versione-non-supportata`;
  - `tipo` deve far parte dell'enum, altrimenti `tipo-non-valido`;
  - `nome` non può essere vuoto, altrimenti `nome-mancante`;
  - le chiavi sconosciute si ignorano.
- **Sezioni:**
  - una sezione è una riga `^##\s+(.+?)\s*$`, confrontata dopo NFC, trim e lowercase con `obiettivo`, `mvp`, `milestone`, `prossimo passo` e `fuori mvp`;
  - un `## X` sconosciuto chiude la sezione corrente, e il suo contenuto si ignora senza errori;
  - un duplicato produce `sezione-duplicata` (avviso) e vale la prima occorrenza;
  - le righe `###` dentro una sezione fanno parte del testo.
- **Sezioni obbligatorie:** Obiettivo, MVP, Milestone, Prossimo passo. Se manca una sezione: `sezione-mancante` (riga 0). Se è vuota: `sezione-vuota` (riga del titolo). In MVP e in Fuori MVP valgono le righe `^\s*[-*]\s+(.+)$`; le altre righe non vuote producono `riga-ignorata` (avviso).
- **Milestone:** la regex è
  `^\s*[-*]\s\[( |x|X)\]\s+(M[1-9]\d{0,2})\s+(.+?)\s+(?:—|–|--)\s*criterio:\s*(.+?)(?:\s+(?:—|–|--)\s*palazzo:\s*(.+?))?\s*$`
  - una riga che inizia con `- [` o `* [` e non corrisponde produce `milestone-non-valida` (errore, riga N);
  - un id ripetuto produce `milestone-duplicata` (errore) e la ripetizione si scarta;
  - le altre righe non vuote producono `riga-ignorata`;
  - si leggono al massimo `MAX_MILESTONE = 50` milestone; oltre, `troppe-milestone` (avviso);
  - i testi si troncano: titolo a 120 caratteri, criterio a 240, palazzo a 80;
  - l'ordine è quello del file, e gli id non devono essere consecutivi.
- **Milestone senza validi:** se la sezione Milestone non contiene nessuna milestone valida, l'errore è `sezione-vuota`.
- **Esito:**
  - `valido` è vero se non ci sono errori di gravità `"errore"`;
  - le parti valide si restituiscono sempre (C5.4);
  - il parser non scrive e non corregge niente.

**Messaggi** (testi esatti, `{n}` = riga):

| Codice | Messaggio |
|---|---|
| `frontmatter-assente` | "Riga 1: il file deve iniziare con una riga '---'." |
| `frontmatter-non-chiuso` | "Il frontmatter non è chiuso da una riga '---'." |
| `frontmatter-riga-non-valida` | "Riga {n}: nel frontmatter usa 'chiave: valore'." |
| `versione-non-supportata` | "Riga {n}: 'aideacity' deve valere 1." |
| `tipo-non-valido` | "Riga {n}: 'tipo' deve essere progetto, documenti o attivita." |
| `nome-mancante` | "Manca 'nome' nel frontmatter." |
| `sezione-mancante` | "Manca la sezione '## {Titolo}'." |
| `sezione-duplicata` | "Riga {n}: sezione ripetuta, vale la prima." |
| `sezione-vuota` | "Riga {n}: la sezione '## {Titolo}' è vuota." |
| `milestone-non-valida` | "Riga {n}: la milestone deve avere la forma '- [ ] M1 Titolo — criterio: …'." |
| `milestone-duplicata` | "Riga {n}: l'id {id} è già usato." |
| `riga-ignorata` | "Riga {n}: riga non riconosciuta, ignorata." |
| `troppe-milestone` | "Più di 50 milestone: lette solo le prime 50." |
| `troppo-grande` | "Il file supera 64 KB: accorcialo." |
| `file-assente` | "Il file {nome} non c'è ancora." |
| `palazzo-sconosciuto` | "Riga {n}: nessun palazzo '{ref}' nella città." (avviso) |
| `tipo-diverso` | "Il file dice tipo '{a}', la città è '{b}': vale la città." (avviso) |

### 2.3 Firme (P3)
```ts
export const MAX_BYTES_CONTESTO = 65_536, MAX_MILESTONE = 50;
export function leggiContesto(testo: string): ContestoLetto;                       // puro
export function contestoAssente(file: string): ContestoLetto;                       // errori: [file-assente], valido false
export function milestoneAttiva(c: ContestoLetto): MilestoneLetta | null;            // prima non fatta
export function risolviPalazzo(ref: string, progetti: Pick<Progetto, "id" | "nome">[]): string | null; // id esatto, poi slug(nome) uguale; altrimenti null
export function verificaConCitta(c: ContestoLetto, citta: Pick<Citta, "tipo" | "progetti">): ErroreContesto[]; // palazzo-sconosciuto, tipo-diverso (avvisi, da unire in UI)
export function milestonePerPalazzo(c: ContestoLetto | null, progetti: Pick<Progetto, "id" | "nome">[]): Record<string, { aperte: number; fatte: number }>; // {} se !c?.valido
export function rigaMilestone(id: string, titolo: string, criterio: string, palazzo?: string): string; // "- [ ] M{n} {titolo} — criterio: {criterio}[ — palazzo: {palazzo}]", senza a capo
export function prossimoIdMilestone(c: ContestoLetto | null): string;                // "M" + (max numero + 1), "M1" se vuoto
```

### 2.4 Prompt copiabile (P3, deterministico)
```ts
export const BUDGET_PROMPT_CONTESTO = { caratteri: 8_000, cartelle: 30, gruppi: 12, esempiPerGruppo: 3, file: 15, palazzi: 30, errori: 20 } as const;
export interface InfoContesto {
  nome: string; tipo: TipoCitta; nomeFile: string;
  cartelle: { p: string; file: number }[];             // relative, ordinate per file decrescenti e poi per p
  gruppi: { nome: string; file: number; esempi: string[] }[];
  filePrincipali: string[];                            // per grado, relativi
  palazzi: { id: string; nome: string }[];
}
export function promptContesto(info: InfoContesto, errori?: ErroreContesto[]): string;
```
- **Filtri dentro `promptContesto`:**
  - si scartano i percorsi con `escluso(p)`, quelli assoluti, quelli con `..` e ogni stringa per cui `contieneSegreto` è vero;
  - non ci sono mai contenuti di file, solo nomi, struttura e titoli (D13);
  - si tagliano gli elenchi secondo il budget. Se il testo supera `caratteri`, si tolgono in quest'ordine esempi, file principali, cartelle e gruppi.
- **Testo esatto** (le parti tra `{}` si sostituiscono; i blocchi vuoti si omettono):
```
Aiutami a scrivere il file {nomeFile} per "{nome}" ({tipo}). Rispondi SOLO con il contenuto del file, senza spiegazioni.
L'app AIdeaCity lo legge in modo automatico: rispetta il formato alla lettera.

FORMATO
---
aideacity: 1
tipo: {tipo}
nome: {nome}
---
## Obiettivo
(2-4 frasi: a cosa serve e per chi)
## MVP
- (le 3-7 cose minime perché sia utilizzabile)
## Milestone
- [ ] M1 Titolo breve — criterio: come verifico che è fatta — palazzo: <id dall'elenco sotto>
(da 3 a 12 milestone in ordine di esecuzione, piccole e verificabili, focalizzate sull'MVP; "[x]" solo se già completata; "— palazzo: …" facoltativo)
## Prossimo passo
(una sola azione concreta da fare adesso)
## Fuori MVP
- (idee rimandate; sezione facoltativa)

REGOLE: titoli delle sezioni identici; una milestone per riga; id M1, M2, … senza ripetizioni; usa "—" prima di "criterio:" e "palazzo:".

COSA C'È NELLA CARTELLA (ricavato in locale, senza leggere i contenuti)
Cartelle: {p (n file); …}
Gruppi: {nome: n file, es. a, b, c; …}
File principali: {…}
Palazzi della città (id — nome): {…}

{se errori} IL FILE ATTUALE HA QUESTI ERRORI, correggili mantenendo il resto:
{riga N: messaggio; …}
```
- Il prompt per i file singoli usa la stessa forma; `Cartelle` contiene solo il nome del file.
- L'app non scrive mai il file. La UI mostra dove salvarlo: `{nomeFile}` nella cartella base.

## 3. Grafo dei documenti (P2b, fallback deterministico)

### 3.1 Dove scrivere
- **Cartella base:** `base = reale` per una cartella, `path.dirname(reale)` per un file.
- **Grafo dell'app**, l'unico che si mostra e si serve:
  - cartella: `<base>/graphify-out/aideacity/graph.json`;
  - file singolo: `<base>/graphify-out/aideacity/file-<slug(baseSenzaEstensione)>-<hash36(nomeFile)>/graph.json`.
- **Grafo di Graphify:** `<base>/graphify-out/graph.json` resta suo. L'app non lo serve, non lo modifica e lo legge solo con `leggiGrafo`.
- **Scrittura:**
  - `fs.mkdir(dir, { recursive: true })`, poi `dentroRadice(base, rel)` sulla cartella creata; se esce dalla base, l'errore è `percorso-vietato`;
  - il file si scrive in `graph.json.tmp` e poi si rinomina;
  - tutti i `source_file` sono **relativi**, con `/`, e non compaiono mai percorsi assoluti (C3.2).
- **Formato:** node-link, `{ directed: true, multigraph: false, graph: {}, nodes, links }`. P0b ha verificato che `export html` lo accetta.

### 3.2 `src/lib/server/documenti.ts`
```ts
export const ESTENSIONI_DOCUMENTO = ["md", "markdown"] as const;    // D2: solo .md per i file singoli
export const MAX_DOCUMENTI = 2_000, MAX_BYTES_DOCUMENTO = 512 * 1024, SOGLIA_NOTE_PALAZZI = 20, MAX_PALAZZI_DOCUMENTI = 40;
export interface Nota { rel: string; titolo: string; tag: string[]; sezioni: { titolo: string; riga: number; sotto: number }[]; link: { verso: string; riga: number }[] }
export interface GrafoDocumenti { note: Nota[]; nodes: NodoNL[]; links: LinkNL[]; nonRisolti: number; troncato: boolean }
export function fileDocumento(rel: string): boolean;
export async function leggiDocumenti(base: string, opz: { soloFile?: string; signal?: AbortSignal }): Promise<GrafoDocumenti>;
```
- **Visita:**
  - stessi limiti del preflight, senza seguire i symlink;
  - si salta `escluso(rel)`, compresi gli elementi nuovi di `ESCLUSIONI.cartelle`: `.obsidian` e `.trash` (C2.3, si aggiungono in `progetto.ts`);
  - si saltano `CONTESTO.md` e `*.contesto.md`;
  - si saltano i file oltre `MAX_BYTES_DOCUMENTO` e quelli con byte NUL;
  - l'ordine è lessicale;
  - oltre `MAX_DOCUMENTI` si accende `troncato`.
- **Per ogni nota:**
  - `titolo`: `title` del frontmatter, poi il primo `# `, poi il basename senza estensione;
  - `tag`: `tags` del frontmatter, nella forma `[a, b]` oppure come elenco `- a`, in minuscolo;
  - `sezioni`: le righe `## `, con `sotto` = numero di `###` nella sezione;
  - `link`:
    - `[[t]]`, `[[t|alias]]`, `[[t#h]]` si risolvono sul basename senza estensione, senza maiuscole; se più note hanno lo stesso nome vince il percorso più corto, poi l'ordine lessicale;
    - `[x](rel.md)` vale solo se relativo, non `http(s):`, non assoluto; si risolve con `path.posix` e non deve uscire dalla base;
    - i link non risolti si contano in `nonRisolti`.
- **Nodi:**
  - nota: `{ id: "doc:"+rel, label: titolo, file_type: "document", source_file: rel, community }`;
  - tag: `{ id: "tag:"+tag, label: "#"+tag, file_type: "concept", source_file: "", community: comunità del primo uso }`;
  - file singolo: in più `{ id: "sez:"+rel+"#"+slug(titolo)+(dup? "-"+k : ""), label: titolo, file_type: "document", source_file: rel, source_location: "L"+riga }`.
- **Link:**
  - `{ source, target, relation: "links_to" | "tagged" | "contains", confidence: "EXTRACTED", source_file: rel, source_location: "L"+riga }`;
  - si deduplicano su `(source, target, relation, riga)`.
- **Community deterministica:** la cartella di primo livello (i file nella radice valgono `"(radice)"`); gli interi si assegnano in ordine lessicale dei nomi. Così restano stabili tra un aggiornamento e l'altro, cosa che le componenti connesse non garantiscono.
- **Cartelle miste** (città progetto con documenti):
  - si prendono i nodi `code` di `leggiGrafo`, più i nodi documento;
  - le community dei documenti si spostano di `maxCommunityCodice + 1`;
  - gli id non collidono, grazie ai prefissi `doc:`/`tag:`/`sez:`;
  - il motore è `"misto"`;
  - i palazzi vengono **solo** dal codice; i documenti si vedono nel grafo.
- **Città documenti o attività con codice nella cartella:** il codice si ignora e compare l'avviso "File di codice ignorati: questa è una città di documenti." Graphify non si esegue.

### 3.3 Palazzi dai documenti (D3)
```ts
export function livelloDaConteggio(n: number): Progetto["livello"]; // 0→0, 1→1, 2-3→2, 4-7→3, 8-15→4, ≥16→5 (in src/lib/rianalisi.ts? NO: in progetto.ts, isomorfo, P2a)
export function propostaDocumenti(g: GrafoDocumenti, ctx: { tipo: "documenti" | "attivita"; nome: string; origine: OrigineCartella; nomeCitta: string; adesso: string; soloFile?: string }): Proposta;
```
- **File singolo:**
  - un palazzo per ogni `##`, con `id = idFeature(titolo, [rel+"#"+slug(titolo)])` e `fonti: [rel]`;
  - senza `##`, un solo palazzo con il titolo del file;
  - livello = `livelloDaConteggio(1 + sotto + linkDellaSezione)`.
- **Fino a `SOGLIA_NOTE_PALAZZI` note:**
  - ogni nota è un palazzo, con `id = idFeature(titolo, [rel])` e `fonti: [rel]`;
  - livello = `livelloDaConteggio(1 + gradoDistinto)`;
  - il quartiere è la community, con `id = slug(cartella)` oppure `"centro"`, e `nome` = cartella oppure "Centro".
- **Oltre la soglia:**
  - ogni community è un palazzo, con `id = idFeature(nomeCartella, noteOrdinate)`, `fonti` = note e livello = `livelloDaConteggio(note)`;
  - un solo quartiere, `"centro"`;
  - oltre `MAX_PALAZZI_DOCUMENTI` si tengono le community più grandi (parità: nome), e le altre si uniscono in `{ nome: "Altre note" }`.
- **Id stabili:** se cambia il titolo cambia l'id, ma l'abbinamento Jaccard sulle `fonti` (`rianalisi.ts`) ritrova il palazzo.
- **Collegamenti:** `pesiTraGruppi(relazioniDoc, { [id]: fonti })`, con `relazioniDoc` di tipo `RelazioneFile` e `peso` = link distinti tra file, poi le stesse regole del punto 8 di `postAnalisi` (fino a `MAX_COLLEGAMENTI_PER_EDIFICIO`). Si estrae un helper `collegamentiDaPesi` da `prompt-progetto.ts` e lo usano tutti e due (P2b, refactor senza cambiare il comportamento).
- **Ogni palazzo:**
  - `tipo`: `"progetto"` per i documenti, `"attivita"` per le attività;
  - `tappe: []`, `prossimo: ""`;
  - `analisi: { genere: "feature", mvp: true, deploy: "non-determinabile", evidenze: [], lacune: [], base: {nome, breve, livello, prossimo: ""}, aggiornata, etichette: titoli delle sezioni (≤20) }`;
  - `breve`: `"{k} note · {cartella}"` oppure `"{s} sottosezioni"`.
- **Attività (D7):**
  - stesse unità (sezione, nota o community);
  - `monumento = voce di monumentoPer([titolo, ...tag, nomeCitta])`;
  - nessun quartiere oltre `"centro"`.

## 4. Analisi deterministica di progetto (D10) — `src/lib/server/analisi-locale.ts` (P2b)
```ts
export const ETICHETTE_QUARTIERE = { interfaccia: "Interfaccia", server: "Server e API", logica: "Logica", altro: "Altro" } as const;
export function analisiDeterministica(prep: ProgettoPreparato): UscitaAnalisi; // poi postAnalisi(out, ctx) invariato (F2)
```
1. **File candidati:** `prep.file`, già filtrati come codice (F1). I file con `ruolo` `test` o `config` non diventano fonti delle feature.
2. **Gruppi:** per `c` (community). I file con `c === null` si raggruppano per cartella di secondo livello.
3. **Ordine:** somma del `grado` decrescente, poi id. I primi `MAX_FEATURE_MVP` hanno `mvp: true`, i successivi `MAX_FEATURE_EXTRA` hanno `mvp: false`.
4. **Gruppi oltre il limite:** si uniscono al gruppo tenuto con il peso massimo in `pesiTraGruppi` (parità: id minore). Se il peso è 0, vanno al gruppo tenuto con il prefisso di cartella comune più lungo. Se non c'è nessun prefisso comune, si sostituisce l'ultimo extra con `"Altri file"`.
5. **Nome:** `nomeLeggibile(etichettaCommunity)`. Si toglie l'estensione, si dividono camelCase, `-` e `_`, e si mette la maiuscola iniziale. Per i duplicati si aggiunge " 2", " 3" e così via.
6. **Altri campi:**
   - `genere`: `"pagina"` se una fonte ha ruolo `pagina`; `postAnalisi` lo valida;
   - `quartiere`: ruolo di maggioranza: `pagina`/`componente` → interfaccia; `route` o fonti sotto `server/` → server; `lib`/`altro` → logica;
   - `breve`: `"{n} file · {prime 2 cartelle}"`;
   - `livello`: `livelloDaConteggio(fonti.length)`;
   - `tappe: []`, `lacune: []`, `prossimo: ""`;
   - `evidenze`: gli id delle evidenze con `file ∈ fonti`;
   - `citta: { nome: prep.nome, breve: "" }`.
7. **Proposta:** `Proposta.analisi = "locale"`. `etichette` = i primi 20 `simboli` delle fonti, presi da `prep.file`.

**Disattivazione di Claude (D10):**
- **`src/lib/ai.ts`:** `export const AI_ABILITATA = false as const;` e `aiDisponibile = () => AI_ABILITATA && !!(…)`. Il flag è una costante: non si legge da env.
- **`/api/progetto/analizza`:** diventa deterministica, con lo stesso `RichiestaAnalisi` più `tipo`. Rilegge il grafo, confronta l'impronta, poi esegue `analisiDeterministica` e `postAnalisi`. Si **rimuovono** gli import di `@anthropic-ai/sdk` e `@/lib/ai`. La UI non la chiama, perché usa `aggiorna`; resta per compatibilità.
- **`/api/progetto/idee`** e **`/api/riassunto`:** rispondono `410 { errore: "Disattivato in questa versione: l'app non usa Claude.", codice: "ai-disattivata" }`, senza importare l'SDK.
- **`/api/costruisci`:** si elimina la cartella.
- **`/api/stato`:** invariata. Riporta `ai: false`, e la UI non legge più quel valore.
- **Codice di Claude:** `prompt-progetto.ts` (`SYSTEM_*`, `messaggio*`, `postIdee`) resta nel codice senza essere eseguito. Si continuano a usare `postAnalisi` e `collegamentiDaPesi`.

## 5. Server e route (P2b; tutte `runtime = "nodejs"`, `dynamic = "force-dynamic"`, `richiediLocale`, zod, `rispostaErrore`)

### 5.1 Graphify (`graphify.ts`)
- **`envFiglio`:** resta l'allowlist. In più si scartano le chiavi che corrispondono a
  `/^(ANTHROPIC|OPENAI|AZURE_OPENAI|GEMINI|GOOGLE_(API|GENAI|APPLICATION)|MISTRAL|COHERE|GROQ|OLLAMA|HF|HUGGINGFACE|TOGETHER|DEEPSEEK|XAI|PERPLEXITY|OPENROUTER|VOYAGE|AWS|LLM)_/i`
  e quelle che contengono `/(API_KEY|AUTH_TOKEN|TOKEN|SECRET|PASSWORD|CREDENTIAL)/i` in qualunque punto del nome (C10.1).
- **Firme:**
```ts
export const TIMEOUT_EXPORT_MS = 120_000;
export type ComandoGraphify =
  | { tipo: "extract"; radice: string }        // ["extract", radice, "--code-only"], cwd os.tmpdir() (come oggi)
  | { tipo: "update"; radice: string }         // ["update", radice, "--force"], cwd radice
  | { tipo: "export-html"; grafo: string }     // ["export", "html", "--graph", grafo], cwd = fs.mkdtemp(os.tmpdir()/aideacity-export-), poi rimossa
  | { tipo: "export-obsidian"; grafo: string; dir: string }; // ["export", "obsidian", "--graph", grafo, "--dir", dir], cwd temporanea come sopra
export function eseguiGraphify(cmd: ComandoGraphify, opz: { signal?: AbortSignal; chiaveLock: string }): Promise<EsitoGraphify>;
export function conLock<T>(chiave: string, f: (signal: AbortSignal) => Promise<T>): Promise<T>; // stessa Map inCorso; 409 occupato
```
- **`update`:** si usa se esiste `<radice>/graphify-out/graph.json`, altrimenti `extract`.
  - `--force` serve perché senza di esso il grafo non si riduce quando l'utente cancella dei file: i palazzi spariti non comparirebbero.
  - La cwd è `radice` perché è la combinazione verificata in P0b (`update .` con cwd = radice). `PYTHONSAFEPATH=1` resta.
- **Export:** sempre con la cwd temporanea vuota, per non leggere il sidecar `.graphify_analysis.json` della cartella (P0b §5). Niente `--node-limit`.
- **Errori:** si leggono **stdout e stderr** (P0b §6), si tiene la coda redatta e l'esito si decide solo da `code !== 0`.
- **Esecuzione:** si mantengono senza modifiche spawn senza shell, `taskkill /T /F` e il timeout.

### 5.2 Validazione (`percorso.ts`)
```ts
export interface OrigineValida extends PercorsoValido {
  origine: "cartella" | "file"; base: string; fileDocumento: number; tipoProposto: TipoCitta; contesto: { file: string; presente: boolean };
}
export async function validaOrigine(input: string, opz: { tipo?: TipoCitta; signal?: AbortSignal }): Promise<OrigineValida>;
```
- **Controlli in comune:** si mantengono NUL, la forma del percorso e il realpath. Su `base` si applicano gli stessi divieti di oggi: radice del volume, home, cartella delle home, prefissi di sistema. Un file nella home produce `percorso-vietato` con il messaggio "Sposta il file in una sottocartella: l'app scrive graphify-out/ accanto al file."
- **File:**
  - deve essere un file regolare con estensione in `ESTENSIONI_DOCUMENTO`, altrimenti `tipo-non-supportato` (415);
  - non deve superare `MAX_BYTES_DOCUMENTO`;
  - non deve corrispondere a `escluso(basename)`;
  - `tipo` deve essere `documenti` o `attivita`; `progetto` produce `tipo-non-supportato`.
- **Cartella:**
  - il preflight conta `fileCodice` e `fileDocumento`;
  - `progetto` richiede `fileCodice > 0` (`senza-codice`) e il controllo `esclusioni-mancanti`;
  - `documenti` e `attivita` richiedono `fileDocumento > 0` (`senza-documenti`, 422);
  - senza `tipo`, se entrambi i conteggi sono 0, l'errore è `senza-contenuto` (422).
- **`tipoProposto`:**
  - `attivita` se `monumentoPer([nome]).modello !== "obelisco"`;
  - altrimenti `progetto` se `fileCodice ≥ 1` e `fileCodice ≥ fileDocumento`;
  - altrimenti `documenti`.
- **`validaPercorso`** resta, implementata sopra `validaOrigine`.
- **`CodiceErrore`** (`progetto.ts`) aggiunge `"tipo-non-supportato" | "senza-documenti" | "senza-contenuto" | "ai-disattivata" | "grafo-assente" | "vista-scaduta"`. Gli status in `STATUS_ERRORE` sono rispettivamente 415, 422, 422, 410, 404 e 404.

### 5.3 Costruzione del grafo della città (`src/lib/server/grafo-citta.ts`, nuovo)
```ts
export interface EsitoCostruzione { grafo: StatoGrafo; avvisi: string[]; durataMs: number }
export async function costruisciGrafoCitta(o: OrigineValida, tipo: TipoCitta, opz: { signal?: AbortSignal }): Promise<EsitoCostruzione>;
export async function leggiContestoOrigine(o: Pick<OrigineValida, "base" | "origine" | "nome">): Promise<ContestoCitta>; // leggiDentroRadice(base, nomeFile, MAX_BYTES_CONTESTO + 1); assente → dati: contestoAssente(file), impronta null
export function infoContesto(x: { tipo: TipoCitta; nome: string; prep?: ProgettoPreparato; doc?: GrafoDocumenti; palazzi: { id: string; nome: string }[]; nomeFile: string }): InfoContesto;
export async function analizzaCitta(o: OrigineValida, tipo: TipoCitta, opz: { signal?: AbortSignal }): Promise<Proposta>; // proposta + contesto + prompt
```
`costruisciGrafoCitta`, dentro `conLock(chiavePercorso(base))`:
1. **Progetto:** si esegue Graphify (`update` o `extract`), poi `leggiGrafo`; se `fileDocumento > 0`, si aggiunge `leggiDocumenti`.
2. **Documenti e attività:** solo `leggiDocumenti`.
3. **Scrittura:** il grafo filtrato va in `graphify-out/aideacity/…` (§3.1).
4. **Vista:** se Graphify è disponibile si esegue `export-html` sul grafo scritto e si imposta `html`. Senza Graphify compare l'avviso "Per vedere il grafo installa Graphify", ma la città funziona lo stesso.

### 5.4 Route

| Route | Request (zod) | 200 | Errori |
|---|---|---|---|
| `POST /api/progetto/verifica` (estesa) | `{ percorso, tipo?: TipoCitta }` | `{ percorso, nome, origine, fileCodice, fileDocumento, tipoProposto, gitignore, graphifyOut, contesto: { file, presente }, avvisi }` | 403, 400, 404, 415, 422, 503 graphify-assente (solo per `progetto`) |
| `POST /api/progetto/grafo` (estesa, `maxDuration 300`) | `{ percorso, tipo }` | `EsitoCostruzione` | come sopra, più 409, 504, 500, 502, 413 |
| `POST /api/progetto/aggiorna` (**nuova**, `maxDuration 300`) | `{ percorso, tipo, improntaGrafo?: string }` | `{ proposta: Proposta /* con tipo, contesto, prompt, origine.grafo, origine.firma */; invariato: boolean /* improntaGrafo uguale */; avvisi: string[]; durataMs }` | come `grafo` |
| `POST /api/progetto/contesto` (**nuova**, sola lettura, veloce) | `{ percorso, tipo }` | `{ contesto: ContestoCitta; prompt: string; firma: string }` | 403, 400, 404 |
| `POST /api/progetto/grafo/html` (**nuova**) | `{ percorso, tipo }` | `{ url: "/api/progetto/grafo/html/<token>"; aggiornato: string; byte: number }` | 404 `grafo-assente`, 413 oltre `MAX_BYTES_HTML = 32 MB` |
| `GET /api/progetto/grafo/html/[token]` (**nuova**; in Next 15 `params: Promise<{ token }>`) | — | il file `graph.html` (vedi sotto) | 404 `vista-scaduta`, 403 |
| `POST /api/progetto/grafo/obsidian` (**facoltativa**) | `{ percorso, tipo }` | `{ cartella: string /* relativa alla base */ }` | come `grafo` |
| `POST /api/progetto/analizza` | `RichiestaAnalisi & { tipo }` | `Proposta` (deterministica) | 409 grafo-cambiato |
| `POST /api/progetto/idee`, `POST /api/riassunto` | — | — | 410 `ai-disattivata` |

- **`aggiorna`:** `validaOrigine` → `costruisciGrafoCitta` → `analizzaCitta` (rilettura di `CONTESTO.md` compresa). Le differenze le calcola il client con `confrontaRianalisi`, come oggi.
- **Servizio di `graph.html`** (`src/lib/server/vista-grafo.ts`, nuovo):
  - **Token:** `token = randomBytes(16).toString("hex")`, in una `Map` su `globalThis` con `{ file realpath, scade: now + 10 min }`. Al massimo 32 token: se si supera il limite, si elimina il più vecchio. Il token è riusabile fino alla scadenza.
  - **POST:** verifica che `graph.html` esista **solo** in `dentroRadice(base, dirname(origine.grafo.file) + "/graph.html")`, cioè sotto `graphify-out/aideacity/`.
  - **GET:**
    - prerequisiti: `cartelleLocaliAbilitate(req, "GET")`; se presenti, `Sec-Fetch-Site === "same-origin"` e `Sec-Fetch-Dest ∈ {"iframe", "document"}`;
    - rilegge il file con lstat e realpath e controlla che sia ancora sotto la base;
    - risponde con questi header:
```
Content-Type: text/html; charset=utf-8
Content-Security-Policy: default-src 'none'; script-src 'sha256-…' https://unpkg.com/vis-network@9.1.6/; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'
X-Content-Type-Options: nosniff
Cache-Control: no-store
Referrer-Policy: no-referrer
Cross-Origin-Resource-Policy: same-origin
```
  - **Hash degli script:** `'sha256-…'` sono gli hash base64 di ogni `<script>` inline senza `src`, calcolati a ogni richiesta con `/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi`.
  - **Gestori di evento inline:** se il file contiene attributi `on[a-z]+=`, la vista non funzionerebbe con i soli hash. Il ripiego è `script-src 'unsafe-inline' https://unpkg.com/vis-network@9.1.6/`, sempre con l'iframe sandbox senza `allow-same-origin` (§9). P2 deve verificarlo sul `graph.html` già presente in `graphify-out/` del repository, in sola lettura con Grep.

### 5.5 Firma veloce (`src/lib/server/percorso.ts`)
```ts
export async function firmaOrigine(o: OrigineValida, tipo: TipoCitta): Promise<string>;
```
- **File:** `sha256("file|size|mtimeMs" del file e del file di contesto).slice(0,16)`.
- **Cartella:** visita con i limiti del preflight dei file rilevanti per il tipo (codice e/o documenti, più il contesto), con `sha256` delle righe ordinate `rel|size|mtimeMs`.

Restituita da `contesto` e `aggiorna`, la firma serve all'aggiornamento all'apertura (D5).

## 6. Monumenti (D7)

### 6.1 `src/lib/monumenti.ts` (P3, isomorfo)
```ts
export type ModelloMonumento = "stadio" | "campo-tennis" | "campo-basket" | "campo-volley" | "piscina" | "bici" | "pista-atletica"
  | "montagna-bandiera" | "onda-tavola" | "strumento" | "libro" | "pentola" | "manubrio" | "obelisco";
export const MODELLI_NOTI: ReadonlySet<ModelloMonumento>;
export interface VoceMonumento { id: string; paroleChiave: readonly string[]; modello: ModelloMonumento; etichetta: string }
export const TABELLA_MONUMENTI: readonly VoceMonumento[];
export const VOCE_RIPIEGO: VoceMonumento; // { id: "generico", paroleChiave: [], modello: "obelisco", etichetta: "Obelisco" }
export function normalizzaTesto(s: string): string; // NFD, toglie \p{M}, minuscolo, [^a-z0-9]+ → " ", trim
export function monumentoPer(testi: readonly string[]): VoceMonumento;
export function monumentoDi(p: Pick<Progetto, "nome" | "breve" | "analisi">, c: Pick<Citta, "nome" | "ambito">): MonumentoProgetto; // testi: [p.nome, ...(p.analisi?.etichette ?? []), c.nome, c.ambito]
export const SCALA_MIN = 1, SCALA_MAX = 1.8, PASSO_SCALA = 0.1;
export function scalaMonumento(fatte: number, voci: number, contestoValido: boolean): number; // k = contestoValido ? fatte : min(voci, 8); min(SCALA_MAX, SCALA_MIN + PASSO_SCALA * k)
```
- **Ricerca:** `monumentoPer` scorre i `testi` nell'ordine dato. Per ogni testo cerca la **prima voce della tabella**, in ordine, che ha una parola chiave uguale a una parola intera del testo normalizzato. Una parola chiave di più parole deve comparire come sequenza consecutiva. Restituisce la prima voce trovata; altrimenti `VOCE_RIPIEGO`.
- **Tabella:** è quella di D7, nello stesso ordine e con gli stessi id. Ogni voce ha `id` = `modello` e `etichetta` in italiano ("Stadio", "Campo da tennis", …).
- **Varianti:** si aggiungono solo varianti esplicite, senza stemming: `bicicletta`, `ciclismo`; `libro`, `libri`, `leggere`; `ricetta`, `ricette`; `allenamento pesi`.
- **Estensione:**
  1. aggiungere una voce in `TABELLA_MONUMENTI`, prima delle voci più generiche;
  2. se il modello è nuovo, estendere `ModelloMonumento`. TypeScript obbliga allora ad aggiungere il costruttore in `MODELLI_MONUMENTO` (§6.2).

### 6.2 `src/components/monumenti-scene.ts` (P5, three)
```ts
export type CostruttoreMonumento = (kit: Kit, opz: { colore: string; mobile: boolean }) => THREE.Group; // Kit: lo stesso tipo usato da creaCollegamenti
export const MODELLI_MONUMENTO: Record<ModelloMonumento, CostruttoreMonumento>; // il Record rende la tabella esaustiva
export interface MonumentoScena { gruppo: THREE.Group; altezza: number; dispose(): void }
export function creaMonumento(kit: Kit, m: MonumentoProgetto, opz: { scala: number; colore: string; mobile: boolean }): MonumentoScena;
```
- **Geometria:** solo `Box`, `Cylinder`, `Sphere`, `Torus` e `Plane`. Ingombro massimo di 6×6 a scala 1, centrato nell'origine e appoggiato a y = 0.
- **Budget:**
  - al massimo 12 mesh per monumento;
  - segmenti `mobile ? 8 : 16`;
  - `castShadow` solo sulla mesh principale, e solo su desktop;
  - colori da `COLORI_PAESAGGIO` e `STILI`, più quello dell'edificio.
- **Pulizia:** `dispose` è idempotente e libera solo le geometrie proprie. Le mesh entrano in `selezionabili` con `userData.id` come gli edifici, quindi il clic funziona.

## 7. Layout a isolati, scena e punteggio (D8, D9) — P5 (P4 per `score.ts`)

### 7.1 `city-layout.ts`
```ts
export const LATO_LOTTO = 7, LATO_LOTTO_MONUMENTO = 8, STRADA_ISOLATI = 3, MARGINE_CITTA = 6;
export interface IsolatoLayout { q: Quartiere; ps: Progetto[]; cx: number; cz: number; w: number; d: number; colonne: number; righe: number }
export interface StradaLayout { ax: number; az: number; bx: number; bz: number; larghezza: number }
export interface LayoutCitta { quartieri: IsolatoLayout[]; strade: StradaLayout[]; estensione: number; pos: Record<string, PosEdificio> }
export function layoutCitta(c: Pick<Citta, "quartieri" | "progetti"> & Partial<Pick<Citta, "tipo">>): LayoutCitta;
export function pianiDi(p: Progetto): number;          // progetto: p.livello (0–5); attivita: 0 (monumento)
export function altezzaSemplice(p: Progetto): number;  // monumento: 2.5 * scala base 1; altrimenti pianiDi(p) === 0 ? 0 : 0.68 + FH * pianiDi(p)
```
- **Edifici:** si escludono quelli con `nascosto`.
- **Isolati:**
  - per `tipo === "attivita"`, un solo isolato con `quartieri[0]`, che contiene tutti gli edifici, con lato `LATO_LOTTO_MONUMENTO`;
  - altrimenti un isolato per ogni quartiere non vuoto, nell'ordine di `c.quartieri`.
- **Celle dell'isolato:** `colonne = ceil(sqrt(n))`, `righe = ceil(n / colonne)`, `w = colonne·lato`, `d = righe·lato`. Gli edifici vanno nell'ordine dell'array, per righe. `rotY = 0`; `wBase = 5` se c'è un solo edificio in tutta la città, altrimenti `4`.
- **Isolati nella città:** griglia di isolati con `K = ceil(sqrt(numeroIsolati))` colonne, per righe. La larghezza di una colonna è il massimo dei `w`, l'altezza di una riga il massimo dei `d`; tra gli isolati c'è uno spazio di `STRADA_ISOLATI`. Il tutto è centrato in (0, 0).
- **Strade:** `strade` sono i segmenti al centro degli spazi tra isolati, con `larghezza: STRADA_ISOLATI - 0.6`.
- **Estensione:** `max(10, mezza diagonale del rettangolo che contiene tutto) + MARGINE_CITTA`.
- **Rimozioni:** `raggioQ`, `rPiazza`, `rAnello`, `RQ` e il campo `r`.
- **Insegna:** `insegnaQ(q) = { x: q.cx, z: q.cz + q.d / 2 + 1.9, w: 10.5, d: 3.2 }`.
- **`collegamentiCitta`:** stesso algoritmo e stessa firma. Gli ostacoli restano i lotti degli altri edifici e le insegne.
- **`zoneCitta`:** per ogni isolato
  - un rettangolo `{ x: cx+dx, z: cz+dz, w: w + 2·MARGINE_ZONA, d: d + 2·MARGINE_ZONA }`;
  - il rettangolo dell'insegna;
  - un segmento `strada: true` per ogni `strade`;
  - i collegamenti come oggi.
- **`layoutMondo`:** firma e algoritmo invariati; usa la nuova `estensione` (C8.4).

### 7.2 `city-scene.ts`
- **Si tolgono:**
  - la nebbia (r.41);
  - piazza e anello (r.296-299), sostituiti da un `PlaneGeometry(w, d)` per isolato con il colore `sq.piazza` del quartiere e dalle strisce delle `strade` in `#8a8f95`.
- **Il prato circolare di fondo** (r.145) resta: è il terreno, non un quartiere.
- **Edificio:**
  - piani = `pianiDi(p)`;
  - impalcature solo se `aperte > 0`, con `const mp = milestonePerPalazzo(citta.contesto?.dati ?? null, citta.progetti)`. L'altezza dell'impalcatura è `min(3, aperte)` piani;
  - l'etichetta (r.310-313) diventa `${LIVELLI[p.livello].nome} · ${mp[p.id]?.fatte ?? 0}/${(mp[p.id]?.fatte ?? 0) + (mp[p.id]?.aperte ?? 0)} milestone`.
- **Città attività:** `creaMonumento(kit, p.monumento ?? monumentoDi(p, citta), { scala: scalaMonumento(mp[p.id]?.fatte ?? 0, p.fonti.length, !!citta.contesto?.dati?.valido), … })`, al posto di `edificio()`.
- **Si mantengono:** firma di `creaScena`, `distruggi`, `prefers-reduced-motion` e il budget mobile.

### 7.3 `world-scene.ts`
- Si tolgono la nebbia (r.73) e l'anello colorato della città (r.188). Il disco del terreno (r.187) resta.
- r.193-194 diventano un piano `w×d` per isolato (`sq.piazza`) e le strisce delle `strade`.
- r.214 `altezzaSemplice` resta, con la nuova formula. Per le attività si disegna un parallelepipedo semplificato di altezza 2.5.
- Si esclude `nascosto`.

### 7.4 `src/lib/score.ts` (P4)
```ts
export const PESO_MILESTONE = 30, PESO_LIVELLO = 10, PESO_COLLEGAMENTO = 3;
export interface Punteggio { totale: number; milestoneFatte: number; milestoneTotali: number; contestoValido: boolean; livelli: number; collegamenti: number; monumenti: number; lacuneAperte: number }
export function punteggio(c: Citta): Punteggio;
```
- **Edifici:** solo quelli visibili (senza `nascosto`).
- **Conteggi:**
  - `livelli` = Σ `livello`;
  - `collegamenti` = coppie non ordinate **distinte** tra edifici visibili (corregge F9);
  - `monumenti` = numero di edifici con `monumento`;
  - `milestoneFatte` e `milestoneTotali` si leggono da `c.contesto?.dati`.
- **Formula:** `totale = (contestoValido ? milestoneFatte·30 : 0) + livelli·10 + collegamenti·3`. Le tappe non entrano nel punteggio (C9.1).

## 8. UI (P4)

### 8.1 Flussi
- **`page.tsx`:**
  - `mondoIniziale()` restituisce `{ versione: 2, citta: [] }` (D12). Le città salvate si caricano con `normalizzaMondo`;
  - si toglie `ai={s.ai}` (r.76);
  - `onCollega` diventa `onNuovaCitta`;
  - il componente gestisce lo stato della modale `NuovaCitta`, in uno di tre modi: `{ modo: "nuova" } | { modo: "collega"; cittaId } | { modo: "rianalizza"; cittaIds: string[] }`.
- **"Nuova città"** (`CollegaProgetto.tsx`, componente rinominato `NuovaCitta`, file invariato):
  1. **Tipo:** tre schede (Progetto di codice / Documenti o wiki / Attività).
  2. **Percorso:** di una cartella o di un file `.md`. Si chiama "Verifica" (`verifica`) e si mostrano conteggi, `tipoProposto` ("Sembra una città di documenti: usare questo tipo?") e la presenza del contesto.
  3. **Costruzione:** "Costruisco il grafo…" (`aggiorna`), con un solo `AbortController` e "Annulla".
  4. **Revisione:** `PropostaView`. Si applica con `applicaProposta`.

  Non esiste più una creazione vuota (C1.1). Gli errori usano il messaggio del server (C1.2). `motivoBlocco` si limita a `!cartelleLocali` e `!graphify.disponibile`, e quest'ultimo solo per il tipo `progetto` (C1.4).
- **`MondoView`:**
  - un solo pulsante "Nuova città" al posto di r.166, r.167 e r.199;
  - stato vuoto: "Crea la prima città da una cartella o da un file";
  - "Rianalizza tutte con il nuovo modello" compare se esiste una città con `origine` e senza `modello: 2`. Elabora le città **una alla volta**, ognuna con il suo `PropostaView` (tutte le differenze, non applicate in automatico), e salta quelle senza origine dichiarandone il numero;
  - si mantengono Unisci, Elimina, Esporta e Ripristina.
- **`CittaView`**, nell'intestazione:
  - **tipo della città;**
  - **"Aggiorna dalla cartella":**
    1. chiama `aggiorna` (con `improntaGrafo: origine.grafo?.impronta`);
    2. calcola `confrontaRianalisi`;
    3. applica **subito** `aggiornaOrigine` (origine, grafo, firma, contesto, tipo) e `applicaRianalisi` con le sole differenze di tipo `aggiornato`;
    4. se restano differenze `nuovo` o `sparito`, apre `PropostaView` con solo quelle (C4.3).
  - **Aggiornamento all'apertura:** se `origine` e `cartelleLocali`, `contesto` gira una volta per ogni montaggio. Il contesto si applica sempre. Se `firma !== origine.firma`, parte in automatico lo stesso flusso di "Aggiorna", segnalato da "Aggiornamento dalla cartella…" (D5).
  - **"Vedi grafo"** (`VistaGrafo.tsx`, nuovo):
    - `POST grafo/html`, poi `<iframe src={url} sandbox="allow-scripts" referrerPolicy="no-referrer" title="Grafo">`, **senza** `allow-same-origin`, in una `Modale` grande;
    - sotto l'iframe, la nota fissa "Il grafo usa vis-network da unpkg.com: senza connessione non si disegna.";
    - se `navigator.onLine === false`, il messaggio sostituisce l'iframe;
    - con `grafo-assente`: "Il grafo non c'è ancora" e il pulsante "Aggiorna dalla cartella";
    - se `origine.grafo.aggiornato` è più vecchio di `origine.analizzato`, o se la firma è cambiata: "Grafo da aggiornare" (C3.3);
    - "Esporta per Obsidian" è un'azione secondaria e mostra la cartella relativa (C3.4).
  - **"Rianalizza con il nuovo modello":** se non c'è `modello: 2`, lo stesso `aggiorna` mostra **tutte** le differenze in `PropostaView`; applicandole si imposta `modello: 2`.
  - **Città senza origine:** banner "Collega una cartella o un file" (`modo: "collega"`, destinazione = questa città). Palazzi in sola lettura. "Aggiungi un'idea" resta disponibile (C6.1).
- **Pannello contesto** (`PannelloContesto.tsx`, nuovo):
  - stato: Valido / Contesto incompleto / Manca il file;
  - milestone ordinate, ognuna con ✓/○, id, titolo, criterio e palazzo, con la milestone attiva (`milestoneAttiva`) evidenziata;
  - "Prossimo passo";
  - errori e avvisi uniti a `verificaConCitta`, nella forma "riga N: messaggio";
  - "Copia prompt" (`proposta.prompt` / `contesto.prompt`, `navigator.clipboard.writeText`) e la nota "Salvalo come {file} in {cartella}. L'app non scrive il file.";
  - con un contesto non valido, l'avanzamento e le impalcature sono spenti e compare il testo "Completa il contesto per attivare l'avanzamento" (C5.6).
- **"Aggiungi un'idea"** (`AggiungiIdea.tsx`, nuovo, sempre visibile):
  - un campo di testo, poi `stimaIdea` (§8.2), con l'etichetta "stima locale". Mostra palazzo, milestone o "nuova milestone", MVP o dopo, e fino a 5 file;
  - "Accetta" esegue `aggiungiIdeaCitta` con `integrazione`; "Scarta" chiude;
  - con "nuova milestone" e un contesto valido compare `rigaMilestone(prossimoIdMilestone(…), …)` con "Copia riga" (C6.3).
- **`EdificioForm` → `ModificaEdificio`:**
  - restano solo nome, colore e quartiere;
  - "Elimina" diventa "Nascondi palazzo" (`nascondiProgetto`);
  - in `CittaView`, "Mostra nascosti (n)" consente di farli ricomparire.
- **Storico:** se `p.tappe.length` è maggiore di 0, la scheda mostra "Storico tappe (sola lettura)", chiuso di default.
- **`Riepilogo.tsx`:** solo locale. Per ogni città mostra tipo, palazzi visibili, milestone fatte e totali, monumenti e idee, con totali per tipo. Senza fetch.

### 8.2 Stima locale delle idee (P3, `src/lib/idee-locali.ts`, nuovo, isomorfo)
```ts
export const STOPWORDS_IT: ReadonlySet<string>; // articoli, preposizioni, congiunzioni, "fare", "aggiungere", "nuovo"…
export interface StimaIdea { palazzo: string | null; punteggio: number; milestone: string | null /* id */ | "nuova"; mvp: boolean; file: string[]; motivo: string; riga: string | null }
export function stimaIdea(testo: string, c: Citta): StimaIdea;
```
- **Token:** `normalizzaTesto(testo)`, poi parole di almeno 3 lettere che non sono in `STOPWORDS_IT`.
- **Palazzo:**
  - per ogni edificio visibile, punteggio = token in comune con `nome`, `breve`, basename delle `fonti` (divisi come in `nomeLeggibile`) e `analisi.etichette`;
  - vince il punteggio massimo; in parità il livello più alto, poi l'id;
  - con 0 il palazzo è `null`.
- **Milestone:**
  - solo con `contesto.dati.valido`, tra le milestone aperte;
  - punteggio = token in comune con titolo e criterio, +2 se `risolviPalazzo(m.palazzo)` coincide con il palazzo scelto;
  - se il massimo è almeno 1 vince quella milestone, altrimenti `"nuova"`.
- **MVP:** falso se i token in comune con `fuoriMvp` superano quelli in comune con `mvp`; vero se è stata scelta una milestone esistente; altrimenti vero se c'è almeno un token in comune con `mvp`.
- **`file`:** le fonti del palazzo, ordinate per token in comune e poi per ordine, al massimo 5.
- **`motivo`:** frase fissa con le parole in comune, per esempio "Parole in comune: a, b".
- **`riga`:** solo se la milestone è `"nuova"` e il contesto è valido: `rigaMilestone(prossimoIdMilestone, testo.slice(0, 80), "da definire", palazzo ?? undefined)`.

### 8.3 Rimozioni esatte (P4, salvo quando indicato)

| Dove | Cosa |
|---|---|
| `src/app/api/costruisci/` | cartella eliminata (**P2b**) |
| `CittaView.tsx` | `costruisciConAI` (r.21-33); `costruisci` (r.99-108); "Proponi idee" (r.138); "Rianalizza" (r.137), sostituito da "Aggiorna dalla cartella"; pulsante "Aiutami a costruire i piani" / "Trasforma le idee in piani" (r.234-235); "Tappe (piani)" e "+ Fatto oggi" (r.249-265), sostituiti dallo storico; `NuovoEdificio` e il pulsante che lo apre (r.308-323); `.modifica-tappe` in `ModificaCitta` (r.362-386; `ModificaCitta` tiene nome, ambito e stile); "Elimina" edificio (r.337), sostituito da "Nascondi"; import `ideeInPianiLocale`, `nuovoEdificio`, `ai = stato.ai` (r.52) |
| `EdificioForm.tsx` | export `NuovoEdificio` (r.10-41, compreso il testo r.35 "Aiutami a costruirlo (AI)… ANTHROPIC_API_KEY"); elenco delle tappe `.modifica-tappe` (r.96) |
| `MondoView.tsx` | modale "Nuova città" con `creaCitta` (r.242-250); pulsante r.166; doppione "Collega un progetto" (r.167, r.199); prop `ai` |
| `CollegaProgetto.tsx` | passi `riassunto`/`invio`, consenso e testi su Claude (r.3-4, r.179-222, r.235, r.276, r.291); chiamate `proponiIdee` e `analizzaProgetto` |
| `progetto-client.ts` | riga `!s.ai` in `motivoBlocco` (r.40); `proponiIdee`, `statoEdifici`, `InvioClaude`, `analizzaProgetto`; `cartellaConfermata`/`confermaCartella` (la chiave `aideacity:cartelle-confermate` non si legge più e non si cancella); si aggiungono `aggiornaOrigine(percorso, tipo, impronta?, signal)`, `leggiContestoRemoto`, `apriVistaGrafo`, `esportaObsidian` |
| `Riepilogo.tsx` | fetch `/api/riassunto` (r.18), testo ANTHROPIC (r.36), pulsante del riassunto AI |
| `page.tsx` | `mondoIniziale` "Città delle Idee" (r.18-…) |
| `src/lib/mondo.ts` | `ideeInPianiLocale`, `creaCitta` (**P2a**) |
| Testi | P4 fa Grep di `Claude|ANTHROPIC|API_KEY|\(AI\)|piani|Aiutami` in `src/components` e `src/app` e rimuove ogni testo visibile che resta |

## 9. Ownership, ordine, minacce

| Pacchetto | Owner | File (scrittura esclusiva) |
|---|---|---|
| P2a | backend | `src/lib/types.ts`, `src/lib/mondo.ts`, `src/lib/rianalisi.ts`, `src/lib/progetto.ts` (`CodiceErrore`, `ESCLUSIONI` + `.obsidian`/`.trash`, `livelloDaConteggio`, schemi zod `RichiestaOrigine = { percorso, tipo }`) |
| P2b | backend (graphify-agent consultato sui comandi) | `src/lib/ai.ts` (solo il flag), `src/lib/server/{graphify,percorso,errori,progetto-grafo,prompt-progetto}.ts` (in `prompt-progetto` solo l'estrazione di `collegamentiDaPesi`), nuovi `src/lib/server/{documenti,analisi-locale,grafo-citta,vista-grafo}.ts`, `src/app/api/progetto/{verifica,grafo,analizza,idee}/route.ts`, nuovi `src/app/api/progetto/{aggiorna,contesto}/route.ts`, `src/app/api/progetto/grafo/html/route.ts`, `src/app/api/progetto/grafo/html/[token]/route.ts`, `src/app/api/progetto/grafo/obsidian/route.ts` (facoltativa), `src/app/api/riassunto/route.ts`, eliminazione di `src/app/api/costruisci/` |
| P3 | ai-engineer (senza modelli) | nuovi `src/lib/contesto.ts`, `src/lib/monumenti.ts`, `src/lib/idee-locali.ts` |
| P5 | frontend | `src/components/city-layout.ts`, `city-scene.ts`, `world-scene.ts`, nuovo `monumenti-scene.ts` |
| P4 | frontend | `src/app/page.tsx`, `src/components/{MondoView,CittaView,EdificioForm,PropostaView,CollegaProgetto,Riepilogo}.tsx`, `progetto-client.ts`, nuovi `PannelloContesto.tsx`, `VistaGrafo.tsx`, `AggiungiIdea.tsx`, `src/lib/score.ts`, `globals.css`/`mondo.css` (preservando le modifiche non committate) |

Non si toccano: `landscape.ts`, `collegamenti-scene.ts`, `import-legacy.ts`, `parse-vault.ts`, `stili.ts`, `ui.tsx`, `locale.ts`, `segnali.ts`, `package.json`.

**Ordine:**
1. P2a, prima la parte di `types.ts`, che sblocca tutti gli altri.
2. In parallelo, lavorando contro le firme di questo contratto: P2a `mondo.ts`/`rianalisi.ts`, P2b, P3 e P5. Non ci sono file condivisi. `mondo.ts` importa `monumentoPer`/`monumentoDi` (P3); `analisi-locale.ts` e `grafo-citta.ts` importano `contesto.ts`/`monumenti.ts` (P3); P5 importa `milestonePerPalazzo`/`scalaMonumento` (P3).
3. Si integrano P2 e P3 in un unico typecheck, solo con autorizzazione.
4. P4.
5. Review unica avviata dalla chat principale.

| Minaccia | Mitigazione |
|---|---|
| L'HTML servito esegue script (label con `</script>`, XSS) | iframe `sandbox="allow-scripts"` **senza** `allow-same-origin` (origine opaca: niente accesso a localStorage, cookie o DOM dell'app); CSP con hash degli script inline e solo `https://unpkg.com/vis-network@9.1.6/`; `connect-src 'none'`, `form-action 'none'`. È un rafforzamento rispetto al "same-origin" scritto in D4. |
| Servizio di file arbitrari | nessun percorso nell'URL; token casuale con scadenza a 10 minuti, creato da una POST con i controlli `Origin`/`Host`; file solo sotto `graphify-out/aideacity/` tramite `dentroRadice`, rilettura e controllo realpath anche nella GET; `nosniff`, `no-store` |
| CDN compromesso o cambiato | versione fissata nel percorso della CSP; niente SRI, perché l'HTML non si modifica (rischio residuo dichiarato); senza rete compare un messaggio chiaro |
| Percorsi assoluti nel grafo e nel prompt | `source_file` relativi nel grafo dell'app; nel prompt filtri `escluso` e `contieneSegreto`, nessun contenuto |
| Processi | spawn senza shell, argomenti separati, lock per cartella base, timeout (export 120 s), `taskkill /T /F`, cwd temporanea rimossa dopo l'export, denylist dei provider LLM nell'env |
| Scritture nella cartella dell'utente | solo `graphify-out/` (Graphify e `aideacity/`); `CONTESTO.md` non si scrive mai (C5.5) |
| Perdita di dati | campi solo opzionali; la normalizzazione scarta solo i sottocampi non validi; tappe conservate come storico; "nascondi" al posto di eliminare |

**Rischi residui da verificare (non eseguiti; controlli manuali a cura dell'utente o con autorizzazione):**
- `update <radice> --force` con cwd = radice: scrive in `<radice>/graphify-out/` e il tempo è accettabile?
- `graph.html` contiene gestori `on*=` inline? (Grep in sola lettura da parte di P2.)
- `export html` su un grafo misto o di documenti: le etichette restano "Community N", perché il formato di `--labels` non è verificato.
- L'URI `obsidian://` non è verificato: si mostra solo la cartella.
- Le città documenti senza Graphify non hanno la vista del grafo.
- Grafi grandi rispetto a `MAX_BYTES_HTML`.
- `params` come Promise in Next 15.
- Stabilità delle community di Graphify per i nomi dei palazzi; l'abbinamento Jaccard la compensa.

## Copertura R (per il TaskState)

| R | Sezioni | Owner |
|---|---|---|
| R1 | §5.2, §5.4, §8.1 | P2b, P4 |
| R2 | §3, §5.1 | P2b |
| R3 | §5.4 (html), §8.1, §9 | P2b, P4 |
| R4 | §5.3-5.5, §8.1 | P2b, P4 |
| R5 | §2, §8.1 | P3, P2b, P4 |
| R6 | §8.2, §8.1 | P3, P4 |
| R7 | §1, §3.3, §6 | P2a, P3, P5 |
| R8 | §7.1-7.3 | P5 |
| R9 | §7.2, §7.4, §8.1 (Riepilogo) | P5, P4 |
| R10 | §4, §5.1, §9 | P2b |
| R11 | §1.1, §1.2, §8.1 | P2a, P4 |

Prossimo destinatario: la chat principale, che avvia P2a.

---

## Punti BLOCKED
- **Nessuno.** Le D necessarie sono confermate. Ho fissato io nel contratto queste scelte tecniche:
  - nome dei file singoli `<base>.contesto.md`;
  - `update --force` con cwd = radice;
  - iframe senza `allow-same-origin`;
  - community dei documenti per cartella di primo livello;
  - `score.ts` assegnato a P4.
- **Condizionato, non bloccante:** se il Grep di P2 trova gestori `on*=` inline in `graph.html`, P2b usa il ripiego `'unsafe-inline'` previsto in §5.4. Se l'output di `update` non finisce in `<radice>/graphify-out/`, P2b ripiega su `extract --code-only` e torna all'architect.
