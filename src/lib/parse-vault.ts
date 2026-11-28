// Funzioni condivise sugli edifici: slug degli id, livello delle attività e lacune calcolate in locale.
import { Lacuna, Progetto } from "./types";

export const slug = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "x";

export function livelloAttivita(fatte: number): Progetto["livello"] {
  if (fatte === 0) return 0;
  if (fatte <= 2) return 1;
  if (fatte <= 5) return 2;
  if (fatte <= 10) return 3;
  if (fatte <= 20) return 4;
  return 5;
}

export function lacuneLocali(p: Progetto): Lacuna[] {
  const l: Lacuna[] = [];
  const fatte = p.tappe.filter((t) => t.s === "fatto").length;
  if (p.tipo === "attivita") {
    if (fatte === 0) l.push({ tipo: "passo-mancante", testo: "Non risulta ancora fatta: segna la prima volta che la fai." });
    p.tappe.filter((t) => t.s === "chiarire").forEach((t) => l.push({ tipo: "da-chiarire", testo: t.t }));
    return l;
  }
  if (p.tappe.length === 0) l.push({ tipo: "passo-mancante", testo: "Non ci sono tappe: scrivi almeno il primo passo concreto." });
  p.tappe.filter((t) => t.s === "chiarire").forEach((t) => l.push({ tipo: "da-chiarire", testo: t.t }));
  if (p.tappe.length > 0 && fatte === p.tappe.length && p.livello < 5)
    l.push({ tipo: "passo-mancante", testo: "Tutte le tappe sono fatte ma il progetto non è lanciato: qual è il prossimo passo?" });
  if (p.collegamenti.length === 0) l.push({ tipo: "collegamento", testo: "Nessun collegamento ad altre idee: è isolato nella città." });
  return l;
}
