# Checkpoint P0b — grafo code-only di IdeasCity (graphify-agent, 2026-11-25)

## Esito
`graphify extract . --code-only` dalla radice del repository: rc=0, stderr vuoto, circa 10,5 s, nessuna chiamata LLM (`tokens {input:0, output:0}`). Unico effetto sul progetto: la cartella `graphify-out/` non tracciata. Graphify 0.9.71, eseguibile `C:\Users\bonat\.local\bin\graphify.exe` (wrapper uv).

Stdout: `found 38 code, 0 docs`; saltati 71 file non di codice (64 documenti, 7 immagini); non classificati `.gitignore`, `.ico`, `.css`. Risultato `graph.json: 382 nodes, 915 edges, 19 communities`.

## Output in `graphify-out/`
`graph.json` (473 KB), `.graphify_analysis.json` (23 KB), `manifest.json` (8 KB), `cache/` (stat-index + ast, circa 283 KB), `.graphify_root` (percorso assoluto della radice). Nessun `GRAPH_REPORT.md` o file HTML: servono `cluster-only` o `export html`.

## Perimetro
- Inclusi: `src/**` (.ts e .tsx), `scripts/*`, file di configurazione, file JSON trattati come codice, e anche gli script Python del kit agenti in `.claude/skills/...`, che pesano molto sul grafo.
- Esclusi: tutto ciò che è in `.gitignore` (`node_modules`, `.next`, `.env*`), `.git`, documenti e immagini.
- Rischio: in una cartella senza `.gitignore`, `node_modules` verrebbe scansionata.

## Schema reale di `graph.json` (formato node-link di NetworkX)
- **Primo livello:** `directed` (false), `multigraph` (false), `graph`, `nodes`, `links` (non `edges`), `hyperedges`, `built_at_commit`.
- **Nodi:**
  - sempre presenti: `id`, `label`, `norm_label`, `community` (int, senza nome), `file_type` (code/concept/rationale), `source_file` (relativo, con `/`);
  - di solito: `source_location` ("L16"), `_origin` ("ast");
  - opzionali: `_callable`, `_callable_class`, `external` / `type: "external"` (con `source_file` vuoto).
  - Non c'è un campo "kind": il nodo-file ha come label il nome del file con estensione; le funzioni hanno label con `()`.
- **Link:**
  - campi: `source`, `target` (verso semantico: chiamante → chiamato), `relation`, `confidence` (EXTRACTED/INFERRED/AMBIGUOUS), `confidence_score`, `weight` (1.0), `source_file`, `source_location`, `_origin`;
  - opzionali: `context`, `type_only`, `deferred`.
  - Relazioni osservate: calls, contains, imports, imports_from, method, references, rationale_for, indirect_call, re_exports, inherits.
  - Su questo repository: 908 EXTRACTED, 7 INFERRED.
- **`.graphify_analysis.json`:** `communities` (id → id dei nodi), `cohesion`, `gods` (nodi hub con grado), `surprises` (archi tra community, con `why`), `tokens`.
- **`manifest.json`:** percorso → {mtime, seen, ast_hash, semantic_hash}; serve agli aggiornamenti incrementali.

Esempio di nodo: `{"id":"src_app_page_schermata","label":"Schermata","community":0,"file_type":"code","source_file":"src/app/page.tsx","source_location":"L16"}`
Esempio di link: `{"source":"src_components_cittaview_cittaview","target":"src_components_city_scene","relation":"imports_from","confidence":"EXTRACTED","context":"import","deferred":true,"source_file":"src/components/CittaView.tsx","weight":1.0}`

## Note per il backend (execFile)
- Passa il percorso assoluto dell'eseguibile, perché non è detto che sia nel PATH di Next.
- Argomenti: `["extract", <abs>, "--code-only"]`, con eventuale `"--out", <dir>`; senza `--out` l'output va in `<abs>/graphify-out/`. Non serve una cwd particolare.
- Passa SEMPRE `--code-only`. Senza, se c'è una `*_API_KEY` nell'ambiente parte l'estrazione LLM, altrimenti il comando esce con 1. Conviene anche togliere le `*_API_KEY` dall'`env` del processo figlio.
- Uscita 0 in caso di successo, stato su stdout; errori su stderr con codice diverso da zero.
- Leggi `graph.json` in UTF-8. Su Windows conviene impostare `PYTHONIOENCODING=utf-8` (non verificato).
- Le esecuzioni successive sono incrementali (manifest e cache); `--force` impone una ricostruzione completa.
- Peso e tempo: circa 0,8 MB e circa 10 s per 38 file. Servono timeout ed esecuzione asincrona.

## Punti aperti per P1
- Nomi delle community: ricavarli in modo deterministico nel backend, oppure lasciarli a Claude durante l'analisi D8. `cluster-only`/`label` usano un LLM e non sono autorizzati.
- Esclusioni oltre `.gitignore`: `node_modules` nelle cartelle senza `.gitignore`, il kit agenti `.claude/`.
- Non verificati: il comportamento con nomi di file non ASCII; un possibile carattere troncato in un label di tipo rationale.
