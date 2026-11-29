"use client";
// Dopo l'analisi: mostra gli edifici trovati, divisi per ambito, e chiede come creare le città.
// Con una rianalisi mostra invece le differenze con la città, da accettare una per una.
import { useMemo, useState } from "react";
import { aggiornaCitta, aggiornaOrigine, applicaProposta, Gruppo } from "@/lib/mondo";
import { applicaRianalisi } from "@/lib/rianalisi";
import { AMBITI, ELENCO_AMBITI, STILI } from "@/lib/stili";
import { Ambito, Differenza, Mondo, Progetto, Proposta, StatoDeploy, Stile } from "@/lib/types";
import { BadgeAmbito, SceltaStile } from "./ui";

const DEPLOY: Record<StatoDeploy, string> = { si: "online", no: "non online", "non-determinabile": "online da verificare" };
const CAMPI: Record<NonNullable<Differenza["campi"]>[number], string> = {
  breve: "descrizione", fonti: "file", livello: "livello", prossimo: "prossimo passo", deploy: "online",
  lacune: "cose mancanti", tappe: "tappe", collegamenti: "collegamenti", monumento: "monumento",
};

/** "Feature · L2 · online da verificare" per gli edifici analizzati, altrimenti la riga di sempre. */
export function rigaEdificio(p: Progetto): string {
  if (p.analisi) {
    const a = p.analisi;
    return `${a.genere === "pagina" ? "Pagina" : "Feature"} · L${p.livello} · ${DEPLOY[a.deploy]}${a.mvp ? "" : " · fuori MVP"}`;
  }
  return p.monumento ? `Attività · ${p.monumento.etichetta}` : `${p.tipo === "attivita" ? "Attività" : "Palazzo"} · L${p.livello}`;
}

export function PropostaView({ proposta, mondo, onFatto, onAnnulla, destinazione }: {
  proposta: Proposta; mondo: Mondo; onFatto: (m: Mondo) => void; onAnnulla: () => void;
  /** città esistente (senza origine) a cui collegare la cartella: preselezionata come destinazione */
  destinazione?: string;
}) {
  if (proposta.rianalisi) return <Differenze proposta={proposta} mondo={mondo} onFatto={onFatto} onAnnulla={onAnnulla} />;
  return <NuoveCitta proposta={proposta} mondo={mondo} onFatto={onFatto} onAnnulla={onAnnulla} destinazione={destinazione} />;
}

function NuoveCitta({ proposta, mondo, onFatto, onAnnulla, destinazione }: { proposta: Proposta; mondo: Mondo; onFatto: (m: Mondo) => void; onAnnulla: () => void; destinazione?: string }) {
  // gli edifici fuori MVP partono esclusi: l'utente li può rimettere
  const [assegna, setAssegna] = useState<Record<string, Ambito | "">>(() => {
    const esclusi = new Set(proposta.esclusi ?? []);
    return Object.fromEntries(proposta.progetti.map((p) => [p.id, esclusi.has(p.id) ? "" : p.ambito]));
  });
  const [gruppi, setGruppi] = useState<Record<Ambito, Omit<Gruppo, "progetti" | "ambito">>>(() => {
    const g = {} as Record<Ambito, Omit<Gruppo, "progetti" | "ambito">>;
    const ambitiUsati = new Set(proposta.progetti.map((p) => p.ambito));
    for (const a of ELENCO_AMBITI) {
      const conta: Record<string, number> = {};
      proposta.progetti.filter((p) => p.ambito === a).forEach((p) => p.stile && (conta[p.stile] = (conta[p.stile] ?? 0) + 1));
      const stile = (Object.entries(conta).sort((x, y) => y[1] - x[1])[0]?.[0] as Stile) ?? AMBITI[a].stile;
      // una cartella di progetto con un solo ambito: la città prende il nome del progetto
      const nome = proposta.origine && ambitiUsati.size === 1 ? proposta.nome : `${AMBITI[a].nome} · ${proposta.nome}`;
      const dest = destinazione && mondo.citta.some((c) => c.id === destinazione) ? destinazione : "nuova";
      g[a] = { includi: true, nome, stile, destinazione: dest };
    }
    return g;
  });
  const [stileAperto, setStileAperto] = useState<Ambito | null>(null);

  const perAmbito = useMemo(() => {
    const r = {} as Record<Ambito, typeof proposta.progetti>;
    ELENCO_AMBITI.forEach((a) => (r[a] = proposta.progetti.filter((p) => assegna[p.id] === a)));
    return r;
  }, [assegna, proposta]);
  const esclusi = proposta.progetti.filter((p) => !assegna[p.id]);
  const attivi = ELENCO_AMBITI.filter((a) => perAmbito[a].length);
  const daCreare = attivi.filter((a) => gruppi[a].includi);
  const nuove = daCreare.filter((a) => gruppi[a].destinazione === "nuova").length;

  // una città collegata a un'altra cartella non può ricevere edifici di questa
  const altraCartella = (c: Mondo["citta"][number]) => !!proposta.origine && !!c.origine && c.origine.percorso !== proposta.origine.percorso;

  const set = (a: Ambito, v: Partial<Omit<Gruppo, "progetti" | "ambito">>) => setGruppi((g) => ({ ...g, [a]: { ...g[a], ...v } }));

  function crea() {
    const lista: Gruppo[] = attivi.map((a) => ({ ...gruppi[a], ambito: a, progetti: perAmbito[a].map((p) => p.id) }));
    onFatto(applicaProposta(mondo, proposta, lista));
  }

  const etichetta = !daCreare.length ? "Crea la città" : nuove === 0 ? "Aggiungi i palazzi" : nuove === 1 ? "Crea la città" : `Crea ${nuove} città`;

  return (
    <main className="pagina">
      <header className="pagina-top">
        <div>
          <h1>Ho trovato {proposta.progetti.length} palazzi</h1>
          <p className="sotto">
            {proposta.origine ? (
              <>Dalla cartella <b>{proposta.origine.nome}</b>: {proposta.progetti.length - esclusi.length} inclusi, {esclusi.length} esclusi (fuori MVP o tolti da te). </>
            ) : (
              <>{proposta.progetti.filter((p) => p.tipo === "progetto").length} progetti e {proposta.progetti.filter((p) => p.tipo === "attivita").length} attività in {attivi.length} ambiti. </>
            )}
            Controlla e premi il pulsante: puoi spostare un palazzo in un altro ambito, escluderlo o rimetterlo.
          </p>
        </div>
        <div className="azioni-riga">
          <button className="btn" type="button" onClick={onAnnulla}>Annulla</button>
          <button className="btn primario" type="button" onClick={crea} disabled={!daCreare.length}>{etichetta}</button>
        </div>
      </header>

      <div className="gruppi">
        {attivi.map((a) => {
          const g = gruppi[a];
          return (
            <section key={a} className={`gruppo${g.includi ? "" : " spento"}`} style={{ ["--c" as string]: AMBITI[a].colore }}>
              <header>
                <label className="opzione"><input type="checkbox" checked={g.includi} onChange={(e) => set(a, { includi: e.target.checked })} /><BadgeAmbito ambito={a} /></label>
                <span className="sotto">{perAmbito[a].length} palazzi</span>
              </header>
              <div className="campi">
                <label>Dove
                  <select value={g.destinazione} onChange={(e) => set(a, { destinazione: e.target.value })}>
                    <option value="nuova">Nuova città</option>
                    {mondo.citta.map((c) => (
                      <option key={c.id} value={c.id} disabled={altraCartella(c)}>
                        Aggiungi a: {c.nome}{altraCartella(c) ? " (collegata a un'altra cartella)" : ""}
                      </option>
                    ))}
                  </select>
                </label>
                {g.destinazione === "nuova" && <label>Nome della città<input value={g.nome} onChange={(e) => set(a, { nome: e.target.value })} /></label>}
                {g.destinazione === "nuova" && (
                  <div>
                    <span className="etichetta">Stile delle case</span>
                    <button type="button" className="btn piccolo" onClick={() => setStileAperto(stileAperto === a ? null : a)}>{STILI[g.stile].nome} · cambia</button>
                    {stileAperto === a && <SceltaStile valore={g.stile} onChange={(s) => { set(a, { stile: s }); setStileAperto(null); }} />}
                  </div>
                )}
              </div>
              <ul className="righe">
                {perAmbito[a].map((p) => (
                  <li key={p.id}>
                    <i className="pallino" style={{ background: p.colore }} />
                    <span className="nome">{p.nome}<small>{rigaEdificio(p)}</small></span>
                    <select aria-label={`Ambito di ${p.nome}`} value={assegna[p.id]} onChange={(e) => setAssegna((x) => ({ ...x, [p.id]: e.target.value as Ambito | "" }))}>
                      {ELENCO_AMBITI.map((x) => <option key={x} value={x}>{AMBITI[x].nome}</option>)}
                      <option value="">Escludi</option>
                    </select>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
        {esclusi.length > 0 && (
          <section className="gruppo spento">
            <header><b>Esclusi</b><span className="sotto">{esclusi.length}</span></header>
            <ul className="righe">
              {esclusi.map((p) => (
                <li key={p.id}>
                  <span className="nome">{p.nome}<small>{rigaEdificio(p)}</small></span>
                  <button className="btn piccolo" type="button" onClick={() => setAssegna((x) => ({ ...x, [p.id]: p.ambito }))}>Rimetti</button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}

// ---------- rianalisi: differenze da accettare ----------
function Differenze({ proposta, mondo, onFatto, onAnnulla }: { proposta: Proposta; mondo: Mondo; onFatto: (m: Mondo) => void; onAnnulla: () => void }) {
  const { cittaId, differenze, abbinamenti } = proposta.rianalisi!;
  const citta = mondo.citta.find((c) => c.id === cittaId);
  const [scelte, setScelte] = useState<Record<string, boolean>>(() => Object.fromEntries(differenze.map((d) => [d.id, d.predefinita])));
  const perIdNuovi = useMemo(() => Object.fromEntries(proposta.progetti.map((p) => [p.id, p])), [proposta]);
  const perIdCitta = useMemo(() => Object.fromEntries((citta?.progetti ?? []).map((p) => [p.id, p])), [citta]);
  const accettate = differenze.filter((d) => scelte[d.id]).map((d) => d.id);

  if (!citta) {
    return (
      <main className="pagina">
        <div className="errore-box" role="alert">La città da aggiornare non esiste più.</div>
        <div className="azioni-riga"><button className="btn" type="button" onClick={onAnnulla}>Torna indietro</button></div>
      </main>
    );
  }

  function applica() {
    // la proposta viene sempre dal nuovo modello: applicandola la città lo adotta
    onFatto(aggiornaCitta(mondo, cittaId, (c) => aggiornaOrigine(
      applicaRianalisi(c, proposta, abbinamenti, accettate, new Date().toISOString()),
      { origine: proposta.origine, contesto: proposta.contesto, tipo: proposta.tipo, modello: 2 },
    )));
  }

  const sezioni: { tipo: Differenza["tipo"]; titolo: string; nota: string }[] = [
    { tipo: "nuovo", titolo: "Palazzi nuovi", nota: "Trovati per la prima volta. Quelli fuori MVP partono non selezionati." },
    { tipo: "aggiornato", titolo: "Palazzi aggiornati", nota: "I nomi che hai cambiato tu restano i tuoi. Idee e colori non si toccano." },
    { tipo: "sparito", titolo: "Non più trovati", nota: "Non vengono eliminati: ricevono la segnalazione \"Non trovato nell'ultimo aggiornamento\"." },
  ];

  return (
    <main className="pagina">
      <header className="pagina-top">
        <div>
          <h1>Aggiornamento di {citta.nome}</h1>
          <p className="sotto">
            {differenze.length ? `${differenze.length} differenze rispetto alla città. Scegli quali applicare.` : "Nessuna differenza nei palazzi: verranno aggiornati solo i dati della cartella."}
          </p>
        </div>
        <div className="azioni-riga">
          <button className="btn" type="button" onClick={onAnnulla}>Annulla</button>
          <button className="btn primario" type="button" onClick={applica}>{accettate.length ? `Applica ${accettate.length === 1 ? "1 differenza" : `${accettate.length} differenze`}` : "Aggiorna l'analisi"}</button>
        </div>
      </header>

      <div className="gruppi">
        {sezioni.map((s) => {
          const lista = differenze.filter((d) => d.tipo === s.tipo);
          if (!lista.length) return null;
          return (
            <section key={s.tipo} className="gruppo">
              <header><b>{s.titolo}</b><span className="sotto">{lista.length}</span></header>
              <p className="nota">{s.nota}</p>
              <ul className="righe">
                {lista.map((d) => {
                  const p = d.tipo === "nuovo" ? perIdNuovi[d.edificio] : perIdCitta[d.edificio];
                  const dopo = d.tipo === "aggiornato" ? proposta.progetti.find((x) => abbinamenti[x.id] === d.edificio) : undefined;
                  const dettaglio =
                    d.tipo === "aggiornato" ? `Cambia: ${(d.campi ?? []).map((c) => CAMPI[c]).join(", ")}${dopo ? ` · ora ${rigaEdificio(dopo)}` : ""}` :
                    p ? rigaEdificio(p) : "";
                  return (
                    <li key={d.id}>
                      <label className="opzione">
                        <input type="checkbox" checked={!!scelte[d.id]} onChange={(e) => setScelte((x) => ({ ...x, [d.id]: e.target.checked }))} />
                        <span className="nome">{d.nome}<small>{dettaglio}</small></span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </main>
  );
}
