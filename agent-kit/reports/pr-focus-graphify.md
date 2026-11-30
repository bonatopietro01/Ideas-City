## Cosa cambia
- **Solo progetti di codice con Graphify.** Documenti, attività ed export Obsidian sono in pausa (`src/lib/funzioni.ts`): le route rispondono 410 e le città già salvate restano in sola lettura.
- **Pianificazione:**
  - livello stimato dal codice (0–5, correggibile a mano);
  - pannello Edifici;
  - piano con il palazzo su cui lavorare adesso e i file da cui partire;
  - idee collocate per palazzo.
- **Scena:**
  - impalcature anche senza `CONTESTO.md`;
  - altezza dei palazzi in base alla loro dimensione nel grafo (2–12 piani);
  - piani illuminati in base al livello.
- **Layout:**
  - collegamenti che passano per vicoli e strade senza attraversare gli edifici, con rilievo, frecce di direzione ed evidenziazione al clic;
  - spiaggia continua.
- **Sei stili nuovi:** savana, polo, cinese, russo, americano, italiano.
- **Grafo veloce:**
  - vista per palazzi immediata, in SVG;
  - grafo completo con le posizioni calcolate una volta e salvate in `graphify-out/`;
  - collegamenti pesati e colorati.
- README aggiornato.

## Verifiche
- `npx tsc --noEmit` e `npm run lint`: nessun errore.
- Review del codice: APPROVED, con 3 rilievi minori (`agent-kit/reports/review-fg-p6.md`).
- Nel browser:
  - creazione della città da IdeasCity in stile Italiano;
  - pannello Edifici e piano;
  - vista del grafo per palazzi e dettaglio del palazzo.

## Non verificato
- Grafo completo dentro l'iframe e link "Apri in una scheda": il pannello del browser usato per le prove li blocca (403), vanno provati in Chrome.
- A schermo: inquadratura della camera, collegamenti e spiaggia, gli altri cinque stili, la vista mobile e reduced-motion.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
