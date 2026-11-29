"use client";
// Pannello "Edifici" (Focus Graphify C4.1–C4.3): una riga per palazzo visibile, ordinata per piano o per livello.
// Legge solo il PianoCitta già calcolato da CittaView: nessuna chiamata al server.
import { useState } from "react";
import { Citta, LivelloPalazzo, PianoCitta, StatoPalazzo } from "@/lib/types";
import { FRASE_PAUSA } from "@/lib/piano";

export const NOMI_STATO: Record<StatoPalazzo, string> = { fatto: "fatto", "in-corso": "in corso", "da-fare": "da fare", "da-chiarire": "da chiarire" };
export const NOMI_FONTE: Record<LivelloPalazzo["fonte"], string> = { stima: "stima locale", contesto: "dal contesto", utente: "corretto" };

export function Edifici({ citta, piano, inPausa, sel, onSeleziona }: {
  citta: Citta;
  piano: PianoCitta;
  inPausa: boolean;
  sel: string | null;
  onSeleziona: (id: string) => void;
}) {
  const [ordine, setOrdine] = useState<"piano" | "livello">("piano");
  if (inPausa) return <p className="nota">{FRASE_PAUSA}.</p>;
  const perId = Object.fromEntries(citta.progetti.map((p) => [p.id, p]));
  const ids = piano.ordine.filter((id) => perId[id] && !perId[id].nascosto && piano.palazzi[id]);
  const righe = ordine === "piano" ? ids
    : [...ids].sort((a, b) => piano.palazzi[a].livello.effettivo - piano.palazzi[b].livello.effettivo || ids.indexOf(a) - ids.indexOf(b));
  if (!righe.length) return <p className="nota">Nessun palazzo visibile.</p>;

  return (
    <div className="edifici">
      <div className="segmenti mini-seg" role="radiogroup" aria-label="Ordina gli edifici">
        <button type="button" role="radio" aria-checked={ordine === "piano"} onClick={() => setOrdine("piano")}>Piano</button>
        <button type="button" role="radio" aria-checked={ordine === "livello"} onClick={() => setOrdine("livello")}>Livello</button>
      </div>
      <ul className="righe-edifici">
        {righe.map((id) => {
          const p = perId[id];
          const pp = piano.palazzi[id];
          const s = p.analisi?.segnali;
          const primo = pp.passi[0];
          return (
            <li key={id}>
              <button type="button" aria-pressed={sel === id} onClick={() => onSeleziona(id)}>
                <span className="testa">
                  <i style={{ background: p.colore }} aria-hidden="true" />
                  <b>{p.nome}</b>
                  {piano.adesso === id && <span className="pill adesso">adesso</span>}
                  <span className={`stato-palazzo ${pp.stato}`}>{NOMI_STATO[pp.stato]}</span>
                </span>
                <span className="dati">
                  L{pp.livello.effettivo} · {NOMI_FONTE[pp.livello.fonte]}
                  {" · "}{s ? s.file : p.fonti.length} file
                  {" · "}{s ? (s.coperti > 0 ? "test sì" : "test no") : "test ?"}
                  {s && s.todo > 0 ? ` · ${s.todo} TODO` : ""}
                </span>
                {primo && <span className="primo">{primo.testo}</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
