"use client";
// Pannello "Piano" (Focus Graphify C5.1–C5.4): "Adesso", ordine di lavoro, passi con i file e "Copia" per ogni passo.
import { useState } from "react";
import { Citta, PassoPiano, PianoCitta } from "@/lib/types";
import { FRASE_PAUSA } from "@/lib/piano";
import { NOMI_STATO } from "./Edifici";

const STATO_PASSO: Record<PassoPiano["stato"], string> = { dafare: "da fare", parziale: "in corso", chiarire: "da chiarire" };

/** Testo da passare a un agente di codice: palazzo, passo e file da cui partire. */
export function testoPasso(nome: string, passo: PassoPiano): string {
  const file = passo.file.length ? `\nFile da cui partire:\n${passo.file.map((f) => `- ${f}`).join("\n")}` : "";
  return `Palazzo «${nome}»: ${passo.testo}${file}`;
}

export function PannelloPiano({ citta, piano, inPausa, onSeleziona }: {
  citta: Citta;
  piano: PianoCitta;
  inPausa: boolean;
  onSeleziona: (id: string) => void;
}) {
  const [copiato, setCopiato] = useState<{ id: string; testo: string } | null>(null);
  if (inPausa) return <p className="nota">{FRASE_PAUSA}.</p>;
  const perId = Object.fromEntries(citta.progetti.map((p) => [p.id, p]));
  const conPassi = piano.ordine.filter((id) => perId[id] && !perId[id].nascosto && piano.palazzi[id]?.passi.length);

  async function copia(id: string, t: string) {
    try { await navigator.clipboard.writeText(t); setCopiato({ id, testo: "Copiato." }); }
    catch { setCopiato({ id, testo: "Non riesco a copiare: seleziona il testo e copialo a mano." }); }
  }

  return (
    <div className="piano">
      <p className="adesso-riga">
        {piano.adesso && perId[piano.adesso] ? (
          <>Adesso: <button className="link" type="button" onClick={() => onSeleziona(piano.adesso!)}><b>{perId[piano.adesso].nome}</b></button></>
        ) : "Nessun passo aperto: il piano è completo."}
      </p>
      <ol className="ordine-lavoro">
        {conPassi.map((id) => {
          const pp = piano.palazzi[id];
          return (
            <li key={id}>
              <button className="link" type="button" onClick={() => onSeleziona(id)}><b>{perId[id].nome}</b></button>
              <small> · L{pp.livello.effettivo} · {NOMI_STATO[pp.stato]}{perId[id].analisi?.mvp ? " · MVP" : ""}</small>
              <ul className="passi-piano">
                {pp.passi.map((x) => (
                  <li key={x.id} className={x.stato}>
                    <span>{x.testo} <small>({STATO_PASSO[x.stato]})</small></span>
                    {x.file.length > 0 && <span className="file-passo">{x.file.map((f) => <code key={f}>{f}</code>)}</span>}
                    <span className="azioni-riga">
                      <button className="btn piccolo" type="button" onClick={() => copia(x.id, testoPasso(perId[id].nome, x))}>Copia</button>
                      {copiato?.id === x.id && <span className="sotto" role="status">{copiato.testo}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
