---
type: community
cohesion: 0.20
members: 11
---

# leggiGrafo

**Cohesion:** 0.20 - loosely connected
**Members:** 11 nodes

## Members
- [[2.5 Esclusioni e `node_modules` senza `.gitignore` (C10.2)]] - document - agent-kit/reports/contratto-p1-quartieri.md
- [[Checkpoint P2b — backend (2026-11-26)]] - document - agent-kit/reports/checkpoint-p2b-backend.md
- [[Deviazioni]] - document - agent-kit/reports/checkpoint-p2b-backend.md
- [[Esclusioni (§2.5)]] - document - agent-kit/reports/checkpoint-p2b-backend.md
- [[Firme usate da P3]] - document - agent-kit/reports/checkpoint-p2b-backend.md
- [[PercorsoValido]] - code - src/lib/server/percorso.ts
- [[Rischi da verificare]] - document - agent-kit/reports/checkpoint-p2b-backend.md
- [[checkpoint-p2b-backend]] - document - agent-kit/reports/checkpoint-p2b-backend.md
- [[conf()]] - code - src/lib/server/progetto-grafo.ts
- [[leggiGrafo()]] - code - src/lib/server/progetto-grafo.ts
- [[normalizzaFile()]] - code - src/lib/server/progetto-grafo.ts

## Live Query (requires Dataview plugin)

```dataview
TABLE source_file, type FROM #community/leggiGrafo
SORT file.name ASC
```

## Connections to other communities
- 7 edges to [[_COMMUNITY_progetto-grafo.ts]]
- 3 edges to [[_COMMUNITY_ideeroute.ts]]
- 3 edges to [[_COMMUNITY_percorso.ts]]
- 1 edge to [[_COMMUNITY_P1 — Contratto Quartieri da una cartella di progetto (architect) — READY]]

## Top bridge nodes
- [[leggiGrafo()]] - degree 11, connects to 3 communities
- [[2.5 Esclusioni e `node_modules` senza `.gitignore` (C10.2)]] - degree 3, connects to 2 communities
- [[Checkpoint P2b — backend (2026-11-26)]] - degree 6, connects to 1 community
- [[PercorsoValido]] - degree 2, connects to 1 community
- [[conf()]] - degree 2, connects to 1 community