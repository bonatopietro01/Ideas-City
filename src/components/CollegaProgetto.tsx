"use client";
// "Nuova città" (contratto P1 §8.1): tipo, percorso di una cartella o di un file .md, verifica, costruzione.
// Un solo AbortController per tutta la modale. Nessuna città vuota: la città nasce sempre dal contenuto.
// Lo stesso componente serve per collegare una città senza origine e per "Rianalizza tutte".
import { useCallback, useEffect, useRef, useState } from "react";
import type { Citta, Proposta, TipoCitta } from "@/lib/types";
import { deduciTipo } from "@/lib/mondo";
import { FUNZIONI } from "@/lib/funzioni";
import { confrontaRianalisi } from "@/lib/rianalisi";
import {
  aggiornaOrigine, annullata, ErroreRichiesta, EsitoVerifica, messaggioErrore, motivoBlocco, NOMI_TIPO, StatoApp, verificaOrigine,
} from "./progetto-client";
import { Modale } from "./ui";

// Documentazione ufficiale di Graphify, come citata nelle istruzioni del progetto (.claude/agents/graphify-agent.md)
const DOC_GRAPHIFY = "https://github.com/Graphify-Labs/graphify";

export type ModoNuovaCitta =
  | { modo: "nuova" }
  | { modo: "collega"; citta: Citta }
  | { modo: "rianalizza"; citta: Citta; indice: number; totale: number };

const TIPI: { tipo: TipoCitta; desc: string }[] = [
  { tipo: "progetto", desc: "Una cartella con del codice" },
  { tipo: "documenti", desc: "Note, wiki o un file .md" },
  { tipo: "attivita", desc: "Sport, hobby, cose che fai" },
];

// Focus Graphify (D1, C1.1): con documenti e attività in pausa non c'è scelta del tipo né file singolo.
const SCELTA_TIPO = FUNZIONI.documenti || FUNZIONI.attivita;

type Passo = "inizio" | "verifico" | "verificata" | "costruisco";
const togliVirgolette = (s: string) => s.trim().replace(/^"(.*)"$/, "$1").trim();

export function NuovaCitta({ stato, modo, onChiudi, onProposta, onAnnullaTutto }: {
  stato: StatoApp | null;
  modo: ModoNuovaCitta;
  /** In "rianalizza": salta questa città e passa alla prossima della coda. */
  onChiudi: () => void;
  onProposta: (p: Proposta) => void;
  /** Solo "rianalizza": interrompe tutta la coda. */
  onAnnullaTutto?: () => void;
}) {
  const citta = modo.modo === "nuova" ? null : modo.citta;
  const [tipo, setTipo] = useState<TipoCitta>(SCELTA_TIPO ? citta?.tipo ?? (citta ? deduciTipo(citta) : "progetto") : "progetto");
  const [percorso, setPercorso] = useState(citta?.origine?.percorso ?? "");
  const [passo, setPasso] = useState<Passo>("inizio");
  const [verifica, setVerifica] = useState<EsitoVerifica | null>(null);
  const [errore, setErrore] = useState<{ testo: string; cartelle?: string[] } | null>(null);

  const ctrl = useRef<AbortController | null>(null);
  const segnale = () => (ctrl.current ??= new AbortController()).signal;
  const onChiudiRef = useRef(onChiudi);
  onChiudiRef.current = onChiudi;
  const chiudi = useCallback(() => { ctrl.current?.abort(); onChiudiRef.current(); }, []);
  useEffect(() => () => ctrl.current?.abort(), []);
  const annullaTutto = () => { ctrl.current?.abort(); (onAnnullaTutto ?? onChiudi)(); };

  const blocco = stato ? motivoBlocco(stato, tipo) : "Controllo i prerequisiti…";
  const occupato = passo === "verifico" || passo === "costruisco";

  async function prova<T>(inCorso: Passo, seFallisce: Passo, f: (s: AbortSignal) => Promise<T>): Promise<T | null> {
    setErrore(null);
    setPasso(inCorso);
    try {
      return await f(segnale());
    } catch (e) {
      if (annullata(e) || ctrl.current?.signal.aborted) return null;
      const err = e instanceof ErroreRichiesta ? e : null;
      setErrore({ testo: messaggioErrore(e), cartelle: err?.cartelle });
      setPasso(seFallisce);
      return null;
    }
  }

  async function controlla() {
    const p = togliVirgolette(percorso);
    if (!p || blocco) return;
    const v = await prova("verifico", "inizio", (s) => verificaOrigine(p, undefined, s));
    if (!v) return;
    setVerifica(v);
    setPasso("verificata");
  }

  async function costruisci(perc: string, t: TipoCitta) {
    const r = await prova("costruisco", modo.modo === "rianalizza" ? "inizio" : "verificata",
      (s) => aggiornaOrigine(perc, t, modo.modo === "rianalizza" ? modo.citta.origine?.grafo?.impronta : undefined, s));
    if (!r) return;
    if (modo.modo === "rianalizza") {
      const { differenze, abbinamenti } = confrontaRianalisi(modo.citta, r.proposta);
      onProposta({ ...r.proposta, rianalisi: { cittaId: modo.citta.id, differenze, abbinamenti } });
    } else onProposta(r.proposta);
  }

  // "Rianalizza tutte": la cartella è già nota, si parte subito
  const avviato = useRef(false);
  useEffect(() => {
    if (modo.modo !== "rianalizza" || avviato.current || !stato || !modo.citta.origine) return;
    if (motivoBlocco(stato, tipo)) return;
    avviato.current = true;
    void costruisci(modo.citta.origine.percorso, tipo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stato]);

  const titolo =
    modo.modo === "nuova" ? "Nuova città" :
    modo.modo === "collega" ? `Collega una cartella ${SCELTA_TIPO ? "o un file " : ""}a ${modo.citta.nome}` :
    `Rianalizzo ${modo.citta.nome} (${modo.indice + 1} di ${modo.totale})`;
  const fileConProgetto = verifica?.origine === "file" && tipo === "progetto";

  return (
    <Modale titolo={titolo} onChiudi={chiudi} largo>
      <div className="modulo collega">
        {SCELTA_TIPO && modo.modo !== "rianalizza" && (
          <div className="segmenti tre" role="radiogroup" aria-label="Tipo di città">
            {TIPI.map((x) => (
              <button key={x.tipo} type="button" role="radio" aria-checked={tipo === x.tipo} disabled={occupato} onClick={() => setTipo(x.tipo)}>
                <b>{NOMI_TIPO[x.tipo]}</b><small>{x.desc}</small>
              </button>
            ))}
          </div>
        )}

        {blocco && (
          <div className="prerequisiti" role="status">
            <p><b>Non disponibile:</b> {blocco}</p>
            {stato?.cartelleLocali && !stato.graphify.disponibile && tipo === "progetto" && (
              <p>
                Installa Graphify seguendo la <a href={DOC_GRAPHIFY} target="_blank" rel="noreferrer">documentazione ufficiale</a>, poi ricarica questa pagina.
                {SCELTA_TIPO && " Per documenti e attività Graphify non serve."}
              </p>
            )}
          </div>
        )}

        {modo.modo !== "rianalizza" && (passo === "inizio" || passo === "verifico") && (
          <form className="modulo" onSubmit={(e) => { e.preventDefault(); controlla(); }}>
            <label>{SCELTA_TIPO ? "Percorso di una cartella o di un file .md" : "Percorso della cartella del progetto di codice"}
              <input value={percorso} onChange={(e) => setPercorso(e.target.value)} disabled={occupato} spellCheck={false} autoComplete="off"
                placeholder={SCELTA_TIPO ? "Es. C:\\progetti\\mia-app oppure C:\\note\\diario.md" : "Es. C:\\progetti\\mia-app"} />
            </label>
            <p className="nota">Copia il percorso da Esplora file (Maiusc + clic destro, &quot;Copia come percorso&quot;) e incollalo qui.</p>
            <div className="azioni-riga">
              <button className="btn primario" type="submit" disabled={!!blocco || occupato || !togliVirgolette(percorso)}>
                {passo === "verifico" ? "Controllo…" : "Verifica"}
              </button>
            </div>
          </form>
        )}

        {verifica && passo === "verificata" && (
          <div className="modulo">
            <p>
              {verifica.origine === "file" ? "File" : "Cartella"} <b>{verifica.nome}</b>
              {verifica.origine === "cartella" && <>: {verifica.fileCodice} file di codice, {verifica.fileDocumento} documenti</>}.
              <br /><code className="percorso">{verifica.percorso}</code>
            </p>
            {SCELTA_TIPO && verifica.tipoProposto !== tipo && (
              <div className="ok-box" role="status">
                Sembra una città di tipo <b>{NOMI_TIPO[verifica.tipoProposto]}</b>: usare questo tipo?{" "}
                <button className="btn piccolo" type="button" onClick={() => setTipo(verifica.tipoProposto)}>Sì, usa questo tipo</button>
              </div>
            )}
            <p className="nota">
              {verifica.contesto.presente ? <>Ho trovato il file di contesto <code>{verifica.contesto.file}</code>.</> : <>Non c&apos;è ancora un file <code>{verifica.contesto.file}</code>: dopo potrai copiare un prompt per crearlo.</>}
            </p>
            <p className="avviso">L&apos;app scrive solo nella cartella <code>graphify-out/</code> accanto al contenuto. Non modifica altri file.</p>
            {verifica.avvisi.length > 0 && <ul className="avvisi">{verifica.avvisi.map((a) => <li key={a}>{a}</li>)}</ul>}
            {fileConProgetto && <p className="nota">{SCELTA_TIPO ? "Un singolo file non può essere un progetto di codice: scegli Documenti o Attività." : "Per ora AIdeaCity lavora solo con cartelle di codice."}</p>}
            <div className="azioni-riga">
              <button className="btn" type="button" onClick={() => { setPasso("inizio"); setErrore(null); }}>Cambia percorso</button>
              <button className="btn primario" type="button" disabled={!!blocco || fileConProgetto} onClick={() => costruisci(verifica.percorso, tipo)}>Costruisci la città</button>
            </div>
          </div>
        )}

        {occupato && (
          <div className="in-corso" role="status">
            <span className="rotella" aria-hidden="true" />
            <span>{passo === "verifico" ? "Controllo il percorso…" : "Costruisco il grafo… Può richiedere qualche minuto."}</span>
            <button className="btn piccolo" type="button" onClick={modo.modo === "rianalizza" ? annullaTutto : chiudi}>{modo.modo === "rianalizza" ? "Annulla tutto" : "Annulla"}</button>
          </div>
        )}

        {errore && (
          <div className="errore-box" role="alert">
            {errore.testo}
            {errore.cartelle && errore.cartelle.length > 0 && <ul>{errore.cartelle.map((c) => <li key={c}><code>{c}</code></li>)}</ul>}
          </div>
        )}
        {modo.modo === "rianalizza" && !occupato && (
          <div className="azioni-riga">
            <button className="btn" type="button" onClick={annullaTutto}>Annulla tutto</button>
            <button className="btn" type="button" onClick={chiudi}>{modo.indice + 1 < modo.totale ? "Salta, passa alla prossima" : "Chiudi"}</button>
            {errore && modo.citta.origine && <button className="btn primario" type="button" onClick={() => costruisci(modo.citta.origine!.percorso, tipo)}>Riprova</button>}
          </div>
        )}

        <p className="nota">Tutto avviene sul tuo computer: nessun file viene inviato fuori.</p>
      </div>
    </Modale>
  );
}
