// Livello di un palazzo e della città (D3, D4, C3.3). Puro e isomorfo.
import type { Livello, SegnaliEdificio, StatoDeploy } from "./types";

function clamp(n: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, n));
}

function motivoDa(s: SegnaliEdificio, deploy: StatoDeploy): string {
  const parti: string[] = [];
  parti.push(`${s.file} file`);
  if (s.todo > 0) parti.push(`${s.todo} TODO`);
  if (s.incompletiN > 0) parti.push(`${s.incompletiN} incompleti`);
  parti.push(`test su ${s.coperti}/${s.file}`);
  parti.push(`deploy ${deploy === "si" ? "si" : "non rilevato"}`);
  return parti.join(" · ");
}

export function livelloDaSegnali(s: SegnaliEdificio, deploy: StatoDeploy): { livello: Livello; motivo: string } {
  const F = s.file;
  const I = s.incompletiN;
  let livello: Livello;
  if (F === 0) livello = 0;
  else if (I >= F) livello = 1;
  else if (I / F >= 0.25 || (s.todo >= 3 && s.todo >= F)) livello = 2;
  else if (I > 0 || s.todo >= 3 || s.coperti < Math.max(1, Math.ceil(F * 0.25))) livello = 3;
  else if (deploy !== "si") livello = 4;
  else livello = 5;
  return { livello, motivo: motivoDa(s, deploy) };
}

export function livelloDaContesto(m: { aperte: number; fatte: number } | undefined, deploy: StatoDeploy): Livello | null {
  if (!m || m.aperte + m.fatte === 0) return null;
  if (m.aperte === 0) return deploy === "si" ? 5 : 4;
  return clamp(1 + Math.round((3 * m.fatte) / (m.aperte + m.fatte)), 1, 4) as Livello;
}

export function livelloCitta(livelli: { livello: Livello; mvp: boolean }[], deployProgetto: StatoDeploy): Livello {
  const mvp = livelli.filter((l) => l.mvp);
  const scelti = mvp.length > 0 ? mvp : livelli;
  if (scelti.length === 0) return 0;
  const ord = scelti.map((l) => l.livello).sort((a, b) => a - b);
  const l = ord[Math.floor((ord.length - 1) / 2)];
  return (deployProgetto !== "si" ? Math.min(l, 4) : l) as Livello;
}
