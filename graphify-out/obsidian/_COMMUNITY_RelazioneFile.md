---
type: community
cohesion: 0.22
members: 11
---

# RelazioneFile

**Cohesion:** 0.22 - loosely connected
**Members:** 11 nodes

## Members
- [[3.4 Budget e serializzazione]] - document - agent-kit/reports/contratto-p1-quartieri.md
- [[4. Agenti Claude (P3) — `srclibserverprompt-progetto.ts` + route §2.7]] - document - agent-kit/reports/contratto-p1-quartieri.md
- [[4.1 Schema dell'analisi]] - document - agent-kit/reports/contratto-p1-quartieri.md
- [[4.2 Post-elaborazione deterministica (`postAnalisi(out, ctx) Proposta`)]] - document - agent-kit/reports/contratto-p1-quartieri.md
- [[4.3 Fase idee]] - document - agent-kit/reports/contratto-p1-quartieri.md
- [[ContestoAnalisi]] - code - src/lib/server/prompt-progetto.ts
- [[FileRiassunto]] - code - src/lib/progetto.ts
- [[InfoPacchetto]] - code - src/lib/progetto.ts
- [[IngressoRiassunto]] - code - src/lib/server/progetto-grafo.ts
- [[ProgettoPreparato]] - code - src/lib/server/progetto-grafo.ts
- [[RelazioneFile]] - code - src/lib/progetto.ts

## Live Query (requires Dataview plugin)

```dataview
TABLE source_file, type FROM #community/RelazioneFile
SORT file.name ASC
```

## Connections to other communities
- 5 edges to [[_COMMUNITY_progetto-grafo.ts]]
- 4 edges to [[_COMMUNITY_File toccati (soltanto questi)]]
- 3 edges to [[_COMMUNITY_prompt-progetto.ts]]
- 3 edges to [[_COMMUNITY_progetto.ts]]
- 3 edges to [[_COMMUNITY_SegnaliProgetto]]
- 2 edges to [[_COMMUNITY_segnali.ts]]
- 2 edges to [[_COMMUNITY_P1 — Contratto Quartieri da una cartella di progetto (architect) — READY]]
- 1 edge to [[_COMMUNITY_CittaView.tsx]]
- 1 edge to [[_COMMUNITY_Punti di partenza nel codice (percorsi relativi alla radice; righe viste nella stesura, ricontrollale per nome prima di modificare)]]
- 1 edge to [[_COMMUNITY_edificio]]
- 1 edge to [[_COMMUNITY_erroreAI]]

## Top bridge nodes
- [[RelazioneFile]] - degree 9, connects to 5 communities
- [[FileRiassunto]] - degree 8, connects to 4 communities
- [[InfoPacchetto]] - degree 6, connects to 4 communities
- [[ProgettoPreparato]] - degree 5, connects to 3 communities
- [[IngressoRiassunto]] - degree 5, connects to 2 communities