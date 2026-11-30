"use client";
// Gantt modificabile della città (contratto contesto-gantt §9.3, R16, D4): SVG a mano, nessuna libreria.
// Ogni modifica passa da onGantt → aggiornaCitta → localStorage (flusso esistente).
import { useEffect, useMemo, useRef, useState } from "react";
import {
  accettaProposta, aggiungiVoce, conflitti, eliminaVoce, generaGantt, impostaDipendenze, modificaVoce, rigeneraGantt,
  riordina, scartaProposta, spostaDipendenti, spostaVoce, voceDaConfermare,
} from "@/lib/gantt";
import { istruzioniProssima, istruzioniVoce } from "@/lib/istruzioni";
import { NOMI_STATO_VOCE, piuGiorni, serializzaPianoGantt, tabellaGanttMarkdown, vociOrdinate } from "@/lib/lavoro";
import { oggi as oggiIso } from "@/lib/mondo";
import { Citta, Gantt as TGantt, PianoCitta, STATI_VOCE, StatoVoce, VoceGantt } from "@/lib/types";
import { copiaNegliAppunti, scaricaFile } from "./progetto-client";
import { EsitoCopia, Modale } from "./ui";

const RIGA = 30, TESTA = 36, MARGINE = 24; // MARGINE: spazio per la maniglia iniziale
const fine = (v: VoceGantt) => v.inizio + v.durata;
const adesso = () => new Date().toISOString();
const giorniTra = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
const dataBreve = (iso: string) => iso.split("-").reverse().slice(0, 2).join("/");
const MESI = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];

/** Voce madre del Gantt collegata a un palazzo (per la scheda in CittaView, C16.4). */
export function voceDiPalazzo(g: TGantt | undefined, palazzo: string): VoceGantt | null {
  return g?.voci.find((v) => !v.madre && v.origine.palazzo === palazzo && v.origine.tipo === "palazzo") ?? null;
}

export function etichettaStato(v: VoceGantt, piano: PianoCitta): string {
  return voceDaConfermare(v, piano) ? "fatto · da confermare dal codice" : NOMI_STATO_VOCE[v.stato];
}

function useStretto(): boolean {
  const [s, setS] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(max-width: 759px)");
    const f = () => setS(m.matches);
    f();
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  return s;
}

interface Trascina { id: string; modo: "sposta" | "durata"; x0: number; inizio: number; durata: number; attivo: boolean; pid: number }

export function Gantt({ citta, piano, onGantt, onSeleziona, apri, onChiudi, inPausa }: {
  citta: Citta;
  piano: PianoCitta;
  onGantt: (g: TGantt) => void;
  onSeleziona: (palazzo: string) => void;
  /** id di voce da aprire nel modulo (da "Apri nel Gantt" della scheda) */
  apri?: { id: string; n: number } | null;
  onChiudi: () => void;
  inPausa?: boolean;
}) {
  const g = citta.gantt;
  const stretto = useStretto();
  const GIORNO = stretto ? 20 : 28;
  const [vista, setVista] = useState<"barre" | "tabella">("barre");
  const [modulo, setModulo] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ id: string; n: number } | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [esitoCopia, setEsitoCopia] = useState<{ ok: boolean; testo: string; contenuto: string } | null>(null);
  const [confermaRigenera, setConfermaRigenera] = useState(false);
  const [anteprima, setAnteprima] = useState<{ id: string; inizio: number; durata: number } | null>(null);
  const drag = useRef<Trascina | null>(null);
  const oggi = oggiIso();

  useEffect(() => { if (apri && g?.voci.some((v) => v.id === apri.id)) setModulo(apri.id); }, [apri, g]);

  const righe = useMemo(() => (g ? vociOrdinate(g) : []), [g]);
  const indice = useMemo(() => new Map(righe.map((v, i) => [v.id, i])), [righe]);
  const rosse = useMemo(() => new Set((g ? conflitti(g) : []).map((x) => `${x.voce}|${x.dipendenza}`)), [g]);
  const conFiglie = useMemo(() => new Set(righe.filter((v) => v.madre).map((v) => v.madre!)), [righe]);
  const idAdesso = piano.adesso ? `p:${piano.adesso}` : null;

  if (!g) {
    return (
      <section className="pannello-gantt" aria-label="Gantt">
        <header className="gantt-testa"><h2>Gantt</h2><span className="spazio" /><button className="chiudi" type="button" aria-label="Chiudi Gantt" onClick={onChiudi}>×</button></header>
        <div className="gantt-vuoto">
          <p>Il Gantt nasce dal piano della città: una voce per palazzo da completare, in serie, con le dipendenze del grafo.</p>
          <button className="btn primario" type="button" disabled={inPausa || !piano.ordine.length}
            onClick={() => onGantt(generaGantt(citta, piano, oggi, adesso()))}>Genera il Gantt dal piano</button>
          {!piano.ordine.length && <p className="nota">Il piano è vuoto: aggiorna dalla cartella per costruire il grafo.</p>}
        </div>
      </section>
    );
  }

  const nomePal = (id?: string) => (id ? citta.progetti.find((p) => p.id === id)?.nome ?? "" : "");
  const voce = (id: string) => g.voci.find((v) => v.id === id);
  const mostra = (v: VoceGantt) => (anteprima?.id === v.id ? { ...v, inizio: anteprima.inizio, durata: anteprima.durata } : v);
  const giorni = Math.max(30, ...g.voci.map(fine)) + 7;
  const larghezza = giorni * GIORNO;
  const altezza = TESTA + righe.length * RIGA;
  const xOggi = giorniTra(g.inizio, oggi) * GIORNO;

  function sposta(id: string, inizio: number, durata: number) {
    if (!g) return;
    const r = spostaVoce(g, id, inizio, durata, adesso());
    onGantt(r.gantt);
    setBanner(r.dipendenti.length ? { id, n: r.dipendenti.length } : null);
  }
  const copia = async (testo: string, ok: string) => { const r = await copiaNegliAppunti(testo); setMsg(null); setEsitoCopia({ ok: r, testo: r ? ok : "Non riesco a copiare: il testo qui sotto è selezionato, copialo a mano (Ctrl+C).", contenuto: testo }); };
  const copiaVoce = (id: string) => copia(istruzioniVoce(citta, piano, g, id), "Istruzioni copiate: incollale nel tuo agente.");
  const copiaProssima = () => {
    const r = istruzioniProssima(citta, piano, g);
    if (!r.voce) { setMsg(r.testo); return; }
    void copia(r.testo, `Istruzioni per «${r.voce.titolo}» copiate.`);
  };
  const vedi = (v: VoceGantt) => { if (v.origine.palazzo) onSeleziona(v.origine.palazzo); };
  const nuova = () => {
    const prima = new Set(g.voci.map((v) => v.id));
    const n = aggiungiVoce(g, { titolo: "Nuova voce" }, adesso());
    if (n === g) { setMsg("Non posso aggiungere altre voci (massimo 300)."); return; }
    onGantt(n);
    const id = n.voci.find((v) => !prima.has(v.id))?.id;
    if (id) setModulo(id);
  };

  // ---------- trascinamento (pointer events, soglia 4 px, scatto al giorno) ----------
  const giu = (e: React.PointerEvent, v: VoceGantt, modo: Trascina["modo"], maniglia: boolean) => {
    if (inPausa || (!maniglia && e.pointerType === "touch")) return; // al tocco il corpo lascia scorrere
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    drag.current = { id: v.id, modo, x0: e.clientX, inizio: v.inizio, durata: v.durata, attivo: false, pid: e.pointerId };
  };
  const muovi = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.pid !== e.pointerId) return;
    const dx = e.clientX - d.x0;
    if (!d.attivo && Math.abs(dx) < 4) return;
    d.attivo = true;
    const k = Math.round(dx / GIORNO);
    setAnteprima(d.modo === "sposta"
      ? { id: d.id, inizio: Math.max(0, d.inizio + k), durata: d.durata }
      : { id: d.id, inizio: d.inizio, durata: Math.max(1, d.durata + k) });
  };
  const su = (e: React.PointerEvent, v: VoceGantt) => {
    const d = drag.current;
    if (!d || d.pid !== e.pointerId) return;
    drag.current = null;
    const a = anteprima;
    setAnteprima(null);
    if (d.attivo && a) { if (a.inizio !== v.inizio || a.durata !== v.durata) sposta(v.id, a.inizio, a.durata); }
    else vedi(v);
  };
  const tasto = (e: React.KeyboardEvent, v: VoceGantt) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setModulo(v.id); return; }
    if (inPausa || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
    e.preventDefault();
    const k = e.key === "ArrowLeft" ? -1 : 1;
    if (e.shiftKey) sposta(v.id, v.inizio, Math.max(1, v.durata + k));
    else sposta(v.id, Math.max(0, v.inizio + k), v.durata);
  };

  // ---------- intestazione ----------
  const testa: React.ReactNode[] = [];
  // Inizi dei mesi: un'etichetta che non ci sta prima del mese successivo si salta (niente "nov 2026dic 2026").
  const LARGO_MESE = 64; // px stimati per "nov 2026" più margine
  const inizi: number[] = [];
  for (let d = 0; d < giorni; d++) if (d === 0 || piuGiorni(g.inizio, d).endsWith("-01")) inizi.push(d);
  inizi.forEach((d, i) => {
    const dopo = inizi[i + 1];
    if (dopo !== undefined && (dopo - d) * GIORNO < LARGO_MESE) return;
    const data = piuGiorni(g.inizio, d);
    testa.push(<text key={`m${d}`} x={d * GIORNO + 3} y={13} className="mese">{MESI[parseInt(data.slice(5, 7), 10) - 1]} {data.slice(0, 4)}</text>);
  });
  for (let d = 0; d < giorni; d++) {
    const data = piuGiorni(g.inizio, d);
    const gg = data.slice(8, 10);
    if (!stretto || d % 2 === 0) testa.push(<text key={`g${d}`} x={d * GIORNO + GIORNO / 2} y={30} className="giorno" textAnchor="middle">{parseInt(gg, 10)}</text>);
  }

  const etichette = righe.map((v) => {
    const dc = voceDaConfermare(v, piano);
    return (
      <div key={v.id} className={`gantt-etichetta${v.madre ? " figlia" : ""}${v.id === idAdesso ? " adesso" : ""}${v.sparita ? " sparita" : ""}`} style={{ height: RIGA }}>
        <button type="button" className="titolo-voce" onClick={() => { setModulo(v.id); vedi(v); }} title={`${v.titolo} · ${etichettaStato(v, piano)}`}>
          {v.madre ? "↳ " : ""}{v.titolo}
        </button>
        {v.id === idAdesso && <span className="badge-voce adesso">adesso</span>}
        {dc && <span className="badge-voce conferma" title="fatto · da confermare dal codice">?</span>}
        {v.proposta ? (
          <>
            <button type="button" className="icona-voce" onClick={() => onGantt(accettaProposta(g, v.id, adesso()))} aria-label={`Accetta la proposta ${v.titolo}`} title="Accetta">✓</button>
            <button type="button" className="icona-voce" onClick={() => onGantt(scartaProposta(g, v.id, adesso()))} aria-label={`Scarta la proposta ${v.titolo}`} title="Scarta">×</button>
          </>
        ) : v.sparita ? (
          <button type="button" className="icona-voce" onClick={() => onGantt(eliminaVoce(g, v.id, adesso()))} aria-label={`Elimina la voce sparita ${v.titolo}`} title="Elimina (non è più nel piano)">×</button>
        ) : (
          <button type="button" className="icona-voce" onClick={() => copiaVoce(v.id)} aria-label={`Copia istruzioni per ${v.titolo}`} title="Copia istruzioni">⧉</button>
        )}
      </div>
    );
  });

  const frecce: React.ReactNode[] = [];
  for (const v0 of righe) {
    const v = mostra(v0);
    for (const dId of v.dipende) {
      const d0 = voce(dId);
      const i = indice.get(dId);
      if (!d0 || i === undefined) continue;
      const d = mostra(d0);
      const x1 = fine(d) * GIORNO, y1 = TESTA + i * RIGA + RIGA / 2;
      const x2 = v.inizio * GIORNO, y2 = TESTA + indice.get(v.id)! * RIGA + RIGA / 2;
      const rossa = rosse.has(`${v.id}|${dId}`);
      frecce.push(<path key={`${v.id}|${dId}`} d={`M${x1} ${y1} h6 V${y2} H${x2 - 1}`} className={`freccia-dip${rossa ? " conflitto" : ""}`} markerEnd={`url(#${rossa ? "punta-rossa" : "punta"})`} />);
    }
  }

  const barre = righe.map((v0, i) => {
    const v = mostra(v0);
    const sottile = !v.madre && conFiglie.has(v.id);
    const x = v.inizio * GIORNO, w = Math.max(v.durata * GIORNO - 2, 4);
    const y = TESTA + i * RIGA + (sottile ? 11 : 6), h = sottile ? 8 : 18;
    const dc = voceDaConfermare(v0, piano);
    const cls = `barra ${v.stato}${v.proposta ? " proposta" : ""}${v.sparita ? " sparita" : ""}${dc ? " da-confermare" : ""}${v.id === idAdesso ? " adesso" : ""}${sottile ? " riepilogo" : ""}`;
    const label = `${v.titolo}, dal ${dataBreve(piuGiorni(g.inizio, v.inizio))} per ${v.durata} ${v.durata === 1 ? "giorno" : "giorni"}, ${etichettaStato(v0, piano)}`;
    return (
      <g key={v.id} className="gruppo-barra">
        <rect className={cls} x={x + 1} y={y} width={w} height={h} rx={3} role="button" tabIndex={0} aria-label={label}
          onPointerDown={(e) => giu(e, v0, "sposta", false)} onPointerMove={muovi} onPointerUp={(e) => su(e, v0)} onPointerCancel={() => { drag.current = null; setAnteprima(null); }}
          onKeyDown={(e) => tasto(e, v0)} onDoubleClick={() => setModulo(v.id)}>
          <title>{label}</title>
        </rect>
        {!inPausa && !v.sparita && (
          <>
            <g className="maniglia inizio" onPointerDown={(e) => giu(e, v0, "sposta", true)} onPointerMove={muovi} onPointerUp={(e) => su(e, v0)} onPointerCancel={() => { drag.current = null; setAnteprima(null); }} aria-hidden="true">
              <rect x={x - 23} y={TESTA + i * RIGA + 3} width={24} height={24} className="area" />
              <text x={x - 8} y={TESTA + i * RIGA + 20} textAnchor="middle">⋮⋮</text>
            </g>
            <g className="maniglia fine" onPointerDown={(e) => giu(e, v0, "durata", true)} onPointerMove={muovi} onPointerUp={(e) => su(e, v0)} onPointerCancel={() => { drag.current = null; setAnteprima(null); }} aria-hidden="true">
              <rect x={x + w + 1} y={TESTA + i * RIGA + 3} width={24} height={24} className="area" />
              <text x={x + w + 9} y={TESTA + i * RIGA + 20} textAnchor="middle">▸</text>
            </g>
          </>
        )}
      </g>
    );
  });

  const proposte = g.voci.filter((v) => v.proposta).length;
  const sparite = g.voci.filter((v) => v.sparita).length;
  const aperta = modulo ? voce(modulo) : undefined;

  return (
    <section className="pannello-gantt" aria-label="Gantt">
      <header className="gantt-testa">
        <h2>Gantt</h2>
        <div className="gantt-strumenti" role="toolbar" aria-label="Strumenti del Gantt">
          <button className="mini" type="button" onClick={nuova} disabled={inPausa}>Aggiungi voce</button>
          <button className="mini accento" type="button" onClick={copiaProssima}>Copia istruzioni per la prossima voce</button>
          <button className="mini" type="button" onClick={() => scaricaFile("piano-gantt.json", serializzaPianoGantt(citta, piano, g, oggi), "application/json")}>Scarica piano-gantt.json</button>
          <button className="mini" type="button" onClick={() => scaricaFile("piano-gantt.md", tabellaGanttMarkdown(citta, g, oggi), "text/markdown")}>Scarica tabella .md</button>
          <button className="mini" type="button" onClick={() => setConfermaRigenera(true)} disabled={inPausa}>Rigenera</button>
          <button className="mini" type="button" aria-pressed={vista === "tabella"} onClick={() => setVista(vista === "barre" ? "tabella" : "barre")}>{vista === "barre" ? "Vista tabella" : "Vista barre"}</button>
        </div>
        <button className="chiudi" type="button" aria-label="Chiudi Gantt" onClick={onChiudi}>×</button>
      </header>
      {(proposte > 0 || sparite > 0) && (
        <p className="gantt-nota" role="status">
          {proposte > 0 && <>{proposte} {proposte === 1 ? "voce proposta" : "voci proposte"} dall&apos;ultimo aggiornamento: accettale (✓) o scartale (×). </>}
          {sparite > 0 && <>{sparite} {sparite === 1 ? "voce non è" : "voci non sono"} più nel piano: restano finché non le elimini.</>}
        </p>
      )}
      {confermaRigenera && (
        <div className="banner gantt-banner" role="alertdialog" aria-label="Conferma rigenera">
          <span>Rigenerare il Gantt dal piano? Perdi le modifiche al Gantt.</span>
          <button className="btn piccolo primario" type="button" onClick={() => { onGantt(rigeneraGantt(g, citta, piano, oggi, adesso())); setConfermaRigenera(false); }}>Rigenera</button>
          <button className="btn piccolo" type="button" onClick={() => setConfermaRigenera(false)}>Annulla</button>
        </div>
      )}
      {banner && voce(banner.id) && (
        <div className="banner gantt-banner" role="alertdialog" aria-label="Sposta le voci dipendenti">
          <span>Sposta anche {banner.n} {banner.n === 1 ? "voce che dipende" : "voci che dipendono"} da questa?</span>
          <button className="btn piccolo primario" type="button" onClick={() => { onGantt(spostaDipendenti(g, banner.id, adesso())); setBanner(null); }}>Sì</button>
          <button className="btn piccolo" type="button" onClick={() => setBanner(null)}>No</button>
        </div>
      )}
      {esitoCopia && <div className="gantt-msg"><EsitoCopia esito={esitoCopia} /><button className="chiudi" type="button" aria-label="Chiudi messaggio" onClick={() => setEsitoCopia(null)}>×</button></div>}
      {msg && <p className="gantt-msg" role="status">{msg} <button className="chiudi" type="button" aria-label="Chiudi messaggio" onClick={() => setMsg(null)}>×</button></p>}

      {vista === "barre" ? (
        <div className="gantt-corpo" style={{ ["--riga" as string]: `${RIGA}px` }}>
          <div className="gantt-etichette" style={{ paddingTop: TESTA }}>{etichette}</div>
          <svg className="gantt-svg" width={larghezza + MARGINE} height={altezza} role="group" aria-label="Barre del Gantt: frecce per spostare, Maiuscolo e frecce per la durata, Invio per modificare">
            <defs>
              <marker id="punta" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L6 3 L0 6 Z" className="punta" /></marker>
              <marker id="punta-rossa" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L6 3 L0 6 Z" className="punta conflitto" /></marker>
              <pattern id="righe-sparita" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="6" className="riga-sparita" /></pattern>
            </defs>
            <g transform={`translate(${MARGINE} 0)`}>
            {Array.from({ length: giorni }, (_, d) => (
              <rect key={d} x={d * GIORNO} y={TESTA} width={GIORNO} height={altezza - TESTA} className={[0, 6].includes(new Date(`${piuGiorni(g.inizio, d)}T00:00:00Z`).getUTCDay()) ? "colonna festivo" : "colonna"} />
            ))}
            {testa}
            {righe.map((_, i) => <line key={i} x1={0} x2={larghezza} y1={TESTA + (i + 1) * RIGA} y2={TESTA + (i + 1) * RIGA} className="linea-riga" />)}
            {xOggi >= 0 && xOggi <= larghezza && <line x1={xOggi} x2={xOggi} y1={TESTA - 4} y2={altezza} className="linea-oggi"><title>Oggi</title></line>}
            {frecce}
            {barre}
            </g>
          </svg>
        </div>
      ) : (
        <div className="gantt-tabella">
          <table>
            <thead><tr><th>#</th><th>Voce</th><th>Palazzo</th><th>Inizio</th><th>Fine</th><th>Giorni</th><th>Stato</th><th><span className="sr-only">Azioni</span></th></tr></thead>
            <tbody>
              {righe.map((v, i) => (
                <tr key={v.id} className={v.proposta ? "proposta" : v.sparita ? "sparita" : ""}>
                  <td>{i + 1}</td>
                  <td>{v.madre ? "↳ " : ""}{v.titolo}{v.proposta ? " (proposta)" : ""}{v.sparita ? " (sparita)" : ""}</td>
                  <td>{nomePal(v.origine.palazzo)}</td>
                  <td>{dataBreve(piuGiorni(g.inizio, v.inizio))}</td>
                  <td>{dataBreve(piuGiorni(g.inizio, v.inizio + v.durata - 1))}</td>
                  <td>{v.durata}</td>
                  <td><span className={`stato-voce ${v.stato}`}>{etichettaStato(v, piano)}</span></td>
                  <td><button className="btn piccolo" type="button" onClick={() => setModulo(v.id)}>Modifica</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {aperta && (
        <ModuloVoce key={aperta.id} v={aperta} g={g} citta={citta} piano={piano} inPausa={inPausa}
          onGantt={onGantt} onSposta={sposta} onCopia={() => copiaVoce(aperta.id)} onVedi={() => vedi(aperta)} onChiudi={() => setModulo(null)} />
      )}
    </section>
  );
}

function ModuloVoce({ v, g, citta, piano, inPausa, onGantt, onSposta, onCopia, onVedi, onChiudi }: {
  v: VoceGantt; g: TGantt; citta: Citta; piano: PianoCitta; inPausa?: boolean;
  onGantt: (g: TGantt) => void; onSposta: (id: string, inizio: number, durata: number) => void;
  onCopia: () => void; onVedi: () => void; onChiudi: () => void;
}) {
  const [titolo, setTitolo] = useState(v.titolo);
  const [note, setNote] = useState(v.note);
  const [criteri, setCriteri] = useState(v.criteri.join("\n"));
  const [durata, setDurata] = useState(String(v.durata));
  const [errore, setErrore] = useState<string | null>(null);
  const [conferma, setConferma] = useState(false);
  const t = adesso;
  const milestone = citta.contesto?.dati?.milestone ?? [];
  const per = new Map(g.voci.map((x) => [x.id, x]));
  const altre = vociOrdinate(g).filter((x) => x.id !== v.id && !x.proposta);
  const confl = conflitti(g).filter((x) => x.voce === v.id).map((x) => per.get(x.dipendenza)?.titolo ?? x.dipendenza);
  const msAperta = v.stato === "fatto" && v.milestone && milestone.some((m) => m.id === v.milestone && !m.fatta);
  const modifica = (campi: Parameters<typeof modificaVoce>[2]) => onGantt(modificaVoce(g, v.id, campi, t()));

  const dipendenza = (id: string, on: boolean) => {
    const lista = on ? [...v.dipende, id] : v.dipende.filter((x) => x !== id);
    const r = impostaDipendenze(g, v.id, lista, t());
    if (r.ok) { setErrore(null); onGantt(r.gantt); } else setErrore(r.motivo);
  };
  const salvaDurata = () => {
    const n = parseInt(durata, 10);
    if (Number.isFinite(n) && n >= 1 && n <= 365 && n !== v.durata) onSposta(v.id, v.inizio, n);
    else setDurata(String(v.durata));
  };
  const no = inPausa;

  return (
    <Modale titolo={`Voce: ${v.titolo}`} onChiudi={onChiudi} largo>
      <form className="modulo modulo-voce" onSubmit={(e) => { e.preventDefault(); onChiudi(); }}>
        {v.proposta && <p className="avviso">Voce proposta dall&apos;ultimo aggiornamento del grafo: accettala o scartala dal Gantt.</p>}
        {v.sparita && <p className="avviso">Questa voce non è più nel piano (palazzo nascosto o sparito). Non si cancella da sola.</p>}
        {voceDaConfermare(v, piano) && <p className="nota">Fatto · da confermare dal codice: diventa definitivo con «Aggiorna dalla cartella».</p>}
        {msAperta && <p className="avviso">Segna [x] su {v.milestone} in CONTESTO.md, o lascia che lo faccia l&apos;agente con aggiorna-contesto.</p>}
        <label>Titolo
          <input value={titolo} maxLength={120} required disabled={no} onChange={(e) => setTitolo(e.target.value)}
            onBlur={() => { if (titolo.trim() && titolo !== v.titolo) modifica({ titolo }); else setTitolo(v.titolo); }} />
        </label>
        <div className="campi-riga">
          <label>Inizio
            <input type="date" disabled={no} value={piuGiorni(g.inizio, v.inizio)} min={g.inizio}
              onChange={(e) => { if (e.target.value) onSposta(v.id, Math.max(0, giorniTra(g.inizio, e.target.value)), v.durata); }} />
          </label>
          <label>Durata (giorni)
            <input type="number" min={1} max={365} inputMode="numeric" disabled={no} value={durata} onChange={(e) => setDurata(e.target.value)}
              onBlur={salvaDurata} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); salvaDurata(); } }} />
          </label>
          <label>Stato
            <select value={v.stato} disabled={no} onChange={(e) => modifica({ stato: e.target.value as StatoVoce })}>
              {STATI_VOCE.map((s) => <option key={s} value={s}>{NOMI_STATO_VOCE[s]}</option>)}
            </select>
          </label>
          <label>Milestone
            <select value={v.milestone ?? ""} disabled={no} onChange={(e) => modifica({ milestone: e.target.value || undefined })}>
              <option value="">nessuna</option>
              {milestone.map((m) => <option key={m.id} value={m.id}>{m.id} {m.titolo.slice(0, 40)}</option>)}
              {v.milestone && !milestone.some((m) => m.id === v.milestone) && <option value={v.milestone}>{v.milestone}</option>}
            </select>
          </label>
        </div>
        {confl.length > 0 && <p className="errore-campo">Inizia prima della fine di: {confl.join(", ")}. Spostala o cambia le dipendenze.</p>}
        <fieldset className="dipendenze">
          <legend>Dipende da (fine → inizio)</legend>
          {altre.length ? altre.map((x) => (
            <label key={x.id} className="opzione piccola">
              <input type="checkbox" disabled={no} checked={v.dipende.includes(x.id)} onChange={(e) => dipendenza(x.id, e.target.checked)} />
              {x.madre ? "↳ " : ""}{x.titolo}
            </label>
          )) : <p className="nota">Nessun&apos;altra voce.</p>}
          {errore && <p className="errore-campo" role="alert">{errore}</p>}
        </fieldset>
        <label>Criteri di completamento <small>(uno per riga, massimo 5)</small>
          <textarea rows={3} value={criteri} disabled={no} onChange={(e) => setCriteri(e.target.value)}
            onBlur={() => { const l = criteri.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 5); if (l.join("\n") !== v.criteri.join("\n")) modifica({ criteri: l }); }} />
        </label>
        <label>Note
          <textarea rows={3} maxLength={2000} value={note} disabled={no} onChange={(e) => setNote(e.target.value)}
            onBlur={() => { if (note !== v.note) modifica({ note }); }} />
        </label>
        <div className="azioni-riga">
          <button className="btn piccolo" type="button" disabled={no} onClick={() => onGantt(riordina(g, v.id, "su", t()))} aria-label="Sposta la voce in su nell'ordine">Su</button>
          <button className="btn piccolo" type="button" disabled={no} onClick={() => onGantt(riordina(g, v.id, "giu", t()))} aria-label="Sposta la voce in giù nell'ordine">Giù</button>
          <button className="btn piccolo" type="button" onClick={onCopia} disabled={!!v.proposta}>Copia istruzioni</button>
          {v.origine.palazzo && <button className="btn piccolo" type="button" onClick={onVedi}>Vedi palazzo</button>}
          <span style={{ flex: 1 }} />
          {conferma ? (
            <>
              <span className="sotto">Eliminare{g.voci.some((x) => x.madre === v.id) ? " anche le sotto-voci" : ""}?</span>
              <button className="btn piccolo pericolo" type="button" onClick={() => { onGantt(eliminaVoce(g, v.id, t())); onChiudi(); }}>Elimina</button>
              <button className="btn piccolo" type="button" onClick={() => setConferma(false)}>No</button>
            </>
          ) : <button className="btn piccolo" type="button" disabled={no} onClick={() => setConferma(true)}>Elimina voce</button>}
          <button className="btn primario piccolo" type="submit">Fatto</button>
        </div>
      </form>
    </Modale>
  );
}
