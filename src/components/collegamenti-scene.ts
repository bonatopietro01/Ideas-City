// Collegamenti tra edifici nella scena della cittÃ  (D6).
// "strada" Ã¨ la stessa di sempre; le forme tematiche (ponte sospeso, passerella, pontile, liana, arco)
// seguono lo stile dell'edificio di partenza. Niente ombre proiettate, niente oggetti selezionabili:
// il raycast della cittÃ  colpisce solo gli edifici e le etichette.
import * as THREE from "three";
import { STILI } from "@/lib/stili";
import { LARGHEZZA_CLASSE, LARGHEZZA_STRADA, mezzaLarghezza, QUOTA_ARCO, QUOTA_PASSERELLA, QUOTA_PONTILE, type TrattoCollegamento } from "./city-layout";
import { COLORI_PAESAGGIO, type Kit } from "./landscape";

/** Colore della strada grigia (identico alla versione precedente). */
export const COLORE_STRADA = "#8a8f95";
/** Altezza dei piloni a cui sono appese le liane. */
export const QUOTA_LIANA = 3.0;
/** Segmenti delle curve (cavi, tubi, archi). */
export const SEGMENTI_CURVA = { desktop: 16, mobile: 8 } as const;
/** Ampiezza (radianti) dell'oscillazione delle liane. */
const OSCILLAZIONE_LIANA = 0.08;
/** Distanza tra i pali del pontile e numero massimo per lato. */
const PASSO_PALI = 2.2, MAX_PALI = { desktop: 12, mobile: 6 } as const;
/** Sovrapposizione tra due tratti consecutivi di impalcato, per non lasciare fessure nelle curve. */
const GIUNTO = 0.06;

/** `evidenzia(id)`: opacitÃ  1 ai tratti di `id` (i nastri `rete` si alzano e si illuminano), 0.2 agli altri; `null` ripristina. */
export interface CollegamentiScena { gruppo: THREE.Group; aggiorna(t: number): void; evidenzia(id: string | null): void; dispose(): void }

/** Quota e raccordo dei nastri a terra (tratti `rete`), bordo chiaro dei tratti dal grafo, tratteggio dei deboli. */
// R12 (C12.5): nastri in rilievo con bordi smussati. La larghezza esterna resta quella di prima
// (larg + BORDO_NASTRO per i tratti dal grafo, larg per i deboli), quindi `collisioniRete` vale ancora.
// Il raggio di raccordo (0,75) supera la mezza larghezza esterna massima (0,55 + 0,125), cosÃ¬ il lato interno
// della curva non si ripiega su sÃ© stesso ai giunti.
const QUOTA_NASTRO = 0.06, SFALSA_QUOTA = 0.008, RAGGIO_RACCORDO = 0.75, BORDO_NASTRO = 0.25, COLORE_BORDO = "#f4f1ea";
/** Rilievo del nastro per classe di peso, smusso dei bordi, rilievo dei deboli. */
const RILIEVO = [0.07, 0.1, 0.13] as const, SMUSSO = 0.12, RILIEVO_DEBOLE = 0.035;
/** Segno di direzione: passo delle frecce, larghezza della fascia rispetto al nastro, velocitÃ . */
const PASSO_FRECCIA = 1.6, FASCIA_FRECCIA = 0.5, VELOCITA_FRECCIA = 0.18, OPACITA_FRECCIA = 0.55;
/** Evidenziazione: alzata e bagliore (emissivo = colore Ã— fattore) dei tratti del palazzo scelto. */
const ALZATA = 0.07, BAGLIORE = 0.4;
const TRATTO = 0.8, PAUSA = 0.5, OPACITA_SPENTA = 0.2, OPACITA_DEBOLE = 0.75;

type P2 = [number, number];
interface Campione { x: number; z: number; s: number; nx: number; nz: number }

/** n+1 punti equidistanti lungo la spezzata, con ascissa s âˆˆ [0,1] e normale orizzontale (sinistra). */
function campiona(punti: P2[], n: number): Campione[] {
  const cum = [0];
  for (let i = 1; i < punti.length; i++) cum.push(cum[i - 1] + Math.hypot(punti[i][0] - punti[i - 1][0], punti[i][1] - punti[i - 1][1]));
  const tot = cum[cum.length - 1] || 1;
  const pos: P2[] = [];
  let j = 1;
  for (let i = 0; i <= n; i++) {
    const d = (tot * i) / n;
    while (j < punti.length - 1 && cum[j] < d) j++;
    const seg = cum[j] - cum[j - 1] || 1, k = Math.min(1, Math.max(0, (d - cum[j - 1]) / seg));
    pos.push([punti[j - 1][0] + (punti[j][0] - punti[j - 1][0]) * k, punti[j - 1][1] + (punti[j][1] - punti[j - 1][1]) * k]);
  }
  return pos.map(([x, z], i) => {
    const a = pos[Math.max(0, i - 1)], b = pos[Math.min(n, i + 1)];
    const tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1;
    return { x, z, s: i / n, nx: -tz / l, nz: tx / l };
  });
}

/** Normale orizzontale (sinistra) di un estremo della spezzata. */
function normaleEstremo(punti: P2[], fine: boolean): P2 {
  const [a, b] = fine ? [punti[punti.length - 2], punti[punti.length - 1]] : [punti[0], punti[1]];
  const tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1;
  return [-tz / l, tx / l];
}

/** Profilo di catenaria normalizzato: 1 agli estremi, 0 a metÃ . */
function catenaria(s: number, a = 1.5) {
  return (Math.cosh(a * (2 * s - 1)) - 1) / (Math.cosh(a) - 1);
}

export function creaCollegamenti(kit: Kit, tratti: TrattoCollegamento[], opz: { riduci: boolean; mobile: boolean }): CollegamentiScena {
  const gruppo = new THREE.Group();
  gruppo.name = "collegamenti";
  const geos: THREE.BufferGeometry[] = [];
  const liane: THREE.Object3D[] = [];
  const SEG = opz.mobile ? SEGMENTI_CURVA.mobile : SEGMENTI_CURVA.desktop;
  const maxPali = opz.mobile ? MAX_PALI.mobile : MAX_PALI.desktop;

  // geometrie unitarie condivise (scalate per pezzo): poche allocazioni, liberate in dispose
  const cubo = new THREE.BoxGeometry(1, 1, 1);
  const cilindro = new THREE.CylinderGeometry(1, 1, 1, 8);
  geos.push(cubo, cilindro);

  // tutti i materiali vengono dalla cache del Kit (la libera city-scene con kit.dispose)
  const C = {
    ponte: kit.mat(COLORI_PAESAGGIO.ponte),
    pietra: kit.mat(COLORI_PAESAGGIO.pietra),
    cavo: kit.mat(STILI.montagna.bordo),
    vetro: kit.mat(STILI.tech.bordo, { transparent: true, opacity: 0.45, depthWrite: false }),
    techMuro: kit.mat(STILI.tech.muro ?? COLORI_PAESAGGIO.torre),
    cittaBordo: kit.mat(STILI.citta.bordo),
    cittaPiazza: kit.mat(STILI.citta.piazza),
    liana: kit.mat(COLORI_PAESAGGIO.campi[1]),
    arco: kit.mat(STILI.arte.coloreTetto),
    piedistallo: kit.mat(COLORI_PAESAGGIO.piedistallo),
    terra: kit.mat("#b07a45"),
    corda: kit.mat("#c9a46a"),
    ghiaccio: kit.mat("#cfeefa", { transparent: true, opacity: 0.75, emissive: new THREE.Color("#12405a") }),
    rosso: kit.mat(STILI.cinese.bordo),
    ferro: kit.mat("#2c2c30"),
    lampione: kit.mat("#fff2c4", { emissive: new THREE.Color("#a07a20") }),
    acciaio: kit.mat("#d7dde3"),
    acqua: kit.mat(COLORI_PAESAGGIO.acqua),
  };
  // arco a tutto sesto unitario (raggio 1, spessore lungo z 0.5): per l'acquedotto
  const semiAnello = new THREE.ExtrudeGeometry((() => {
    const sh = new THREE.Shape();
    sh.moveTo(-1, 0); sh.lineTo(-1, 1); sh.lineTo(1, 1); sh.lineTo(1, 0); sh.absarc(0, 0, 0.82, 0, Math.PI, false); sh.lineTo(-1, 0);
    return sh;
  })(), { depth: 0.5, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -0.25);
  geos.push(semiAnello);

  /** Mesh senza ombra proiettata, che riceve ombre. */
  const pezzo = (g: THREE.BufferGeometry, m: THREE.Material) => kit.mesh(g, m, false);

  /** Trave orizzontale da (ax, az) a (bx, bz) alla quota y (centro), larga `larg`, spessa `spess`. */
  function trave(parent: THREE.Object3D, ax: number, az: number, bx: number, bz: number, y: number, larg: number, spess: number, m: THREE.Material) {
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 1e-3) return;
    const t = pezzo(cubo, m);
    t.scale.set(larg, spess, len + GIUNTO);
    t.rotation.y = Math.atan2(bx - ax, bz - az);
    t.position.set((ax + bx) / 2, y, (az + bz) / 2);
    parent.add(t);
  }
  /** Pilastro a sezione quadrata da terra fino a h. */
  function pilastro(parent: THREE.Object3D, x: number, z: number, h: number, lato: number, m: THREE.Material) {
    const p = pezzo(cubo, m);
    p.scale.set(lato, h, lato);
    p.position.set(x, h / 2, z);
    parent.add(p);
  }
  /** Palo cilindrico da terra fino a h. */
  function palo(parent: THREE.Object3D, x: number, z: number, h: number, r: number, m: THREE.Material) {
    const p = pezzo(cilindro, m);
    p.scale.set(r, h, r);
    p.position.set(x, h / 2, z);
    parent.add(p);
  }
  /** Tubo lungo i punti 3D dati. */
  function tubo(parent: THREE.Object3D, pts: THREE.Vector3[], r: number, radiali: number, m: THREE.Material) {
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), SEG, r, radiali, false);
    geos.push(g);
    parent.add(pezzo(g, m));
  }
  /** Impalcato lungo la spezzata del tratto, alla quota y. */
  function impalcato(parent: THREE.Object3D, punti: P2[], y: number, larg: number, spess: number, m: THREE.Material) {
    for (let i = 1; i < punti.length; i++) trave(parent, punti[i - 1][0], punti[i - 1][1], punti[i][0], punti[i][1], y, larg, spess, m);
  }
  /** Coppie di punti laterali (Â±off) di ciascun tratto della spezzata. */
  function bordi(punti: P2[], off: number): [P2, P2][][] {
    const lati: [P2, P2][][] = [[], []];
    for (let i = 1; i < punti.length; i++) {
      const [ax, az] = punti[i - 1], [bx, bz] = punti[i];
      const l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l, nz = (bx - ax) / l;
      [1, -1].forEach((sg, k) => lati[k].push([[ax + nx * off * sg, az + nz * off * sg], [bx + nx * off * sg, bz + nz * off * sg]]));
    }
    return lati;
  }
  /** Coppia di pilastri ai lati di ciascun estremo. */
  function piloniEstremi(parent: THREE.Object3D, punti: P2[], off: number, h: number, lato: number, m: THREE.Material) {
    for (const fine of [false, true]) {
      const [x, z] = fine ? punti[punti.length - 1] : punti[0];
      const [nx, nz] = normaleEstremo(punti, fine);
      for (const sg of [1, -1]) pilastro(parent, x + nx * off * sg, z + nz * off * sg, h, lato, m);
    }
  }

  // ---------------------------------------------------------------- forme

  /** Strada grigia: stessa geometria, materiale e quota della versione precedente (C4.4). */
  function strada(t: TrattoCollegamento) {
    const [ax, az] = t.punti[0], [bx, bz] = t.punti[t.punti.length - 1];
    const g = new THREE.BoxGeometry(LARGHEZZA_STRADA, 0.04, Math.hypot(bx - ax, bz - az));
    geos.push(g);
    const s = new THREE.Mesh(g, kit.mat(COLORE_STRADA));
    s.rotation.y = Math.atan2(bx - ax, bz - az);
    s.position.set((ax + bx) / 2, 0.04, (az + bz) / 2);
    s.receiveShadow = true;
    dest.add(s);
  }

  function ponteSospeso(t: TrattoCollegamento, larg: number) {
    const g = new THREE.Group();
    const H = QUOTA_PASSERELLA, ALTO = 1.6, off = larg / 2 + 0.12;
    impalcato(g, t.punti, H, larg, 0.18, C.ponte);
    piloniEstremi(g, t.punti, off, H + ALTO, 0.28, C.pietra);
    const cs = campiona(t.punti, SEG);
    for (const sg of [1, -1]) {
      tubo(g, cs.map((c) => new THREE.Vector3(c.x + c.nx * off * sg, H + 0.15 + (ALTO - 0.15) * catenaria(c.s), c.z + c.nz * off * sg)), 0.04, 4, C.cavo);
    }
    dest.add(g);
  }

  function passerellaVetrata(t: TrattoCollegamento, larg: number) {
    const g = new THREE.Group();
    const H = QUOTA_PASSERELLA, r = larg / 2 + 0.35;
    impalcato(g, t.punti, H, larg, 0.12, C.techMuro);
    for (const fine of [false, true]) {
      const [x, z] = fine ? t.punti[t.punti.length - 1] : t.punti[0];
      pilastro(g, x, z, H - 0.06, 0.45, C.techMuro);
    }
    const cs = campiona(t.punti, SEG);
    tubo(g, cs.map((c) => new THREE.Vector3(c.x, H + r * 0.7, c.z)), r, opz.mobile ? 8 : 12, C.vetro);
    dest.add(g);
  }

  function passerellaSospesa(t: TrattoCollegamento, larg: number) {
    const g = new THREE.Group();
    const H = QUOTA_PASSERELLA;
    impalcato(g, t.punti, H, larg, 0.16, C.cittaPiazza);
    for (const lato of bordi(t.punti, larg / 2)) for (const [[ax, az], [bx, bz]] of lato) trave(g, ax, az, bx, bz, H + 0.3, 0.06, 0.35, C.cittaBordo);
    piloniEstremi(g, t.punti, larg / 2, H - 0.08, 0.2, C.cittaBordo);
    dest.add(g);
  }

  function pontile(t: TrattoCollegamento, larg: number) {
    const g = new THREE.Group();
    const H = QUOTA_PONTILE, off = larg / 2 - 0.05;
    impalcato(g, t.punti, H, larg, 0.12, C.ponte);
    const cs = campiona(t.punti, SEG * 4);
    const tot = t.punti.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - t.punti[i][0], p[1] - t.punti[i][1]), 0);
    const n = Math.min(maxPali, Math.max(2, Math.ceil(tot / PASSO_PALI) + 1));
    for (let i = 0; i < n; i++) {
      const c = cs[Math.round((i / (n - 1)) * (cs.length - 1))];
      const estremo = i === 0 || i === n - 1;
      for (const sg of [1, -1]) palo(g, c.x + c.nx * off * sg, c.z + c.nz * off * sg, estremo ? 1.0 : H, 0.07, C.ponte);
    }
    dest.add(g);
  }

  function liana(t: TrattoCollegamento) {
    const H = QUOTA_LIANA;
    const [ax, az] = t.punti[0], [bx, bz] = t.punti[t.punti.length - 1];
    palo(dest, ax, az, H + 0.2, 0.12, C.ponte);
    palo(dest, bx, bz, H + 0.2, 0.12, C.ponte);
    // perno all'estremo A con asse z lungo la corda: la liana oscilla ruotando attorno alla corda
    const yaw = Math.atan2(bx - ax, bz - az), cy = Math.cos(yaw), sy = Math.sin(yaw);
    const perno = new THREE.Group();
    perno.position.set(ax, H, az);
    perno.rotation.y = yaw;
    const corde = new THREE.Group();
    perno.add(corde);
    const cs = campiona(t.punti, SEG);
    const tot = cs.reduce((s, c, i) => (i ? s + Math.hypot(c.x - cs[i - 1].x, c.z - cs[i - 1].z) : 0), 0);
    const freccia = Math.min(H - 1.0, 0.6 + tot * 0.06);
    const offs = [[0], [-0.18, 0.18], [-0.25, 0, 0.25]][t.classe];
    offs.forEach((o, k) => {
      const pts = cs.map((c) => {
        const wx = c.x + c.nx * o - ax, wz = c.z + c.nz * o - az;
        const y = -freccia * (1 - catenaria(c.s)) * (1 - 0.08 * k);
        return new THREE.Vector3(wx * cy - wz * sy, y, wx * sy + wz * cy);
      });
      tubo(corde, pts, 0.035 + 0.01 * t.classe, 4, C.liana);
    });
    liane.push(corde);
    dest.add(perno);
  }

  function arco(t: TrattoCollegamento, larg: number) {
    const g = new THREE.Group();
    const BASE = 0.6;
    for (const fine of [false, true]) {
      const [x, z] = fine ? t.punti[t.punti.length - 1] : t.punti[0];
      const p = pezzo(cubo, C.piedistallo);
      p.scale.set(larg + 0.5, BASE, larg + 0.5);
      p.position.set(x, BASE / 2, z);
      g.add(p);
    }
    const cs = campiona(t.punti, SEG);
    tubo(g, cs.map((c) => new THREE.Vector3(c.x, BASE + (QUOTA_ARCO - BASE) * Math.pow(Math.sin(Math.PI * c.s), 0.6), c.z)), 0.1 + larg * 0.12, 6, C.arco);
    dest.add(g);
  }

  // ---------------------------------------------------------------- forme degli stili nuovi (R11)

  /** Pezzo inclinato tra due punti 3D (impalcati curvi). */
  function rampa(parent: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, larg: number, spess: number, m: THREE.Material) {
    const len = a.distanceTo(b);
    if (len < 1e-3) return;
    const t = pezzo(cubo, m);
    t.scale.set(larg, spess, len + GIUNTO);
    t.position.copy(a).add(b).multiplyScalar(0.5);
    t.lookAt(b);
    parent.add(t);
  }
  /** Punti equidistanti (con passo minimo) lungo il tratto, al massimo `max`. */
  function lungo(t: TrattoCollegamento, passo: number, max: number): Campione[] {
    const cs = campiona(t.punti, SEG * 4);
    const tot = t.punti.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - t.punti[i][0], p[1] - t.punti[i][1]), 0);
    const n = Math.min(max, Math.max(2, Math.ceil(tot / passo) + 1));
    return Array.from({ length: n }, (_, i) => cs[Math.round((i / (n - 1)) * (cs.length - 1))]);
  }

  /** Savana: sentiero di terra battuta; le relazioni forti diventano un ponte di corda. */
  function sentiero(t: TrattoCollegamento, larg: number) {
    const g = new THREE.Group();
    if (t.classe < 2) {
      impalcato(g, t.punti, 0.08, larg + 0.3, 0.06, C.terra);
      for (const c of lungo(t, 2.5, maxPali)) palo(g, c.x + c.nx * (larg / 2 + 0.3), c.z + c.nz * (larg / 2 + 0.3), 0.18, 0.12, C.pietra);
    } else {
      const H = QUOTA_PASSERELLA, off = larg / 2 + 0.1;
      const cs = campiona(t.punti, SEG);
      const pts = cs.map((c) => new THREE.Vector3(c.x, H - 0.5 * (1 - catenaria(c.s)), c.z));
      for (let i = 1; i < pts.length; i++) rampa(g, pts[i - 1], pts[i], larg, 0.08, C.ponte);
      piloniEstremi(g, t.punti, off, H + 1.1, 0.16, C.ponte);
      for (const sg of [1, -1]) tubo(g, cs.map((c, i) => new THREE.Vector3(c.x + c.nx * off * sg, pts[i].y + 0.9, c.z + c.nz * off * sg)), 0.035, 4, C.corda);
    }
    dest.add(g);
  }

  /** Polo: ponte di ghiaccio traslucido con pilastri di ghiaccio agli estremi. */
  function ponteGhiaccio(t: TrattoCollegamento, larg: number) {
    const g = new THREE.Group();
    const H = QUOTA_PASSERELLA, cs = campiona(t.punti, SEG);
    const pts = cs.map((c) => new THREE.Vector3(c.x, H + 0.6 * Math.sin(Math.PI * c.s), c.z));
    for (let i = 1; i < pts.length; i++) rampa(g, pts[i - 1], pts[i], larg + 0.2, 0.25, C.ghiaccio);
    for (const sg of [1, -1]) tubo(g, cs.map((c, i) => new THREE.Vector3(c.x + c.nx * (larg / 2 + 0.1) * sg, pts[i].y + 0.3, c.z + c.nz * (larg / 2 + 0.1) * sg)), 0.08, 5, C.ghiaccio);
    for (const fine of [false, true]) {
      const [x, z] = fine ? t.punti[t.punti.length - 1] : t.punti[0];
      pilastro(g, x, z, H, larg + 0.3, C.ghiaccio);
    }
    dest.add(g);
  }

  /** Cinese: ponticello a schiena d'asino con parapetti rossi. */
  function ponteCurvo(t: TrattoCollegamento, larg: number) {
    const g = new THREE.Group();
    const BASE = 0.3, ALTO = 1.6, cs = campiona(t.punti, SEG);
    const pts = cs.map((c) => new THREE.Vector3(c.x, BASE + ALTO * Math.sin(Math.PI * c.s), c.z));
    for (let i = 1; i < pts.length; i++) rampa(g, pts[i - 1], pts[i], larg, 0.14, C.pietra);
    const off = larg / 2;
    for (const sg of [1, -1]) tubo(g, cs.map((c, i) => new THREE.Vector3(c.x + c.nx * off * sg, pts[i].y + 0.45, c.z + c.nz * off * sg)), 0.05, 4, C.rosso);
    for (const c of lungo(t, 1.6, maxPali)) for (const sg of [1, -1]) {
      const y = BASE + ALTO * Math.sin(Math.PI * c.s);
      const p = pezzo(cilindro, C.rosso); p.scale.set(0.05, 0.45, 0.05); p.position.set(c.x + c.nx * off * sg, y + 0.22, c.z + c.nz * off * sg); g.add(p);
    }
    dest.add(g);
  }

  /** Russo: viale lastricato con lampioni ai lati. */
  function viale(t: TrattoCollegamento, larg: number) {
    const g = new THREE.Group();
    impalcato(g, t.punti, 0.08, larg + 0.4, 0.06, C.pietra);
    const off = larg / 2 + 0.45;
    lungo(t, 3, maxPali).forEach((c, i) => {
      const sg = i % 2 ? 1 : -1, x = c.x + c.nx * off * sg, z = c.z + c.nz * off * sg;
      palo(g, x, z, 2.2, 0.05, C.ferro);
      const l = pezzo(cubo, C.lampione); l.scale.set(0.28, 0.32, 0.28); l.position.set(x, 2.3, z); g.add(l);
    });
    dest.add(g);
  }

  /** Americano: skybridge di vetro a sezione rettangolare. */
  function skybridge(t: TrattoCollegamento, larg: number) {
    const g = new THREE.Group();
    const H = QUOTA_PASSERELLA + 1.2, B = larg + 0.5;
    impalcato(g, t.punti, H, B, 0.16, C.acciaio);
    impalcato(g, t.punti, H + 1.05, B, 0.1, C.acciaio);
    impalcato(g, t.punti, H + 0.52, B - 0.05, 0.95, C.vetro);
    for (const fine of [false, true]) {
      const [x, z] = fine ? t.punti[t.punti.length - 1] : t.punti[0];
      pilastro(g, x, z, H - 0.08, 0.3, C.acciaio);
    }
    dest.add(g);
  }

  /** Italiano: acquedotto di pietra, canale su archi. */
  function acquedotto(t: TrattoCollegamento, larg: number) {
    const g = new THREE.Group();
    const H = QUOTA_ARCO, B = larg + 0.3;
    impalcato(g, t.punti, H, B, 0.35, C.pietra);
    impalcato(g, t.punti, H + 0.2, B * 0.5, 0.06, C.acqua);
    const pil = lungo(t, 2.4, maxPali);
    pil.forEach((c) => pilastro(g, c.x, c.z, H - 0.17, 0.4, C.pietra));
    for (let i = 1; i < pil.length; i++) {
      const a = pil[i - 1], b = pil[i], span = Math.hypot(b.x - a.x, b.z - a.z) - 0.4;
      if (span < 0.3) continue;
      const r = span / 2, ar = pezzo(semiAnello, C.pietra);
      ar.scale.set(r, Math.min(r, H - 0.4), B * 2);
      ar.rotation.y = Math.atan2(b.z - a.z, b.x - a.x) * -1;
      ar.position.set((a.x + b.x) / 2, H - 0.17 - Math.min(r, H - 0.4), (a.z + b.z) / 2);
      g.add(ar);
    }
    dest.add(g);
  }

  /** Spezzata con raccordi circolari (approssimati) di raggio RAGGIO_RACCORDO agli angoli. */
  function raccorda(p: P2[]): P2[] {
    const out: P2[] = [p[0]], n = opz.mobile ? 4 : 8;
    for (let i = 1; i < p.length - 1; i++) {
      const a = p[i - 1], b = p[i], c = p[i + 1];
      const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
      const r = Math.min(RAGGIO_RACCORDO, l1 / 2, l2 / 2);
      if (r < 1e-3) { out.push(b); continue; }
      const P: P2 = [b[0] - ((b[0] - a[0]) / l1) * r, b[1] - ((b[1] - a[1]) / l1) * r];
      const Q: P2 = [b[0] + ((c[0] - b[0]) / l2) * r, b[1] + ((c[1] - b[1]) / l2) * r];
      for (let k = 0; k <= n; k++) {
        const t = k / n, u = 1 - t;
        out.push([u * u * P[0] + 2 * u * t * b[0] + t * t * Q[0], u * u * P[1] + 2 * u * t * b[1] + t * t * Q[1]]);
      }
    }
    out.push(p[p.length - 1]);
    return out;
  }
  /** Tratti [da, a] (in lunghezza) di una spezzata: interi o tratteggiati. */
  function pezzi(p: P2[], tratteggio: boolean): P2[][] {
    if (!tratteggio) return [p];
    const cum = [0];
    for (let i = 1; i < p.length; i++) cum.push(cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    const tot = cum[cum.length - 1], at = (d: number): P2 => {
      let j = 1;
      while (j < p.length - 1 && cum[j] < d) j++;
      const k = (d - cum[j - 1]) / (cum[j] - cum[j - 1] || 1);
      return [p[j - 1][0] + (p[j][0] - p[j - 1][0]) * k, p[j - 1][1] + (p[j][1] - p[j - 1][1]) * k];
    };
    const res: P2[][] = [];
    for (let s = 0; s < tot; s += TRATTO + PAUSA) {
      const e = Math.min(tot, s + TRATTO), v: P2[] = [at(s)];
      for (let i = 1; i < p.length - 1; i++) if (cum[i] > s && cum[i] < e) v.push(p[i]);
      v.push(at(e));
      res.push(v);
    }
    return res;
  }
  /** Normale orizzontale (sinistra) nel punto i della spezzata, dalla media delle tangenti vicine. */
  function normaleIn(p: P2[], i: number): P2 {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)];
    const tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1;
    return [-tz / l, tx / l];
  }
  /**
   * Un'unica geometria per tutti i pezzi: estrusione lungo la spezzata della sezione `prof`
   * ([scostamento laterale, quota] da sinistra a destra). Le fasce con indice in `fasceBordo`
   * vanno nel gruppo 1 (materiale del bordo), le altre nel gruppo 0. Normali smussate.
   */
  function estrudi(ps: P2[][], prof: P2[], y0: number, fasceBordo: number[] = []): THREE.BufferGeometry {
    const pos: number[] = [], idx0: number[] = [], idx1: number[] = [], np = prof.length;
    for (const p of ps) {
      if (p.length < 2) continue;
      const base = pos.length / 3;
      p.forEach(([x, z], i) => {
        const [nx, nz] = normaleIn(p, i);
        for (const [d, y] of prof) pos.push(x + nx * d, y0 + y, z + nz * d);
        if (!i) return;
        const r0 = base + np * (i - 1), r1 = base + np * i;
        for (let k = 0; k < np - 1; k++) {
          const dst = fasceBordo.includes(k) ? idx1 : idx0;
          dst.push(r0 + k, r1 + k, r0 + k + 1, r0 + k + 1, r1 + k, r1 + k + 1);
        }
      });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex([...idx0, ...idx1]);
    g.addGroup(0, idx0.length, 0);
    if (idx1.length) g.addGroup(idx0.length, idx1.length, 1);
    g.computeVertexNormals();
    geos.push(g);
    return g;
  }
  /** Fascia piatta centrale con UV in metri/PASSO_FRECCIA lungo il tratto: porta le frecce animate. */
  function fasciaFrecce(p: P2[], larg: number, y: number): THREE.BufferGeometry {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    let s = 0;
    p.forEach(([x, z], i) => {
      if (i) s += Math.hypot(x - p[i - 1][0], z - p[i - 1][1]);
      const [nx, nz] = normaleIn(p, i);
      pos.push(x + (nx * larg) / 2, y, z + (nz * larg) / 2, x - (nx * larg) / 2, y, z - (nz * larg) / 2);
      uv.push(s / PASSO_FRECCIA, 1, s / PASSO_FRECCIA, 0);
      if (i) { const k = 2 * (i - 1); idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    geos.push(g);
    return g;
  }
  // texture della freccia (chevron verso +u), creata solo se serve e liberata in dispose
  let texFreccia: THREE.CanvasTexture | null = null, matFreccia: THREE.MeshBasicMaterial | null = null;
  function materialeFreccia(): THREE.MeshBasicMaterial | null {
    if (matFreccia) return matFreccia;
    if (typeof document === "undefined") return null;
    const cv = document.createElement("canvas");
    cv.width = 64; cv.height = 32;
    const ctx = cv.getContext("2d");
    if (!ctx) return null;
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(24, 7); ctx.lineTo(38, 16); ctx.lineTo(24, 25); ctx.stroke();
    texFreccia = new THREE.CanvasTexture(cv);
    texFreccia.wrapS = THREE.RepeatWrapping;
    texFreccia.wrapT = THREE.ClampToEdgeWrapping;
    texFreccia.anisotropy = opz.mobile ? 1 : 4;
    matFreccia = new THREE.MeshBasicMaterial({ map: texFreccia, color: COLORE_BORDO, transparent: true, opacity: OPACITA_FRECCIA, depthWrite: false });
    return matFreccia;
  }
  let nRete = 0;
  /**
   * Tratto `rete`: nastro in rilievo con bordi smussati (una geometria, due gruppi di materiale).
   * Dal grafo: colore dello stile di partenza, bordo chiaro, rilievo secondo la classe di peso e
   * frecce lente da `da` verso `a`. Deboli: grigi, bassi, semitrasparenti, tratteggiati, senza frecce.
   */
  function reteNastro(t: TrattoCollegamento) {
    const p = raccorda(t.punti), larg = 2 * mezzaLarghezza(t);
    // quota leggermente sfalsata tra tratti: agli incroci e nelle corsie affiancate niente z-fighting
    const y0 = QUOTA_NASTRO + (nRete++ % 4) * SFALSA_QUOTA;
    if (t.peso > 0) {
      const h = RILIEVO[t.classe] ?? RILIEVO[0], W = (larg + BORDO_NASTRO) / 2, w = larg / 2, sm = Math.min(SMUSSO, w * 0.4);
      const prof: P2[] = [[W, 0], [w, h * 0.55], [w - sm, h], [-(w - sm), h], [-w, h * 0.55], [-W, 0]];
      const m = new THREE.Mesh(estrudi([p], prof, y0, [0, 4]), [kit.mat(STILI[t.stile ?? "citta"].bordo), kit.mat(COLORE_BORDO)]);
      m.receiveShadow = true;
      dest.add(m);
      const mf = materialeFreccia();
      if (mf) {
        const f = new THREE.Mesh(fasciaFrecce(p, Math.max(0.22, larg * FASCIA_FRECCIA), y0 + h + 0.004), mf);
        f.renderOrder = 1;
        dest.add(f);
      }
    } else {
      const w = larg / 2, sm = Math.min(0.06, w * 0.4), h = RILIEVO_DEBOLE;
      const prof: P2[] = [[w, 0], [w - sm, h], [-(w - sm), h], [-w, 0]];
      const m = new THREE.Mesh(estrudi(pezzi(p, true), prof, y0), kit.mat(COLORE_STRADA, { transparent: true, opacity: OPACITA_DEBOLE, depthWrite: false }));
      m.receiveShadow = true;
      dest.add(m);
    }
  }

  const perTratto: { t: TrattoCollegamento; g: THREE.Group }[] = [];
  let dest: THREE.Group = gruppo;
  for (const t of tratti) {
    if (t.punti.length < 2) continue;
    dest = new THREE.Group();
    gruppo.add(dest);
    perTratto.push({ t, g: dest });
    const larg = LARGHEZZA_CLASSE[t.classe] ?? LARGHEZZA_CLASSE[0];
    if (t.percorso === "rete") { reteNastro(t); continue; }
    switch (t.forma) {
      case "strada": strada(t); break;
      case "ponte-sospeso": ponteSospeso(t, larg); break;
      case "passerella-vetrata": passerellaVetrata(t, larg); break;
      case "passerella-sospesa": passerellaSospesa(t, larg); break;
      case "pontile": pontile(t, larg); break;
      case "liana": liana(t); break;
      case "arco": arco(t, larg); break;
      case "sentiero": sentiero(t, larg); break;
      case "ponte-ghiaccio": ponteGhiaccio(t, larg); break;
      case "ponte-curvo": ponteCurvo(t, larg); break;
      case "viale": viale(t, larg); break;
      case "skybridge": skybridge(t, larg); break;
      case "acquedotto": acquedotto(t, larg); break;
    }
  }

  // evidenziazione: i materiali del Kit sono condivisi, quindi ogni tratto riceve copie proprie alla prima chiamata
  const copie: THREE.Material[] = [];
  let evidenziato: string | null = null;
  function evidenzia(id: string | null) {
    if (liberato || id === evidenziato) return;
    evidenziato = id;
    for (const { t, g } of perTratto) {
      const scelto = id !== null && (t.da === id || t.a === id);
      const f = id === null || scelto ? 1 : OPACITA_SPENTA;
      // i nastri a terra del palazzo scelto si alzano un poco e si illuminano (C12.5)
      if (t.percorso === "rete") g.position.y = scelto ? ALZATA : 0;
      g.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        if (!m.userData.copia) {
          const clona = (x: THREE.Material) => {
            const c = x.clone();
            c.userData.base = c.opacity;
            c.userData.trasp = x.transparent;
            const e = (c as THREE.MeshLambertMaterial).emissive;
            if (e) c.userData.emissiva = e.clone();
            copie.push(c);
            return c;
          };
          m.material = Array.isArray(m.material) ? m.material.map(clona) : clona(m.material);
          m.userData.copia = true;
        }
        for (const c of Array.isArray(m.material) ? m.material : [m.material]) {
          const op = (c.userData.base as number) * f;
          const trasp = op < 1 || (c.userData.trasp as boolean);
          if (c.transparent !== trasp) { c.transparent = trasp; c.needsUpdate = true; }
          c.opacity = op;
          c.depthWrite = !trasp;
          const lm = c as THREE.MeshLambertMaterial, e0 = c.userData.emissiva as THREE.Color | undefined;
          if (lm.emissive && e0) {
            if (scelto && t.percorso === "rete") lm.emissive.copy(lm.color).multiplyScalar(BAGLIORE).add(e0);
            else lm.emissive.copy(e0);
          }
        }
      });
    }
  }

  let liberato = false;
  return {
    gruppo,
    evidenzia,
    aggiorna(t: number) {
      if (opz.riduci || liberato) return;
      liane.forEach((c, i) => { c.rotation.z = Math.sin(t * 1.3 + i * 0.7) * OSCILLAZIONE_LIANA; });
      // frecce lente da `da` verso `a`; con prefers-reduced-motion city-scene non chiama aggiorna e restano ferme
      if (texFreccia) texFreccia.offset.x = -((t * VELOCITA_FRECCIA) % 1);
    },
    dispose() {
      if (liberato) return;
      liberato = true;
      geos.forEach((g) => g.dispose());
      texFreccia?.dispose();
      matFreccia?.dispose();
      copie.forEach((m) => m.dispose());
      gruppo.removeFromParent();
      gruppo.clear();
      liane.length = 0;
    },
  };
}
