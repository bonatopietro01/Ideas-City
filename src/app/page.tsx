"use client";

import { useEffect, useState } from "react";
import { daLegacy } from "@/lib/import-legacy";
import { normalizzaMondo } from "@/lib/mondo";
import { Mondo, Proposta } from "@/lib/types";
import { MondoView } from "@/components/MondoView";
import { CittaView } from "@/components/CittaView";
import { PropostaView } from "@/components/PropostaView";
import { CollegaProgetto } from "@/components/CollegaProgetto";
import { leggiStato, STATO_SPENTO, StatoApp } from "@/components/progetto-client";
import miaCitta from "@/data/mia-citta.json";

const CHIAVE = "aideacity:mondo";

type Schermata = { tipo: "mondo" } | { tipo: "citta"; id: string } | { tipo: "proposta"; proposta: Proposta };

function mondoIniziale(): Mondo {
  // id stabile: il paesaggio (seme da citta.id) resta uguale a ogni reload anche prima del primo salvataggio
  return { versione: 2, citta: [{ ...daLegacy(miaCitta as Parameters<typeof daLegacy>[0], "Città delle Idee", "lavoro", "tech"), id: "citta-delle-idee" }] };
}

export default function Home() {
  const [mondo, setMondo] = useState<Mondo | null>(null);
  const [schermata, setSchermata] = useState<Schermata>({ tipo: "mondo" });
  const [stato, setStato] = useState<StatoApp | null>(null); // null = /api/stato non ancora letto
  const [collega, setCollega] = useState(false);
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

  if (schermata.tipo === "citta" && mondo.citta.some((c) => c.id === schermata.id)) {
    const id = schermata.id;
    return (
      <CittaView key={id} mondo={mondo} cittaId={id} onMondo={salva} stato={s}
        onIndietro={() => { setUltima(id); setSchermata({ tipo: "mondo" }); }}
        onProposta={(p) => setSchermata({ tipo: "proposta", proposta: p })} />
    );
  }
  if (schermata.tipo === "proposta") {
    const rianalisi = schermata.proposta.rianalisi;
    // con una rianalisi si torna sempre alla città; altrimenti una sola città nuova si apre, se no il mondo (C10.5)
    const torna = (): Schermata => (rianalisi && mondo.citta.some((c) => c.id === rianalisi.cittaId) ? { tipo: "citta", id: rianalisi.cittaId } : { tipo: "mondo" });
    return (
      <PropostaView
        proposta={schermata.proposta}
        mondo={mondo}
        onAnnulla={() => setSchermata(torna())}
        onFatto={(m) => {
          salva(m);
          if (rianalisi) return setSchermata(torna());
          const nuove = m.citta.filter((c) => !mondo.citta.some((x) => x.id === c.id));
          setSchermata(nuove.length === 1 ? { tipo: "citta", id: nuove[0].id } : { tipo: "mondo" });
        }}
      />
    );
  }
  return (
    <>
      <MondoView mondo={mondo} onMondo={salva} onApri={(id) => setSchermata({ tipo: "citta", id })} onCollega={() => setCollega(true)} ai={s.ai} iniziale={ultima} />
      {collega && (
        <CollegaProgetto
          stato={stato}
          modo={{ tipo: "collega" }}
          onChiudi={() => setCollega(false)}
          onProposta={(p) => { setCollega(false); setSchermata({ tipo: "proposta", proposta: p }); }}
        />
      )}
    </>
  );
}
