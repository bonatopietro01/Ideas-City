"use client";
// Pannello del contesto (contratto P1 §8.1): stato, milestone, prossimo passo, errori per riga e "Copia prompt".
// L'app non scrive mai il file di contesto: il prompt si copia e lo si salva a mano.
import { useMemo, useState } from "react";
import { differenzeContesto, differenzeVuote, milestoneAttiva, promptAggiornaContesto, RIGHE_CONSIGLIATE_CONTESTO, risolviPalazzo, verificaConCitta } from "@/lib/contesto";
import { Citta, PianoCitta } from "@/lib/types";
import { cartellaDi, copiaNegliAppunti } from "./progetto-client";
import { EsitoCopia, Modale } from "./ui";

export function statoContesto(c: Citta): "valido" | "incompleto" | "assente" {
  const d = c.contesto?.dati;
  if (!c.contesto || !d || c.contesto.impronta === null) return "assente";
  return d.valido ? "valido" : "incompleto";
}

const ETICHETTA = { valido: "Valido", incompleto: "Contesto incompleto", assente: "Manca il file" } as const;

export function PannelloContesto({ citta, piano, prompt, onChiudi }: { citta: Citta; piano: PianoCitta; prompt: string | null; onChiudi: () => void }) {
  const [copiato, setCopiato] = useState<{ ok: boolean; testo: string; contenuto: string } | null>(null);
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

  // C15.5: differenze contesto ↔ grafo, ricalcolate a ogni render (senza stato salvato)
  const diff = useMemo(() => differenzeContesto(citta, piano), [citta, piano]);
  const allineato = differenzeVuote(diff);
  const promptAgg = useMemo(() => (allineato ? null : promptAggiornaContesto(citta, piano, diff)), [allineato, citta, piano, diff]);
  const [copiatoAgg, setCopiatoAgg] = useState<{ ok: boolean; testo: string; contenuto: string } | null>(null);
  // "Prossimo passo": da PROGRESSO.md se c'è ed è valido, altrimenti da CONTESTO.md (§9.2)
  const prog = citta.lavoro?.progresso;
  const prossimo = prog?.impronta && prog.dati?.valido && prog.dati.prossimo ? { testo: prog.dati.prossimo, da: "PROGRESSO.md" } : d?.prossimo ? { testo: d.prossimo, da: file } : null;
  const nomeMs = (id: string) => d?.milestone.find((m) => m.id === id)?.titolo ?? "";
  const titoloVoce = (id: string) => citta.gantt?.voci.find((v) => v.id === id)?.titolo ?? id;

  async function copia() {
    if (!prompt) return;
    const ok = await copiaNegliAppunti(prompt);
    setCopiato({ ok, testo: ok ? "Prompt copiato." : "Non riesco a copiare: il testo qui sotto è selezionato, copialo a mano (Ctrl+C).", contenuto: prompt });
  }

  return (
    <Modale titolo="Contesto della città" onChiudi={onChiudi} largo>
      <div className="modulo contesto">
        <p><span className={`pill stato-${stato}`}>{ETICHETTA[stato]}</span> <code>{file}</code>
          {d?.righe !== undefined && stato !== "assente" && <span className={`nota righe-contesto${d.righe > RIGHE_CONSIGLIATE_CONTESTO ? " lungo" : ""}`}> · {d.righe} righe (consigliate &lt; {RIGHE_CONSIGLIATE_CONTESTO})</span>}
        </p>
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

        {prossimo && <div className="sez"><h3>Prossimo passo <small className="nota">da {prossimo.da}</small></h3><div className="prossimo">{prossimo.testo}</div></div>}

        {errori.length > 0 && (
          <div className="sez">
            <h3>Da sistemare nel file</h3>
            <ul className="avvisi">
              {errori.map((e, i) => <li key={i} className={e.gravita}>{e.riga > 0 ? `riga ${e.riga}: ` : ""}{e.messaggio}</li>)}
            </ul>
          </div>
        )}

        {stato === "valido" && (
          <div className="sez">
            <h3>Contesto e grafo</h3>
            {allineato ? <p className="nota">Il contesto è allineato al grafo.</p> : (
              <>
                <ul className="avvisi differenze">
                  {diff.nuovi.map((x) => <li key={`n${x.palazzo}`} className="avviso">Palazzo senza milestone: {x.nome}</li>)}
                  {diff.spariti.map((x) => <li key={`s${x.milestone}`} className="avviso">{x.milestone} {nomeMs(x.milestone)}: il palazzo «{x.palazzo}» non c&apos;è più</li>)}
                  {diff.livelli.map((x) => <li key={`l${x.palazzo}`} className="avviso">{x.nome}: livello {x.contesto} nel contesto, {x.stima} dal codice</li>)}
                  {diff.disallineate.map((x) => <li key={`d${x.voce}`} className="avviso">Segna [x] su {x.milestone} in {file}, o lascia che lo faccia l&apos;agente con aggiorna-contesto (voce «{titoloVoce(x.voce)}» fatta).</li>)}
                </ul>
                {promptAgg && (
                  <>
                    <div className="azioni-riga">
                      <button className="btn primario" type="button" onClick={async () => { const ok = await copiaNegliAppunti(promptAgg); setCopiatoAgg({ ok, testo: ok ? "Prompt copiato." : "Non riesco a copiare: il testo qui sotto è selezionato, copialo a mano (Ctrl+C).", contenuto: promptAgg }); }}>Copia prompt per aggiornare il contesto</button>
                      <EsitoCopia esito={copiatoAgg} />
                    </div>
                    <details><summary>Vedi il prompt di aggiornamento</summary><pre className="anteprima">{promptAgg}</pre></details>
                  </>
                )}
              </>
            )}
          </div>
        )}

        <div className="sez">
          <h3>Prompt per creare il contesto</h3>
          {prompt ? (
            <>
              <div className="azioni-riga"><button className={`btn${stato !== "valido" ? " primario" : ""}`} type="button" onClick={copia}>Copia prompt per creare il contesto</button></div><EsitoCopia esito={copiato} />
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
