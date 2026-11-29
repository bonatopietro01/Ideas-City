"use client";
// Modifica di un palazzo: solo nome, colore e quartiere. "Nascondi" al posto di eliminare.
import { useState } from "react";
import { Citta, Progetto } from "@/lib/types";

export function ModificaEdificio({ p, citta, onSalva, onAnnulla, onNascondi }: {
  p: Progetto; citta: Citta; onSalva: (p: Progetto) => void; onAnnulla: () => void; onNascondi: () => void;
}) {
  const [x, setX] = useState<Progetto>(p);
  return (
    <form className="modulo" onSubmit={(e) => { e.preventDefault(); if (x.nome.trim()) onSalva({ ...x, nome: x.nome.trim() }); }}>
      <label>Nome<input required value={x.nome} onChange={(e) => setX({ ...x, nome: e.target.value })} /></label>
      <label>Quartiere
        <select value={x.quartiere} onChange={(e) => setX({ ...x, quartiere: e.target.value })}>
          {citta.quartieri.map((q) => <option key={q.id} value={q.id}>{q.nome}</option>)}
        </select>
      </label>
      <label>Colore<input type="color" value={x.colore} onChange={(e) => setX({ ...x, colore: e.target.value })} /></label>
      <div className="azioni-riga">
        <button className="btn" type="button" onClick={onNascondi} title="Il palazzo sparisce dalla città; puoi farlo ricomparire da “Mostra nascosti”.">Nascondi palazzo</button>
        <span style={{ flex: 1 }} />
        <button className="btn" type="button" onClick={onAnnulla}>Annulla</button>
        <button className="btn primario" type="submit">Salva</button>
      </div>
    </form>
  );
}
