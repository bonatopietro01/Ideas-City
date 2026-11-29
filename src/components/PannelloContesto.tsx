"use client";
// Pannello del contesto (contratto P1 §8.1): stato, milestone, prossimo passo, errori per riga e "Copia prompt".
// L'app non scrive mai il file di contesto: il prompt si copia e lo si salva a mano.
import { useState } from "react";
import { milestoneAttiva, risolviPalazzo, verificaConCitta } from "@/lib/contesto";
import { Citta } from "@/lib/types";
import { cartellaDi } from "./progetto-client";
import { Modale } from "./ui";

export function statoContesto(c: Citta): "valido" | "incompleto" | "assente" {
  const d = c.contesto?.dati;
  if (!c.contesto || !d || c.contesto.impronta === null) return "assente";
  return d.valido ? "valido" : "incompleto";
}

const ETICHETTA = { valido: "Valido", incompleto: "Contesto incompleto", assente: "Manca il file" } as const;

export function PannelloContesto({ citta, prompt, onChiudi }: { citta: Citta; prompt: string | null; onChiudi: () => void }) {
  const [copiato, setCopiato] = useState<string | null>(null);
  const d = citta.contesto?.dati ?? null;
  const stato = statoContesto(citta);
  const attiva = d ? milestoneAttiva(d) : null;
  const errori = d ? [...d.errori, ...verificaConCitta(d, citta)].sort((a, b) => a.riga - b.riga) : [];
  const nomePalazzo = (ref?: string) => {
    if (!ref) return null;
    const id = risolviPalazzo(ref, citta.progetti);
    return citta.progetti.find((p) => p.id === id)?.nome ?? ref;
  };
  const file = citta.contesto?.file ?? "CONTESTO.md";

  async function copia() {
    if (!prompt) return;
    try { await navigator.clipboard.writeText(prompt); setCopiato("Prompt copiato."); }
    catch { setCopiato("Non riesco a copiare: seleziona il testo qui sotto e copialo a mano."); }
  }

  return (
    <Modale titolo="Contesto della città" onChiudi={onChiudi} largo>
      <div className="modulo contesto">
        <p><span className={`pill stato-${stato}`}>{ETICHETTA[stato]}</span> <code>{file}</code></p>
        {stato !== "valido" && <p className="avviso">Completa il contesto per attivare l&apos;avanzamento.</p>}

        {d && d.obiettivo && <div className="sez"><h3>Obiettivo</h3><p>{d.obiettivo}</p></div>}

        {d && d.milestone.length > 0 && (
          <div className="sez">
            <h3>Milestone · {d.milestone.filter((m) => m.fatta).length} di {d.milestone.length} fatte</h3>
            <ul className="milestone">
              {d.milestone.map((m) => (
                <li key={m.id} className={attiva?.id === m.id ? "attiva" : ""}>
                  <span aria-label={m.fatta ? "fatta" : "da fare"}>{m.fatta ? "✓" : "○"}</span>
                  <span><b>{m.id} {m.titolo}</b>{attiva?.id === m.id && <small> · adesso</small>}
                    <small>Fatta quando: {m.criterio}{m.palazzo ? ` · palazzo: ${nomePalazzo(m.palazzo)}` : ""}</small>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {d && d.prossimo && <div className="sez"><h3>Prossimo passo</h3><div className="prossimo">{d.prossimo}</div></div>}

        {errori.length > 0 && (
          <div className="sez">
            <h3>Da sistemare nel file</h3>
            <ul className="avvisi">
              {errori.map((e, i) => <li key={i} className={e.gravita}>{e.riga > 0 ? `riga ${e.riga}: ` : ""}{e.messaggio}</li>)}
            </ul>
          </div>
        )}

        <div className="sez">
          <h3>Prompt per scrivere il contesto</h3>
          {prompt ? (
            <>
              <div className="azioni-riga"><button className="btn primario" type="button" onClick={copia}>Copia prompt</button>{copiato && <span className="sotto" role="status">{copiato}</span>}</div>
              <p className="nota">
                Incollalo in un assistente, poi salva la risposta come <code>{file}</code>
                {citta.origine ? <> in <code className="percorso">{cartellaDi(citta.origine)}</code></> : null}. L&apos;app non scrive il file.
              </p>
              <details><summary>Vedi il prompt</summary><pre className="anteprima">{prompt}</pre></details>
            </>
          ) : (
            <p className="nota">{citta.origine ? "Il prompt arriva quando l'app legge la cartella: usa “Aggiorna dalla cartella”." : "Collega una cartella o un file per avere il prompt."}</p>
          )}
        </div>
      </div>
    </Modale>
  );
}
