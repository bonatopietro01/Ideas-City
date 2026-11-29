"use client";
// Riepilogo locale (contratto P1 §8.1): per ogni città tipo, palazzi visibili, milestone, monumenti e idee.
// Nessuna chiamata al server.
import { deduciTipo } from "@/lib/mondo";
import { cittaInPausa } from "@/lib/funzioni";
import { Citta, TipoCitta } from "@/lib/types";
import { NOMI_TIPO } from "./progetto-client";
import { Modale } from "./ui";

interface Riga { citta: Citta; tipo: TipoCitta; palazzi: number; fatte: number; totali: number; monumenti: number; idee: number }

function riga(c: Citta): Riga {
  const visibili = c.progetti.filter((p) => !p.nascosto);
  const ms = c.contesto?.dati?.milestone ?? [];
  return {
    citta: c,
    tipo: c.tipo ?? deduciTipo(c),
    palazzi: visibili.length,
    fatte: ms.filter((m) => m.fatta).length,
    totali: ms.length,
    monumenti: visibili.filter((p) => p.monumento).length,
    idee: (c.idee?.length ?? 0) + visibili.reduce((n, p) => n + p.idee.length, 0),
  };
}

export function Riepilogo({ citta, onChiudi }: { citta: Citta[]; onChiudi: () => void }) {
  const righe = citta.map(riga);
  const tipi = (Object.keys(NOMI_TIPO) as TipoCitta[]).filter((t) => righe.some((r) => r.tipo === t));
  return (
    <Modale titolo="Riepilogo" onChiudi={onChiudi} largo>
      <div className="riepilogo">
        {!righe.length && <p className="nota">Non hai ancora nessuna città.</p>}
        {tipi.map((t) => {
          const qui = righe.filter((r) => r.tipo === t);
          const somma = (k: keyof Omit<Riga, "citta" | "tipo">) => qui.reduce((n, r) => n + r[k], 0);
          return (
            <section key={t} className="riep-ambito">
              <h3>{NOMI_TIPO[t]} · {qui.length} città · {somma("palazzi")} palazzi · {somma("fatte")} di {somma("totali")} milestone · {somma("monumenti")} monumenti · {somma("idee")} idee</h3>
              {qui.map((r) => (
                <div key={r.citta.id} className="riep-edificio">
                  <h4>{r.citta.nome}{cittaInPausa(r.citta) && <small> · in pausa</small>}</h4>
                  <p className="nota">
                    {r.palazzi} palazzi · {r.totali ? `${r.fatte} di ${r.totali} milestone fatte` : "nessuna milestone"}
                    {r.monumenti ? ` · ${r.monumenti} monumenti` : ""} · {r.idee} idee
                  </p>
                </div>
              ))}
            </section>
          );
        })}
      </div>
    </Modale>
  );
}
