"use client";
// "Aggiungi un'idea" (contratto P1 §8.1, §8.2): stima locale di dove si integra, poi Accetta o Scarta.
// Con un palazzo già fissato (Focus Graphify C7.1–C7.2) la collocazione si stima con collocaIdea sul piano.
import { useState } from "react";
import { collocaIdea, stimaIdea, StimaIdea } from "@/lib/idee-locali";
import { nuovoId, oggi } from "@/lib/mondo";
import { Citta, Idea, IntegrazioneIdea, PianoCitta } from "@/lib/types";
import { Modale } from "./ui";

type Collocazione = NonNullable<IntegrazioneIdea["collocazione"]>;
export const NOMI_COLLOCAZIONE: Record<Collocazione, string> = { passo: "in un passo esistente", nuovo: "nuovo passo", mvp: "nell'MVP", dopo: "dopo l'MVP" };

type Stima = Omit<StimaIdea, "punteggio"> & { collocazione?: Collocazione; passo?: string | null };

export function AggiungiIdea({ citta, onAccetta, onChiudi, palazzo, piano }: {
  citta: Citta;
  onAccetta: (idea: Idea, palazzo: string | null) => void;
  onChiudi: () => void;
  /** palazzo già fissato: l'idea si collega a quello, non a un'ipotesi */
  palazzo?: string;
  piano?: PianoCitta;
}) {
  const [testo, setTesto] = useState("");
  const [stima, setStima] = useState<Stima | null>(null);
  const [copiato, setCopiato] = useState<string | null>(null);
  const nome = (id: string | null | undefined) => (id && citta.progetti.find((p) => p.id === id)?.nome) || null;
  const milestone = (id: string | null) => citta.contesto?.dati?.milestone.find((m) => m.id === id);

  function stimaDi(x: string): Stima {
    if (!palazzo || !piano) return stimaIdea(x, citta);
    const c = collocaIdea(x, citta, palazzo, piano);
    const mvp = !!citta.progetti.find((p) => p.id === palazzo)?.analisi?.mvp;
    return {
      palazzo, milestone: c.collocazione === "passo" ? null : "nuova", mvp: c.collocazione !== "dopo" && mvp,
      file: c.file, motivo: c.motivo, riga: c.riga, collocazione: c.collocazione, passo: c.passo,
    };
  }

  function accetta() {
    if (!stima || !testo.trim()) return;
    const idea: Idea = {
      id: nuovoId("i"), testo: testo.trim(), data: oggi(), usata: false,
      integrazione: {
        palazzo: stima.palazzo, milestone: stima.milestone, mvp: stima.mvp, file: stima.file, stimata: new Date().toISOString(),
        ...(stima.collocazione ? { collocazione: stima.collocazione } : {}),
        ...(stima.passo ? { passo: stima.passo } : {}),
      },
    };
    onAccetta(idea, stima.palazzo);
  }

  async function copiaRiga(r: string) {
    try { await navigator.clipboard.writeText(r); setCopiato("Riga copiata: incollala nella sezione Milestone del file di contesto."); }
    catch { setCopiato("Non riesco a copiare: seleziona la riga e copiala a mano."); }
  }

  const passoScelto = stima?.passo && palazzo ? piano?.palazzi[palazzo]?.passi.find((x) => x.id === stima.passo) : undefined;

  return (
    <Modale titolo={palazzo ? `Aggiungi un'idea a ${nome(palazzo) ?? "questo palazzo"}` : "Aggiungi un'idea"} onChiudi={onChiudi} largo>
      <div className="modulo">
        <form className="riga-idea" onSubmit={(e) => { e.preventDefault(); if (testo.trim()) { setStima(stimaDi(testo.trim())); setCopiato(null); } }}>
          <input aria-label="La tua idea" value={testo} onChange={(e) => { setTesto(e.target.value); setStima(null); }} placeholder="Scrivi la tua idea" />
          <button className="btn primario" type="submit" disabled={!testo.trim()}>Dove va?</button>
        </form>

        {stima && (
          <div className="sez stima">
            <h3>Dove si integra <span className="pill">stima locale</span></h3>
            <ul className="reg">
              <li>Palazzo: <b>{nome(stima.palazzo) ?? "nessuno, resta tra le idee della città"}</b></li>
              {stima.collocazione ? (
                <li>Nel piano: <b>{NOMI_COLLOCAZIONE[stima.collocazione]}{passoScelto ? ` · ${passoScelto.testo}` : ""}</b></li>
              ) : (
                <li>Milestone: <b>{stima.milestone === "nuova" ? "nuova milestone" : stima.milestone ? `${stima.milestone} ${milestone(stima.milestone)?.titolo ?? ""}` : "nessuna (contesto non valido)"}</b></li>
              )}
              <li>{stima.mvp ? "Fa parte dell'MVP" : "Viene dopo l'MVP"}</li>
              {stima.file.length > 0 && <li>File: {stima.file.map((f) => <code key={f}>{f} </code>)}</li>}
            </ul>
            {stima.collocazione && <p className="nota">Finché non entra nel contesto, l&apos;idea resta un passo da chiarire (impalcatura rossa).</p>}
            {stima.motivo && <p className="nota">{stima.motivo}</p>}
            {stima.riga && (
              <div className="sez">
                <p className="nota">Per aggiungerla al contesto copia questa riga nel file:</p>
                <pre className="anteprima">{stima.riga}</pre>
                <div className="azioni-riga">
                  <button className="btn piccolo" type="button" onClick={() => copiaRiga(stima.riga!)}>Copia riga</button>
                  {copiato && <span className="sotto" role="status">{copiato}</span>}
                </div>
              </div>
            )}
            <div className="azioni-riga">
              <span style={{ flex: 1 }} />
              <button className="btn" type="button" onClick={onChiudi}>Scarta</button>
              <button className="btn primario" type="button" onClick={accetta}>Accetta</button>
            </div>
          </div>
        )}
      </div>
    </Modale>
  );
}
