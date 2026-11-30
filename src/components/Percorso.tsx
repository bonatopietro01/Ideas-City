"use client";
// Percorso a quattro passi della città (contratto contesto-gantt §9.1, C15.1): 1 Grafo → 2 Contesto → 3 Gantt → 4 Agente.
import type { IdPasso, PassoPercorso } from "@/lib/passi-citta";

const NOMI: Record<IdPasso, string> = { grafo: "Grafo", contesto: "Contesto", gantt: "Gantt", agente: "Agente" };
const SEGNO = { fatto: "✓", attivo: "●", "da-fare": "○" } as const;
const STATO = { fatto: "fatto", attivo: "da fare adesso", "da-fare": "da fare" } as const;

export function Percorso({ passi, onApri, disabilitati }: {
  passi: PassoPercorso[];
  onApri: (id: IdPasso) => void;
  /** passi non apribili (es. grafo senza app locale), con il motivo */
  disabilitati?: Partial<Record<IdPasso, string>>;
}) {
  return (
    <nav className="percorso" aria-label="Percorso della città">
      <ol>
        {passi.map((p, i) => {
          const no = disabilitati?.[p.id];
          return (
            <li key={p.id}>
              {i > 0 && <span className="freccia" aria-hidden="true">→</span>}
              <button type="button" className={`passo-percorso ${p.stato}${p.stato === "attivo" ? " attivo" : ""}`}
                aria-current={p.stato === "attivo" ? "step" : undefined} onClick={() => onApri(p.id)} disabled={!!no}
                title={no ?? p.motivo}>
                <span className="segno" aria-hidden="true">{SEGNO[p.stato]}</span>
                <span className="numero">{p.numero}</span> {NOMI[p.id]}
                <span className="sr-only">: {STATO[p.stato]}. {no ?? p.motivo}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
