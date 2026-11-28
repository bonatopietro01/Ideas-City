---
type: community
cohesion: 0.50
members: 5
---

# SegnaliProgetto

**Cohesion:** 0.50 - moderately connected
**Members:** 5 nodes

## Members
- [[AnalisiEdificio]] - code - src/lib/types.ts
- [[Evidenza]] - code - src/lib/types.ts
- [[Lavoro]] - code - src/lib/server/prompt-progetto.ts
- [[SegnaliProgetto]] - code - src/lib/progetto.ts
- [[StatoDeploy]] - code - src/lib/types.ts

## Live Query (requires Dataview plugin)

```dataview
TABLE source_file, type FROM #community/SegnaliProgetto
SORT file.name ASC
```

## Connections to other communities
- 7 edges to [[_COMMUNITY_CittaView.tsx]]
- 5 edges to [[_COMMUNITY_prompt-progetto.ts]]
- 3 edges to [[_COMMUNITY_RelazioneFile]]
- 3 edges to [[_COMMUNITY_progetto.ts]]
- 3 edges to [[_COMMUNITY_mondo.ts]]
- 2 edges to [[_COMMUNITY_segnali.ts]]
- 1 edge to [[_COMMUNITY_progetto-grafo.ts]]
- 1 edge to [[_COMMUNITY_File toccati (soltanto questi)]]
- 1 edge to [[_COMMUNITY_P1 — Contratto Quartieri da una cartella di progetto (architect) — READY]]

## Top bridge nodes
- [[SegnaliProgetto]] - degree 11, connects to 7 communities
- [[Evidenza]] - degree 7, connects to 5 communities
- [[StatoDeploy]] - degree 8, connects to 4 communities
- [[AnalisiEdificio]] - degree 4, connects to 3 communities
- [[Lavoro]] - degree 6, connects to 2 communities