# Checkpoint P0b (Second brain semplice): verifica di Graphify (graphify-agent, 2026-11-28)

Radice: il repository IdeasCity. Graphify 0.9.71 (`graphify --version`). Nessuna installazione, hook o chiamata LLM. Ho lanciato ogni comando con `env -u ANTHROPIC_API_KEY -u OPENAI_API_KEY -u GEMINI_API_KEY -u GOOGLE_API_KEY`; nell'ambiente non era comunque impostata alcuna `*API_KEY`.

## 1. Sintassi (dall'help reale)
- `update <path>`: "re-extract code files and update the graph (no LLM needed)". Opzioni: `--force` (sovrascrive `graph.json` anche se la ricostruzione ha meno nodi; equivale a `GRAPHIFY_FORCE=1`) e `--no-cluster`. Non ha `--code-only`, perché è già solo AST.
- `export html [--graph PATH] [--labels PATH] [--node-limit N] [--no-viz]`.
- `export obsidian [--graph PATH] [--labels PATH] [--dir PATH]`.
- `export --help` non esiste come help dedicato: rimanda a `graphify --help`.
- **Percorso di output (verificato):** `export html` scrive `graph.html` **nella stessa cartella del `--graph`**. Non c'è un'opzione `--output` per l'html (`--output` esiste solo per `tree` e `callflow-html`).
- Da evitare per l'uso senza LLM: `extract` senza `--code-only`, `label`, `cluster-only` senza `--no-label` (fa il naming LLM delle community se c'è un backend disponibile).

## 2. `graphify update .`
- rc=0, stderr vuoto, qualche secondo (il tempo esatto non è stato misurato: `bc` non è disponibile). Lo stdout dice esplicitamente "(no LLM needed)".
- AST su 103 file, 8 worker. File saltati: `.gitignore`, `.ico`, `.css`. Risultato: **1134 nodi, 2625 archi, 78 community**.
- Il comando scrive o aggiorna: `graph.json` (1,5 MB), **`graph.html` (1,18 MB)** e **`GRAPH_REPORT.md` (25 KB)**, entrambi generati in automatico; poi `.graphify_labels.json` (+ `.sig`), `manifest.json`, `cache/` e `.graphify_root`, che ora contiene `.` invece del percorso assoluto.
- **Le etichette delle community non vengono da un LLM:** sono il nome del nodo principale (es. "CittaView.tsx", "package.json").
- **Non aggiorna `.graphify_analysis.json`**, che resta alle 13:06 con 720 nodi. Ogni export successivo avvisa che è "stale" e ricostruisce le community da `graph.json`.
- **Attenzione, il grafo non è code-only:** `file_type` vale code 671, document 414, concept 42, rationale 7. I nodi `document` vengono da `.claude/` (298), `agent-kit/` (165) e dai `.md` alla radice. C'erano già nel grafo precedente (916 KB alle 13:06, contro i 473 KB del checkpoint del 25/11); `update` li ha conservati. La loro origine (estrazione semantica precedente o altro) è NON VERIFICATA.
- Confidenza degli archi: EXTRACTED 2248, INFERRED 377.
- Freschezza: VERIFICATA solo per il livello codice appena rigenerato.

## 3. `graphify export html`
- rc=0. Stdout: "graph.html written - open in any browser, no server needed". Scrive in `graphify-out/graph.html` (1.180.938 byte).
- **Non è autosufficiente.** Carica una sola risorsa esterna: `<script src="https://unpkg.com/vis-network@9.1.6/standalone/umd/vis-network.min.js">`. Il grep di `src=`, `href=` e `http(s)://` non ha trovato altri URL. Senza rete, o con una CSP che blocchi unpkg, il grafo non si disegna. Per un uso offline andrebbe servita una copia locale di vis-network.
- Etichette senza LLM: usa le `label` dei nodi e quelle delle community da `.graphify_labels.json` o dal fallback "Community N".

## 4. `graphify export obsidian --dir graphify-out/obsidian`
- rc=0. Stdout: "Obsidian vault: 1212 notes", "Canvas: graphify-out\obsidian/graph.canvas".
- Contenuto: 1212 `.md` (nomi presi dalle label, anche lunghi o con punteggiatura), `graph.canvas` (312 KB), `.graphify_obsidian_manifest.json` e **`obsidian/.obsidian/graph.json`**. Quest'ultimo è la configurazione di vault che Graphify crea dentro la cartella di output; il `.obsidian` del progetto non è stato toccato.
- Totale 2,8 MB.

## 5. `export html --graph` con un `graph.json` esterno
- `graphify-out/prova-esterno/graph.json`: 3 nodi `{id,label,community,file_type,source_file}` e 2 link `{source,target,relation,confidence}`, più `directed`, `multigraph` e `graph`. Esito: rc=0, scrive `graphify-out/prova-esterno/graph.html` (16.721 byte) accanto all'input. Contiene "Nota A/B/C", "Community 0/1" e lo stesso script vis-network da unpkg.
- Schema minimo `graphify-out/prova-min/graph.json` con solo `nodes:[{id}]` e `links:[{source,target}]`: rc=0, html generato. **Campi obbligatori di fatto: solo `nodes[].id` e `links[].source/target`.**
- **Problema:** l'export legge il sidecar `graphify-out/.graphify_analysis.json` **dalla cwd**, non dalla cartella del `--graph`. Prova: il warning "720 node(s) recorded vs 3". Con `--node-limit 1` sul grafo da 2 nodi ha prodotto una "aggregated: **26** community nodes": community prese dal sidecar del repo, quindi un output errato. Va lanciato con cwd uguale a una cartella senza `graphify-out/` sidecar, oppure accanto a un sidecar coerente. Senza `--node-limit` le community del grafo esterno sono state rispettate (0 e 1).
- `--node-limit N`: sopra N nodi passa alla vista aggregata per community. `--no-viz`: "skipped graph.html", rc=0, nessun file scritto.

## 6. Esecuzione con `spawn` senza shell su Windows
- Eseguibile: `C:\Users\bonat\.local\bin\graphify.exe` (wrapper uv). È un `.exe` vero, quindi `spawn('graphify.exe', args, {shell:false})` funziona senza `cmd /c`. Meglio passare il percorso assoluto o verificare il PATH del processo Node.
- Exit code: 0 in tutti i casi osservati; per gli errori ci si basa su `code !== 0`. I messaggi informativi e anche i warning ("stale sidecar") sono andati su **stdout**; stderr era vuoto. Per un parsing robusto, unire o loggare entrambi gli stream e non dedurre lo stato dalla presenza di stderr. L'output usa separatori misti (`graphify-out\obsidian/`).
- cwd: conta. `update .` e i default `graphify-out/...` sono relativi alla cwd, e il sidecar `.graphify_analysis.json` viene letto dalla cwd anche se si passa `--graph`. Conviene impostare `cwd` esplicitamente: la radice del progetto per `update`, una cartella pulita per gli export di grafi esterni. Passare percorsi come argomenti separati, senza quoting manuale; i percorsi con spazi (OneDrive) funzionano.
- Ambiente: per garantire zero LLM, togliere le variabili `*_API_KEY` dall'env del figlio e non chiamare `extract` senza `--code-only`, `label` o `cluster-only` senza `--no-label`. `update` e `export` non le usano comunque.

## Verifiche e limiti
- Fuori da `graphify-out/` non ho modificato niente: `git status` è identico a prima dell'esecuzione, salvo `agent-kit/reports/checkpoint-p0c-llmwiki.md`, comparso nel frattempo e non creato da Graphify o da me, e questo checkpoint.
- File di test lasciati: `graphify-out/prova-esterno/` e `graphify-out/prova-min/`. Vault: `graphify-out/obsidian/`. Dimensione totale di `graphify-out/`: 6,6 MB.
- Limiti: tempo di `update` non misurato con precisione; origine dei nodi document/concept preesistenti non verificata; non ho controllato a campione i nodi nel sorgente.
- Prossimo destinatario: chat principale.
