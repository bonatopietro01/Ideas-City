// Punteggio della città (contratto P1 §7.4, D9).
// Premia le milestone fatte (solo con un contesto valido), i livelli e i collegamenti distinti.
// Le tappe non entrano nel punteggio; gli edifici nascosti non contano.
import { Citta } from "./types";

export const PESO_MILESTONE = 30, PESO_LIVELLO = 10, PESO_COLLEGAMENTO = 3;

export interface Punteggio {
  totale: number;
  milestoneFatte: number;
  milestoneTotali: number;
  contestoValido: boolean;
  livelli: number;
  collegamenti: number;
  monumenti: number;
  lacuneAperte: number;
}

export function punteggio(c: Citta): Punteggio {
  const visibili = c.progetti.filter((p) => !p.nascosto);
  const ids = new Set(visibili.map((p) => p.id));
  let livelli = 0, monumenti = 0, lacuneAperte = 0;
  const coppie = new Set<string>();
  for (const p of visibili) {
    livelli += p.livello;
    if (p.monumento) monumenti++;
    lacuneAperte += p.lacune.length;
    for (const v of p.collegamenti) {
      if (v === p.id || !ids.has(v)) continue;
      coppie.add(p.id < v ? `${p.id}|${v}` : `${v}|${p.id}`);
    }
  }
  const dati = c.contesto?.dati ?? null;
  const contestoValido = !!dati?.valido;
  const milestoneTotali = dati?.milestone.length ?? 0;
  const milestoneFatte = dati?.milestone.filter((m) => m.fatta).length ?? 0;
  const collegamenti = coppie.size;
  const totale = (contestoValido ? milestoneFatte * PESO_MILESTONE : 0) + livelli * PESO_LIVELLO + collegamenti * PESO_COLLEGAMENTO;
  return { totale, milestoneFatte, milestoneTotali, contestoValido, livelli, collegamenti, monumenti, lacuneAperte };
}
