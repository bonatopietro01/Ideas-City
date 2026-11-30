"use client";
// Una città: scena 3D, scheda del palazzo, contesto, grafo, idee e aggiornamento dalla cartella.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Scena, Vista } from "./city-scene";
import { aggiornaCitta, aggiornaOrigine as aggiornaOrigineCitta, aggiungiIdeaCitta, deduciTipo, nascondiProgetto, salvaProgetto } from "@/lib/mondo";
import { milestonePerPalazzo, promptPiano, risolviPalazzo } from "@/lib/contesto";
import { cittaInPausa } from "@/lib/funzioni";
import { pianoCitta } from "@/lib/piano";
import { applicaRianalisi, confrontaRianalisi } from "@/lib/rianalisi";
import { punteggio } from "@/lib/score";
import { AMBITI, ELENCO_STILI, STILI } from "@/lib/stili";
import { Citta, LIVELLI, LIVELLI_ATTIVITA, Mondo, Progetto, Proposta, STATI, StatoDeploy, TIPI_LACUNA } from "@/lib/types";
import { BadgeAmbito, Campione, EsitoCopia, Modale, SceltaAmbito } from "./ui";
import { ModificaEdificio } from "./EdificioForm";
import { Riepilogo } from "./Riepilogo";
import { PannelloContesto, statoContesto } from "./PannelloContesto";
import { VistaGrafo } from "./VistaGrafo";
import { AggiungiIdea } from "./AggiungiIdea";
import { aggiornaOrigine, annullata, leggiContestoRemoto, messaggioErrore, NOMI_TIPO, type StatoApp } from "./progetto-client";
import { Edifici, NOMI_FONTE, NOMI_STATO } from "./Edifici";
import { PannelloPiano } from "./PianoCitta";
import { Percorso } from "./Percorso";
import { etichettaStato, Gantt, voceDiPalazzo } from "./Gantt";
import { PannelloAgente } from "./PannelloAgente";
import { dopoAggiornamento } from "@/lib/gantt";
import { istruzioniVoce } from "@/lib/istruzioni";
import { passiCitta, type IdPasso } from "@/lib/passi-citta";
import { copiaNegliAppunti } from "./progetto-client";
import type { Gantt as TGantt } from "@/lib/types";

const PAUSA = "In pausa";
const data = (iso?: string) => (iso ? new Date(iso).toLocaleString("it-IT", { dateStyle: "short", timeStyle: "short" }) : null);

const DEPLOY: Record<StatoDeploy, string> = { si: "Sì", no: "No", "non-determinabile": "Non determinabile" };

export function CittaView({ mondo, cittaId, onMondo, onIndietro, onProposta, onCollega, stato }: {
  mondo: Mondo;
  cittaId: string;
  onMondo: (m: Mondo) => void;
  onIndietro: () => void;
  /** proposta con le differenze da mostrare in PropostaView */
  onProposta: (p: Proposta) => void;
  /** città senza origine: apre "Collega una cartella o un file" */
  onCollega: () => void;
  stato: StatoApp;
}) {
  const citta = mondo.citta.find((c) => c.id === cittaId)!;
  const tipo = citta.tipo ?? deduciTipo(citta);
  const host = useRef<HTMLDivElement>(null);
  const scena = useRef<Scena | null>(null);
  const vista = useRef<Vista | undefined>(undefined);
  const [sel, setSel] = useState<string | null>(null);
  const [modifica, setModifica] = useState(false);
  const [modCitta, setModCitta] = useState(false);
  const [riepilogo, setRiepilogo] = useState(false);
  const [contesto, setContesto] = useState(false);
  const [grafo, setGrafo] = useState(false);
  const [idea, setIdea] = useState(false);
  const [ideaPalazzo, setIdeaPalazzo] = useState<string | null>(null);
  const [pannello, setPannello] = useState<"edifici" | "piano" | null>("edifici");
  const [nascosti, setNascosti] = useState(false);
  const [prompt, setPrompt] = useState<string | null>(null);
  const [firmaCambiata, setFirmaCambiata] = useState(false);
  const [lavoro, setLavoro] = useState<string | null>(null);
  const [avviso, setAvviso] = useState<{ tipo: "ok" | "errore"; testo: string } | null>(null);
  const [gantt, setGantt] = useState(false);
  const [agente, setAgente] = useState(false);
  const [apriVoce, setApriVoce] = useState<{ id: string; n: number } | null>(null);
  const [copiaVoce, setCopiaVoce] = useState<{ id: string; esito: { ok: boolean; testo: string; contenuto: string } } | null>(null);

  // riferimenti aggiornati per le chiamate asincrone (evitano chiusure vecchie)
  const mondoRef = useRef(mondo);
  mondoRef.current = mondo;
  const onMondoRef = useRef(onMondo);
  onMondoRef.current = onMondo;
  const onPropostaRef = useRef(onProposta);
  onPropostaRef.current = onProposta;
  const ctrl = useRef<AbortController | null>(null);
  useEffect(() => () => ctrl.current?.abort(), []);

  const pt = useMemo(() => punteggio(citta), [citta]);
  const visibili = useMemo(() => citta.progetti.filter((p) => !p.nascosto), [citta]);
  const listaNascosti = citta.progetti.filter((p) => p.nascosto);
  const perId = useMemo(() => Object.fromEntries(citta.progetti.map((p) => [p.id, p])), [citta]);
  const qNome = useMemo(() => Object.fromEntries(citta.quartieri.map((q) => [q.id, q.nome])), [citta]);
  const msPalazzo = useMemo(() => milestonePerPalazzo(citta.contesto?.dati ?? null, citta.progetti), [citta]);
  const sc = statoContesto(citta);
  // Focus Graphify: città in pausa (D2) in sola lettura; piano locale e prompt orientato al piano (C5.3)
  const inPausa = cittaInPausa(citta);
  const piano = useMemo(() => pianoCitta(citta), [citta]);
  const promptCitta = useMemo(() => (inPausa ? null : promptPiano(citta, piano)), [citta, piano, inPausa]);
  const tPausa = inPausa ? PAUSA : undefined;
  const leggibile = !!citta.origine && stato.cartelleLocali;

  useEffect(() => {
    let vivo = true;
    const prima = vista.current;
    import("./city-scene").then(({ creaScena }) => {
      if (!vivo || !host.current) return;
      scena.current = creaScena(host.current, citta, (id) => { setSel(id); setModifica(false); }, { vista: prima, anima: !prima });
    });
    return () => {
      vivo = false;
      if (scena.current) vista.current = scena.current.vista();
      scena.current?.distruggi();
      scena.current = null;
    };
  }, [citta]);

  useEffect(() => { scena.current?.seleziona(sel); }, [sel]);
  const chiudi = useCallback(() => { setSel(null); setModifica(false); }, []);
  const modale = modCitta || riepilogo || contesto || grafo || idea || !!ideaPalazzo || nascosti || agente;
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape" && !modale) chiudi(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [chiudi, modale]);

  /** "Aggiorna dalla cartella" (tutte=false) o "Rianalizza con il nuovo modello" (tutte=true). */
  const aggiorna = useCallback(async (tutte: boolean) => {
    const c0 = mondoRef.current.citta.find((c) => c.id === cittaId);
    if (!c0?.origine || cittaInPausa(c0)) return;
    ctrl.current?.abort();
    const ac = new AbortController();
    ctrl.current = ac;
    setAvviso(null);
    setLavoro("Aggiornamento dalla cartella…");
    try {
      const t = c0.tipo ?? deduciTipo(c0);
      const r = await aggiornaOrigine(c0.origine.percorso, t, c0.origine.grafo?.impronta, ac.signal);
      const prop = r.proposta;
      if (prop.prompt) setPrompt(prop.prompt);
      setFirmaCambiata(false);
      const c = mondoRef.current.citta.find((x) => x.id === cittaId);
      if (!c) return;
      const { differenze, abbinamenti } = confrontaRianalisi(c, prop);
      if (tutte) {
        onPropostaRef.current({ ...prop, rianalisi: { cittaId, differenze, abbinamenti } });
        return;
      }
      const aggiornati = differenze.filter((d) => d.tipo === "aggiornato").map((d) => d.id);
      const adesso = new Date().toISOString();
      let avvisiGantt: string[] = [];
      onMondoRef.current(aggiornaCitta(mondoRef.current, cittaId, (x) => {
        // §4.4: origine e lavoro, rianalisi, poi riconciliazione del Gantt e stati scritti dall'agente
        const base = aggiornaOrigineCitta(x, { origine: prop.origine, contesto: prop.contesto, tipo: prop.tipo, ...(prop.lavoro ? { lavoro: prop.lavoro } : {}) });
        const dopo = dopoAggiornamento(applicaRianalisi(base, prop, abbinamenti, aggiornati, adesso), adesso);
        avvisiGantt = dopo.avvisi;
        return dopo.citta;
      }));
      const coda = avvisiGantt.length ? ` Gantt: ${avvisiGantt.join(" · ")}.` : "";
      const resto = differenze.filter((d) => d.tipo !== "aggiornato");
      if (resto.length) onPropostaRef.current({ ...prop, rianalisi: { cittaId, differenze: resto, abbinamenti } });
      if (!resto.length || coda) setAvviso({ tipo: "ok", testo: (r.invariato && !aggiornati.length && !coda ? "Niente di nuovo nella cartella." : "Città aggiornata dalla cartella.") + coda });
    } catch (e) {
      if (annullata(e)) return;
      setAvviso({ tipo: "errore", testo: messaggioErrore(e, "Aggiornamento non riuscito.") });
    } finally {
      if (ctrl.current === ac) setLavoro(null);
    }
  }, [cittaId]);

  // all'apertura: si rilegge il contesto; se la cartella è cambiata (o la firma manca) si mostra
  // solo un avviso: le differenze si calcolano e mostrano soltanto al clic (D5)
  const letto = useRef(false);
  useEffect(() => {
    const c0 = mondoRef.current.citta.find((c) => c.id === cittaId);
    if (letto.current || !c0?.origine || !stato.cartelleLocali || cittaInPausa(c0)) return;
    letto.current = true;
    const ac = new AbortController();
    const o = c0.origine;
    leggiContestoRemoto(o.percorso, c0.tipo ?? deduciTipo(c0), ac.signal)
      .then((r) => {
        setPrompt(r.prompt);
        const lavoroCambiato = !!r.lavoro && (r.lavoro.piano.impronta !== c0.lavoro?.piano.impronta
          || r.lavoro.progresso.impronta !== c0.lavoro?.progresso.impronta
          || r.lavoro.presenti.agents !== c0.lavoro?.presenti.agents || r.lavoro.presenti.claude !== c0.lavoro?.presenti.claude);
        if (r.contesto.impronta !== c0.contesto?.impronta || !c0.contesto || lavoroCambiato) {
          let avvisiGantt: string[] = [];
          onMondoRef.current(aggiornaCitta(mondoRef.current, cittaId, (x) => {
            const dopo = dopoAggiornamento(aggiornaOrigineCitta(x, { contesto: r.contesto, ...(r.lavoro ? { lavoro: r.lavoro } : {}) }), new Date().toISOString());
            avvisiGantt = dopo.avvisi;
            return dopo.citta;
          }));
          if (avvisiGantt.length) setAvviso({ tipo: "ok", testo: `Gantt: ${avvisiGantt.join(" · ")}.` });
        }
        if (r.firma !== o.firma) setFirmaCambiata(true);
      })
      .catch((e) => { if (!annullata(e)) letto.current = false; });
    return () => { ac.abort(); letto.current = false; };
  }, [cittaId, stato.cartelleLocali]);

  const salva = (p: Progetto) => onMondo(salvaProgetto(mondo, citta.id, p));
  const p = sel ? perId[sel] ?? null : null;
  const pp = p ? piano.palazzi[p.id] : undefined;
  /** correzione del livello (C3.4): null ripristina la stima */
  const correggi = (x: Progetto, n: number | null) => {
    const { livelloUtente: _vecchio, ...resto } = x;
    void _vecchio;
    salva(n === null ? resto : { ...resto, livelloUtente: n as Progetto["livello"] });
  };
  const seleziona = (id: string) => { setSel(id); setModifica(false); };
  const ordinati = [...visibili].sort((a, b) => a.quartiere.localeCompare(b.quartiere));
  const scala = p?.tipo === "attivita" ? LIVELLI_ATTIVITA : LIVELLI;
  const passi = useMemo(() => passiCitta(citta, piano), [citta, piano]);
  const conPercorso = !!citta.origine && !inPausa;
  const salvaGantt = useCallback((g: TGantt) => {
    onMondoRef.current(aggiornaCitta(mondoRef.current, cittaId, (c) => ({ ...c, gantt: g })));
  }, [cittaId]);
  const apriPasso = (id: IdPasso) => {
    if (id === "grafo") setGrafo(true);
    else if (id === "contesto") setContesto(true);
    else if (id === "gantt") setGantt(true);
    else setAgente(true);
  };
  const vp = p ? voceDiPalazzo(citta.gantt, p.id) : null;
  const msDi = p ? (citta.contesto?.dati?.milestone ?? []).filter((m) => m.palazzo && risolviPalazzo(m.palazzo, citta.progetti) === p.id) : [];

  return (
    <div className={`${p ? "con-scheda" : ""}${gantt && conPercorso ? " con-gantt" : ""}`}>
      <div ref={host} className="scena" aria-label="Città 3D. Trascina per ruotare, rotella o pizzico per lo zoom, tocca un palazzo per aprirne la scheda." />
      <div className="top">
        <div className="titolo">
          <button className="mini" type="button" onClick={onIndietro} aria-label="Torna al mondo">← Mondo</button>
          <h1>{citta.nome}</h1>
          <span className="pill">{NOMI_TIPO[tipo]}</span>
          {inPausa && <span className="pill in-pausa">In pausa</span>}
          {!inPausa && <span className="pill livello-citta" title={piano.frase}>L{piano.livello} · {LIVELLI[piano.livello].nome}</span>}
          <span className="punti" title={`${pt.milestoneFatte} milestone fatte · ${pt.livelli} livelli · ${pt.collegamenti} collegamenti`}>{pt.totale} punti</span>
          <span>{visibili.length} palazzi{pt.milestoneTotali ? ` · ${pt.milestoneFatte} di ${pt.milestoneTotali} milestone` : ""}</span>
          <div className="strumenti">
            <button className="mini" type="button" onClick={() => setIdea(true)} disabled={inPausa} title={tPausa}>Aggiungi un&apos;idea</button>
            {!conPercorso && <button className="mini" type="button" onClick={() => setContesto(true)} disabled={inPausa} title={tPausa}>Contesto{sc !== "valido" ? " · da completare" : ""}</button>}
            {citta.origine && (
              <button className="mini" type="button" onClick={() => aggiorna(false)} disabled={!leggibile || !!lavoro || inPausa}
                title={inPausa ? PAUSA : leggibile ? `Rilegge ${citta.origine.nome}` : "Funziona solo con l'app avviata sul tuo computer"}>Aggiorna dalla cartella</button>
            )}
            {citta.origine && citta.modello !== 2 && (
              <button className="mini" type="button" onClick={() => aggiorna(true)} disabled={!leggibile || !!lavoro || inPausa} title={tPausa}>Rianalizza con il nuovo modello</button>
            )}
            {listaNascosti.length > 0 && <button className="mini" type="button" onClick={() => setNascosti(true)}>Mostra nascosti ({listaNascosti.length})</button>}
            <button className="mini" type="button" onClick={() => setRiepilogo(true)}>Riepilogo</button>
            <button className="mini" type="button" onClick={() => setModCitta(true)} disabled={inPausa} title={tPausa}>Modifica città</button>
          </div>
        </div>
        <p className="frase-citta">
          {piano.frase}
          {!inPausa && citta.origine?.grafo?.aggiornato && <span> · grafo aggiornato il {data(citta.origine.grafo.aggiornato)}</span>}
        </p>
        {conPercorso && (
          <Percorso passi={passi} onApri={apriPasso}
            disabilitati={stato.cartelleLocali ? undefined : { grafo: "Funziona solo con l'app avviata sul tuo computer" }} />
        )}
        {!citta.origine && (
          <div className="banner" role="status">
            <span>Questa città non è collegata a niente: i palazzi sono in sola lettura.</span>
            <button className="btn primario piccolo" type="button" onClick={onCollega} disabled={inPausa} title={tPausa}>Collega una cartella</button>
          </div>
        )}
        {firmaCambiata && !lavoro && citta.origine && !inPausa && (
          <div className="banner" role="status">
            <span>{citta.origine.firma ? "La cartella è cambiata dall'ultimo aggiornamento." : "Città da aggiornare al nuovo modello."}</span>
            <button className="btn primario piccolo" type="button" onClick={() => aggiorna(!citta.origine?.firma && citta.modello !== 2)} disabled={!leggibile}>
              {citta.origine.firma ? "Aggiorna dalla cartella" : "Rivedi le differenze"}
            </button>
          </div>
        )}
        {lavoro && <div className="banner" role="status"><span className="rotella" aria-hidden="true" />{lavoro}<button className="btn piccolo" type="button" onClick={() => ctrl.current?.abort()}>Annulla</button></div>}
        {avviso && (
          <div className={`${avviso.tipo === "ok" ? "ok-box" : "errore-box"} avviso-citta`} role={avviso.tipo === "ok" ? "status" : "alert"}>
            {avviso.testo}
            <button className="chiudi" type="button" aria-label="Chiudi messaggio" onClick={() => setAvviso(null)}>×</button>
          </div>
        )}
        <div className="chips" role="toolbar" aria-label="Vai a un palazzo">
          {ordinati.map((x) => (
            <button key={x.id} className="chip" type="button" aria-pressed={sel === x.id} onClick={() => seleziona(x.id)}>
              <i style={{ background: x.colore, borderRadius: x.monumento ? "50%" : 3 }} />
              {x.nome}
              <b>{x.monumento ? x.monumento.etichetta : `L${piano.palazzi[x.id]?.livello.effettivo ?? x.livello}`}</b>
            </button>
          ))}
        </div>
      </div>

      {p && (
        <section className="scheda" aria-live="polite">
          <header>
            <h2>{p.nome}</h2>
            {!modifica && citta.origine && <button className="mini" type="button" onClick={() => setModifica(true)} disabled={inPausa} title={tPausa}>Modifica</button>}
            <button className="chiudi" type="button" aria-label="Chiudi scheda" onClick={chiudi}>×</button>
          </header>
          {modifica ? (
            <ModificaEdificio
              key={p.id}
              p={p}
              citta={citta}
              onAnnulla={() => setModifica(false)}
              onSalva={(q) => { salva(q); setModifica(false); }}
              onNascondi={() => { onMondo(nascondiProgetto(mondo, citta.id, p.id, true)); chiudi(); }}
            />
          ) : (
            <>
              <div className="pill-riga">
                {p.monumento && <span className="pill">{p.monumento.etichetta}</span>}
                {p.analisi && <span className="pill">{p.analisi.genere === "pagina" ? "Pagina" : "Feature"}</span>}
                {p.analisi && <span className="pill">{p.analisi.mvp ? "MVP" : "Fuori MVP"}</span>}
                <span className="pill">{qNome[p.quartiere] ?? "Quartiere"}</span>
                <BadgeAmbito ambito={p.ambito} />
              </div>
              {p.breve && <p className="breve">{p.breve}</p>}
              {pp ? (
                <>
                  <div className="sez">
                    <h3>Livello {pp.livello.effettivo} di 5 · {scala[pp.livello.effettivo].nome} <span className={`pill fonte-${pp.livello.fonte}`}>{NOMI_FONTE[pp.livello.fonte]}</span> <span className={`stato-palazzo ${pp.stato}`}>{NOMI_STATO[pp.stato]}</span></h3>
                    <div className="scala" style={{ ["--c" as string]: p.colore }}>
                      {scala.map((l) => <div key={l.n} className={l.n <= pp.livello.effettivo ? "on" : ""} title={l.nome} />)}
                    </div>
                    <p className="nota">{pp.livello.motivo}</p>
                    {pp.livello.contesto !== null && pp.livello.contesto !== pp.livello.stima && (
                      <p className="nota">stima dal codice: {pp.livello.stima} · dal contesto: {pp.livello.contesto}</p>
                    )}
                    <div className="azioni-riga correggi">
                      <label className="opzione piccola">Correggi il livello
                        <select value={p.livelloUtente ?? ""} onChange={(e) => correggi(p, e.target.value === "" ? null : Number(e.target.value))}>
                          <option value="">Stima ({pp.livello.contesto ?? pp.livello.stima})</option>
                          {LIVELLI.map((l) => <option key={l.n} value={l.n}>{l.n} · {l.nome}</option>)}
                        </select>
                      </label>
                      {p.livelloUtente !== undefined && <button className="btn piccolo" type="button" onClick={() => correggi(p, null)}>Ripristina stima</button>}
                    </div>
                  </div>
                  <div className="sez">
                    <h3>Prossimi passi{piano.adesso === p.id ? " · adesso" : ""}</h3>
                    {pp.passi.length ? (
                      <ul className="passi-piano">{pp.passi.map((x) => (
                        <li key={x.id} className={x.stato}><span>{x.testo}</span>{x.file.length > 0 && <span className="file-passo">{x.file.map((f) => <code key={f}>{f}</code>)}</span>}</li>
                      ))}</ul>
                    ) : <p className="nota">Nessun passo aperto.</p>}
                    <div className="azioni-riga"><button className="btn piccolo primario" type="button" onClick={() => setIdeaPalazzo(p.id)}>Aggiungi un&apos;idea</button></div>
                  </div>
                </>
              ) : (
                <div className="sez">
                  <h3>Livello {p.livello} di 5 · {scala[p.livello].nome}</h3>
                  <div className="scala" style={{ ["--c" as string]: p.colore }}>
                    {scala.map((l) => <div key={l.n} className={l.n <= p.livello ? "on" : ""} title={l.nome} />)}
                  </div>
                  {inPausa && <p className="nota">Città in pausa: livello e piano valgono solo per i progetti di codice.</p>}
                </div>
              )}
              {vp && (
                <div className="sez nel-gantt">
                  <h3>Nel Gantt</h3>
                  <p><b>{vp.titolo}</b> · <span className={`stato-voce ${vp.stato}`}>{etichettaStato(vp, piano)}</span> · {vp.durata} {vp.durata === 1 ? "giorno" : "giorni"}{vp.proposta ? " · proposta" : ""}{vp.sparita ? " · sparita" : ""}</p>
                  <div className="azioni-riga">
                    <button className="btn piccolo" type="button" onClick={() => { setGantt(true); setApriVoce({ id: vp.id, n: Date.now() }); }}>Apri nel Gantt</button>
                    {citta.gantt && !vp.proposta && (
                      <button className="btn piccolo" type="button" onClick={async () => {
                        const t = istruzioniVoce(citta, piano, citta.gantt!, vp.id);
                        const ok = await copiaNegliAppunti(t);
                        setCopiaVoce({ id: vp.id, esito: { ok, testo: ok ? "Istruzioni copiate" : "Non riesco a copiare: il testo qui sotto è selezionato, copialo a mano (Ctrl+C).", contenuto: t } });
                      }}>Copia istruzioni</button>
                    )}
                  </div>
                  <EsitoCopia esito={copiaVoce?.id === vp.id ? copiaVoce.esito : null} />
                </div>
              )}
              <div className="sez">
                <h3>Milestone{msPalazzo[p.id] ? ` · ${msPalazzo[p.id].fatte} fatte, ${msPalazzo[p.id].aperte} aperte` : ""}</h3>
                {sc !== "valido" ? (
                  <p className="nota">Completa il contesto per attivare l&apos;avanzamento.</p>
                ) : msDi.length ? (
                  <ul className="milestone">{msDi.map((m) => <li key={m.id}><span>{m.fatta ? "✓" : "○"}</span><span><b>{m.id} {m.titolo}</b><small>{m.criterio}</small></span></li>)}</ul>
                ) : (
                  <p className="nota">Nessuna milestone per questo palazzo.</p>
                )}
              </div>
              {p.prossimo && !pp && <div className="sez"><h3>Prossimo passo</h3><div className="prossimo">{p.prossimo}</div></div>}
              {p.analisi && (
                <div className="sez">
                  <h3>Online · {DEPLOY[p.analisi.deploy]}</h3>
                  {p.analisi.evidenze.length > 0 ? (
                    <ul className="reg evidenze">{p.analisi.evidenze.map((ev) => <li key={ev.id}><code>{ev.file}</code> — {ev.dettaglio}</li>)}</ul>
                  ) : (
                    <p className="nota">Nessuna prova trovata nei file.</p>
                  )}
                </div>
              )}
              {p.idee.length > 0 && (
                <div className="sez idee">
                  <h3>Idee · {p.idee.length}</h3>
                  <ul className="lista-idee">
                    {p.idee.map((i) => (
                      <li key={i.id}>
                        <span>{i.testo}{i.integrazione?.collocazione ? <small className="motivo">da chiarire · {i.integrazione.collocazione === "passo" ? "in un passo" : i.integrazione.collocazione === "nuovo" ? "nuovo passo" : i.integrazione.collocazione === "mvp" ? "MVP" : "dopo l'MVP"}</small> : i.integrazione?.milestone && <small className="motivo">{i.integrazione.milestone === "nuova" ? "nuova milestone" : i.integrazione.milestone}{i.integrazione.mvp ? " · MVP" : " · dopo l'MVP"}</small>}</span>
                        <small>{i.data.split("-").reverse().join("/")}</small>
                        <button className="icona" type="button" aria-label="Elimina idea" onClick={() => salva({ ...p, idee: p.idee.filter((x) => x.id !== i.id) })}>×</button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {p.lacune.length > 0 && (
                <div className="sez">
                  <h3>Cosa manca · {p.lacune.length}</h3>
                  <ul className="lacune">{p.lacune.map((l, i) => <li key={i}><small>{TIPI_LACUNA[l.tipo]}</small>{l.testo}</li>)}</ul>
                </div>
              )}
              {p.tappe.length > 0 && (
                <details className="sez">
                  <summary>Storico tappe (sola lettura)</summary>
                  <ul className="reg">{p.tappe.map((t, i) => <li key={i}>{STATI[t.s]} · {t.t}</li>)}</ul>
                </details>
              )}
              {p.collegamenti.some((c) => perId[c] && !perId[c].nascosto) && (
                <div className="sez">
                  <h3>Collegato a</h3>
                  <div className="collegati">
                    {p.collegamenti.map((c) => {
                      if (!perId[c] || perId[c].nascosto) return null;
                      const peso = (p.relazioni?.find((r) => r.verso === c)?.peso ?? 0) + (perId[c].relazioni?.find((r) => r.verso === p.id)?.peso ?? 0);
                      return (
                        <button key={c} className="chip" type="button" onClick={() => seleziona(c)} title={peso ? `${peso} punti di contatto` : undefined}>
                          <i style={{ background: perId[c].colore }} />{perId[c].nome}{peso > 0 && <b>{peso}</b>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              {p.fonti.length > 0 && <div className="sez"><h3>File</h3><ul className="reg">{p.fonti.map((f) => <li key={f}>{f}</li>)}</ul></div>}
            </>
          )}
        </section>
      )}

      {!p && (
        <div className="legenda">
          <strong>Come leggere la città</strong>
          <div className="riga"><span className="sw pieno" />Piano illuminato: implementato</div>
          <div className="riga"><span className="sw impalc" />Piano con impalcatura: da implementare</div>
          <div className="riga"><span className="sw rosso" />Impalcatura rossa: da chiarire</div>
          <div className="riga"><span className="sw solaio" />Solaio giallo: fin qui è fatto</div>
          <div className="riga"><span className="sw ponte" />Ponti: palazzi collegati tra loro</div>
        </div>
      )}
      <aside className={`pannello-citta${pannello ? "" : " chiuso"}${p ? " con-scheda-aperta" : ""}`} aria-label="Edifici e piano">
        <div className="segmenti mini-seg" role="tablist" aria-label="Pannello della città">
          <button type="button" role="tab" aria-selected={pannello === "edifici"} onClick={() => setPannello(pannello === "edifici" ? null : "edifici")}>Edifici</button>
          <button type="button" role="tab" aria-selected={pannello === "piano"} onClick={() => setPannello(pannello === "piano" ? null : "piano")}>Piano</button>
        </div>
        {pannello === "edifici" && <Edifici citta={citta} piano={piano} inPausa={inPausa} sel={sel} onSeleziona={seleziona} />}
        {pannello === "piano" && <PannelloPiano citta={citta} piano={piano} inPausa={inPausa} onSeleziona={seleziona} />}
      </aside>
      <button className="reset" type="button" onClick={() => { chiudi(); scena.current?.vistaCitta(); }}>Vista città</button>

      {modCitta && <ModificaCitta citta={citta} onChiudi={() => setModCitta(false)} onSalva={(c) => { onMondo(aggiornaCitta(mondo, citta.id, () => c)); setModCitta(false); }} />}
      {riepilogo && <Riepilogo citta={[citta]} onChiudi={() => setRiepilogo(false)} />}
      {contesto && <PannelloContesto citta={citta} piano={piano} prompt={promptCitta ?? prompt} onChiudi={() => setContesto(false)} />}
      {gantt && conPercorso && (
        <Gantt citta={citta} piano={piano} onGantt={salvaGantt} onSeleziona={seleziona} apri={apriVoce} inPausa={inPausa}
          onChiudi={() => { setGantt(false); setApriVoce(null); }} />
      )}
      {agente && conPercorso && (
        <PannelloAgente citta={citta} piano={piano} onGantt={salvaGantt} onApriGantt={() => { setAgente(false); setGantt(true); }} onChiudi={() => setAgente(false)} />
      )}
      {grafo && citta.origine && (
        <VistaGrafo citta={citta} tipo={tipo} daAggiornare={firmaCambiata} graphify={stato.graphify.disponibile}
          onAggiorna={() => { setGrafo(false); void aggiorna(false); }} onChiudi={() => setGrafo(false)} />
      )}
      {idea && (
        <AggiungiIdea citta={citta} onChiudi={() => setIdea(false)}
          onAccetta={(i, palazzo) => {
            onMondo(aggiornaCitta(mondo, citta.id, (c) => aggiungiIdeaCitta(c, i, palazzo)));
            setIdea(false);
            setAvviso({ tipo: "ok", testo: palazzo && perId[palazzo] ? `Idea aggiunta a ${perId[palazzo].nome}.` : "Idea aggiunta alla città." });
          }} />
      )}
      {ideaPalazzo && perId[ideaPalazzo] && (
        <AggiungiIdea citta={citta} palazzo={ideaPalazzo} piano={piano} onChiudi={() => setIdeaPalazzo(null)}
          onAccetta={(i, palazzo) => {
            onMondo(aggiornaCitta(mondo, citta.id, (c) => aggiungiIdeaCitta(c, i, palazzo)));
            setIdeaPalazzo(null);
            setAvviso({ tipo: "ok", testo: `Idea aggiunta a ${perId[ideaPalazzo].nome}: è un passo da chiarire nel piano.` });
          }} />
      )}
      {nascosti && (
        <Modale titolo="Palazzi nascosti" onChiudi={() => setNascosti(false)}>
          <div className="modulo">
            <ul className="righe">
              {listaNascosti.map((x) => (
                <li key={x.id}>
                  <span className="nome">{x.nome}</span>
                  <button className="btn piccolo" type="button" onClick={() => onMondo(nascondiProgetto(mondo, citta.id, x.id, false))}>Mostra di nuovo</button>
                </li>
              ))}
            </ul>
            {!listaNascosti.length && <p className="nota">Nessun palazzo nascosto.</p>}
          </div>
        </Modale>
      )}
    </div>
  );
}

function ModificaCitta({ citta, onSalva, onChiudi }: { citta: Citta; onSalva: (c: Citta) => void; onChiudi: () => void }) {
  const [c, setC] = useState(citta);
  const toggle = (s: (typeof ELENCO_STILI)[number]) => {
    const stili = c.stili.includes(s) ? c.stili.filter((x) => x !== s) : [...c.stili, s];
    if (stili.length) setC({ ...c, stili });
  };
  return (
    <Modale titolo="Modifica città" onChiudi={onChiudi} largo>
      <form className="modulo" onSubmit={(e) => { e.preventDefault(); if (c.nome.trim()) onSalva({ ...c, nome: c.nome.trim() }); }}>
        <label>Nome<input required value={c.nome} onChange={(e) => setC({ ...c, nome: e.target.value })} /></label>
        <label>Ambito<SceltaAmbito valore={c.ambito} onChange={(a) => setC({ ...c, ambito: a })} /></label>
        <div>
          <span className="etichetta">Stili della città <small>(il primo è quello principale)</small></span>
          <div className="stili">
            {ELENCO_STILI.map((s) => (
              <button key={s} type="button" role="checkbox" aria-checked={c.stili.includes(s)} className="stile" onClick={() => toggle(s)}>
                <Campione stile={s} colore={AMBITI[c.ambito].colore} />
                <span><b>{STILI[s].nome}{c.stili[0] === s ? " · principale" : ""}</b><small>{STILI[s].desc}</small></span>
              </button>
            ))}
          </div>
        </div>
        <div className="azioni-riga"><span style={{ flex: 1 }} /><button className="btn" type="button" onClick={onChiudi}>Annulla</button><button className="btn primario" type="submit">Salva</button></div>
      </form>
    </Modale>
  );
}
