"use client";
// Passo 4 "Agente" (contratto contesto-gantt §9.4, R18, C18.4): ZIP con AGENTS.md, .claude/ e piano-gantt.json.
// L'app non scrive nella cartella dell'utente: lo ZIP si scarica e si estrae a mano.
import { useMemo, useState } from "react";
import { fileAgente, nomeAgente } from "@/lib/agente";
import { baseAgente } from "@/lib/lavoro";
import { istruzioniProssima } from "@/lib/istruzioni";
import { oggi as oggiIso } from "@/lib/mondo";
import { Citta, Gantt, PianoCitta } from "@/lib/types";
import { copiaNegliAppunti, scaricaFile } from "./progetto-client";
import { EsitoCopia, Modale } from "./ui";
import { creaZip } from "./zip-store";

export function PannelloAgente({ citta, piano, onGantt, onApriGantt, onChiudi }: {
  citta: Citta;
  piano: PianoCitta;
  onGantt: (g: Gantt) => void;
  onApriGantt: () => void;
  onChiudi: () => void;
}) {
  const [msg, setMsg] = useState<{ ok: boolean; testo: string } | null>(null);
  const [copia, setCopia] = useState<{ ok: boolean; testo: string; contenuto: string } | null>(null);
  const g = citta.gantt;
  const oggi = oggiIso();
  const file = useMemo(() => (g ? fileAgente(citta, piano, g, oggi) : []), [citta, piano, g, oggi]);
  const presenti = citta.lavoro?.presenti ?? { agents: false, claude: false };
  const conAideacity = file.some((f) => f.percorso === "AGENTS.aideacity.md");
  const proposte = g?.voci.filter((v) => v.proposta).length ?? 0;
  const pianoImpronta = citta.lavoro?.piano.impronta ?? null;
  const nonLetti = !!g && pianoImpronta !== null && pianoImpronta !== (g.impronta ?? null);
  const blocco = !g ? "Prima genera il Gantt (passo 3)."
    : proposte ? `Accetta o scarta ${proposte === 1 ? "la voce proposta" : `le ${proposte} voci proposte`} nel Gantt.`
    : nonLetti ? "Aggiorna dalla cartella prima di scaricare, o perdi gli stati scritti dall'agente."
    : null;
  const prog = citta.lavoro?.progresso.dati;
  const progValido = !!citta.lavoro?.progresso.impronta && !!prog?.valido;

  function scarica() {
    if (!g || blocco) return;
    try {
      const zip = creaZip(file, new Date(`${oggi}T12:00:00`));
      scaricaFile(`agente-${nomeAgente(citta).replace(/^aideacity-/, "")}.zip`, zip, "application/zip");
      onGantt({ ...g, scaricato: new Date().toISOString(), base: baseAgente(g) });
      setCopia(null); setMsg({ ok: true, testo: "Agente scaricato." });
    } catch (e) {
      setMsg({ ok: false, testo: (e as Error).message || "Non riesco a creare lo ZIP." });
    }
  }
  async function copiaProssima() {
    if (!g) return;
    const r = istruzioniProssima(citta, piano, g);
    setCopia(null);
    if (!r.voce) { setMsg({ ok: false, testo: r.testo }); return; }
    setMsg(null);
    const ok = await copiaNegliAppunti(r.testo);
    setCopia({ ok, testo: ok ? "Istruzioni copiate" : "Non riesco a copiare: il testo qui sotto è selezionato, copialo a mano (Ctrl+C).", contenuto: r.testo });
  }

  return (
    <Modale titolo="Agente del progetto" onChiudi={onChiudi} largo>
      <div className="modulo agente">
        <ol className="tre-righe">
          <li>Estrai lo ZIP nella cartella del progetto <b>{citta.nome}</b>: aggiunge {conAideacity ? "AGENTS.aideacity.md" : "AGENTS.md"}, .claude/ e piano-gantt.json.</li>
          <li>Apri il tuo harness (per esempio Claude Code) in quella cartella.</li>
          <li>Incolla le istruzioni della prossima voce: l&apos;agente fa una voce, la verifica, aggiorna lo stato e si ferma. Poi torna qui e usa «Aggiorna dalla cartella».</li>
        </ol>
        <div className="azioni-riga">
          <button className="btn primario" type="button" onClick={scarica} disabled={!!blocco}>Scarica agente</button>
          <button className="btn" type="button" onClick={copiaProssima} disabled={!g}>Copia istruzioni per la prossima voce</button>
          {blocco && !g && <button className="btn piccolo" type="button" onClick={onApriGantt}>Apri il Gantt</button>}
        </div>
        {blocco && <p className="avviso" role="status">{blocco}</p>}
        <EsitoCopia esito={copia} />
        {msg && <p className={msg.ok ? "ok-box" : "errore-box"} role={msg.ok ? "status" : "alert"}>{msg.testo}</p>}

        {(presenti.agents || presenti.claude) && (
          <div className="sez">
            <h3>File già presenti nel progetto</h3>
            <ul className="avvisi">
              {presenti.agents && <li className="avviso">AGENTS.md esiste già: lo ZIP non lo sovrascrive e porta AGENTS.aideacity.md. Aggiungi in AGENTS.md: <code>Leggi anche AGENTS.aideacity.md</code></li>}
              {presenti.claude && <li className="avviso">CLAUDE.md esiste già: lo ZIP non lo contiene. Aggiungi a mano la riga <code>{conAideacity ? "@AGENTS.aideacity.md" : "@AGENTS.md"}</code></li>}
            </ul>
          </div>
        )}

        {file.length > 0 && (
          <details className="sez">
            <summary>File nello ZIP · {file.length}</summary>
            <ul className="reg">{file.map((f) => <li key={f.percorso}><code>{f.percorso}</code></li>)}</ul>
          </details>
        )}

        <div className="sez">
          <h3>PROGRESSO.md</h3>
          {progValido && prog ? (
            <dl className="progresso">
              <dt>Voce in corso</dt><dd>{prog.voce ?? "nessuna"}</dd>
              <dt>Prossimo passo</dt><dd>{prog.prossimo || "—"}</dd>
              <dt>Ultimo checkpoint</dt><dd>{prog.checkpoint.data ? `${prog.checkpoint.data} — ` : ""}{prog.checkpoint.testo || "—"}</dd>
              {prog.bloccanti.length > 0 && <><dt>Bloccanti</dt><dd>{prog.bloccanti.join(" · ")}</dd></>}
            </dl>
          ) : (
            <p className="nota">{citta.lavoro?.progresso.impronta ? "PROGRESSO.md non è valido: l'agente lo riscrive alla prossima sessione." : "Non c'è ancora: lo ZIP ne porta uno iniziale."}</p>
          )}
        </div>
      </div>
    </Modale>
  );
}
