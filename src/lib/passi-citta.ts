// Percorso a quattro passi della città (contratto contesto-gantt §6, C15.1). Modulo puro e deterministico.
import type { Citta, PianoCitta } from "./types";

export type IdPasso = "grafo" | "contesto" | "gantt" | "agente";
export interface PassoPercorso { id: IdPasso; numero: 1 | 2 | 3 | 4; stato: "fatto" | "attivo" | "da-fare"; motivo: string }

function contesto(c: Citta): { fatto: boolean; motivo: string } {
  const d = c.contesto?.dati;
  if (!c.contesto || !d || c.contesto.impronta === null) return { fatto: false, motivo: "Manca CONTESTO.md" };
  if (d.errori.some((e) => e.codice === "file-troppo-lungo")) return { fatto: false, motivo: "Contesto oltre 400 righe" };
  const n = d.errori.filter((e) => e.gravita === "errore").length;
  if (!d.valido || n) return { fatto: false, motivo: `${n || 1} ${n === 1 || !n ? "errore" : "errori"} nel contesto` };
  return { fatto: true, motivo: "Contesto valido" };
}

export function passiCitta(c: Citta, piano: PianoCitta): PassoPercorso[] {
  const grafo = !!c.origine?.grafo && piano.ordine.length > 0;
  const ctx = contesto(c);
  const g = c.gantt;
  const gantt = !!g && g.voci.length > 0 && !g.voci.some((v) => v.proposta);
  const agente = !!g?.scaricato && g.scaricato >= g.aggiornato;
  const base: { id: IdPasso; numero: 1 | 2 | 3 | 4; fatto: boolean; motivo: string }[] = [
    { id: "grafo", numero: 1, fatto: grafo, motivo: grafo ? "Grafo costruito" : "Aggiorna dalla cartella per costruire il grafo" },
    { id: "contesto", numero: 2, fatto: ctx.fatto, motivo: ctx.motivo },
    {
      id: "gantt", numero: 3, fatto: gantt,
      motivo: gantt ? "Gantt pronto" : !g || !g.voci.length ? "Genera il Gantt dal piano" : "Accetta o scarta le voci proposte",
    },
    { id: "agente", numero: 4, fatto: agente, motivo: agente ? "Agente aggiornato" : "Scarica l'agente aggiornato" },
  ];
  const primo = base.find((p) => !p.fatto)?.id;
  return base.map((p) => ({ id: p.id, numero: p.numero, stato: p.fatto ? "fatto" : p.id === primo ? "attivo" : "da-fare", motivo: p.motivo }));
}
