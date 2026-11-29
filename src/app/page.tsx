"use client";

import { useEffect, useState } from "react";
import { normalizzaMondo } from "@/lib/mondo";
import { Mondo, Proposta } from "@/lib/types";
import { MondoView } from "@/components/MondoView";
import { CittaView } from "@/components/CittaView";
import { PropostaView } from "@/components/PropostaView";
import { NuovaCitta } from "@/components/CollegaProgetto";
import { leggiStato, STATO_SPENTO, StatoApp } from "@/components/progetto-client";

const CHIAVE = "aideacity:mondo";

type Schermata =
  | { tipo: "mondo" }
  | { tipo: "citta"; id: string }
  | { tipo: "proposta"; proposta: Proposta; destinazione?: string };

type Modale = null | { modo: "nuova" } | { modo: "collega"; cittaId: string } | { modo: "rianalizza"; cittaIds: string[] };

// D12: per i nuovi utenti il mondo parte vuoto; le città salvate restano
const mondoIniziale = (): Mondo => ({ versione: 2, citta: [] });

export default function Home() {
  const [mondo, setMondo] = useState<Mondo | null>(null);
  const [schermata, setSchermata] = useState<Schermata>({ tipo: "mondo" });
  const [stato, setStato] = useState<StatoApp | null>(null); // null = /api/stato non ancora letto
  const [modale, setModale] = useState<Modale>(null);
  const [totaleCoda, setTotaleCoda] = useState(0);
  const [ultima, setUltima] = useState<string | undefined>(undefined); // città da cui si torna al mondo

  useEffect(() => {
    let m: Mondo | null = null;
    try {
      const s = localStorage.getItem(CHIAVE);
      if (s) m = normalizzaMondo(JSON.parse(s));
    } catch {}
    setMondo(m ?? mondoIniziale());
    leggiStato().then(setStato);
  }, []);

  const salva = (m: Mondo) => {
    setMondo(m);
    try { localStorage.setItem(CHIAVE, JSON.stringify(m)); } catch {}
  };

  if (!mondo) return null;
  const s = stato ?? STATO_SPENTO;

  // "Rianalizza tutte": si passa alla città successiva della coda (una alla volta, ognuna con il suo PropostaView)
  const prossimaDellaCoda = () => {
    if (modale?.modo !== "rianalizza") return;
    const resto = modale.cittaIds.slice(1);
    setModale(resto.length ? { modo: "rianalizza", cittaIds: resto } : null);
  };

  let vista: React.ReactNode;
  if (schermata.tipo === "citta" && mondo.citta.some((c) => c.id === schermata.id)) {
    const id = schermata.id;
    vista = (
      <CittaView key={id} mondo={mondo} cittaId={id} onMondo={salva} stato={s}
        onIndietro={() => { setUltima(id); setSchermata({ tipo: "mondo" }); }}
        onProposta={(p) => setSchermata({ tipo: "proposta", proposta: p })}
        onCollega={() => setModale({ modo: "collega", cittaId: id })} />
    );
  } else if (schermata.tipo === "proposta") {
    const rianalisi = schermata.proposta.rianalisi;
    const inCoda = modale?.modo === "rianalizza";
    const torna = (): Schermata =>
      inCoda ? { tipo: "mondo" } :
      rianalisi && mondo.citta.some((c) => c.id === rianalisi.cittaId) ? { tipo: "citta", id: rianalisi.cittaId } : { tipo: "mondo" };
    vista = (
      <PropostaView
        proposta={schermata.proposta}
        mondo={mondo}
        destinazione={schermata.destinazione}
        onAnnulla={() => { setSchermata(torna()); prossimaDellaCoda(); }}
        onFatto={(m) => {
          salva(m);
          if (inCoda) { setSchermata({ tipo: "mondo" }); prossimaDellaCoda(); return; }
          if (rianalisi) return setSchermata(torna());
          if (schermata.destinazione && m.citta.some((c) => c.id === schermata.destinazione)) return setSchermata({ tipo: "citta", id: schermata.destinazione });
          const nuove = m.citta.filter((c) => !mondo.citta.some((x) => x.id === c.id));
          setSchermata(nuove.length === 1 ? { tipo: "citta", id: nuove[0].id } : { tipo: "mondo" });
        }}
      />
    );
  } else {
    vista = (
      <MondoView mondo={mondo} onMondo={salva} onApri={(id) => setSchermata({ tipo: "citta", id })} iniziale={ultima}
        onNuovaCitta={() => setModale({ modo: "nuova" })}
        onRianalizzaTutte={(ids) => { if (ids.length) { setTotaleCoda(ids.length); setModale({ modo: "rianalizza", cittaIds: ids }); } }} />
    );
  }

  // la modale si mostra solo fuori da PropostaView
  let finestra: React.ReactNode = null;
  if (modale && schermata.tipo !== "proposta") {
    if (modale.modo === "nuova") {
      finestra = (
        <NuovaCitta stato={stato} modo={{ modo: "nuova" }} onChiudi={() => setModale(null)}
          onProposta={(p) => { setModale(null); setSchermata({ tipo: "proposta", proposta: p }); }} />
      );
    } else if (modale.modo === "collega") {
      const c = mondo.citta.find((x) => x.id === modale.cittaId);
      if (c) {
        finestra = (
          <NuovaCitta stato={stato} modo={{ modo: "collega", citta: c }} onChiudi={() => setModale(null)}
            onProposta={(p) => { setModale(null); setSchermata({ tipo: "proposta", proposta: p, destinazione: c.id }); }} />
        );
      }
    } else {
      const c = mondo.citta.find((x) => x.id === modale.cittaIds[0] && x.origine);
      if (!c) {
        // città sparita nel frattempo: si salta
        queueMicrotask(prossimaDellaCoda);
      } else {
        finestra = (
          <NuovaCitta key={c.id} stato={stato}
            modo={{ modo: "rianalizza", citta: c, indice: totaleCoda - modale.cittaIds.length, totale: totaleCoda }}
            onChiudi={prossimaDellaCoda}
            onAnnullaTutto={() => setModale(null)}
            onProposta={(p) => setSchermata({ tipo: "proposta", proposta: p })} />
        );
      }
    }
  }

  return <>{vista}{finestra}</>;
}
