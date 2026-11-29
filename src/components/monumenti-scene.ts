// Monumenti delle città-attività (contratto §6.2): sole primitive Box, Cylinder, Sphere, Torus e Plane,
// ingombro massimo 6×6 a scala 1, centrati nell'origine e appoggiati a y = 0, al massimo 12 mesh.
// I materiali vengono dalla cache del Kit (li libera kit.dispose); le geometrie sono proprie del monumento.
import * as THREE from "three";
import type { ModelloMonumento } from "@/lib/monumenti";
import type { MonumentoProgetto } from "@/lib/types";
import { COLORI_PAESAGGIO, type Kit } from "./landscape";

export type CostruttoreMonumento = (kit: Kit, opz: { colore: string; mobile: boolean }) => THREE.Group;
export interface MonumentoScena { gruppo: THREE.Group; altezza: number; dispose(): void }

const MAX_MESH = 12;
/** Scala massima in pianta: 6 × 1.25 = 7.5, dentro il lotto da 7.6 della cella LATO_LOTTO_MONUMENTO. */
export const SCALA_PIANTA_MAX = 1.25;
const C = COLORI_PAESAGGIO;
const BIANCO = "#f7f4ec", GRIGIO = "#b9b3a6", SCURO = "#2c3a55", ERBA = "#5d9c4f", TERRA = "#c46a3a";

/** Costruttore di parti: la prima mesh aggiunta è la principale (unica con ombra, solo desktop). */
function parti(kit: Kit, mobile: boolean) {
  const g = new THREE.Group();
  const seg = mobile ? 8 : 16;
  const add = (geo: THREE.BufferGeometry, col: string, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, kit.mat(col));
    // oltre il budget la mesh resta fuori dalla scena (orfana) e la geometria si libera subito
    if (g.children.length >= MAX_MESH) { geo.dispose(); return m; }
    m.castShadow = !mobile && g.children.length === 0;
    m.receiveShadow = true;
    m.position.set(x, y, z);
    g.add(m);
    return m;
  };
  return {
    g, seg,
    /** box appoggiato: y è la quota della base */
    box: (w: number, h: number, d: number, col: string, x = 0, y = 0, z = 0) => add(new THREE.BoxGeometry(w, h, d), col, x, y + h / 2, z),
    cyl: (rt: number, rb: number, h: number, col: string, x = 0, y = 0, z = 0) => add(new THREE.CylinderGeometry(rt, rb, h, seg), col, x, y + h / 2, z),
    sph: (r: number, col: string, x = 0, y = 0, z = 0) => add(new THREE.SphereGeometry(r, seg, Math.max(6, seg / 2)), col, x, y, z),
    tor: (r: number, t: number, col: string, x = 0, y = 0, z = 0) => add(new THREE.TorusGeometry(r, t, Math.max(6, seg / 2), seg * 2), col, x, y, z),
    /** piano orizzontale alla quota y */
    pia: (w: number, d: number, col: string, x = 0, y = 0.02, z = 0) => {
      const m = add(new THREE.PlaneGeometry(w, d), col, x, y, z);
      m.rotation.x = -Math.PI / 2;
      return m;
    },
  };
}

/** Campo sportivo: base, superficie, linee e un elemento centrale. */
function campo(kit: Kit, mobile: boolean, superficie: string, linee: string) {
  const P = parti(kit, mobile);
  P.box(5.6, 0.2, 4, GRIGIO);
  P.pia(5.2, 3.6, superficie, 0, 0.21);
  P.pia(5.2, 0.08, linee, 0, 0.22, 1.76);
  P.pia(5.2, 0.08, linee, 0, 0.22, -1.76);
  P.pia(0.08, 3.6, linee, 0, 0.22);
  return P;
}

const obelisco: CostruttoreMonumento = (kit, { colore, mobile }) => {
  const P = parti(kit, mobile);
  P.box(0.9, 3.2, 0.9, BIANCO, 0, 0.6);
  P.box(2.4, 0.3, 2.4, GRIGIO);
  P.box(1.6, 0.3, 1.6, GRIGIO, 0, 0.3);
  P.cyl(0.01, 0.55, 0.8, colore, 0, 3.8);
  return P.g;
};

export const MODELLI_MONUMENTO: Record<ModelloMonumento, CostruttoreMonumento> = {
  stadio: (kit, { colore, mobile }) => {
    const P = parti(kit, mobile);
    P.cyl(2.9, 2.9, 1.4, BIANCO);                 // gradinate
    P.cyl(2.3, 2.3, 0.05, ERBA, 0, 1.4);           // prato
    P.tor(2.6, 0.18, colore, 0, 1.5).rotation.x = Math.PI / 2;
    P.pia(0.08, 3, BIANCO, 0, 1.47);
    P.tor(0.5, 0.04, BIANCO, 0, 1.47).rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) P.box(0.12, 1.2, 0.12, GRIGIO, s * 2.6, 1.4);
    return P.g;
  },
  "campo-tennis": (kit, { colore, mobile }) => {
    const P = campo(kit, mobile, TERRA, BIANCO);
    P.box(0.05, 0.5, 3.8, BIANCO, 0, 0.22);        // rete
    for (const s of [-1, 1]) P.cyl(0.06, 0.06, 0.6, SCURO, 0, 0.22, s * 1.95);
    P.sph(0.14, "#d9e84a", 1.2, 0.5, 0.6);
    P.box(0.3, 0.3, 0.3, colore, -2.4, 0.2, 1.8);
    return P.g;
  },
  "campo-basket": (kit, { colore, mobile }) => {
    const P = campo(kit, mobile, "#c98a4b", BIANCO);
    for (const s of [-1, 1]) {
      P.cyl(0.07, 0.07, 2.6, GRIGIO, s * 2.5, 0.2);
      P.box(0.05, 0.7, 1, BIANCO, s * 2.4, 2.4);
      P.tor(0.22, 0.03, colore, s * 2.15, 2.5).rotation.x = Math.PI / 2;
    }
    return P.g;
  },
  "campo-volley": (kit, { colore, mobile }) => {
    const P = campo(kit, mobile, C.sabbia, colore);
    for (const s of [-1, 1]) P.cyl(0.06, 0.06, 2.4, SCURO, 0, 0.2, s * 1.95);
    P.box(0.04, 0.6, 3.9, BIANCO, 0, 1.9);
    P.sph(0.2, BIANCO, 1.1, 1.3, 0.4);
    return P.g;
  },
  piscina: (kit, { colore, mobile }) => {
    const P = parti(kit, mobile);
    P.box(5.6, 0.5, 3.8, BIANCO);
    P.pia(5, 3.2, C.acqua, 0, 0.51);
    for (let i = -1; i <= 1; i++) P.pia(5, 0.06, colore, 0, 0.52, i * 0.8);
    P.box(0.8, 0.7, 0.8, GRIGIO, -2.4, 0.5, 1.5);
    P.tor(0.3, 0.08, colore, 1.5, 0.56, -0.8).rotation.x = Math.PI / 2;
    return P.g;
  },
  bici: (kit, { colore, mobile }) => {
    const P = parti(kit, mobile);
    P.box(4.4, 0.3, 1.6, GRIGIO);                  // piedistallo
    for (const s of [-1, 1]) P.tor(0.85, 0.09, SCURO, s * 1.2, 1.25);
    const telaio = P.box(2.4, 0.14, 0.14, colore, 0, 1.6);
    if (telaio) telaio.rotation.z = 0.12;
    P.box(0.12, 0.9, 0.12, colore, -0.5, 1.2);    // canotto
    P.box(0.6, 0.12, 0.3, SCURO, -0.5, 2.1);       // sella
    P.box(0.12, 0.9, 0.12, colore, 1.1, 1.3);     // forcella
    P.box(0.12, 0.12, 0.9, SCURO, 1.1, 2.2);      // manubrio
    return P.g;
  },
  "pista-atletica": (kit, { colore, mobile }) => {
    const P = parti(kit, mobile);
    P.cyl(2.9, 2.9, 0.15, TERRA);
    P.cyl(2.2, 2.2, 0.17, ERBA);
    for (const r of [2.4, 2.65]) P.tor(r, 0.03, BIANCO, 0, 0.17).rotation.x = Math.PI / 2;
    P.box(0.1, 1.4, 0.1, BIANCO, -0.4, 0.17, 2.5);
    P.box(0.1, 1.4, 0.1, BIANCO, 0.4, 0.17, 2.5);
    P.box(0.9, 0.3, 0.05, colore, 0, 1.4, 2.5);
    return P.g;
  },
  "montagna-bandiera": (kit, { colore, mobile }) => {
    const P = parti(kit, mobile);
    P.cyl(0.01, 2.8, 3.6, C.roccia);
    P.cyl(0.01, 0.95, 1.2, C.neve, 0, 2.4);
    P.box(0.06, 1.2, 0.06, "#dddddd", 0, 3.5);
    P.box(0.7, 0.4, 0.03, colore, 0.36, 4.25);
    P.cyl(0.01, 1.4, 1.8, C.roccia, 1.8, 0, 1.2);
    return P.g;
  },
  "onda-tavola": (kit, { colore, mobile }) => {
    const P = parti(kit, mobile);
    P.box(5.6, 0.2, 3, C.sabbia);
    const onda = P.tor(1.5, 0.45, C.acqua, 0, 0.2, -0.4);
    if (onda) onda.scale.set(1, 1, 0.6);           // mezzo toro sporge dal terreno: l'onda
    P.sph(0.3, BIANCO, -1.5, 1.6, -0.4);
    const tavola = P.box(0.7, 2.6, 0.12, colore, 1.6, 0.2, 0.9);
    if (tavola) tavola.rotation.z = -0.15;
    return P.g;
  },
  strumento: (kit, { colore, mobile }) => {
    // chitarra in piedi
    const P = parti(kit, mobile);
    P.box(2.6, 0.3, 1.6, GRIGIO);
    P.cyl(1, 1, 0.4, colore, 0, 0.3).rotation.x = Math.PI / 2;
    P.g.children[1].position.y = 1.4;
    P.cyl(0.75, 0.75, 0.4, colore, 0, 0).rotation.x = Math.PI / 2;
    P.g.children[2].position.y = 2.7;
    P.cyl(0.25, 0.25, 0.42, SCURO, 0, 0).rotation.x = Math.PI / 2;
    P.g.children[3].position.y = 1.9;
    P.box(0.3, 2.2, 0.15, "#7a5634", 0, 3.1);
    P.box(0.45, 0.5, 0.16, SCURO, 0, 5.3);
    return P.g;
  },
  libro: (kit, { colore, mobile }) => {
    const P = parti(kit, mobile);
    P.box(5, 0.3, 3.4, GRIGIO);
    for (const s of [-1, 1]) {
      const pag = P.box(2.1, 0.25, 2.8, BIANCO, s * 1.1, 0.3);
      if (pag) pag.rotation.z = -s * 0.12;
      const cop = P.box(2.25, 0.08, 3, colore, s * 1.12, 0.28);
      if (cop) cop.rotation.z = -s * 0.12;
    }
    const dorso = P.cyl(0.12, 0.12, 3, colore);
    dorso.rotation.x = Math.PI / 2; dorso.position.y = 0.35;
    P.box(0.1, 1.2, 0.04, "#d1495b", 0.3, 0.3, 1.45);
    return P.g;
  },
  pentola: (kit, { colore, mobile }) => {
    const P = parti(kit, mobile);
    P.cyl(1.8, 1.6, 2, colore, 0, 0.3);
    P.cyl(2.2, 2.2, 0.3, GRIGIO);
    P.cyl(1.9, 1.9, 0.15, "#c9ced3", 0, 2.3);
    P.sph(0.25, SCURO, 0, 2.6);
    for (const s of [-1, 1]) P.tor(0.35, 0.08, SCURO, s * 1.95, 1.8);
    for (let i = 0; i < 3; i++) P.sph(0.35 - i * 0.05, BIANCO, 0.4 * (i - 1), 3.2 + i * 0.6, 0);
    return P.g;
  },
  manubrio: (kit, { colore, mobile }) => {
    const P = parti(kit, mobile);
    P.box(5, 0.3, 2.4, GRIGIO);
    const sbarra = P.cyl(0.12, 0.12, 4.4, "#c9ced3", 0, 0);
    if (sbarra) { sbarra.rotation.z = Math.PI / 2; sbarra.position.y = 1.1; }
    for (const s of [-1, 1]) {
      for (const k of [0, 1]) {
        const d = P.cyl(0.8 - k * 0.15, 0.8 - k * 0.15, 0.3, colore, 0, 0);
        if (d) { d.rotation.z = Math.PI / 2; d.position.set(s * (1.6 + k * 0.35), 1.1, 0); }
      }
    }
    for (const s of [-1, 1]) P.box(0.4, 0.5, 0.6, SCURO, s * 0.9, 0.3);
    return P.g;
  },
  obelisco,
};

/** Crea il monumento in scala (SCALA_MIN–SCALA_MAX). Modello sconosciuto: obelisco. */
export function creaMonumento(kit: Kit, m: MonumentoProgetto, opz: { scala: number; colore: string; mobile: boolean }): MonumentoScena {
  const costr = MODELLI_MONUMENTO[m.modello] ?? obelisco;
  const gruppo = costr(kit, { colore: opz.colore, mobile: opz.mobile });
  // in pianta la scala si ferma a SCALA_PIANTA_MAX, così il monumento resta nel lotto (cella di 8);
  // in altezza cresce con tutta la scala
  const sxz = Math.min(opz.scala, SCALA_PIANTA_MAX);
  gruppo.scale.set(sxz, opz.scala, sxz);
  gruppo.updateMatrixWorld(true);
  const altezza = Math.max(0.5, new THREE.Box3().setFromObject(gruppo).max.y);
  const geometrie: THREE.BufferGeometry[] = [];
  gruppo.traverse((o) => { if (o instanceof THREE.Mesh) geometrie.push(o.geometry); });
  let liberato = false;
  return {
    gruppo,
    altezza,
    dispose() {
      if (liberato) return;
      liberato = true;
      geometrie.forEach((g) => g.dispose());
    },
  };
}
