---
type: community
cohesion: 0.13
members: 15
---

# P1 — Contratto "Quartieri da una cartella di progetto" (architect) — READY

**Cohesion:** 0.13 - loosely connected
**Members:** 15 nodes

## Members
- [[2. Route e moduli server (P2, P3)]] - document - agent-kit/reports/contratto-p1-quartieri.md
- [[2.1 Moduli condivisi]] - document - agent-kit/reports/contratto-p1-quartieri.md
- [[2.2 Abilitazione solo in locale (D1) — `srclibserverlocale.ts`]] - document - agent-kit/reports/contratto-p1-quartieri.md
- [[2.3 Validazione del percorso — `srclibserverpercorso.ts`]] - document - agent-kit/reports/contratto-p1-quartieri.md
- [[3. Riassunto deterministico del grafo (D8)]] - document - agent-kit/reports/contratto-p1-quartieri.md
- [[3.1 Normalizzazione]] - document - agent-kit/reports/contratto-p1-quartieri.md
- [[3.2 Aggregazione per file]] - document - agent-kit/reports/contratto-p1-quartieri.md
- [[3.3 File e community]] - document - agent-kit/reports/contratto-p1-quartieri.md
- [[3.5 Segnali D7 (`SegnaliProgetto`)]] - document - agent-kit/reports/contratto-p1-quartieri.md
- [[5. Id stabili e merge della rianalisi (D9) — `srclibrianalisi.ts` (P2, puro)]] - document - agent-kit/reports/contratto-p1-quartieri.md
- [[8. Ownership e ordine]] - document - agent-kit/reports/contratto-p1-quartieri.md
- [[9. Minacce e mitigazioni (C10.3) e rischi]] - document - agent-kit/reports/contratto-p1-quartieri.md
- [[P1 — Contratto Quartieri da una cartella di progetto (architect) — READY]] - document - agent-kit/reports/contratto-p1-quartieri.md
- [[Punti BLOCKED]] - document - agent-kit/reports/contratto-p1-quartieri.md
- [[contratto-p1-quartieri]] - document - agent-kit/reports/contratto-p1-quartieri.md

## Live Query (requires Dataview plugin)

```dataview
TABLE source_file, type FROM #community/P1__Contratto_Quartieri_da_una_cartella_di_progetto_architect__READY
SORT file.name ASC
```

## Connections to other communities
- 3 edges to [[_COMMUNITY_CittaView]]
- 2 edges to [[_COMMUNITY_progetto-grafo.ts]]
- 2 edges to [[_COMMUNITY_RelazioneFile]]
- 1 edge to [[_COMMUNITY_SegnaliProgetto]]
- 1 edge to [[_COMMUNITY_percorso.ts]]
- 1 edge to [[_COMMUNITY_graphify.ts]]
- 1 edge to [[_COMMUNITY_Punti di partenza nel codice (percorsi relativi alla radice; righe verificate al momento della stesura, ricontrollale prima _cee69616]]
- 1 edge to [[_COMMUNITY_File toccati (soltanto questi)]]
- 1 edge to [[_COMMUNITY_Incarico AIdeaCity — un solo mondo 3D con paesaggio ricco (montagne, laghi, fiumi, alberi)]]
- 1 edge to [[_COMMUNITY_leggiGrafo]]

## Top bridge nodes
- [[P1 — Contratto Quartieri da una cartella di progetto (architect) — READY]] - degree 12, connects to 4 communities
- [[2. Route e moduli server (P2, P3)]] - degree 8, connects to 4 communities
- [[5. Id stabili e merge della rianalisi (D9) — `srclibrianalisi.ts` (P2, puro)]] - degree 3, connects to 2 communities
- [[3. Riassunto deterministico del grafo (D8)]] - degree 6, connects to 1 community
- [[3.5 Segnali D7 (`SegnaliProgetto`)]] - degree 2, connects to 1 community