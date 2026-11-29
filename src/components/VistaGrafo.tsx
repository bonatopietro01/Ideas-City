"use client";
// "Vedi grafo" (contratto P1 §8.1, §9): POST per il token, poi l'HTML di Graphify in un iframe isolato.
// sandbox="allow-scripts" SENZA allow-same-origin: la pagina del grafo non vede dati, cookie o DOM dell'app.
// Focus Graphify: Obsidian solo con FUNZIONI.obsidian; iframe bloccato (error o 8 s senza load) → "Apri in una scheda" (C2.4).
import { useEffect, useMemo, useRef, useState } from "react";
import { FUNZIONI } from "@/lib/funzioni";
import { Citta, TipoCitta } from "@/lib/types";
import { GrafoPalazzi } from "./GrafoPalazzi";
import { annullata, apriVistaGrafo, ErroreRichiesta, esportaObsidian, messaggioErrore, type PalazzoGrafo, type SintesiGrafoVista } from "./progetto-client";
import { Modale } from "./ui";

const ATTESA_IFRAME_MS = 8000;

export function VistaGrafo({ citta, tipo, daAggiornare, graphify, onAggiorna, onChiudi }: {
  citta: Citta;
  tipo: TipoCitta;
  /** la firma della cartella è cambiata dall'ultimo aggiornamento */
  daAggiornare: boolean;
  /** Graphify disponibile: serve per "Esporta per Obsidian" */
  graphify: boolean;
  onAggiorna: () => void;
  onChiudi: () => void;
}) {
  const origine = citta.origine!;
  const [url, setUrl] = useState<string | null>(null);
  const [assente, setAssente] = useState(false);
  const [errore, setErrore] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [caricato, setCaricato] = useState(false);
  const [bloccato, setBloccato] = useState(false);
  const [obsidian, setObsidian] = useState<{ stato: "lavoro" | "ok" | "errore"; testo: string } | null>(null);
  const ctrl = useRef(new AbortController());
  // R12: vista per palazzi subito, grafo completo (pagina leggera) solo su richiesta
  const [sintesi, setSintesi] = useState<SintesiGrafoVista | null>(null);
  const [completo, setCompleto] = useState(false);
  const palazzi = useMemo<PalazzoGrafo[]>(() => citta.progetti.filter((p) => !p.nascosto)
    .map((p) => ({ id: p.id, nome: p.nome.slice(0, 200), colore: /^#[0-9a-fA-F]{6}$/.test(p.colore) ? p.colore : "#7a8699", fonti: p.fonti.slice(0, 5000) })), [citta.progetti]);
  const chiavePalazzi = JSON.stringify(palazzi);

  useEffect(() => {
    const c = new AbortController();
    ctrl.current = c;
    setOffline(typeof navigator !== "undefined" && navigator.onLine === false);
    apriVistaGrafo(origine.percorso, tipo, c.signal, JSON.parse(chiavePalazzi) as PalazzoGrafo[])
      .then((r) => {
        setUrl(r.url);
        setSintesi(r.sintesi ?? null);
        if (!r.sintesi) setCompleto(true);
      })
      .catch((e) => {
        if (annullata(e)) return;
        if (e instanceof ErroreRichiesta && e.codice === "grafo-assente") setAssente(true);
        else setErrore(messaggioErrore(e, "Non riesco ad aprire il grafo."));
      });
    return () => c.abort();
  }, [origine.percorso, tipo, chiavePalazzi]);

  // La pagina generata avvisa con postMessage quando il grafo è disegnato: un iframe bloccato dal client
  // scatta comunque "load" (pagina d'errore vuota), quindi "load" da solo non basta.
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    function pronto(e: MessageEvent) {
      if (e.source && e.source === frame.current?.contentWindow && (e.data as { tipo?: string } | null)?.tipo === "aideacity-grafo-pronto") {
        setCaricato(true); setBloccato(false);
      }
    }
    window.addEventListener("message", pronto);
    return () => window.removeEventListener("message", pronto);
  }, []);

  // un grafo che non segnala di essere pronto entro 8 s è probabilmente bloccato dal client
  useEffect(() => {
    if (!url || caricato || !completo) return;
    const t = setTimeout(() => setBloccato(true), ATTESA_IFRAME_MS);
    return () => clearTimeout(t);
  }, [url, caricato, completo]);

  async function obs() {
    setObsidian({ stato: "lavoro", testo: "Esporto per Obsidian…" });
    try {
      const r = await esportaObsidian(origine.percorso, tipo, ctrl.current.signal);
      setObsidian({ stato: "ok", testo: `Fatto: apri in Obsidian la cartella ${r.cartella} dentro ${origine.nome}.` });
    } catch (e) {
      if (annullata(e)) return;
      setObsidian({ stato: "errore", testo: messaggioErrore(e, "Esportazione non riuscita.") });
    }
  }

  // solo la firma della cartella dice se il grafo è vecchio: grafo.aggiornato e origine.analizzato
  // vengono dalla stessa analisi (il grafo nasce prima) e confrontarli dava un falso "da aggiornare"
  const vecchio = daAggiornare;

  return (
    <Modale titolo={`Grafo di ${citta.nome}`} onChiudi={onChiudi} largo>
      <div className="modulo vista-grafo">
        {vecchio && !assente && (
          <div className="ok-box" role="status">
            Grafo da aggiornare: la cartella è cambiata. <button className="btn piccolo" type="button" onClick={onAggiorna}>Aggiorna dalla cartella</button>
          </div>
        )}
        {assente ? (
          <div className="prerequisiti" role="status">
            <p><b>Il grafo non c&apos;è ancora.</b></p>
            <div className="azioni-riga"><button className="btn primario" type="button" onClick={onAggiorna}>Aggiorna dalla cartella</button></div>
          </div>
        ) : errore ? (
          <div className="errore-box" role="alert">{errore}</div>
        ) : url && !completo && sintesi ? (
          <>
            <div className="azioni-riga">
              <span className="sotto">{palazzi.length} palazzi · {sintesi.nodi} nodi · {sintesi.link} collegamenti nel grafo</span>
              <button className="btn piccolo" type="button" onClick={() => setCompleto(true)}>Grafo completo</button>
            </div>
            <GrafoPalazzi palazzi={palazzi} sintesi={sintesi} />
          </>
        ) : offline ? (
          <div className="prerequisiti" role="status"><p>Sei offline: il grafo completo usa vis-network da unpkg.com e senza connessione non si disegna.</p></div>
        ) : url ? (
          <>
            {sintesi && (
              <div className="azioni-riga"><button className="btn piccolo" type="button" onClick={() => setCompleto(false)}>Vista per palazzi</button></div>
            )}
            {bloccato && !caricato && (
              <div className="prerequisiti" role="status">
                <p>Il browser sembra bloccare il grafo dentro l&apos;app.</p>
                <div className="azioni-riga"><a className="btn primario" href={url} target="_blank" rel="noopener">Apri in una scheda</a></div>
              </div>
            )}
            <iframe ref={frame} src={url} sandbox="allow-scripts" referrerPolicy="no-referrer" title="Grafo"
              onLoad={() => { if (!sintesi) { setCaricato(true); setBloccato(false); } }} onError={() => setBloccato(true)} />
          </>
        ) : (
          <div className="in-corso" role="status"><span className="rotella" aria-hidden="true" /><span>Apro il grafo…</span></div>
        )}
        <p className="nota">Il grafo completo usa vis-network da unpkg.com: senza connessione non si disegna.</p>
        {FUNZIONI.obsidian && graphify && !assente && (
          <div className="azioni-riga">
            <button className="btn piccolo" type="button" disabled={obsidian?.stato === "lavoro"} onClick={obs}>Esporta per Obsidian</button>
            {obsidian && <span className={obsidian.stato === "errore" ? "errore-testo" : "sotto"} role="status">{obsidian.testo}</span>}
          </div>
        )}
      </div>
    </Modale>
  );
}
