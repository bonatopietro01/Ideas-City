// Collegamenti tra edifici nella scena della città (D6).
// "strada" è la stessa di sempre; le forme tematiche (ponte sospeso, passerella, pontile, liana, arco)
// seguono lo stile dell'edificio di partenza. Niente ombre proiettate, niente oggetti selezionabili:
// il raycast della città colpisce solo gli edifici e le etichette.
import * as THREE from "three";
import { STILI } from "@/lib/stili";
import { LARGHEZZA_CLASSE, LARGHEZZA_STRADA, QUOTA_ARCO, QUOTA_PASSERELLA, QUOTA_PONTILE, type TrattoCollegamento } from "./city-layout";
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

export interface CollegamentiScena { gruppo: THREE.Group; aggiorna(t: number): void; dispose(): void }

type P2 = [number, number];
interface Campione { x: number; z: number; s: number; nx: number; nz: number }

/** n+1 punti equidistanti lungo la spezzata, con ascissa s ∈ [0,1] e normale orizzontale (sinistra). */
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

/** Profilo di catenaria normalizzato: 1 agli estremi, 0 a metà. */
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
  };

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
  /** Coppie di punti laterali (±off) di ciascun tratto della spezzata. */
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
    gruppo.add(s);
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
    gruppo.add(g);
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
    gruppo.add(g);
  }

  function passerellaSospesa(t: TrattoCollegamento, larg: number) {
    const g = new THREE.Group();
    const H = QUOTA_PASSERELLA;
    impalcato(g, t.punti, H, larg, 0.16, C.cittaPiazza);
    for (const lato of bordi(t.punti, larg / 2)) for (const [[ax, az], [bx, bz]] of lato) trave(g, ax, az, bx, bz, H + 0.3, 0.06, 0.35, C.cittaBordo);
    piloniEstremi(g, t.punti, larg / 2, H - 0.08, 0.2, C.cittaBordo);
    gruppo.add(g);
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
    gruppo.add(g);
  }

  function liana(t: TrattoCollegamento) {
    const H = QUOTA_LIANA;
    const [ax, az] = t.punti[0], [bx, bz] = t.punti[t.punti.length - 1];
    palo(gruppo, ax, az, H + 0.2, 0.12, C.ponte);
    palo(gruppo, bx, bz, H + 0.2, 0.12, C.ponte);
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
    gruppo.add(perno);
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
    gruppo.add(g);
  }

  for (const t of tratti) {
    if (t.punti.length < 2) continue;
    const larg = LARGHEZZA_CLASSE[t.classe] ?? LARGHEZZA_CLASSE[0];
    switch (t.forma) {
      case "strada": strada(t); break;
      case "ponte-sospeso": ponteSospeso(t, larg); break;
      case "passerella-vetrata": passerellaVetrata(t, larg); break;
      case "passerella-sospesa": passerellaSospesa(t, larg); break;
      case "pontile": pontile(t, larg); break;
      case "liana": liana(t); break;
      case "arco": arco(t, larg); break;
    }
  }

  let liberato = false;
  return {
    gruppo,
    aggiorna(t: number) {
      if (opz.riduci || liberato) return;
      liane.forEach((c, i) => { c.rotation.z = Math.sin(t * 1.3 + i * 0.7) * OSCILLAZIONE_LIANA; });
    },
    dispose() {
      if (liberato) return;
      liberato = true;
      geos.forEach((g) => g.dispose());
      gruppo.removeFromParent();
      gruppo.clear();
      liane.length = 0;
    },
  };
}
