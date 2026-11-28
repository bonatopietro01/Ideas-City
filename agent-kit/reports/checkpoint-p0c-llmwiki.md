# Checkpoint P0c — llmwiki (sola lettura)

Esito: **RICHIEDE-LLM** (nessun `llmwiki` installato in locale).

## Verifica locale
- `llmwiki`, `llm-wiki`, `llm_wiki`: non presenti nel PATH.
- uv tools: solo `graphifyy`. `~/.local/bin`: graphify, graphify-mcp, claude, uv. pip/npm globali: nessun pacchetto "wiki".

## Web (una ricerca, pagine non aperte: licenza e ultima attività NON VERIFICATE)
- lucasastorian/llmwiki: app che scrive Markdown generato in `wiki/`, indice SQLite in `.llmwiki/`, non tocca i file originali. Usa un LLM.
- PyPI `llmwiki` (Hosuke/llmbase, v0.7.x): ingest di URL/PDF/file in `raw/`, compilati in wiki da LLM.
- manymore13/LLM_Wiki, junbjnnn/llm-wiki: pattern "raw/ -> wiki/" gestito da un LLM (spesso un agente come Claude Code).
- kytmanov/obsidian-llm-wiki-local: note Markdown -> wiki interlinkata, con LLM locali (es. Ollama) o cloud.
- "LLM Wiki" è anche un pattern generico (gist diffusi), non un unico strumento.

## Graphify
`graphify export wiki` emette articoli wiki dal grafo; con corpus code-only non serve LLM, ma i documenti richiedono estrazione semantica LLM. Plausibile confusione, non confermata.

## Raccomandazione D2
In questa iterazione niente LLM/chiavi: non usare llmwiki. Per i documenti usare lettura diretta dei file (titolo, intestazioni, link) senza generazione. Chiedere all'utente quale progetto intende (URL) prima di una futura iterazione; candidato locale più adatto: obsidian-llm-wiki-local con Ollama, da verificare.

Destinatario: chat principale.
