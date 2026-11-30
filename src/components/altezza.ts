// Altezza dal grafo (contratto P1 §6, D7/R8): pila di piani fatti (accesi) e in corso (spenti),
// impalcature da fare (rosse se "da chiarire"), e altezza semplificata per la vista mondo.
import * as THREE from "three";
import type { Livello, PianoPalazzo, Progetto, Stile } from "@/lib/types";
import { ALTEZZA_MONUMENTO, FH } from "./city-layout";
import type { Kit } from "./landscape";

/** Quota del primo piano, sopra le fondamenta. */
export const BASE_PIANI = 0.68;
export const COLORE_IMPALCATURA = "#c9a46a", COLORE_IMPALCATURA_ROSSA = "#d0453a";

export interface FormaPila { tondo?: boolean; stile: Stile; geoBox?: THREE.BufferGeometry }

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
  /** piani tondi (capanne, igloo), stile delle impalcature e box unitario condiviso della scena */
  forma: FormaPila,
): number {
  const { box } = kit;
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
  // impalcature (contratto §10, R14): zona di cantiere [fatti, cima); max 3 oggetti di disegno
  const cima = Math.max(previsti, fatti + imp);
  if (cima > fatti) cantiere(kit, corpo, w, fatti, cima, rossa, mobile, forma);
  return y0 + FH * cima;
}

type ColoriImp = { tubo: string; tavola: string; rete: string };
const COLORI_IMP_STILE: Partial<Record<Stile, ColoriImp>> = {
  savana: { tubo: "#9b7653", tavola: "#7a5634", rete: "#c9a46a" },
  polo: { tubo: "#cfeefa", tavola: "#9fd6ee", rete: "#e8f6ff" },
  cinese: { tubo: "#b8b04a", tavola: "#8a7a3a", rete: "#6f8f3a" },
};
const COLORI_IMP_BASE: ColoriImp = { tubo: COLORE_IMPALCATURA, tavola: "#9b7653", rete: "#4f8f5f" };

/** Colori dell'impalcatura per stile (C14.3); "da chiarire" vince su tubo e rete. */
export function coloriImpalcatura(stile: Stile, rossa: boolean): ColoriImp {
  const c = COLORI_IMP_STILE[stile] ?? COLORI_IMP_BASE;
  return rossa ? { tubo: COLORE_IMPALCATURA_ROSSA, tavola: c.tavola, rete: COLORE_IMPALCATURA_ROSSA } : c;
}

/** Tubi/tavole istanziati, rete trasparente, solaio giallo sull'ultimo piano fatto. */
function cantiere(
  kit: Kit, corpo: THREE.Object3D, w: number, fatti: number, cima: number,
  rossa: boolean, mobile: boolean, forma: FormaPila,
): void {
  const col = coloriImpalcatura(forma.stile, rossa);
  const y0 = BASE_PIANI, da = y0 + FH * fatti, h = FH * (cima - fatti);
  const half = w / 2 + 0.35, L = 2 * half;
  type Voce = [number, number, number, number, number, number, number, number, string]; // pos, scala, rotY, rotZ, colore
  const v: Voce[] = [];
  // 1. montanti: 4 angoli più un centrale per lato se w > 4
  const pos = w > 4 ? [-half, 0, half] : [-half, half];
  for (const x of pos) for (const z of pos) {
    if (Math.abs(x) !== half && Math.abs(z) !== half) continue;
    v.push([x, da + h / 2, z, 0.12, h, 0.12, 0, 0, col.tubo]);
  }
  const lati = [[0, half, 0], [0, -half, 0], [half, 0, Math.PI / 2], [-half, 0, Math.PI / 2]] as const;
  const diag = Math.atan2(FH, L), lungD = Math.hypot(FH, L);
  for (let k = 0; k < cima - fatti; k++) {
    const yy = da + FH * (k + 1);
    for (const [x, z, ry] of lati) v.push([x, yy - 0.04, z, L, 0.08, 0.08, ry, 0, col.tubo]); // traversi
    const alterno = k % 2 === 0;
    if (!mobile || alterno) for (const [x, z, ry] of lati.slice(0, 2)) // tavole su 2 lati opposti
      v.push([x, yy - 0.06, z + Math.sign(z) * 0.25, L, 0.06, 0.5, ry, 0, col.tavola]);
    if (alterno) for (const [x, z, ry] of lati) // diagonali a piani alterni, anche su mobile (§10)
      v.push([x, yy - FH / 2, z, lungD, 0.07, 0.07, ry, diag, col.tubo]);
  }
  const geo = forma.geoBox ?? new THREE.BoxGeometry(1, 1, 1);
  const im = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: "#ffffff" }), v.length);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
  v.forEach(([x, y, z, sx, sy, sz, ry, rz, c], i) => {
    im.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(0, ry, rz, "YXZ")), S.set(sx, sy, sz)));
    im.setColorAt(i, C.set(c));
  });
  im.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.castShadow = true; im.computeBoundingSphere();
  corpo.add(im);
  // 2. rete: 4 quad verticali su tutta la zona
  const r = half + 0.02, a = da, b = da + h;
  const angoli: [number, number][] = [[-r, r], [r, r], [r, -r], [-r, -r]];
  const p: number[] = [];
  for (let i = 0; i < 4; i++) {
    const [x1, z1] = angoli[i], [x2, z2] = angoli[(i + 1) % 4];
    p.push(x1, a, z1, x2, a, z2, x2, b, z2, x1, a, z1, x2, b, z2, x1, b, z1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  corpo.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({
    color: col.rete, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false,
  })));
  // 3. solaio di cantiere giallo sull'ultimo piano fatto (sulle fondamenta se fatti = 0)
  const solaio = kit.box(w + 0.6, 0.14, w + 0.6, kit.mat("#f2b632"));
  solaio.position.y = y0 + FH * fatti + (fatti === 0 ? 0.07 : 0);
  corpo.add(solaio);
}
