"use client";
// "Collega un progetto" (D13): modale a passi con un solo AbortController.
// 1. cartella e verifica · 2. grafo con Graphify · 3. riassunto e consenso · 4. Claude.
// Lo stesso flusso serve per "Rianalizza" (proposta con le differenze) e "Proponi idee" (scelta delle idee).
import { useCallback, useEffect, useRef, useState } from "react";
import { ESCLUSIONI } from "@/lib/progetto";
import { confrontaRianalisi } from "@/lib/rianalisi";
import type { Citta, IdeaProposta, Proposta } from "@/lib/types";
import {
  analizzaProgetto, annullata, cartellaConfermata, confermaCartella, costruisciGrafo, ErroreRichiesta, EsitoGrafo, EsitoVerifica,
  motivoBlocco, proponiIdee, StatoApp, verificaCartella,
} from "./progetto-client";
import { Modale } from "./ui";

// Documentazione ufficiale di Graphify, come citata nelle istruzioni del progetto (.claude/agents/graphify-agent.md)
const DOC_GRAPHIFY = "https://github.com/Graphify-Labs/graphify";

export type ModoProgetto = { tipo: "collega" } | { tipo: "rianalizza"; citta: Citta } | { tipo: "idee"; citta: Citta };

type Passo = "inizio" | "verifico" | "verificata" | "grafo" | "riassunto" | "invio" | "idee";
const IN_CORSO: Passo[] = ["verifico", "grafo", "invio"];
const PASSI = [
  { nome: "Cartella", passi: ["inizio", "verifico", "verificata"] },
  { nome: "Grafo", passi: ["grafo"] },
  { nome: "Riassunto", passi: ["riassunto"] },
  { nome: "Claude", passi: ["invio", "idee"] },
] as const;

const togliVirgolette = (s: string) => s.trim().replace(/^"(.*)"$/, "$1").trim();

export function CollegaProgetto({ stato, modo, onChiudi, onProposta, onIdee }: {
  stato: StatoApp | null;
  modo: ModoProgetto;
  onChiudi: () => void;
  onProposta?: (p: Proposta) => void;
  onIdee?: (idee: IdeaProposta[]) => void;
}) {
  const citta = modo.tipo === "collega" ? null : modo.citta;
  const [percorso, setPercorso] = useState(citta?.origine?.percorso ?? "");
  const [passo, setPasso] = useState<Passo>("inizio");
  const [verifica, setVerifica] = useState<EsitoVerifica | null>(null);
  const [grafo, setGrafo] = useState<EsitoGrafo | null>(null);
  const [consenso, setConsenso] = useState(false);
  const [giaConfermata, setGiaConfermata] = useState(false);
  const [errore, setErrore] = useState<{ testo: string; cartelle?: string[] } | null>(null);
  const [idee, setIdee] = useState<IdeaProposta[]>([]);
  const [scelte, setScelte] = useState<Record<string, boolean>>({});
  const [quartieri, setQuartieri] = useState<Record<string, string>>({});

  // un solo AbortController per tutta la modale: "Annulla", Esc e × interrompono e chiudono
  const ctrl = useRef<AbortController | null>(null);
  const segnale = () => (ctrl.current ??= new AbortController()).signal;
  const onChiudiRef = useRef(onChiudi);
  onChiudiRef.current = onChiudi;
  const chiudi = useCallback(() => { ctrl.current?.abort(); onChiudiRef.current(); }, []);
  useEffect(() => () => ctrl.current?.abort(), []);

  const blocco = stato ? motivoBlocco(stato) : "Controllo i prerequisiti…";
  const occupato = IN_CORSO.includes(passo);

  async function prova<T>(inCorso: Passo, seFallisce: Passo, f: (s: AbortSignal) => Promise<T>): Promise<T | null> {
    setErrore(null);
    setPasso(inCorso);
    try {
      return await f(segnale());
    } catch (e) {
      if (annullata(e) || ctrl.current?.signal.aborted) return null;
      const err = e instanceof ErroreRichiesta ? e : null;
      setErrore({ testo: (e as Error).message || "Operazione non riuscita.", cartelle: err?.cartelle });
      setPasso(err?.codice === "grafo-cambiato" ? "verificata" : seFallisce);
      return null;
    }
  }

  async function controlla() {
    const p = togliVirgolette(percorso);
    if (!p || blocco) return;
    const v = await prova("verifico", "inizio", (s) => verificaCartella(p, s));
    if (!v) return;
    setVerifica(v);
    setGrafo(null);
    const ok = cartellaConfermata(v.percorso);
    setGiaConfermata(ok);
    setConsenso(ok);
    setPasso("verificata");
  }

  async function grafoDaCapo() {
    if (!verifica) return;
    const g = await prova("grafo", "verificata", (s) => costruisciGrafo(verifica.percorso, s));
    if (!g) return;
    setGrafo(g);
    setPasso("riassunto");
  }

  async function chiediAClaude() {
    if (!verifica || !grafo || !consenso) return;
    confermaCartella(verifica.percorso);
    if (modo.tipo === "idee") {
      const lista = await prova("invio", "riassunto", (s) => proponiIdee(verifica.percorso, grafo.impronta, modo.citta, s));
      if (!lista) return;
      const primo = modo.citta.quartieri[0]?.id ?? "centro";
      setIdee(lista);
      setScelte({});
      setQuartieri(Object.fromEntries(lista.map((ip) => [ip.id, modo.citta.quartieri.some((q) => q.id === ip.quartiere) ? ip.quartiere : primo])));
      setPasso("idee");
      return;
    }
    const p = await prova("invio", "riassunto", (s) => analizzaProgetto(verifica.percorso, grafo.impronta, s));
    if (!p) return;
    if (modo.tipo === "rianalizza") {
      const { differenze, abbinamenti } = confrontaRianalisi(modo.citta, p);
      onProposta?.({ ...p, rianalisi: { cittaId: modo.citta.id, differenze, abbinamenti } });
    } else onProposta?.(p);
  }

  const titolo = modo.tipo === "collega" ? "Collega un progetto" : modo.tipo === "rianalizza" ? `Rianalizza ${modo.citta.nome}` : `Proponi idee per ${modo.citta.nome}`;
  const invariato = modo.tipo === "rianalizza" && !!grafo && grafo.impronta === modo.citta.origine?.impronta;
  const nScelte = idee.filter((ip) => scelte[ip.id]).length;
  const nomeEdificio = (id: string | null) => (id && citta?.progetti.find((p) => p.id === id)?.nome) || null;

  return (
    <Modale titolo={titolo} onChiudi={chiudi} largo>
      <div className="modulo collega">
        <ol className="passi" aria-label="Passi">
          {PASSI.map((x, i) => {
            const attivo = (x.passi as readonly Passo[]).includes(passo);
            return <li key={x.nome} className={attivo ? "attivo" : ""} aria-current={attivo ? "step" : undefined}><b>{i + 1}</b>{x.nome}</li>;
          })}
        </ol>

        {blocco && (
          <div className="prerequisiti" role="status">
            <p><b>Non disponibile:</b> {blocco}</p>
            {stato?.cartelleLocali && !stato.graphify.disponibile && (
              <p>
                Installa Graphify seguendo la <a href={DOC_GRAPHIFY} target="_blank" rel="noreferrer">documentazione ufficiale</a>, poi controlla
                che funzioni con <code>graphify --help</code> e ricarica questa pagina. L&apos;app cerca l&apos;eseguibile nel PATH, in <code>~/.local/bin</code> o in <code>GRAPHIFY_BIN</code>.
              </p>
            )}
          </div>
        )}

        {/* Passo 1: cartella */}
        {(passo === "inizio" || passo === "verifico") && (
          <form className="modulo" onSubmit={(e) => { e.preventDefault(); controlla(); }}>
            {modo.tipo === "collega" ? (
              <>
                <label>Percorso della cartella del progetto
                  <input value={percorso} onChange={(e) => setPercorso(e.target.value)} disabled={occupato} spellCheck={false} autoComplete="off"
                    placeholder="Es. C:\progetti\mia-app oppure /home/io/mia-app" />
                </label>
                <p className="nota">Il browser non può leggere il percorso da solo: copialo da Esplora file (Maiusc + clic destro, &quot;Copia come percorso&quot;) o dal terminale (<code>pwd</code>). Una cartella diventa una città; le feature diventano palazzi.</p>
              </>
            ) : (
              <p>Cartella collegata: <code className="percorso">{percorso || "nessuna"}</code></p>
            )}
            <div className="azioni-riga">
              <button className="btn primario" type="submit" disabled={!!blocco || occupato || !togliVirgolette(percorso)} title={blocco ?? undefined}>
                {passo === "verifico" ? "Controllo…" : "Controlla la cartella"}
              </button>
            </div>
          </form>
        )}

        {/* Passo 1 superato: cosa succede adesso */}
        {verifica && passo === "verificata" && (
          <div className="modulo">
            <p>Cartella <b>{verifica.nome}</b>: {verifica.fileCodice} file di codice.<br /><code className="percorso">{verifica.percorso}</code></p>
            <p className="avviso">Il prossimo passo esegue Graphify in locale: crea o aggiorna la cartella <code>graphify-out/</code> dentro il progetto. L&apos;app non modifica altri file del progetto.</p>
            {verifica.avvisi.length > 0 && <ul className="avvisi">{verifica.avvisi.map((a) => <li key={a}>{a}</li>)}</ul>}
            <div className="azioni-riga">
              {modo.tipo === "collega" && <button className="btn" type="button" onClick={() => { setPasso("inizio"); setErrore(null); }}>Cambia cartella</button>}
              <button className="btn primario" type="button" onClick={grafoDaCapo}>Costruisci il grafo</button>
            </div>
          </div>
        )}

        {/* Passo 3: riassunto e consenso */}
        {verifica && grafo && passo === "riassunto" && (
          <div className="modulo">
            <p>
              Grafo pronto in {Math.max(1, Math.round(grafo.durataMs / 1000))} s: {grafo.riassunto.conteggi.file} file e {grafo.riassunto.conteggi.community} gruppi di codice
              {grafo.riassunto.conteggi.esclusi > 0 ? ` (${grafo.riassunto.conteggi.esclusi} elementi esclusi)` : ""}.
            </p>
            {invariato && <div className="ok-box" role="status">Nessun cambiamento dall&apos;ultima analisi: il codice risulta uguale. Puoi chiudere oppure rianalizzare comunque.</div>}
            <section className="invio">
              <h3>Cosa parte verso Claude</h3>
              <ul>
                <li>{grafo.invio.file} file: percorso relativo, ruolo, nomi dei simboli principali, numero di TODO</li>
                <li>{grafo.invio.relazioni} relazioni tra file</li>
                {grafo.invio.pacchetto && <li>da package.json: nome, descrizione, nomi degli script e dipendenze</li>}
                {grafo.invio.readme && <li>l&apos;inizio del README</li>}
                {grafo.invio.estratti > 0 && <li>le prime righe di {grafo.invio.estratti} file centrali</li>}
                {modo.tipo === "idee" && <li>lo stato della città: nomi, descrizioni, tappe, cose mancanti e idee degli edifici</li>}
              </ul>
              <p className="nota">
                In tutto circa {grafo.invio.caratteri.toLocaleString("it-IT")} caratteri. Non partono il percorso completo della cartella, i file interi né i file esclusi;
                le chiavi riconosciute vengono oscurate.{Object.values(grafo.riassunto.troncato).some(Boolean) ? " Il progetto è grande: il riassunto è stato accorciato." : ""}
              </p>
              <details>
                <summary>Vedi cosa parte verso Claude</summary>
                <pre className="anteprima">{JSON.stringify(grafo.riassunto, null, 1)}</pre>
              </details>
              <details>
                <summary>File e cartelle che non vengono mai letti</summary>
                <p className="nota"><b>Cartelle:</b> {ESCLUSIONI.cartelle.join(", ")}</p>
                <p className="nota"><b>File:</b> {ESCLUSIONI.file.join(", ")}</p>
                <p className="nota"><b>Binari:</b> {ESCLUSIONI.binari.map((x) => "." + x).join(", ")}</p>
              </details>
            </section>
            {!giaConfermata && (
              <label className="opzione">
                <input type="checkbox" checked={consenso} onChange={(e) => setConsenso(e.target.checked)} />
                <span>Ho visto cosa viene inviato a Claude per questa cartella. <small>(Lo chiedo solo la prima volta in questo browser.)</small></span>
              </label>
            )}
            <div className="azioni-riga">
              <button className="btn" type="button" onClick={chiudi}>{invariato ? "Chiudi" : "Annulla"}</button>
              <button className="btn primario" type="button" onClick={chiediAClaude} disabled={!consenso || !stato?.ai}
                title={!consenso ? "Conferma prima cosa viene inviato" : undefined}>
                {modo.tipo === "idee" ? "Chiedi idee a Claude" : invariato ? "Rianalizza comunque" : "Analizza con Claude"}
              </button>
            </div>
          </div>
        )}

        {/* Passo 4 (idee): scelta */}
        {passo === "idee" && citta && (
          <div className="modulo">
            {idee.length === 0 ? (
              <p>Claude non ha trovato idee nuove per questa città.</p>
            ) : (
              <>
                <p className="sotto">Scegli le idee da tenere: finiscono tra le idee dell&apos;edificio, pronte per &quot;Aiutami a costruire&quot;.</p>
                <ul className="proposte-idee">
                  {idee.map((ip) => (
                    <li key={ip.id}>
                      <label className="opzione">
                        <input type="checkbox" checked={!!scelte[ip.id]} onChange={(e) => setScelte((s) => ({ ...s, [ip.id]: e.target.checked }))} />
                        <span>
                          <b>{ip.testo}</b>
                          <small>{ip.edificio ? `Per: ${nomeEdificio(ip.edificio) ?? "edificio"}` : `Nuovo lotto: ${ip.nomeNuovo.trim() || "Nuovo lotto"}`}</small>
                          {ip.motivo && <small>Perché: {ip.motivo}</small>}
                          {ip.fonti.length > 0 && <small>Da dove partire: {ip.fonti.join(", ")}</small>}
                        </span>
                      </label>
                      {ip.edificio === null && citta.quartieri.length > 1 && (
                        <select aria-label={`Quartiere del nuovo lotto ${ip.nomeNuovo}`} value={quartieri[ip.id]} onChange={(e) => setQuartieri((q) => ({ ...q, [ip.id]: e.target.value }))}>
                          {citta.quartieri.map((q) => <option key={q.id} value={q.id}>{q.nome}</option>)}
                        </select>
                      )}
                    </li>
                  ))}
                </ul>
              </>
            )}
            <div className="azioni-riga">
              <button className="btn" type="button" onClick={chiudi}>{idee.length ? "Annulla" : "Chiudi"}</button>
              {idee.length > 0 && (
                <button className="btn primario" type="button" disabled={!nScelte}
                  onClick={() => onIdee?.(idee.filter((ip) => scelte[ip.id]).map((ip) => (ip.edificio === null ? { ...ip, quartiere: quartieri[ip.id] ?? ip.quartiere } : ip)))}>
                  {nScelte === 1 ? "Aggiungi 1 idea" : `Aggiungi ${nScelte} idee`}
                </button>
              )}
            </div>
          </div>
        )}

        {occupato && (
          <div className="in-corso" role="status">
            <span className="rotella" aria-hidden="true" />
            <span>
              {passo === "verifico" && "Controllo la cartella…"}
              {passo === "grafo" && "Graphify sta costruendo il grafo del codice… Può richiedere qualche minuto."}
              {passo === "invio" && (modo.tipo === "idee" ? "Claude cerca idee concrete per la città…" : "Claude legge il riassunto e cerca feature e pagine… Può richiedere qualche minuto.")}
            </span>
            <button className="btn piccolo" type="button" onClick={chiudi}>Annulla</button>
          </div>
        )}

        {errore && (
          <div className="errore-box" role="alert">
            {errore.testo}
            {errore.cartelle && errore.cartelle.length > 0 && (
              <ul>{errore.cartelle.map((c) => <li key={c}><code>{c}</code></li>)}</ul>
            )}
          </div>
        )}

        <p className="nota">Graphify gira sul tuo computer. A Claude, tramite il server dell&apos;app, arriva solo il riassunto mostrato al passo 3, mai il codice intero.</p>
      </div>
    </Modale>
  );
}
