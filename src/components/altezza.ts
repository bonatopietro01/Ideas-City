// Altezza dal grafo (contratto P1 §6, D7/R8): pila di piani fatti (accesi) e in corso (spenti),
// impalcature da fare (rosse se "da chiarire"), e altezza semplificata per la vista mondo.
import * as THREE from "three";
import type { Livello, PianoPalazzo, Progetto } from "@/lib/types";
import { ALTEZZA_MONUMENTO, FH } from "./city-layout";
import type { Kit } from "./landscape";

/** Quota del primo piano, sopra le fondamenta. */
export const BASE_PIANI = 0.68;
export const COLORE_IMPALCATURA = "#c9a46a", COLORE_IMPALCATURA_ROSSA = "#d0453a";

export interface DatiPila {
  previsti: number; fatti: number; imp: number; rossa: boolean; effettivo: Livello;
}

/**
 * Dati di disegno di un palazzo. Con `pp` (pianoCitta) segue D7; senza (città in pausa, documenti,
 * palazzo assente dal piano) ricade sul comportamento precedente: un piano per livello, tutti accesi.
 */
export function datiPila(p: Progetto, pp: PianoPalazzo | undefined, aperteMilestone = 0): DatiPila {
  if (pp) return {
    previsti: pp.piani.previsti, fatti: pp.piani.fatti,
    imp: pp.impalcature.piani, rossa: pp.impalcature.rossa, effettivo: pp.livello.effettivo,
  };
  const n = p.tipo === "attivita" ? 0 : p.livello;
  return { previsti: n, fatti: n, imp: n === 0 ? 0 : Math.min(3, aperteMilestone), rossa: false, effettivo: p.livello };
}

/** Altezza del corpo semplificato (vista mondo, C8.4). 0 = lotto vuoto (solo cartello). */
export function altezzaSemplice(p: Progetto, pp?: PianoPalazzo): number {
  if (p.tipo === "attivita" || p.monumento) return ALTEZZA_MONUMENTO;
  const n = pp ? pp.piani.previsti : p.livello;
  return n === 0 ? 0 : BASE_PIANI + FH * n;
}

/** Materiale di facciata con la texture ripetuta n volte in verticale (budget mobile, C8.3). */
function ripetuto(m: THREE.MeshLambertMaterial, n: number): THREE.MeshLambertMaterial {
  if (n === 1 || !m.map) return m;
  const c = m.clone();
  const t = m.map.clone();
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.y = n;
  t.needsUpdate = true;
  c.map = t;
  return c;
}

/**
 * Disegna la pila in `corpo` a partire da BASE_PIANI e restituisce la quota della cima
 * (`BASE_PIANI + FH × max(previsti, fatti + imp)`).
 * Al massimo un materiale acceso e uno spento per palazzo (più i cloni ripetuti su mobile).
 */
export function pilaPiani(
  kit: Kit, corpo: THREE.Object3D, w: number, d: DatiPila,
  materiali: { acceso: THREE.MeshLambertMaterial; spento: () => THREE.MeshLambertMaterial; top: THREE.Material },
  mobile: boolean,
  /** stili nuovi (R11/C11.7): piani tondi (capanne, igloo) e colore delle impalcature (legno, ghiaccio) */
  forma: { tondo?: boolean; coloreImpalcatura?: string } = {},
): number {
  const { box, mat } = kit;
  const { previsti, fatti, imp, rossa } = d;
  let spento: THREE.MeshLambertMaterial | null = null;
  const matDi = (acceso: boolean) => acceso ? materiali.acceso : (spento ??= materiali.spento());
  const y0 = BASE_PIANI;
  // tratti di piani consecutivi nello stesso stato
  const tratti: { da: number; n: number; acceso: boolean }[] = [];
  for (let i = 0; i < previsti; i++) {
    const acceso = i < fatti;
    const ult = tratti[tratti.length - 1];
    if (mobile && previsti > 6 && ult && ult.acceso === acceso) ult.n++;
    else tratti.push({ da: i, n: 1, acceso });
  }
  for (const t of tratti) {
    const lato = ripetuto(matDi(t.acceso), t.n);
    const h = FH * t.n;
    const b = forma.tondo
      ? kit.mesh(new THREE.CylinderGeometry(w / 2, w / 2 + 0.04, h, mobile ? 10 : 16), [lato, materiali.top, materiali.top])
      : box(w, h, w, [lato, lato, materiali.top, materiali.top, lato, lato]);
    b.position.y = y0 + FH * t.da + h / 2;
    corpo.add(b);
  }
  // impalcature: avvolgono i piani [fatti, fatti + imp); oltre `previsti` solo i telai
  if (imp > 0) {
    const m = mat(rossa ? COLORE_IMPALCATURA_ROSSA : forma.coloreImpalcatura ?? COLORE_IMPALCATURA);
    const da = y0 + FH * fatti, hImp = FH * imp, sp = 0.06;
    const half = w / 2 + sp;
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const pal = box(0.12, hImp, 0.12, m); pal.position.set(sx * half, da + hImp / 2, sz * half); corpo.add(pal);
    }
    for (let k = 0; k < imp; k++) {
      const yy = da + FH * (k + 0.95);
      for (const [ox, oz, lungoX] of [[0, half, true], [0, -half, true], [half, 0, false], [-half, 0, false]] as const) {
        const tr = box(lungoX ? w + 2 * sp : 0.08, 0.08, lungoX ? 0.08 : w + 2 * sp, m); tr.position.set(ox, yy, oz); corpo.add(tr);
      }
    }
    if (fatti + imp > previsti) {
      // solaio provvisorio sopra l'ultimo piano previsto, dove iniziano i soli telai
      const solaio = box(w, 0.12, w, mat("#d9d2c2", { transparent: true, opacity: 0.85 }));
      solaio.position.y = y0 + FH * previsti + 0.06; corpo.add(solaio);
    }
  }
  return y0 + FH * Math.max(previsti, fatti + imp);
}
