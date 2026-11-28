# P1 — Contratto "Quartieri da una cartella di progetto" (architect) — READY

Checkpoint dell'architect del 2026-11-25, in sola lettura. Nessun file modificato e nessun comando eseguito. Decisioni D1–D14 applicate come confermate nel TaskState: tutte nell'opzione consigliata, con D3-A e liane = `campagna`. Lo schema di Graphify viene da `checkpoint-p0b-graphify.md` ed è stato controllato a campione su `graphify-out/graph.json` e `.graphify_analysis.json`.

## 0. Fatti verificati nel sorgente (vincolano il contratto)

| # | Fatto | Conseguenza |
|---|---|---|
| F1 | `normalizzaProgetto` (`mondo.ts` r.26-46) e `normalizzaCitta` (r.48-66) ricostruiscono l'oggetto campo per campo. | Ogni campo nuovo va aggiunto in modo esplicito, altrimenti si perde al primo caricamento. |
| F2 | `ricalcola(p, lacuneAI=false)` (r.14-23) sovrascrive `lacune` con `lacuneLocali`. `CittaView` r.216 passa `citta.analisi === "ai"`, r.148 passa "tappe invariate". | Le lacune dell'analisi (deploy, da-chiarire) sparirebbero alla prima modifica delle tappe. Vanno quindi conservate in `Progetto.analisi.lacune` e riunite dentro `ricalcola`. |
| F3 | `costruisciConAI` (`CittaView` r.26-35) sostituisce `tappe` con quelle restituite da `/api/costruisci`. | Il marcatore `Tappa.origine` andrebbe perso: serve `riassociaOrigine`. |
| F4 | Quando un id è già usato, `applicaProposta` (r.108) assegna un `nuovoId` ma non rimappa i `collegamenti`. | Va corretto: con `relazioni` gli id contano. |
| F5 | Il raycast della scena città colpisce solo `selezionabili` (`city-scene` r.387). | I collegamenti non entrano mai in `selezionabili`, quindi gli edifici restano cliccabili per costruzione. |
| F6 | `world-scene.ts` r.196-204 disegna strade grigie dai segmenti di `zoneCitta`, e lo chiama con una `Citta` completa (r.142, r.196). | Se `zoneCitta` resta compatibile, il mondo mostra in automatico una forma semplificata. |
| F7 | `ponte()` in `landscape.ts` r.560 è locale e non esportato. `COLORI_PAESAGGIO` (r.163, `ponte`, `pietra`, `campi`) è esportato. | Le geometrie nuove vanno in un modulo separato che riusa solo i colori. |
| F8 | In `graph.json` il `source_file` di un link è il file in cui la relazione è dichiarata. Il file di destinazione si ricava dal nodo `target`. I nodi esterni (`ref_next`) hanno `source_file` vuoto. La stessa riga di import produce sia `imports` sia `imports_from` (`stato/route.ts` L2). | Per non contare due volte la stessa riga, il peso si calcola sui punti di contatto distinti (§3.2). |
| F9 | `/api/stato` ha `GET()` senza `req` (r.6). | Per il controllo sull'host serve la firma `GET(req: Request)`. |
| F10 | `ai.ts` r.7 considera credenziali anche `ANTHROPIC_AUTH_TOKEN`. | Togliere solo `*_API_KEY` dall'env del processo figlio non basta. |
| F11 | `indovinaAmbito` e `indovinaStile` (`stili.ts` r.66, r.76), `frontmatter` e il tipo `Nota` sono usati solo da `analisiLocale`, `page.tsx` e `/api/analizza`. | Dopo D10 diventano codice morto. |
| F12 | `/api/riassunto` copia solo campi espliciti (r.12-23). | `origine.percorso` non arriva a Claude da lì. |
| F13 | `layout.tsx` r.7 contiene "second brain" nella description. `CittaView` r.236 intitola le `fonti` "Note". | Entrambi rientrano in C8.1. |
| F14 | `package.json`: `"dev": "next dev --turbopack"`, senza `-H`. | Il dev server di Next accetta di solito connessioni da tutte le interfacce. Va verificato nella riga "Network" all'avvio. |

## 1. Tipi (D14) — `src/lib/types.ts` (solo aggiunte, `versione: 2`)

```ts
export type OrigineTappa = "analisi" | "utente";           // assente = "utente"
export interface Tappa { t: string; s: StatoTappa; origine?: OrigineTappa }

export interface Idea { id: string; testo: string; data: string; usata: boolean;
  origine?: "agente"; motivo?: string; fonti?: string[] }  // fase idee (R6)

export type StatoDeploy = "si" | "no" | "non-determinabile";
export type TipoEvidenza = "config-deploy" | "workflow-deploy" | "url-dichiarato" | "test" | "todo" | "non-implementato" | "stub";
export interface Evidenza { id: string; tipo: TipoEvidenza; file: string; dettaglio: string } // file relativo con "/", dettaglio ≤ 160 caratteri

export interface Relazione { verso: string; peso: number }  // "questo edificio usa `verso`", peso = punti di contatto EXTRACTED

export interface AnalisiEdificio {
  genere: "feature" | "pagina";
  mvp: boolean;
  deploy: StatoDeploy;
  evidenze: Evidenza[];
  lacune: Lacuna[];               // lacune dell'analisi, conservate da ricalcola (F2)
  base: { nome: string; breve: string; livello: Progetto["livello"]; prossimo: string }; // valori proposti: per capire cosa ha cambiato l'utente (D9)
  aggiornata: string;             // ISO date-time
}
// in Progetto:
  relazioni?: Relazione[];        // sottoinsieme coerente di `collegamenti`
  analisi?: AnalisiEdificio;

export interface OrigineCartella {
  tipo: "cartella"; percorso: string /* realpath assoluto */; nome: string /* basename */;
  analizzato: string /* ISO */; impronta?: string; graphify?: string /* versione */;
  deploy?: StatoDeploy; evidenze?: Evidenza[];
}
// in Citta:
  origine?: OrigineCartella;

// Proposta (non persistita): nomeVault → nome
export interface Proposta {
  quartieri: Quartiere[]; progetti: Progetto[]; analisi: "ai" | "locale";
  nome: string;
  origine?: OrigineCartella;
  esclusi?: string[];             // id esclusi di default (extra-MVP, D5)
  rianalisi?: { cittaId: string; differenze: Differenza[]; abbinamenti: Record<string, string> };
}
export interface Differenza {
  id: string; tipo: "nuovo" | "aggiornato" | "sparito"; edificio: string; nome: string;
  campi?: ("breve" | "fonti" | "livello" | "prossimo" | "deploy" | "lacune" | "tappe" | "collegamenti")[];
  predefinita: boolean;
}
export interface IdeaProposta { id: string; edificio: string | null /* null = nuovo lotto */; nomeNuovo: string; quartiere: string; testo: string; motivo: string; fonti: string[] }
```
Rimozioni, a carico di P4 nella fase finale: `Nota`; `nomeVault`, che P2 sostituisce con `nome`. P2 cambia anche la sola lettura in `PropostaView` r.17, per non lasciare la build rotta (unica eccezione di file condiviso, vedi §8).

### Normalizzazione (`src/lib/mondo.ts`, P2)
- `normalizzaProgetto`:
  - aggiunge `...(rel.length ? { relazioni: rel } : {})`, dove `rel` sono gli elementi con `verso` stringa, diverso da `p.id`, e `peso` finito > 0;
  - aggiunge `...(a ? { analisi: a } : {})`, con `normAnalisi` che scarta un oggetto malformato e riempie gli array mancanti;
  - per `tappe` tiene `origine` solo se vale `"analisi" | "utente"`;
  - per `idee` lascia passare i campi opzionali validi.
- `normalizzaCitta`:
  - aggiunge `...(o ? { origine: o } : {})`, con `normOrigine` che richiede `tipo === "cartella"` e `percorso`, `nome`, `analizzato` stringhe non vuote, altrimenti scarta;
  - dopo il calcolo degli id elimina le `relazioni` con `verso` non presente nella città o non contenuto in `collegamenti`.
- `normalizzaMondo`: nessun cambiamento, perché passa da `normalizzaCitta`. `versione` resta 2.
- `ricalcola`: se `!lacuneAI`, assegna `q.lacune = q.analisi ? unisciLacune(q.analisi.lacune, lacuneLocali(q)) : lacuneLocali(q)` (dedup per `tipo+testo`). Per le città senza `analisi` il comportamento non cambia.
- `applicaProposta`:
  - (a) mappa `vecchioId → nuovoId` in caso di collisione e la applica a `collegamenti` e `relazioni` degli edifici aggiunti;
  - (b) filtra `collegamenti` e `relazioni` verso gli id effettivamente inclusi;
  - (c) per `destinazione === "nuova"` passa `origine: prop.origine` e `analisi: "ai"` (così `CittaView` r.216 conserva le lacune);
  - (d) su una città esistente imposta `origine` solo se manca o se ha lo stesso `percorso`. Altrimenti `PropostaView` disattiva l'opzione.
- `eliminaProgetto`: filtra anche `relazioni`.
- `unisci`: la città fusa non eredita `origine` (più cartelle) e perde "Rianalizza". Gli edifici tengono `relazioni`, quindi le forme D6 seguono lo stile dell'edificio di partenza.
- Nuova funzione `applicaIdee(m: Mondo, cittaId: string, idee: IdeaProposta[]): Mondo` (D12).
  - Con `edificio` esistente: aggiunge a `Progetto.idee` un elemento `{ id: nuovoId("i"), testo, data: oggi(), usata: false, origine: "agente", motivo, fonti }`.
  - Con `edificio === null`: crea l'edificio con `nuovoEdificio(c, { nome: nomeNuovo, tipo: "progetto", stile: c.stili[0], quartiere: quartiere valido ?? primo, breve: motivo, idee: [] })`, a livello 0, e poi aggiunge l'idea come sopra.

## 2. Route e moduli server (P2, P3)

### 2.1 Moduli condivisi
- `src/lib/progetto.ts` (P2, isomorfo, senza import Node): costanti nominate, tipi di trasporto e schemi zod delle request.
```ts
export const MAX_FEATURE_MVP = 8, MAX_FEATURE_EXTRA = 6, MAX_QUARTIERI = 4, MAX_IDEE = 8;
export const MAX_COLLEGAMENTI_PER_EDIFICIO = 4, PESO_MIN_COLLEGAMENTO = 1, SOGLIE_PESO = [3, 8] as const;
export const SOGLIA_JACCARD = 0.5;
export const BUDGET_RIASSUNTO = { file: 300, relazioni: 600, simboliPerFile: 8, community: 24, caratteri: 60_000,
  readme: 4_000, estratti: { file: 6, caratteriPerFile: 1_200, totale: 6_000 }, statoCitta: 20_000 } as const;
export const ESCLUSIONI = {
  cartelle: ["node_modules", ".git", ".next", ".nuxt", ".svelte-kit", ".turbo", ".vercel", ".netlify", "dist", "build", "out",
             "coverage", "target", "vendor", ".venv", "venv", "__pycache__", ".cache", ".gradle", "Pods", "graphify-out", ".claude"],
  file: [".env", ".env.*", "*.pem", "*.key", "*.p12", "*.pfx", "id_rsa*", "*.keystore", "*credentials*", "*secret*"],
  binari: ["png","jpg","jpeg","gif","webp","ico","bmp","pdf","zip","gz","tgz","7z","rar","exe","dll","so","dylib","bin","wasm",
           "mp3","mp4","mov","wav","woff","woff2","ttf","otf","eot","sqlite","db"],
} as const;
export function escluso(rel: string): boolean;               // usata da server e UI (C10.2)
export type CodiceErrore = "non-locale" | "percorso-non-valido" | "percorso-vietato" | "non-trovato" | "non-directory" | "senza-codice"
  | "esclusioni-mancanti" | "graphify-assente" | "occupato" | "timeout" | "annullato" | "graphify-errore" | "grafo-non-valido"
  | "grafo-troppo-grande" | "grafo-cambiato" | "ai-non-disponibile";
export const RichiestaPercorso = z.object({ percorso: z.string().min(1).max(1024) });
export const RichiestaAnalisi = RichiestaPercorso.extend({ impronta: z.string().regex(/^[0-9a-f]{16}$/) });
export const RichiestaIdee = RichiestaAnalisi.extend({ cittaId: z.string(), edifici: z.array(StatoEdificioIdee).max(60) });
// + tipi RiassuntoGrafo, FileRiassunto, RelazioneFile, CommunityRiassunto, SegnaliProgetto (§3)
```
- `src/lib/rianalisi.ts` (P2, puro): §5.
- Moduli `src/lib/server/*` (P2): solo Node. Non vanno mai importati da componenti `"use client"`; gli `import type` sono ammessi.

### 2.2 Abilitazione solo in locale (D1) — `src/lib/server/locale.ts`
```ts
export const HOST_LOCALI = ["localhost", "127.0.0.1", "[::1]"] as const;
export function cartelleLocaliAbilitate(req: Request, metodo: "GET" | "POST"): { ok: true } | { ok: false; motivo: string };
```
Condizioni, tutte necessarie:
1. `process.env.VERCEL` assente.
2. Flag: `AIDEACITY_CARTELLE_LOCALI !== "0"` e (`NODE_ENV === "development"` oppure `AIDEACITY_CARTELLE_LOCALI === "1"`). Questo punto è la decisione U1.
3. Il nome host dell'header `Host` è in `HOST_LOCALI`.
4. Per POST:
   - `Origin` presente con `new URL(origin).host === Host`;
   - `Sec-Fetch-Site`, se presente, uguale a `same-origin`;
   - `Content-Type` che inizia con `application/json`.

Se le condizioni non sono soddisfatte: 403 `non-locale`.

### 2.3 Validazione del percorso — `src/lib/server/percorso.ts`
```ts
export interface PercorsoValido { reale: string; nome: string }
export const PERCORSI_VIETATI: { win32: string[]; posix: string[] }; // calcolati a runtime
export async function validaPercorso(input: string): Promise<PercorsoValido>; // lancia ErroreProgetto
export async function dentroRadice(radice: string, rel: string): Promise<string | null>; // realpath del file solo se resta sotto la radice
```
Ordine dei controlli:
1. Nessun `\0`.
2. `path.isAbsolute`. Su win32 rifiuta UNC (`\\server\…`), `\\?\`, `\\.\` e i percorsi relativi al disco (`C:foo`). Errore 400 `percorso-non-valido`.
3. `fs.realpath(path.resolve(input))`, che risolve symlink e junction. Se fallisce: 404 `non-trovato`.
4. `stat.isDirectory()`, altrimenti 400 `non-directory`.
5. Confronto case-insensitive su win32, 403 `percorso-vietato`, se:
   - `reale` è la radice di un volume, `os.homedir()` stesso o la cartella che contiene le home (`path.dirname(os.homedir())`);
   - `reale` è uguale o interno a un prefisso vietato:
     - win32: `%SystemRoot%`, `%ProgramFiles%`, `%ProgramFiles(x86)%`, `%ProgramData%`, `%LOCALAPPDATA%`, `%APPDATA%`;
     - posix: `/bin /boot /dev /etc /lib /lib64 /proc /root /run /sbin /sys /usr /var /System /Library /Applications /private`.
6. Preflight con visita limitata: `MAX_VOCI_PREFLIGHT = 50_000`, `PROFONDITA_PREFLIGHT = 12`. Salta `ESCLUSIONI.cartelle` e non segue i symlink. Conta i file con estensione di codice (`ESTENSIONI_CODICE`, costante nominata in `progetto.ts`). Se sono 0: 422 `senza-codice`.
7. Esclusioni mancanti (C10.2, vedi §2.5).

### 2.4 Graphify — `src/lib/server/graphify.ts`
```ts
export const TIMEOUT_VERSIONE_MS = 10_000, TIMEOUT_GRAFO_MS = 240_000, CACHE_STATO_MS = 60_000;
export const MAX_BUFFER_GRAPHIFY = 2 * 1024 * 1024, VERSIONE_SCHEMA_VERIFICATA = "0.9.71";
export interface EseguibileGraphify { percorso: string; versione: string }
export function trovaGraphify(): Promise<EseguibileGraphify | null>;   // con cache CACHE_STATO_MS
export function envFiglio(): NodeJS.ProcessEnv;
export type EsitoGraphify = { ok: true; durataMs: number } | { ok: false; codice: "timeout" | "annullato" | "graphify-errore" | "occupato"; messaggio: string; stderrCoda?: string };
export function eseguiGraphify(radice: string, opz: { signal?: AbortSignal }): Promise<EsitoGraphify>;
```
- Risoluzione dell'eseguibile, in quest'ordine:
  1. `GRAPHIFY_BIN`, se è un percorso assoluto di un file esistente;
  2. le cartelle di `PATH`;
  3. `path.join(os.homedir(), ".local", "bin")`.

  Su win32 si accetta solo `graphify.exe`, mai `.cmd`/`.bat`. Su posix si accetta `graphify` con bit di esecuzione. La versione si legge con `execFile(bin, ["--version"], { timeout: TIMEOUT_VERSIONE_MS, ... })` e la regex `/\d+\.\d+\.\d+/`.
- Esecuzione:
  - `execFile(bin, ["extract", radice, "--code-only"], { shell: false, windowsHide: true, cwd: radice, env: envFiglio(), timeout: TIMEOUT_GRAFO_MS, maxBuffer: MAX_BUFFER_GRAPHIFY, signal })`;
  - nessun `--out` (D3-A), mai senza `--code-only`;
  - `radice` è un realpath assoluto, quindi non può cominciare con `-`.
- `envFiglio()` usa una allowlist:
  - chiavi copiate: `PATH, PATHEXT, SystemRoot, SYSTEMROOT, WINDIR, TEMP, TMP, HOME, USERPROFILE, HOMEDRIVE, HOMEPATH, LOCALAPPDATA, APPDATA, LANG, LC_ALL`, più le chiavi con prefisso `UV_` o `XDG_`;
  - si scartano comunque le chiavi che corrispondono a `/(API_KEY|AUTH_TOKEN|TOKEN|SECRET|PASSWORD)$/i`;
  - si impostano `PYTHONIOENCODING=utf-8` e `PYTHONUTF8=1`.

  Se il wrapper uv richiede altre variabili, P2 aggiunge le chiavi per nome, senza mai tornare all'env completo.
- Annullamento e timeout: su win32 si chiama in più `execFile(path.join(SystemRoot, "System32", "taskkill.exe"), ["/PID", String(pid), "/T", "/F"])`, perché uv lascia un processo python figlio.
- Lock: una `Map<realLower, AbortController>`. Una seconda esecuzione sulla stessa cartella riceve 409 `occupato`.
- Errori: codice di uscita diverso da 0 dà 500 `graphify-errore` con le ultime 500 righe di stderr. Timeout: 504. Annullamento: nessuna risposta utile, il processo viene terminato.

### 2.5 Esclusioni e `node_modules` senza `.gitignore` (C10.2)
Mitigazione su tre livelli, senza toccare il progetto dell'utente:
1. **Preflight in `validaPercorso`:** se fino a profondità 3 esiste una cartella pesante di `ESCLUSIONI.cartelle` (`node_modules`, `.venv`, `venv`, `vendor`, `target`, `dist`, `build`, `.next`) non coperta dal `.gitignore` della radice, la route risponde 422 `esclusioni-mancanti` con l'elenco. Il controllo sul `.gitignore` è testuale: righe `x`, `x/`, `/x`, `**/x`. Il messaggio dice: "Aggiungi queste cartelle al .gitignore del progetto oppure collega una sottocartella. L'app non modifica il progetto."
2. **Da verificare in P2 (non BLOCKED):** controllare con `graphify extract --help` o la documentazione ufficiale se esiste un'opzione di esclusione o un file ignore proprio. Se esiste, si passano `ESCLUSIONI.cartelle` come argomenti e il punto 1 diventa un avviso. Non si inventano flag.
3. **Post-filtro obbligatorio:** in `leggiGrafo` si scartano i nodi con `escluso(source_file)`, quelli con `source_file` assoluto o che comincia con `..`, e quelli con `file_type` diverso da `code`. `graphify-out/` è nelle esclusioni.

### 2.6 Lettura del grafo e segnali (P2)
- `src/lib/server/progetto-grafo.ts`:
  - `leggiGrafo(radice)`:
    - legge `<radice>/graphify-out/graph.json` tramite `dentroRadice`;
    - limiti `MAX_BYTES_GRAFO = 64 MB` e `MAX_NODI_GRAFO = 200_000`, oltre i quali 413 `grafo-troppo-grande`;
    - valida con zod "loose": `nodes[{id, label, community?, file_type?, source_file?, source_location?}]` e `links[{source, target, relation, confidence, source_file?, source_location?}]`, con `source`/`target` di tipo `string | number` convertiti in stringa e `confidence` sconosciuta trattata come `AMBIGUOUS`;
    - in caso di errore: 502 `grafo-non-valido`.
  - Firme: `relazioniFile`, `riassumiGrafo`, `pesiTraGruppi` e `preparaProgetto` (§3).
- `src/lib/server/segnali.ts`: `raccogliSegnali(radice, fileGrafo: string[], opz: { signal?: AbortSignal }): Promise<SegnaliProgetto>` (§3.5).
- `src/lib/server/errori.ts`: `class ErroreProgetto extends Error { codice: CodiceErrore; status: number }` e `rispostaErrore(e): NextResponse`. Forma della risposta: `{ errore: string; codice: CodiceErrore }`.

### 2.7 Route (tutte con `runtime = "nodejs"` e `dynamic = "force-dynamic"`)
D13 si realizza con **richieste separate per passo**. Ogni `fetch` del client usa lo stesso `AbortController`. Il server propaga `req.signal` a `execFile` (`signal`) e all'SDK (`{ signal }`).

| Route | Owner | Request (zod) | Response 200 | Errori |
|---|---|---|---|---|
| `GET /api/stato` (estesa) | P2 | — (firma `GET(req)`) | `{ ai: boolean; cartelleLocali: boolean; graphify: { disponibile: boolean; versione?: string; verificata?: boolean; motivo?: string } }`. Graphify viene interrogato solo se `cartelleLocali` è true. | — |
| `POST /api/progetto/verifica` | P2 | `RichiestaPercorso` | `{ percorso: string /*reale*/; nome: string; fileCodice: number; gitignore: boolean; graphifyOut: boolean; avvisi: string[] }` | 403 non-locale/percorso-vietato, 400, 404, 422 senza-codice/esclusioni-mancanti, 503 graphify-assente |
| `POST /api/progetto/grafo` (`maxDuration 300`) | P2 | `RichiestaPercorso` | `{ impronta: string; riassunto: RiassuntoGrafo; invio: { file: number; relazioni: number; caratteri: number; readme: boolean; pacchetto: boolean; estratti: number }; durataMs: number }` | come sopra, più 409 occupato, 504 timeout, 500 graphify-errore, 502 grafo-non-valido, 413 |
| `POST /api/progetto/analizza` (`maxDuration 300`) | P3 | `RichiestaAnalisi` | `Proposta` (con `origine`, `esclusi`) | 409 `grafo-cambiato`, 503 ai-non-disponibile, 422 refusal, 413 max_tokens, 502 risposta non valida, `erroreAI` |
| `POST /api/progetto/idee` (`maxDuration 180`) | P3 | `RichiestaIdee` | `{ idee: IdeaProposta[] }` | come analizza |

`analizza` e `idee` **non** rieseguono Graphify e **non** si fidano di un riassunto inviato dal client. Rileggono `graph.json` con `preparaProgetto(radice)` e confrontano `impronta`. Il client esegue sempre prima `grafo`.

## 3. Riassunto deterministico del grafo (D8)

### 3.1 Normalizzazione
- `fileDi(id)` è il `source_file` del nodo, con `\` sostituito da `/` e la radice tolta.
- I nodi esterni (`source_file` vuoto) e quelli esclusi (§2.5) vengono scartati.
- `RELAZIONI_IGNORATE = ["contains", "method", "rationale_for"]`. Si scarta anche ogni link con `fileDi(source) === fileDi(target)`.

### 3.2 Aggregazione per file
`RelazioneFile { da: string; a: string; peso: number; inferite: number; ambigue: number; tipi: Record<string, number> }`
- Verso semantico `source → target`, anche se `directed: false`.
- `peso` conta solo i link `EXTRACTED`, come numero di punti di contatto distinti `(fileDi(source), source_location ?? indiceLink)` (F8).
- Gli `INFERRED` vanno solo in `inferite`: nel testo per Claude sono "non verificate" e non entrano in centralità, collegamenti o peso.
- Gli `AMBIGUOUS` vanno solo in `ambigue`.
- Ordinamento: `peso` decrescente, poi `da`, poi `a`.

### 3.3 File e community
`FileRiassunto { p: string; c: number | null; ruolo: "pagina" | "route" | "componente" | "lib" | "test" | "config" | "altro"; grado: number; simboli: string[]; todo: number; ni: number; stub: boolean; test: boolean }`
- `grado`: somma dei `peso` in entrata e in uscita.
- `simboli`: primi `BUDGET.simboliPerFile` label dei nodi del file, per grado e poi alfabetici. Esclusi i `.json` e i label che corrispondono a `REGEX_SEGRETI` (`sk-…`, `ghp_…`, `AKIA…`, base64 di 32 caratteri o più).
- `ruolo` da regole sul percorso in `ESTENSIONI_RUOLO` (`progetto.ts`): `pagina` = `app/**/page.*`, `pages/**`, `routes/**`, `views/**`, `screens/**`; `route` = `app/**/route.*`, `api/**`.
- `c`: community di maggioranza tra i nodi del file; in parità vince l'id più piccolo.
- `CommunityRiassunto { id: number; etichetta: string; centrale: string; cartelle: [string, number][]; file: number }`. Etichetta senza LLM:
  1. prefisso di cartella comune, se ha almeno un segmento diverso da `src`/`app`/`lib` da solo;
  2. altrimenti la cartella di secondo livello più frequente;
  3. altrimenti il basename del file `centrale` (grado massimo; parità in ordine lessicale).

  L'etichetta è solo un indizio: i nomi italiani dei quartieri li dà Claude. Non si usano `cluster-only` o `label`.

### 3.4 Budget e serializzazione
`RiassuntoGrafo { formato: 1; nome: string /* basename, mai il percorso assoluto */; graphify: string; conteggi: { file; nodi; link; inferite; ambigue; community; esclusi }; community: CommunityRiassunto[]; file: FileRiassunto[]; relazioni: RelazioneFile[]; segnali: SegnaliProgetto; pacchetto?: InfoPacchetto; readme?: string; estratti: { p: string; testo: string }[]; troncato: { file: boolean; relazioni: boolean; caratteri: boolean } }`
- Primi `BUDGET.file` file per `grado` (poi `p`), prime `BUDGET.relazioni` relazioni tra file tenuti, prime `BUDGET.community` community.
- Serializzazione JSON compatta con chiavi ordinate.
- Finché si supera `BUDGET.caratteri`, si toglie in ordine: estratti, readme, relazioni di peso minimo, file di grado minimo. Ogni taglio accende il flag corrispondente.
- `impronta = sha256(testoSerializzato).slice(0,16)`.
- `InfoPacchetto`: `name`, `description`, `homepage`, nomi degli script (senza valori), nomi e versioni delle dipendenze.
- `readme`: primi `BUDGET.readme` caratteri, con i segreti redatti.
- `estratti`: prime righe dei file di codice più centrali (ruolo diverso da `config`/`test`, senza `.json`), entro i limiti per file e totali, con i segreti redatti. La UI li dichiara.

### 3.5 Segnali D7 (`SegnaliProgetto`)
```ts
{ evidenze: Evidenza[] /* id "E1".., max MAX_EVIDENZE = 200 */; deployProgetto: "si" | "non-determinabile";
  perFile: Record<string, { todo: number; ni: number; stub: boolean; test: boolean }> }
```
- `config-deploy`: solo `stat` di `vercel.json`, `.vercel/`, `netlify.toml`, `Dockerfile`, `fly.toml`, `render.yaml`, `app.yaml`, `Procfile`.
- `workflow-deploy`: righe di `.github/workflows/*.y?ml` (massimo 20 file, 64 KB ciascuno) che corrispondono a `REGEX_DEPLOY_WORKFLOW`; dettaglio troncato a 120 caratteri con `${{ secrets.* }}` redatto.
- `url-dichiarato`: `homepage` di `package.json` e URL del README sugli host di `HOST_DEPLOY`; dettaglio "dichiarato, non verificato".
- `todo` / `non-implementato`: solo i file di codice del grafo (massimo `MAX_FILE_SCANSIONE = 2000`, `MAX_BYTES_FILE_SEGNALI = 256 KB`, salta i file con byte NUL).
- `stub`: ruolo `pagina`/`route` con al massimo `STUB_RIGHE_MAX = 12` righe non vuote, oppure `placeholder|coming soon|lorem ipsum`.
- `test`: relazione EXTRACTED `t → f` oppure basename uguali senza `.test`/`.spec`.
- `deployProgetto = "si"` se c'è almeno un `config-deploy` o `workflow-deploy` **e** almeno un `url-dichiarato`. Altrimenti `"non-determinabile"`. Il server non deduce mai `"no"`.

## 4. Agenti Claude (P3) — `src/lib/server/prompt-progetto.ts` + route §2.7

### 4.1 Schema dell'analisi
```ts
export const SchemaAnalisi = z.object({
  citta: z.object({ nome: z.string(), breve: z.string() }),
  quartieri: z.array(z.object({ id: z.string(), nome: z.string(), breve: z.string(), community: z.array(z.number().int()) })),
  feature: z.array(z.object({
    nome: z.string(), genere: z.enum(["feature", "pagina"]), mvp: z.boolean(), quartiere: z.string(),
    breve: z.string(),
    fonti: z.array(z.string()),
    livello: z.number().int(),
    tappe: z.array(z.object({ t: z.string(), s: z.enum(["fatto", "parziale", "dafare", "chiarire"]) })),
    lacune: z.array(z.object({ tipo: z.enum(["passo-mancante", "da-chiarire", "collegamento", "fermo", "rischio"]), testo: z.string() })),
    prossimo: z.string(),
    evidenze: z.array(z.string()),
  })),
});
```
Limiti in post-elaborazione, niente campi `optional`. Modello `MODELLO`, come `/api/analizza` (stream, `zodOutputFormat`, `thinking adaptive`). Il prompt dice: usa solo i percorsi del riassunto; gli INFERRED non sono fatti; non inventare deploy; i livelli hanno il significato di `LIVELLI`.

### 4.2 Post-elaborazione deterministica (`postAnalisi(out, ctx): Proposta`)
1. `fonti` ristrette ai file del grafo filtrato, con dedup. Una feature MVP senza fonti valide viene scartata; quelle oltre `MAX_FEATURE_MVP` diventano `mvp:false`; le extra-MVP oltre `MAX_FEATURE_EXTRA` vengono scartate.
2. `genere:"pagina"` è valido solo se una fonte ha ruolo `pagina` e non compare tra le fonti di un'altra feature MVP; altrimenti diventa `"feature"`.
3. Quartieri: tolti quelli vuoti; oltre `MAX_QUARTIERI` si tengono i 3 più grandi e gli altri si fondono in `{ id: "altro", nome: "Altre aree" }`; se sono 0, `centro`; id = `slug(nome)` con dedup.
4. Id: `idFeature(nome, fonti)` (§5).
5. `evidenze` ristrette agli id esistenti. Deploy della feature: `"si"` se `deployProgetto === "si"` e nessuna fonte ha `stub` o `ni > 0`; `"no"` se `deployProgetto === "si"` ma la feature ha quei segnali; altrimenti `"non-determinabile"`.
6. Livello in `[0,5]`; al massimo 4 se `deploy !== "si"`; le extra-MVP a livello 0 ed entrano in `esclusi`.
7. C5.2: se `deployProgetto !== "si"`, solo la feature MVP con grado aggregato massimo riceve la lacuna `{ tipo: "da-chiarire", testo: "È online? Indica l'URL di produzione." }`.
8. **Collegamenti:** `pesiTraGruppi(relazioni, { [id]: fonti })`. Per (A,B) il peso è la somma dei `peso` di `RelazioneFile` con `da ∈ fonti(A)`, `a ∈ fonti(B)`, `da ≠ a`, escluso il caso `da ∈ fonti(B) && a ∈ fonti(A)`. Solo EXTRACTED. `A.relazioni = [{ verso: B, peso }]` se `peso ≥ PESO_MIN_COLLEGAMENTO`; per edificio i primi `MAX_COLLEGAMENTI_PER_EDIFICIO` per peso della coppia, parità per id. `collegamenti` = unione degli id in uscita e in entrata. Claude non produce collegamenti (C4.1).
9. Ogni `Progetto`: `tipo: "progetto"`, `ambito: "lavoro"`, `colore: PALETTE[i]`; `tappe` con `origine: "analisi"`; `analisi: { genere, mvp, deploy, evidenze, lacune, base: { nome, breve, livello, prossimo }, aggiornata }`; `lacune = unisciLacune(lacune, lacuneLocali(p))`; `registro: ["<data> · Analizzato dalla cartella"]`, `idee: []`.
10. `Proposta { nome: out.citta.nome || nomeCartella, analisi: "ai", origine: { tipo:"cartella", percorso, nome, analizzato, impronta, graphify, deploy: deployProgetto, evidenze: evidenze di progetto }, esclusi }`.
11. `refusal` → 422, `max_tokens` → 413 ("progetto troppo grande: collega una sottocartella"), JSON o schema non validi → 502; il resto con `erroreAI`.

### 4.3 Fase idee
```ts
export const SchemaIdee = z.object({ idee: z.array(z.object({
  edificio: z.string(),       // id esistente oppure "nuovo"
  nomeNuovo: z.string(), quartiere: z.string(),
  testo: z.string(),          // milestone concreta e verificabile
  motivo: z.string(),         // legato a relazioni, lacune o segnali
  fonti: z.array(z.string()),
})) });
```
- Input: lo stesso riassunto più lo stato della città dal client, validato da `StatoEdificioIdee = { id, nome, breve, livello, fonti, tappe:{t,s}[], lacune:{tipo,testo}[], idee: string[] }` e limitato a `BUDGET.statoCitta` caratteri.
- Post-elaborazione: al massimo `MAX_IDEE`; `edificio` sconosciuto → `null`; `fonti` filtrate ai file del grafo; scartate le idee senza `motivo` o `testo`; `id = "ip-" + hash36(testo + edificio)`.
- Modello: `MODELLO`.

## 5. Id stabili e merge della rianalisi (D9) — `src/lib/rianalisi.ts` (P2, puro)
```ts
export function hash36(s: string): string;                       // FNV-1a 32 bit → base36
export function idFeature(nome: string, fonti: string[]): string; // "f-" + slug(nome).slice(0,40) + "-" + hash36([...fonti].sort().join("\n"))
export function confrontaRianalisi(c: Citta, nuova: Proposta): { differenze: Differenza[]; abbinamenti: Record<string, string> };
export function applicaRianalisi(c: Citta, nuova: Proposta, abbinamenti: Record<string, string>, accettate: string[], adesso: string): Citta;
export function riassociaOrigine(prima: Tappa[], dopo: Tappa[]): Tappa[]; // per costruisciConAI (F3)
```
**Abbinamento** (gli edifici senza `analisi` sono esclusi): 1. stesso id; 2. Jaccard sulle `fonti` ≥ `SOGLIA_JACCARD`, greedy per punteggio decrescente, parità per id; 3. `slug(analisi.base.nome) === slug(nuovo.nome)`. `abbinamenti` rimappa anche `relazioni` e `collegamenti` della proposta.

**Differenze:** `nuovo` (predefinita `true` se MVP, `false` se extra-MVP); `aggiornato` con `campi` cambiati (predefinita `true`); `sparito` per un edificio con `analisi` non abbinato (predefinita `true`, azione "aggiungi lacuna `fermo`: Non trovato nell'ultima analisi"; mai eliminazione automatica).

**Edificio abbinato:**
- `fonti`, `relazioni`, `analisi.deploy`, `analisi.evidenze`, `analisi.lacune`, `analisi.base`, `analisi.aggiornata`: sostituiti.
- `breve`, `livello`, `prossimo`, `nome`: sostituiti **solo se** il valore attuale coincide con il vecchio `analisi.base`.
- `collegamenti` = (attuali − `verso` delle vecchie `relazioni`) ∪ nuove relazioni.
- `tappe`: si tengono quelle senza `origine: "analisi"`; le vecchie "analisi" con testo normalizzato uguale a una nuova prendono lo stato più avanzato (`dafare < chiarire < parziale < fatto`); le nuove "analisi" con lo stesso testo di una tappa utente vengono scartate; le vecchie "analisi" sparite restano solo se `fatto`.
- `lacune`: ricalcolate con `ricalcola`.
- **Sempre preservati:** `id`, `colore`, `stile`, `accento`, `quartiere`, `tipo`, `ambito`, `idee`, `registro` (+ "<data> · Rianalizzato").
- Edifici nuovi accettati: si aggiungono i quartieri mancanti. `origine` della città: aggiornati `analizzato`, `impronta`, `graphify`, `deploy`, `evidenze`.

Se l'impronta non è cambiata, il client mostra "Nessun cambiamento dall'ultima analisi" prima di chiamare Claude e offre "Rianalizza comunque".

## 6. Scena (P5)

### 6.1 `src/components/city-layout.ts` (puro)
```ts
export type FormaCollegamento = "strada" | "ponte-sospeso" | "passerella-vetrata" | "passerella-sospesa" | "pontile" | "liana" | "arco";
export const FORMA_PER_STILE: Record<Stile, Exclude<FormaCollegamento, "strada">> =
  { montagna: "ponte-sospeso", tech: "passerella-vetrata", citta: "passerella-sospesa", mare: "pontile", campagna: "liana", arte: "arco" };
export type ClassePeso = 0 | 1 | 2;
export function classePeso(peso: number): ClassePeso;      // < SOGLIE_PESO[0] → 0, < SOGLIE_PESO[1] → 1, altrimenti 2
export const LARGHEZZA_CLASSE = [0.45, 0.75, 1.1] as const;
export const QUOTA_PASSERELLA = 2.4, QUOTA_ARCO = 3.2, QUOTA_PONTILE = 0.35, OFFSET_DEVIAZIONE = 3, TENTATIVI_DEVIAZIONE = 4;
export interface TrattoCollegamento { da: string; a: string; forma: FormaCollegamento; classe: ClassePeso; peso: number; punti: [number, number][] }
export function collegamentiCitta(l: LayoutCitta, c: Pick<Citta, "progetti" | "stili">): TrattoCollegamento[];
export function zoneCitta(l: LayoutCitta, c: Pick<Citta, "progetti" | "stili">, dx?: number, dz?: number): Zona[];
```
Regole di `collegamentiCitta`:
- Coppie deduplicate con id ordinati, entrambi presenti in `l.pos`.
- **Coppia tematica** se almeno uno dei due ha `relazioni` verso l'altro: peso = somma dei due versi; partenza = verso più pesante (parità: id minore); `forma = FORMA_PER_STILE[partenza.stile ?? c.stili[0]]`.
- **Altrimenti** `forma: "strada"` con estremi nei centri, geometria identica a oggi (C4.4).
- Forme tematiche: estremi sulla facciata (`wBase/2 + 0.3` verso l'altro edificio).
- Ostacoli: dischi dei lotti degli altri edifici, raggio `(wBase+3)·0.71`; rettangoli delle insegne di quartiere. Se il segmento diretto li interseca si prova una curva quadratica con controllo spostato in perpendicolare di `±k·OFFSET_DEVIAZIONE` (k = 1…`TENTATIVI_DEVIAZIONE`), campionata in 8 punti; vince la prima libera; altrimenti il tratto ricade in `"strada"`.
- Le piazze si possono sorvolare in quota.
- `zoneCitta`: per `"strada"` lo stesso segmento di oggi (`0.9 + MARGINE_ZONA`, `strada:true`); per le forme tematiche un segmento per ogni coppia di punti consecutivi con `larghezza: LARGHEZZA_CLASSE[classe] + MARGINE_ZONA` e `strada: true`.

### 6.2 `src/components/collegamenti-scene.ts` (nuovo, three)
```ts
export interface CollegamentiScena { gruppo: THREE.Group; aggiorna(t: number): void; dispose(): void }
export function creaCollegamenti(kit: Kit, tratti: TrattoCollegamento[], opz: { riduci: boolean; mobile: boolean }): CollegamentiScena;
```
| Forma | Geometria | Colori |
|---|---|---|
| `strada` | box 0.9×0.04 a y 0.04 | `#8a8f95`, come oggi |
| `ponte-sospeso` | impalcato a `QUOTA_PASSERELLA`, due torri, cavi | `ponte`, `pietra`, `STILI.montagna.bordo` |
| `passerella-vetrata` | tubo trasparente, opacità 0.45, a `QUOTA_PASSERELLA` | `STILI.tech.bordo`, `STILI.tech.muro` |
| `passerella-sospesa` | impalcato con parapetti | `STILI.citta.bordo`, `STILI.citta.piazza` |
| `pontile` | assi a `QUOTA_PONTILE` su pali | `ponte` |
| `liana` | catenaria tra due piloni a 3.0, 1–3 corde secondo la classe | `COLORI_PAESAGGIO.campi[1]` |
| `arco` | arco a `QUOTA_ARCO` | `STILI.arte.coloreTetto`, `piedistallo` |

- Tutte le forme hanno piloni alle estremità; colori solo da `COLORI_PAESAGGIO` e `STILI`.
- Budget: segmenti di curva `opz.mobile ? 8 : 16`. `castShadow = false`, `receiveShadow = true`. Nessun oggetto in `selezionabili`.
- `aggiorna(t)`: leggera oscillazione delle liane; non chiamata se `riduci`.
- `dispose()` idempotente: libera le geometrie proprie, non la cache del Kit.

### 6.3 `city-scene.ts`
- Il blocco "strade tra progetti collegati" (r.324-337) diventa `const coll = creaCollegamenti(kit, collegamentiCitta(layout, citta), { riduci: RIDUCI, mobile: mobile() }); scene.add(coll.gruppo);`.
- Nel loop, dentro `!RIDUCI`, si aggiunge `coll.aggiorna(t)`. In `distruggi`, `coll.dispose()` prima di `scene.traverse`.
- Non cambiano: `edificio()`, layout, paesaggio, firma di `creaScena`, `Scena`, selezione.

### 6.4 `world-scene.ts` — nessuna modifica
Il mondo continua a disegnare strade grigie dai segmenti di `zoneCitta` (F6): è la forma semplificata.

## 7. UI (P4)
- **`page.tsx`:** restano `CHIAVE`, caricamento, `salva`, `Schermata`, `mondoIniziale`. Lo stato di `/api/stato` diventa `{ ai, cartelleLocali, graphify }`, passato a `MondoView` e `CittaView`. Si rimuovono gli import di `analisiLocale` e `Nota`, `leggiCartella`, il componente `Importa`. Si monta `<CollegaProgetto>`. `onFatto` della proposta: se `proposta.rianalisi` si torna a `{ tipo: "citta", id: rianalisi.cittaId }`, altrimenti la regola di oggi (C10.5).
- **`src/components/CollegaProgetto.tsx` (nuovo):** modale `Modale` a passi D13: 1. percorso e "Verifica"; 2. "Costruisco il grafo"; 3. "Riassunto" (conteggi `invio`, "Vedi cosa parte verso Claude", elenco `ESCLUSIONI`, avviso su `graphify-out/` nel progetto con il consiglio del `.gitignore`); 4. "Analisi con Claude"; 5. `PropostaView`. Un solo `AbortController`, "Annulla" interrompe e chiude; errori con il messaggio del server (C1.2); prerequisiti se `!graphify.disponibile` (link alla quickstart ufficiale, non inventato); pulsante disattivato con motivo se `!cartelleLocali || !ai || !graphify.disponibile`.
  - Consenso alla prima analisi di una cartella (D8) nella nuova chiave localStorage `aideacity:cartelle-confermate` (valori `hash36(percorso.toLowerCase())`), separata dal Mondo. `aideacity:mondo` non cambia.
  - Helper client `src/components/progetto-client.ts` (fetch tipizzate), riusato da "Rianalizza" e "Proponi idee".
- **`MondoView.tsx`:** `onImporta` → `onCollega`; testi "Collega un progetto" nell'intestazione (r.135) e nello stato vuoto (r.161); accanto a "Esporta" compare "Ripristina da file .json" (`importaJson` → `onMondo({ ...mondo, citta: [...mondo.citta, ...c] })`, errore visibile); il resto invariato.
- **`PropostaView.tsx`:** `proposta.nome` al posto di `nomeVault`; `assegna` iniziale `""` per gli id in `proposta.esclusi`; città con `origine.percorso` diverso disattivate nella destinazione; con `proposta.rianalisi` modalità differenze (checkbox su `predefinita`, "Applica" → `onFatto(aggiornaCitta(mondo, cittaId, (c) => applicaRianalisi(c, proposta, abbinamenti, scelte, new Date().toISOString())))`); righe "Feature/Pagina · L{n} · deploy".
- **`CittaView.tsx`:** con `citta.origine` e `cartelleLocali`: "Rianalizza" (verifica → grafo → confronto impronta → analizza → `confrontaRianalisi` → nuova prop `onProposta(p)` verso `page.tsx`) e "Proponi idee" (modale: verifica → grafo → idee → scelta → `applicaIdee`). Scheda: deploy con evidenze (`file — dettaglio`), etichette Feature/Pagina e MVP, sezione "File" invece di "Note" (r.236), "Collegato a" con il peso. Legenda: una riga sui collegamenti tematici. `costruisciConAI` applica `riassociaOrigine(p.tappe, j.tappe)`.
- **`EdificioForm.tsx`:** in `setTappa`, se cambia il testo si toglie `origine`.
- **CSS:** classi nuove in `globals.css` / `mondo.css` (preservare le modifiche non committate di `globals.css`).
- **Rimozioni D10:**

  | File | Cosa |
  |---|---|
  | `src/app/api/analizza/route.ts` | cartella eliminata |
  | `public/esempio/` | `indice.json` e 7 file `.md`, eliminati |
  | `src/lib/parse-vault.ts` | rimuovere `analisiLocale`, `frontmatter`, `STATO`, `senzaLink`, `tappe`, `livello`, `breve`, `AMBITO_META`, import inutili e il commento sul vault. **Conservare** `slug`, `livelloAttivita`, `lacuneLocali` (usati da `mondo.ts:3`, `import-legacy.ts:3`, `CittaView.tsx:6`) |
  | `src/lib/stili.ts` | rimuovere `indovinaAmbito` e `indovinaStile` (F11) |
  | `src/lib/types.ts` | rimuovere `Nota` |
  | `src/app/layout.tsx` | description senza "second brain" |
  | Restano | `import-legacy.ts` intero, `Proposta.analisi: "locale"` nel tipo |

## 8. Ownership e ordine

| Pacchetto | Owner | File che scrive (nessun altro li scrive in parallelo) |
|---|---|---|
| P2a | backend | `src/lib/types.ts` (aggiunte §1, `nomeVault → nome`), `src/lib/mondo.ts`, `src/lib/progetto.ts` (nuovo), `src/lib/rianalisi.ts` (nuovo), e per il rename **solo** r.17 di `src/components/PropostaView.tsx` |
| P2b | backend | `src/lib/server/{locale,percorso,graphify,progetto-grafo,segnali,errori}.ts` (nuovi), `src/app/api/stato/route.ts`, `src/app/api/progetto/{verifica,grafo}/route.ts` (nuovi) |
| P3 | ai-engineer | `src/lib/server/prompt-progetto.ts` (nuovo), `src/app/api/progetto/{analizza,idee}/route.ts` (nuovi). Usa i moduli di P2b solo tramite le firme §2–§3 |
| P5 | frontend | `src/components/city-layout.ts`, `src/components/city-scene.ts`, `src/components/collegamenti-scene.ts` (nuovo). `world-scene.ts` non si tocca |
| P4 | frontend | `src/app/page.tsx`, `src/app/layout.tsx`, `src/components/{MondoView,CittaView,PropostaView,EdificioForm}.tsx`, `src/components/{CollegaProgetto.tsx,progetto-client.ts}` (nuovi), `src/app/globals.css`/`mondo.css`, rimozioni D10 (comprese quelle in `types.ts` e `stili.ts`) |

Nessuno modifica: `landscape.ts`, `world-scene.ts`, `score.ts`, `import-legacy.ts`, `/api/costruisci`, `/api/riassunto`, `ui.tsx`, `Riepilogo.tsx`, `package.json` (salvo U1).

Ordine: 1. P2a. 2. In parallelo P2b, P3 (contro le firme, integrazione dopo P2b) e P5. 3. P4, dopo P2b e P3.

## 9. Minacce e mitigazioni (C10.3) e rischi

| Minaccia | Mitigazione |
|---|---|
| Iniezione di comandi | `execFile` con `shell:false` e argomenti separati; realpath assoluto; `.cmd`/`.bat` rifiutati; eseguibile solo in luoghi noti |
| CSRF o DNS rebinding verso `localhost` | Controlli su `Host`, `Origin` = `Host`, `Sec-Fetch-Site`, `Content-Type` JSON (§2.2) |
| Client in LAN con `Host` falsificato (F14) | Si chiude con U1 (`-H 127.0.0.1`) |
| Percorsi di sistema, home o root | `PERCORSI_VIETATI` e controlli su root e home, dopo realpath |
| Symlink e junction fuori radice | Realpath; `dentroRadice` per ogni file letto; nessun symlink seguito nel preflight |
| Credenziali al processo figlio | Env in allowlist e scarto delle chiavi segrete (F10) |
| Segreti verso Claude | `ESCLUSIONI`; post-filtro sul grafo; niente simboli dei `.json`; `REGEX_SEGRETI`; percorso assoluto mai inviato |
| `origine.percorso` falsificato da un `.json` ripristinato | Validazione completa a ogni chiamata; consenso per percorso in chiave non esportata; percorso mostrato prima di eseguire |
| Esaurimento di risorse | Timeout, `maxBuffer`, lock per cartella, limiti di byte e nodi, budget del preflight, `maxDuration` |
| Processi orfani su Windows | `taskkill /T /F` all'annullamento o al timeout |
| Esportazione con percorsi assoluti | Da dichiarare nella UI di Esporta (P4) |

**Rischi residui da verificare (non eseguiti):** opzioni di esclusione di Graphify; se Graphify salta `graphify-out/` alla seconda esecuzione; wrapper uv con env in allowlist; propagazione di `req.signal` in Next 15; nomi di file non ASCII; calibrazione di `TIMEOUT_GRAFO_MS` (una sola misura: circa 10,5 s per 38 file); grafi grandi rispetto a `BUDGET.caratteri`; stabilità delle community tra versioni di Graphify.

**Decisione residua per l'utente:**
- **U1 — Attivazione ed esposizione in locale.** Consigliata: attiva in automatico con `next dev` (spenta con `AIDEACITY_CARTELLE_LOCALI=0`, accesa per `next start` solo con `=1`, sempre spenta su Vercel) e script `dev` in `package.json` cambiato in `next dev --turbopack -H 127.0.0.1`, così il server non è raggiungibile dalla LAN. Alternativa: nessuna modifica a `package.json`, opt-in obbligatorio con `AIDEACITY_CARTELLE_LOCALI=1` in `.env.local`; resta il rischio LAN.

## Punti BLOCKED
- Nessun pacchetto è BLOCKED. P2a può partire subito.
- Condizionato: la modifica di `package.json` (U1) richiede la conferma dell'utente prima di P2b; senza conferma P2b implementa l'opt-in obbligatorio.
- Da verificare in P2, senza inventare flag: esclusioni native di Graphify, comportamento su `graphify-out/`, env di uv. Se lo schema reale contraddice §2.6 o §3, P2 si ferma e torna all'architect.
