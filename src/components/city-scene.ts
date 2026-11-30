// Motore 3D della città, portato dall'artefatto "Città delle Idee" e generalizzato:
// quartieri, strade tra progetti collegati, segnali di "cosa manca",
// stili delle case (mare, montagna…) e città fuse con stili mescolati.
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { DefStile, FormaPalazzo, STILI, formaDi, tettoDi } from "@/lib/stili";
import { milestonePerPalazzo } from "@/lib/contesto";
import { monumentoDi, scalaMonumento } from "@/lib/monumenti";
import { Citta, LIVELLI, Progetto, Stile } from "@/lib/types";
import { FH, collegamentiCitta, eMonumento, insegnaQ, layoutCitta, zoneCitta } from "./city-layout";
import { BASE_PIANI, datiPila, pilaPiani } from "./altezza";
import { pianoCitta } from "@/lib/piano";
import { creaMonumento, type MonumentoScena } from "./monumenti-scene";
import { creaCollegamenti } from "./collegamenti-scene";
import { BUDGET, creaKit, creaRng, generaPaesaggio, hashSeme, mobile } from "./landscape";

export interface Vista { pos: [number, number, number]; target: [number, number, number] }

export interface Scena {
  seleziona(id: string | null): void;
  vistaCitta(): void;
  vista(): Vista;
  distruggi(): void;
}

export function creaScena(host: HTMLElement, citta: Citta, onClick: (id: string) => void, opz: { vista?: Vista; anima?: boolean } = {}): Scena {
  const RIDUCI = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ANIMA = !RIDUCI && opz.anima !== false;
  const stileCitta = citta.stili.length ? citta.stili : (["citta"] as Stile[]);
  const base = STILI[stileCitta[0]];

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(host.clientWidth, host.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(base.cielo);

  // --- layout: griglia di isolati, edifici in celle (city-layout.ts, condiviso con il mondo); niente nebbia
  const layout = layoutCitta(citta);
  const centri = layout.quartieri;
  const estensione = layout.estensione;
  const MOBILE = mobile();
  // milestone per palazzo da CONTESTO.md: {} se il contesto manca o non è valido
  const mp = milestonePerPalazzo(citta.contesto?.dati ?? null, citta.progetti);
  // piano della città (D5–D7): piani previsti/fatti, impalcature e livello effettivo per palazzo
  const piano = pianoCitta(citta);

  const camera = new THREE.PerspectiveCamera(45, host.clientWidth / host.clientHeight, 0.5, estensione * 10);
  // palazzi alti (fino a 12 piani + impalcature): la vista d'insieme deve contenerli interi
  const pianiMax = Object.values(piano.palazzi).reduce((m, pp) => Math.max(m, pp.piani.previsti + pp.impalcature.piani), 5);
  const altezzaMax = 0.68 + FH * pianiMax;
  const d = Math.max(estensione * (centri.length > 1 ? 0.95 : 1.35), 22, altezzaMax * 2.4);
  const VISTA = { pos: new THREE.Vector3(d * 0.75, d * 0.8, d), target: new THREE.Vector3(0, Math.min(altezzaMax * 0.3, 6), 0) };
  const controls = new OrbitControls(camera, renderer.domElement);
  if (opz.vista) {
    camera.position.fromArray(opz.vista.pos);
    controls.target.fromArray(opz.vista.target);
  } else {
    camera.position.copy(VISTA.pos);
    controls.target.copy(VISTA.target);
  }
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI * 0.46;
  controls.minDistance = 8;
  controls.maxDistance = Math.max(estensione * 5, d * 2.5);
  controls.autoRotate = ANIMA && !opz.vista;
  controls.autoRotateSpeed = 0.35;

  scene.add(new THREE.HemisphereLight("#fff6e5", "#6b8a5a", 1.6));
  const sole = new THREE.DirectionalLight("#fff1d6", 2.2);
  sole.position.set(estensione * 0.6, estensione, estensione * 0.4);
  sole.castShadow = true;
  sole.shadow.mapSize.set(MOBILE ? 1024 : 2048, MOBILE ? 1024 : 2048);
  Object.assign(sole.shadow.camera, { left: -estensione * 1.3, right: estensione * 1.3, top: estensione * 1.3, bottom: -estensione * 1.3, near: 1, far: estensione * 5 });
  scene.add(sole);

  // --- utilità (condivise con il mondo: landscape.ts)
  const kit = creaKit();
  const { mat, mesh, box, tex, scuro, etichetta, albero } = kit;
  // D3: seme dalla città; edifici e paesaggio usano due flussi separati
  const rnd = creaRng(hashSeme(citta.id));

  // facciata di un piano: muro + finestre + fascia nel colore del progetto
  function facciata(def: DefStile, colore: string, acceso: boolean, larghezza: number, stile: Stile, forma: FormaPalazzo = "blocco") {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 32;
    const x = c.getContext("2d")!;
    if (def.amplificato) { facciataAmplificata(x, def, colore, acceso, larghezza, forma); return tex(c); }
    x.fillStyle = def.muro ?? colore; x.fillRect(0, 0, 128, 32);
    if (stile === "montagna") { x.fillStyle = "rgba(0,0,0,0.12)"; for (let i = 0; i < 32; i += 6) x.fillRect(0, i, 128, 1); }
    if (stile === "arte") { x.fillStyle = scuro(colore, 1.25); x.beginPath(); x.arc(110, 26, 14, 0, Math.PI * 2); x.fill(); }
    const n = Math.max(2, Math.round(larghezza * 0.9));
    const pw = 128 / n;
    for (let i = 0; i < n; i++) {
      x.fillStyle = acceso ? (rnd() > 0.2 ? def.finestraAccesa : scuro(def.finestraAccesa, 0.9)) : def.finestraSpenta;
      if (stile === "arte" || stile === "mare") { x.beginPath(); x.roundRect(i * pw + pw * 0.22, 7, pw * 0.56, 16, [6, 6, 0, 0]); x.fill(); }
      else x.fillRect(i * pw + pw * (stile === "tech" ? 0.08 : 0.22), 8, pw * (stile === "tech" ? 0.84 : 0.56), 15);
      if (stile === "montagna" || stile === "campagna") { x.fillStyle = def.bordo; x.fillRect(i * pw + pw * 0.14, 8, pw * 0.08, 15); x.fillRect(i * pw + pw * 0.78, 8, pw * 0.08, 15); }
    }
    // fascia: nelle case con muro fisso è nel colore del progetto, così restano riconoscibili
    x.fillStyle = def.muro ? colore : def.bordo;
    x.fillRect(0, 28, 128, 4);
    if (stile === "tech") { x.fillStyle = def.bordo; x.fillRect(0, 0, 128, 2); }
    return tex(c);
  }

  // facciate degli stili nuovi (R11, C11.8): solo canvas, nessuna immagine esterna
  function facciataAmplificata(x: CanvasRenderingContext2D, def: DefStile, colore: string, acceso: boolean, larghezza: number, forma: FormaPalazzo) {
    const tipo = forma === "isba" ? "isba" : def.amplificato!.facciata;
    const n = Math.max(2, Math.round(larghezza * 0.9)), pw = 128 / n;
    const fin = () => acceso ? (rnd() > 0.2 ? def.finestraAccesa : scuro(def.finestraAccesa, 0.85)) : def.finestraSpenta;
    const arco = (cx: number, y: number, lw: number, h: number, punta: boolean) => {
      x.beginPath(); x.moveTo(cx - lw / 2, y + h); x.lineTo(cx - lw / 2, y + lw / 2);
      if (punta) { x.quadraticCurveTo(cx - lw / 2, y, cx, y - 3); x.quadraticCurveTo(cx + lw / 2, y, cx + lw / 2, y + lw / 2); }
      else x.arc(cx, y + lw / 2, lw / 2, Math.PI, 0);
      x.lineTo(cx + lw / 2, y + h); x.closePath(); x.fill();
    };
    x.fillStyle = def.muro ?? colore; x.fillRect(0, 0, 128, 32);
    if (tipo === "fango") {
      for (let k = 0; k < 9; k++) { x.fillStyle = "rgba(90,45,15,0.16)"; x.beginPath(); x.arc(rnd() * 128, rnd() * 28, 2 + rnd() * 4, 0, Math.PI * 2); x.fill(); }
      x.fillStyle = def.bordo; // mura decorate: fregio a denti di sega
      for (let i = 0; i < 128; i += 8) { x.beginPath(); x.moveTo(i, 5); x.lineTo(i + 4, 0); x.lineTo(i + 8, 5); x.fill(); }
      for (let i = 0; i < n; i++) { x.fillStyle = fin(); arco(i * pw + pw / 2, 10, pw * 0.34, 13, false); }
    } else if (tipo === "ghiaccio") {
      const gr = x.createLinearGradient(0, 0, 0, 32); gr.addColorStop(0, "#f4fbff"); gr.addColorStop(1, def.muro ?? "#dff2fb");
      x.fillStyle = gr; x.fillRect(0, 0, 128, 32);
      x.fillStyle = "rgba(80,150,200,0.35)"; // blocchi di ghiaccio
      x.fillRect(0, 15, 128, 1); x.fillRect(0, 0, 128, 1);
      for (let i = 0; i < 128; i += 16) { x.fillRect(i, 0, 1, 15); x.fillRect(i + 8, 15, 1, 13); }
      if (forma !== "igloo") for (let i = 0; i < n; i++) { x.fillStyle = fin(); x.fillRect(i * pw + pw * 0.36, 5, pw * 0.28, 19); }
      else { x.fillStyle = fin(); x.fillRect(60, 14, 8, 6); }
    } else if (tipo === "legno-rosso") {
      for (let i = 0; i < n; i++) {
        x.fillStyle = fin(); x.fillRect(i * pw + pw * 0.2, 7, pw * 0.6, 16);
        x.fillStyle = scuro(def.bordo, 0.7); // grata della finestra
        x.fillRect(i * pw + pw * 0.2, 14, pw * 0.6, 1.5); x.fillRect(i * pw + pw * 0.5 - 0.7, 7, 1.5, 16);
        x.fillStyle = def.bordo; x.fillRect(i * pw, 0, 5, 28); // colonne rosse
      }
      x.fillStyle = scuro(def.bordo, 0.8); x.fillRect(0, 0, 128, 3);
    } else if (tipo === "fasce") {
      x.fillStyle = def.bordo; x.fillRect(0, 0, 128, 28); // mattoni rossi del Cremlino, cornici bianche
      x.fillStyle = "rgba(0,0,0,0.1)"; for (let i = 4; i < 28; i += 4) x.fillRect(0, i, 128, 1);
      x.fillStyle = def.muro ?? "#f4efe6"; x.fillRect(0, 0, 128, 3); x.fillRect(0, 22, 128, 3);
      for (let i = 0; i < n; i++) {
        x.fillStyle = def.muro ?? "#fff"; arco(i * pw + pw / 2, 5, pw * 0.48, 16, false);
        x.fillStyle = fin(); arco(i * pw + pw / 2, 7, pw * 0.32, 13, false);
      }
    } else if (tipo === "isba") {
      x.fillStyle = "#8a5a36"; x.fillRect(0, 0, 128, 28); // tronchi orizzontali
      x.fillStyle = "rgba(40,20,5,0.35)"; for (let i = 3; i < 28; i += 5) x.fillRect(0, i, 128, 1.5);
      for (let i = 0; i < n; i++) {
        const cx = i * pw + pw / 2, lw = pw * 0.42;
        x.fillStyle = "#f2ede1"; x.fillRect(cx - lw / 2 - 2, 8, lw + 4, 17); // cornice intagliata
        x.beginPath(); x.moveTo(cx - lw / 2 - 3, 8); x.lineTo(cx, 3); x.lineTo(cx + lw / 2 + 3, 8); x.fill();
        x.fillStyle = fin(); x.fillRect(cx - lw / 2, 10, lw, 13);
      }
    } else if (tipo === "vetro-specchio") {
      const m0 = def.muro ?? "#7f9fb8";
      const gr = x.createLinearGradient(0, 0, 128, 32); gr.addColorStop(0, m0); gr.addColorStop(0.55, "#d9ecf7"); gr.addColorStop(1, scuro(m0, 0.7));
      x.fillStyle = gr; x.fillRect(0, 0, 128, 28);
      for (let i = 0; i < n * 2; i++) {
        if (acceso && rnd() > 0.45) { x.fillStyle = def.finestraAccesa; x.fillRect(i * pw / 2 + 1, 3, pw / 2 - 2, 22); }
        x.fillStyle = def.bordo; x.fillRect(i * pw / 2, 0, 1.2, 28);
      }
      x.fillStyle = def.bordo; x.fillRect(0, 13, 128, 1); x.fillRect(0, 0, 128, 1.5);
    } else {
      // pietra: conci, archi a tutto sesto (romano, rinascimentale) o a sesto acuto (gotico)
      x.fillStyle = "rgba(90,70,40,0.18)";
      for (let r = 0; r < 4; r++) { x.fillRect(0, r * 7, 128, 1); for (let i = (r % 2) * 8; i < 128; i += 16) x.fillRect(i, r * 7, 1, 7); }
      for (let i = 0; i < n; i++) {
        x.fillStyle = scuro(def.muro ?? "#e6d3b0", 0.85); arco(i * pw + pw / 2, 5, pw * 0.5, 19, forma === "gotico");
        x.fillStyle = fin(); arco(i * pw + pw / 2, 7, pw * 0.36, 17, forma === "gotico");
      }
      if (forma === "rinascimentale") { x.fillStyle = def.bordo; x.fillRect(0, 0, 128, 2); }
    }
    // fascia nel colore del progetto: il palazzo resta riconoscibile come negli altri stili
    x.fillStyle = colore; x.fillRect(0, 28, 128, 4);
  }

  // geometrie unitarie condivise per i particolari ripetuti (InstancedMesh, C11.8)
  const GEO = {
    cubo: new THREE.BoxGeometry(1, 1, 1),
    cil: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
    cono: new THREE.ConeGeometry(0.5, 1, 6),
    sfera: new THREE.SphereGeometry(0.5, 8, 6),
    arco: new THREE.TorusGeometry(0.5, 0.07, 5, 10, Math.PI),
    // gronda di pagoda: falda quadrata a tronco di piramide
    gronda: new THREE.CylinderGeometry(0.36, 0.78, 0.42, 4, 1).rotateY(Math.PI / 4),
    // punta della gronda rivolta in alto e verso l'esterno (+x)
    punta: new THREE.ConeGeometry(0.09, 0.55, 5).rotateZ(-0.9),
    // cipolla: profilo di rotazione, altezza 1, raggio massimo 0.5
    cipolla: new THREE.LatheGeometry([[0, 0], [0.36, 0.06], [0.5, 0.3], [0.44, 0.55], [0.2, 0.8], [0.04, 0.95], [0, 1]].map(([a, b]) => new THREE.Vector2(a, b)), 14),
  };
  /** Particolari ripetuti: voci [x, y, z, sx, sy, sz, rotY?] in un'unica InstancedMesh. */
  function ripeti(parent: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, voci: number[][]) {
    if (!voci.length) return;
    const im = new THREE.InstancedMesh(geo, m, voci.length);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), U = new THREE.Vector3(0, 1, 0);
    voci.forEach(([px, py, pz, sx, sy, sz, ry = 0], i) => im.setMatrixAt(i, M.compose(V.set(px, py, pz), Q.setFromAxisAngle(U, ry), S.set(sx, sy, sz))));
    im.instanceMatrix.needsUpdate = true;
    im.castShadow = true; im.receiveShadow = true;
    im.computeBoundingSphere();
    parent.add(im);
  }
  /** Elementi equidistanti sui quattro lati di un quadrato di lato w, a distanza off dal centro. */
  function perimetro(w: number, off: number, passo: number, y: number, sx: number, sy: number, sz: number): number[][] {
    const n = Math.max(2, Math.round(w / passo)), v: number[][] = [];
    for (let i = 0; i < n; i++) {
      const t = -w / 2 + (w * (i + 0.5)) / n;
      v.push([t, y, off, sx, sy, sz], [t, y, -off, sx, sy, sz], [off, y, t, sz, sy, sx], [-off, y, t, sz, sy, sx]);
    }
    return v;
  }
  /** Su mobile i particolari ripetuti si dimezzano. */
  const dimezza = <T,>(v: T[]) => (MOBILE ? v.filter((_, i) => i % 2 === 0) : v);
  const ANGOLI = [[-1, -1], [1, -1], [-1, 1], [1, 1]];

  /**
   * Sagome degli stili nuovi intorno alla pila di piani (l'altezza resta quella di altezza.ts, R8):
   * restituisce quanto la sagoma aggiunge sopra la cima.
   */
  function sagoma(forma: FormaPalazzo, def: DefStile, corpo: THREE.Object3D, w: number, previsti: number, cima: number, colore: string, lv: number): number {
    const decori = def.amplificato?.decori ?? [];
    const y0 = BASE_PIANI, h2 = Math.max(0.2, Math.min(cima, y0 + FH * 2) - y0);
    switch (forma) {
      case "capanna": {
        const cono = mesh(new THREE.ConeGeometry(w / 2 + 0.55, 1.3, MOBILE ? 10 : 16), mat(def.coloreTetto)); cono.position.y = cima + 0.65; corpo.add(cono);
        const porta = box(0.7, 1.1, 0.1, mat("#3a2414")); porta.position.set(0, y0 + 0.55, w / 2 + 0.05); corpo.add(porta);
        return 1.3;
      }
      case "igloo": {
        const cal = mesh(new THREE.SphereGeometry(w / 2 + 0.04, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat("#f4fbff")); cal.position.y = cima; corpo.add(cal);
        const tun = mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.2, 10, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), mat("#e9f6fd"));
        tun.position.set(0, y0, w / 2 + 0.4); corpo.add(tun);
        return w / 2;
      }
      case "torre-ghiaccio":
        ripeti(corpo, GEO.cono, mat("#bfe9fb", { transparent: true, opacity: 0.8, emissive: new THREE.Color("#12405a") }),
          ANGOLI.map(([sx, sz]) => [sx * w * 0.42, cima + 0.6, sz * w * 0.42, 0.45, 1.2, 0.45]));
        return 0.6;
      case "pagoda": {
        const tegole = mat(def.coloreTetto), rosso = mat(def.bordo);
        const idx = Array.from({ length: previsti }, (_, i) => i).filter((i) => !MOBILE || previsti <= 4 || i % 2 === 1 || i === previsti - 1);
        const quote = idx.map((i) => y0 + FH * (i + 1) - 0.05).filter((q) => q <= cima + 0.01);
        ripeti(corpo, GEO.gronda, tegole, quote.map((q) => [0, q, 0, w + 0.9, 1, w + 0.9]));
        const punte: number[][] = [];
        for (const q of quote) for (let k = 0; k < 4; k++) {
          const a = Math.PI / 4 + (k * Math.PI) / 2, r = (w + 0.9) * 0.55;
          punte.push([Math.cos(a) * r, q - 0.1, Math.sin(a) * r, 1, 1, 1, -a]);
        }
        ripeti(corpo, GEO.punta, tegole, punte);
        ripeti(corpo, GEO.cil, rosso, ANGOLI.map(([sx, sz]) => [sx * (w / 2 + 0.1), y0 + h2 / 2, sz * (w / 2 + 0.1), 0.28, h2, 0.28]));
        if (decori.includes("lanterna")) {
          ripeti(corpo, GEO.sfera, mat("#e8402e", { emissive: new THREE.Color("#7a1208") }), dimezza(punte).map(([px, py, pz]) => [px * 0.9, py - 0.45, pz * 0.9, 0.32, 0.4, 0.32]));
        }
        return 0;
      }
      case "isba": {
        const n = Math.max(1, Math.round((cima - y0) / 0.6));
        ripeti(corpo, GEO.cil, mat("#6e4528"), dimezza(Array.from({ length: n }, (_, i) => i)).flatMap((i) =>
          ANGOLI.map(([sx, sz]) => [sx * (w / 2 + 0.05), y0 + 0.3 + i * 0.6, sz * (w / 2 + 0.05), 0.3, 0.3, 0.3]))); // teste dei tronchi
        const corn = box(w + 0.5, 0.25, w + 0.5, mat("#f2ede1")); corn.position.y = cima + 0.12; corpo.add(corn);
        return 0.25;
      }
      case "cremlino": {
        const rosso = mat(def.bordo);
        ripeti(corpo, GEO.cubo, rosso, dimezza(perimetro(w, w / 2 - 0.12, 0.7, cima + 0.25, 0.32, 0.5, 0.24))); // merli
        const torri = ANGOLI.map(([sx, sz]) => [sx * (w / 2 + 0.1), (cima + 0.8) / 2, sz * (w / 2 + 0.1), 0.8, cima + 0.8, 0.8]);
        ripeti(corpo, GEO.cubo, rosso, torri);
        ripeti(corpo, GEO.cono, mat("#2f7d5b"), torri.map(([px, , pz]) => [px, cima + 1.45, pz, 0.95, 1.3, 0.95, Math.PI / 4])); // torri a tenda
        return 0.5;
      }
      case "grattacielo": {
        const acciaio = mat("#d7dde3");
        ripeti(corpo, GEO.cubo, acciaio, ANGOLI.map(([sx, sz]) => [sx * w / 2, y0 + (cima - y0) / 2, sz * w / 2, 0.18, cima - y0, 0.18]));
        const coron = box(w * 0.8, 0.5, w * 0.8, acciaio); coron.position.y = cima + 0.25; corpo.add(coron);
        if (decori.includes("insegna") && lv >= 2) {
          const hi = Math.min(2.4, cima - y0);
          const ins = box(0.16, hi, 0.9, mat(colore, { emissive: new THREE.Color(colore), emissiveIntensity: 0.6 }));
          ins.position.set(w / 2 + 0.12, y0 + hi / 2 + 0.3, w / 2 - 0.6); corpo.add(ins);
        }
        return 0.5;
      }
      case "romano":
      case "rinascimentale": {
        const marmo = mat("#f3ecde");
        const n = Math.max(3, Math.round(w / 0.9) + 1), passo = w / (n - 1);
        const col = Array.from({ length: n }, (_, i) => [-w / 2 + passo * i, y0 + h2 / 2, w / 2 + 0.45, 0.32, h2, 0.32]);
        ripeti(corpo, GEO.cil, marmo, col);
        if (forma === "rinascimentale") ripeti(corpo, GEO.arco, marmo, col.slice(1).map(([px], i) => [(px + col[i][0]) / 2, y0 + h2 - passo / 2 - 0.1, w / 2 + 0.45, passo, passo, 1])); // loggia
        const trab = box(w + 0.5, 0.3, 0.8, marmo); trab.position.set(0, y0 + h2 + 0.15, w / 2 + 0.35); corpo.add(trab);
        return 0;
      }
      case "gotico": {
        const pietra = mat(scuro(def.muro ?? "#e6d3b0", 0.9));
        const pin = ANGOLI.map(([sx, sz]) => [sx * (w / 2 + 0.05), cima + 0.4, sz * (w / 2 + 0.05)]);
        ripeti(corpo, GEO.cubo, pietra, pin.map(([px, py, pz]) => [px, py, pz, 0.3, 0.8, 0.3]));
        ripeti(corpo, GEO.cono, pietra, pin.map(([px, py, pz]) => [px, py + 0.9, pz, 0.32, 1.1, 0.32])); // guglie
        const rr = Math.min(0.9, w * 0.22);
        const rosone = mesh(new THREE.CircleGeometry(rr, 16), mat(colore, { emissive: new THREE.Color(colore), emissiveIntensity: 0.25 }), false);
        rosone.position.set(0, Math.max(y0 + 0.8, cima - FH * 0.55), w / 2 + 0.02); corpo.add(rosone);
        const anello = mesh(new THREE.RingGeometry(rr, rr * 1.18, 16), pietra, false);
        anello.position.copy(rosone.position); anello.position.z += 0.01; corpo.add(anello);
        return 1.4;
      }
      case "blocco":
        if (def.amplificato?.facciata === "fango") {
          // casa di fango a più piani: travi sporgenti (toron) e pinnacoli arrotondati
          const travi: number[][] = [];
          for (let q = y0 + FH * 0.8; q < cima; q += FH * (MOBILE ? 2 : 1)) travi.push(...perimetro(w, w / 2 + 0.15, 1.1, q, 0.12, 0.12, 0.5));
          ripeti(corpo, GEO.cubo, mat("#6e4528"), travi);
          ripeti(corpo, GEO.cono, mat(def.muro ?? "#b9743f"), ANGOLI.map(([sx, sz]) => [sx * w * 0.42, cima + 0.4, sz * w * 0.42, 0.5, 0.8, 0.5]));
          return 0.4;
        }
        return 0;
    }
    return 0;
  }

  /** Decori sul lotto (C11.1–C11.6), nell'angolo posteriore destro libero da gru, coni, bandiera e lampadina. */
  function decoriLotto(def: DefStile, g: THREE.Object3D, w: number, lv: number) {
    const decori = def.amplificato?.decori ?? [];
    const ax = w / 2 + 0.9, az = -w / 2 - 0.9;
    if (decori.includes("boma") && lv <= 1) {
      const pali: number[][] = [];
      const r = w / 2 + 1.25, n = MOBILE ? 14 : 28;
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; if (Math.abs(a - Math.PI / 2) > 0.35) pali.push([Math.cos(a) * r, 0.45, Math.sin(a) * r, 0.1, 0.9, 0.1]); }
      ripeti(g, GEO.cil, mat("#7a5634"), pali);
    }
    if (decori.includes("granaio") && lv >= 2) {
      const c = mesh(GEO.cil, mat("#b9743f")); c.scale.set(0.9, 1, 0.9); c.position.set(ax, 0.9, az); g.add(c);
      const t = mesh(GEO.cono, mat(def.coloreTetto)); t.scale.set(1.2, 0.8, 1.2); t.position.set(ax, 1.8, az); g.add(t);
    }
    if (decori.includes("stagno") && lv >= 2) {
      const s = mesh(new THREE.CircleGeometry(0.75, 14), mat("#4aa6dd", { emissive: new THREE.Color("#0a2a40") }), false);
      s.rotation.x = -Math.PI / 2; s.position.set(ax, 0.2, az); g.add(s);
    }
    if (decori.includes("paifang") && lv >= 2) {
      const pg = new THREE.Group(), lw = Math.max(2.2, w * 0.7);
      ripeti(pg, GEO.cil, mat(def.bordo), [[-lw / 2, 1.2, 0, 0.22, 2.4, 0.22], [lw / 2, 1.2, 0, 0.22, 2.4, 0.22]]);
      const trave = box(lw + 0.5, 0.18, 0.3, mat(def.bordo)); trave.position.y = 2.15; pg.add(trave);
      const tet = mesh(GEO.gronda, mat(def.coloreTetto)); tet.scale.set(lw + 1, 0.8, 0.9); tet.position.y = 2.55; pg.add(tet);
      pg.position.set(-0.2, 0.18, w / 2 + 1.25); g.add(pg);
    }
    if (decori.includes("lampione")) {
      const lamp = [[-(w / 2 + 1.1), 0], [w / 2 + 1.1, 0]];
      ripeti(g, GEO.cil, mat("#2c2c30"), lamp.map(([px, pz]) => [px, 1.2, pz, 0.08, 2.4, 0.08]));
      ripeti(g, GEO.sfera, mat("#fff2c4", { emissive: new THREE.Color("#a07a20") }), lamp.map(([px, pz]) => [px, 2.5, pz, 0.35, 0.35, 0.35]));
    }
    if (decori.includes("statua") && lv >= 2) {
      const marmo = mat("#f1ece2");
      const ped = box(0.8, 0.7, 0.8, mat("#cfc6b4")); ped.position.set(ax, 0.53, az); g.add(ped);
      const fig = mesh(GEO.cil, marmo); fig.scale.set(0.32, 1.1, 0.32); fig.position.set(ax, 1.43, az); g.add(fig);
      const testa = mesh(GEO.sfera, marmo); testa.scale.setScalar(0.32); testa.position.set(ax, 2.15, az); g.add(testa);
    }
  }

  /** Gru, impalcature, antenna e asta per stile (C11.7): forme di sempre, materiali dello stile. */
  const ATTREZZI = { legno: { gru: "#8a5a2b" }, ghiaccio: { gru: "#9fd6ee" } } as const;
  const ANTENNA: Partial<Record<Stile, string>> = { savana: "#7a5634", polo: "#bfe9fb", cinese: "#e3b23c", russo: "#e3b23c", americano: "#e6e9ec", italiano: "#b08d57" };

  function cartello(simbolo: string, colore: string) {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 96;
    const x = c.getContext("2d")!;
    x.fillStyle = "#fffaf0"; x.fillRect(0, 0, 128, 96);
    x.fillStyle = colore; x.fillRect(0, 0, 128, 10);
    x.fillStyle = "#1f2a33"; x.font = "800 60px sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText(simbolo, 64, 56);
    return new THREE.MeshLambertMaterial({ map: tex(c) });
  }

  // tetto in base allo stile (o all'accento, nelle città fuse)
  function tetto(def: DefStile, stile: Stile, w: number, y: number, colore: string, lv: number): { g: THREE.Group; h: number } {
    const g = new THREE.Group();
    const t = tettoDi(def, lv);
    if (def.amplificato || ["paglia", "igloo", "ghiaccio", "pagoda", "cipolla", "gradoni", "timpano"].includes(t)) {
      const h = tettoNuovo(g, def, t, w, y, colore);
      if (h !== null) return { g, h };
    }
    if (t === "spiovente") {
      const r = mesh(new THREE.CylinderGeometry(0.01, (w + 0.8) * 0.72, 2.2, 4, 1), mat(def.coloreTetto));
      r.rotation.y = Math.PI / 4; r.position.y = y + 1.1; g.add(r);
      if (stile === "montagna" || def.amplificato?.neve) {
        const neve = mesh(new THREE.CylinderGeometry(0.01, (w + 0.8) * 0.36, 1.1, 4, 1), mat("#f5f7fa"));
        neve.rotation.y = Math.PI / 4; neve.position.y = y + 1.66; g.add(neve);
      } else {
        const camino = box(0.5, 1.2, 0.5, mat(def.bordo)); camino.position.set(w * 0.25, y + 1.3, w * 0.15); g.add(camino);
      }
    } else if (t === "cupola") {
      const c = mesh(new THREE.SphereGeometry(w * 0.48, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(def.coloreTetto));
      c.position.y = y; g.add(c);
      const punta = mesh(new THREE.ConeGeometry(0.2, 0.9, 8), mat(colore)); punta.position.y = y + w * 0.48 + 0.4; g.add(punta);
    } else if (t === "vetro") {
      const p = mesh(new THREE.CylinderGeometry(0.01, w * 0.68, 1.6, 4, 1), new THREE.MeshLambertMaterial({ color: def.coloreTetto, transparent: true, opacity: 0.55, emissive: new THREE.Color("#0b4a5a") }));
      p.rotation.y = Math.PI / 4; p.position.y = y + 0.8; g.add(p);
      const base = box(w + 0.3, 0.2, w + 0.3, mat("#1a2333")); base.position.y = y + 0.1; g.add(base);
    } else if (t === "terrazza") {
      const lastra = box(w + 0.5, 0.25, w + 0.5, mat(def.coloreTetto)); lastra.position.y = y + 0.12; g.add(lastra);
      const parap = box(w + 0.5, 0.4, 0.12, mat(def.bordo)); parap.position.set(0, y + 0.45, (w + 0.5) / 2); g.add(parap);
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const pal = box(0.1, 1.2, 0.1, mat("#ffffff")); pal.position.set(sx * w * 0.3, y + 0.85, sz * w * 0.3); g.add(pal);
      }
      const perg = box(w * 0.7, 0.08, w * 0.7, mat("#c9a46a")); perg.position.y = y + 1.45; g.add(perg);
      const ombr = mesh(new THREE.ConeGeometry(0.8, 0.4, 8), mat(colore)); ombr.position.set(-w * 0.15, y + 1.1, w * 0.1); g.add(ombr);
    } else {
      const tt = box(w + 0.4, 0.35, w + 0.4, mat(def.coloreTetto)); tt.position.y = y + 0.17; g.add(tt);
      const giardino = box(w * 0.6, 0.2, w * 0.6, mat("#5d9c4f")); giardino.position.y = y + 0.45; g.add(giardino);
    }
    return { g, h: t === "spiovente" ? 2.3 : t === "cupola" ? w * 0.5 + 0.8 : 1.4 };
  }

  /** Tetti degli stili nuovi (R11); null = usa il tetto classico dello stesso nome. */
  function tettoNuovo(g: THREE.Group, def: DefStile, t: string, w: number, y: number, colore: string): number | null {
    switch (t) {
      case "paglia": {
        const c = mesh(new THREE.ConeGeometry(w * 0.78 + 0.5, 2.1, MOBILE ? 8 : 14), mat(def.coloreTetto)); c.position.y = y + 1.05; g.add(c);
        const ciuffo = mesh(GEO.cono, mat(scuro(def.coloreTetto, 0.8))); ciuffo.scale.set(0.5, 0.6, 0.5); ciuffo.position.y = y + 2.3; g.add(ciuffo);
        return 2.5;
      }
      case "igloo": {
        const c = mesh(new THREE.SphereGeometry(w * 0.55, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat("#f4fbff")); c.position.y = y; g.add(c);
        return w * 0.55;
      }
      case "ghiaccio": {
        const gh = mat(def.coloreTetto, { transparent: true, opacity: 0.8, emissive: new THREE.Color("#12405a") });
        const base = box(w + 0.3, 0.25, w + 0.3, gh); base.position.y = y + 0.12; g.add(base);
        const cr = mesh(new THREE.OctahedronGeometry(1, 0), gh); cr.scale.set(w * 0.32, 1.6, w * 0.32); cr.position.y = y + 1.6; g.add(cr);
        ripeti(g, GEO.cono, gh, [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([sx, sz]) => [sx * w * 0.3, y + 0.8, sz * w * 0.3, 0.4, 1.1, 0.4]));
        return 3.2;
      }
      case "pagoda": {
        const tg = mat(def.coloreTetto);
        ripeti(g, GEO.gronda, tg, [[0, y + 0.2, 0, w + 1.4, 1.1, w + 1.4], [0, y + 1.0, 0, w * 0.75 + 0.8, 1, w * 0.75 + 0.8]]);
        const tam = box(w * 0.5, 0.6, w * 0.5, mat(def.bordo)); tam.position.y = y + 0.65; g.add(tam);
        ripeti(g, GEO.punta, tg, [0, 1, 2, 3].map((k) => { const a = Math.PI / 4 + (k * Math.PI) / 2, r = (w + 1.4) * 0.55; return [Math.cos(a) * r, y + 0.1, Math.sin(a) * r, 1.3, 1.3, 1.3, -a]; }));
        const pin = mesh(GEO.cono, mat("#e3b23c")); pin.scale.set(0.25, 1.2, 0.25); pin.position.y = y + 1.8; g.add(pin);
        return 2.4;
      }
      case "cipolla": {
        const r = w * 0.36;
        const tam = mesh(GEO.cil, mat("#f4efe6")); tam.scale.set(r * 1.4, 0.9, r * 1.4); tam.position.y = y + 0.45; g.add(tam);
        const cup = mesh(GEO.cipolla, mat(colore)); cup.scale.set(r * 2.2, r * 2.6, r * 2.2); cup.position.y = y + 0.9; g.add(cup);
        const ang = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
        ripeti(g, GEO.cil, mat("#f4efe6"), ang.map(([sx, sz]) => [sx * w * 0.36, y + 0.35, sz * w * 0.36, 0.5, 0.7, 0.5]));
        ripeti(g, GEO.cipolla, mat(def.coloreTetto), ang.map(([sx, sz]) => [sx * w * 0.36, y + 0.7, sz * w * 0.36, 0.7, 0.9, 0.7]));
        const croce = box(0.08, 0.8, 0.08, mat("#e3b23c")); croce.position.y = y + 0.9 + r * 2.6 + 0.35; g.add(croce);
        return 0.9 + r * 2.6 + 0.8;
      }
      case "gradoni": {
        const m = mat(def.coloreTetto);
        [0.82, 0.62, 0.42].forEach((k, i) => { const b = box(w * k, 1, w * k, m); b.position.y = y + 0.5 + i; g.add(b); });
        const gug = mesh(GEO.cono, mat("#e6e9ec")); gug.scale.set(0.5, 2, 0.5); gug.position.y = y + 4; g.add(gug);
        return 5;
      }
      case "timpano": {
        const W = w + 0.4, H = 1.1;
        const sh = new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(0, H)]);
        const tp = mesh(new THREE.ExtrudeGeometry(sh, { depth: w + 0.4, bevelEnabled: false }).translate(0, 0, -(w + 0.4) / 2), mat(def.coloreTetto));
        tp.position.y = y + 0.25; g.add(tp);
        const corn = box(w + 0.6, 0.25, w + 0.6, mat("#f3ecde")); corn.position.y = y + 0.12; g.add(corn);
        return H + 0.3;
      }
      case "cupola": {
        if (!def.amplificato) return null;
        // cupola rinascimentale: tamburo, calotta e lanterna
        const tam = mesh(GEO.cil, mat("#f3ecde")); tam.scale.set(w * 0.8, 0.9, w * 0.8); tam.position.y = y + 0.45; g.add(tam);
        const c = mesh(new THREE.SphereGeometry(w * 0.4, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(def.coloreTetto)); c.scale.y = 1.25; c.position.y = y + 0.9; g.add(c);
        const lan = mesh(GEO.cil, mat("#f3ecde")); lan.scale.set(0.5, 0.7, 0.5); lan.position.y = y + 0.9 + w * 0.5 + 0.3; g.add(lan);
        return 0.9 + w * 0.5 + 0.7;
      }
    }
    return null;
  }

  // --- terreno
  const prato = new THREE.Mesh(new THREE.CircleGeometry(estensione * 3, 64), mat(base.terreno));
  prato.rotation.x = -Math.PI / 2; prato.receiveShadow = true; scene.add(prato);

  const lampeggianti: THREE.Object3D[] = [], gru: THREE.Object3D[] = [], crescita: THREE.Group[] = [], avvisi: THREE.Object3D[] = [];

  const monumenti: MonumentoScena[] = [];

  function edificio(p: Progetto, wBase: number) {
    const stile: Stile = p.stile ?? stileCitta[0];
    const def = STILI[stile];
    const defTetto = p.accento ? STILI[p.accento] : def;
    const stileTetto = p.accento ?? stile;
    const g = new THREE.Group();
    const colore = p.colore;
    const corpo = new THREE.Group(); g.add(corpo);
    const m = mp[p.id] ?? { aperte: 0, fatte: 0 };
    const dp = datiPila(p, piano.palazzi[p.id], m.aperte);
    const lv = dp.effettivo; // gru, tetto, antenna, bandiera e coni seguono il livello effettivo (C8.5)
    let w = wBase;
    let altezza: number;

    if (eMonumento(p, citta.tipo)) {
      // città attività: il monumento cresce con le milestone fatte (o con le fonti, se il contesto non è valido)
      const lato = 7.6;
      const lotto = box(lato, 0.18, lato, mat(def.piazza)); lotto.position.y = 0.09; g.add(lotto);
      const bordo = box(lato + 0.2, 0.12, 0.3, mat(colore)); bordo.position.set(0, 0.12, lato / 2); g.add(bordo);
      const mon = creaMonumento(kit, p.monumento ?? monumentoDi(p, citta), {
        scala: scalaMonumento(m.fatte, p.fonti.length, !!citta.contesto?.dati?.valido),
        colore,
        mobile: MOBILE,
      });
      mon.gruppo.position.y = 0.18;
      corpo.add(mon.gruppo);
      monumenti.push(mon);
      crescita.push(corpo);
      w = lato - 3;
      altezza = mon.altezza + 0.18 + 0.6;
    } else {
      const lotto = box(w + 3, 0.18, w + 3, mat(lv === 0 ? scuro(def.terreno, 1.05) : def.piazza)); lotto.position.y = 0.09; g.add(lotto);
      const bordo = box(w + 3.2, 0.12, 0.3, mat(colore)); bordo.position.set(0, 0.12, (w + 3) / 2); g.add(bordo);
      const piani = dp.previsti;
      if (piani === 0) {
        const palo = box(0.15, 2.2, 0.15, mat("#7a5634")); palo.position.set(0, 1.1, 0); g.add(palo);
        const cart = box(1.8, 1.3, 0.1, cartello("?", colore)); cart.position.set(0, 2.4, 0.1); g.add(cart);
        for (let i = 0; i < 3; i++) g.add(albero(def.albero, -w / 2 + rnd() * w, -w / 2 + rnd() * w * 0.6, 0.6 + rnd() * 0.3));
        altezza = 3.4;
      } else {
        const fond = box(w + 0.6, 0.5, w + 0.6, mat(stile === "montagna" ? "#8c8a84" : "#a7a39b")); fond.position.y = 0.43; corpo.add(fond);
        // D7: piani fatti accesi, piani in corso spenti; un materiale acceso e uno spento per palazzo
        const top = mat(scuro(def.muro ?? colore));
        // stili nuovi (R11): la sagoma cambia con la fascia di livello, la pila di piani resta quella di R8
        const forma = formaDi(def, lv), amp = def.amplificato;
        const vetroso = forma === "torre-ghiaccio";
        const acceso = new THREE.MeshLambertMaterial({
          map: facciata(def, colore, true, w, stile, forma),
          emissive: new THREE.Color(stile === "tech" ? "#06303a" : vetroso ? "#12405a" : "#3a2a08"),
          ...(vetroso ? { transparent: true, opacity: 0.88 } : {}),
        });
        if (amp?.facciata === "vetro-specchio") { acceso.emissive.set("#ffffff"); acceso.emissiveMap = acceso.map; acceso.emissiveIntensity = 0.28; } // piani illuminati
        const spento = () => new THREE.MeshLambertMaterial({ map: facciata(def, colore, false, w, stile, forma), ...(vetroso ? { transparent: true, opacity: 0.8 } : {}) });
        const attrezzi = amp?.attrezzi ? ATTREZZI[amp.attrezzi] : null;
        const y = pilaPiani(kit, corpo, w, dp, { acceso, spento, top }, MOBILE, { tondo: forma === "capanna" || forma === "igloo", stile, geoBox: GEO.cubo });
        altezza = y + (amp ? sagoma(forma, def, corpo, w, piani, y, colore, lv) : 0);
        if (amp) decoriLotto(def, g, w, lv);
        const coloreGru = attrezzi?.gru ?? "#f2b632";
        if (lv <= 2) for (let i = 0; i < 3; i++) {
          const cono = mesh(new THREE.ConeGeometry(0.25, 0.6, 10), mat("#ff7a1a"));
          cono.position.set(w / 2 + 1 - i * 0.7, 0.48, w / 2 + 1.1); g.add(cono);
        }
        if (lv >= 2) {
          const n = Math.min(MOBILE ? 3 : 6, 2 + piani);
          for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2 + 0.4;
            g.add(albero(def.albero, Math.cos(a) * (w / 2 + 1.1), Math.sin(a) * (w / 2 + 1.1), 0.55));
          }
        }
        if (lv === 3) {
          const cg = new THREE.Group();
          const torre = box(0.35, altezza + 4, 0.35, mat(coloreGru)); torre.position.y = (altezza + 4) / 2; cg.add(torre);
          const braccio = new THREE.Group(); braccio.position.y = altezza + 4;
          const b1 = box(w + 5, 0.3, 0.3, mat(coloreGru)); b1.position.x = (w + 5) / 2 - 2; braccio.add(b1);
          const cp = box(1, 0.7, 0.7, mat("#5d6b77")); cp.position.x = -2; braccio.add(cp);
          const cavo = box(0.04, 3, 0.04, mat("#333")); cavo.position.set(w + 1.5, -1.5, 0); braccio.add(cavo);
          cg.add(braccio); cg.position.set(-w / 2 - 1, 0, -w / 2 - 1); g.add(cg);
          gru.push(braccio);
          altezza += 4.5;
        }
        if (lv >= 4) {
          const tt = tetto(defTetto, stileTetto, w, altezza, colore, lv); corpo.add(tt.g);
          altezza += tt.h;
        }
        if (lv >= 5) {
          const ant = box(0.12, 3.2, 0.12, mat(ANTENNA[stile] ?? "#c9ced3")); ant.position.y = altezza + 1.6; corpo.add(ant);
          const luce = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), new THREE.MeshBasicMaterial({ color: "#ff3b30" }));
          luce.position.y = altezza + 3.3; corpo.add(luce); lampeggianti.push(luce);
          const asta = box(0.08, 2.4, 0.08, mat(stile === "savana" ? "#7a5634" : "#ddd")); asta.position.set(w / 2 + 1, 1.2, w / 2 + 1); g.add(asta);
          const band = box(1.2, 0.7, 0.04, mat(colore)); band.position.set(w / 2 + 1.6, 2.1, w / 2 + 1); g.add(band);
          altezza += 3.6;
        }
        altezza += 0.8;
        crescita.push(corpo);
      }
    }

    if (p.lacune.length) {
      const c = document.createElement("canvas");
      c.width = 96; c.height = 96;
      const x = c.getContext("2d")!;
      x.fillStyle = "#d1495b"; x.beginPath(); x.arc(48, 48, 44, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#fff"; x.font = "800 52px sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
      x.fillText(String(p.lacune.length), 48, 52);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(c), depthTest: false, transparent: true }));
      s.scale.set(1.3, 1.3, 1);
      s.renderOrder = 11;
      s.position.set(w / 2 + 1.2, 1.8, w / 2 + 1.2);
      g.add(s);
      avvisi.push(s);
    }
    // idee raccolte non ancora costruite: lampadina gialla sul lotto
    if (p.idee.some((i) => !i.usata)) {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 8), new THREE.MeshBasicMaterial({ color: "#ffd23f" }));
      l.position.set(-w / 2 - 1.1, 1.6, w / 2 + 1.1);
      g.add(l); lampeggianti.push(l);
    }
    return { g, h: altezza, w };
  }

  // --- posiziona edifici
  const selezionabili: THREE.Object3D[] = [];
  const registro: Record<string, { p: Progetto; g: THREE.Group; h: number; w: number }> = {};
  // strade tra isolati (strisce grigie) e un piano per isolato nel colore della piazza
  const matStrade = mat("#8a8f95");
  for (const st of layout.strade) {
    const len = Math.hypot(st.bx - st.ax, st.bz - st.az);
    const m = new THREE.Mesh(new THREE.BoxGeometry(st.larghezza, 0.04, len), matStrade);
    m.rotation.y = Math.atan2(st.bx - st.ax, st.bz - st.az);
    m.position.set((st.ax + st.bx) / 2, 0.02, (st.az + st.bz) / 2); m.receiveShadow = true; scene.add(m);
  }
  // americano (C11.5): taxi gialli sulle strade, istanziati (metà su mobile)
  if (stileCitta.some((s) => STILI[s].amplificato?.decori.includes("taxi"))) {
    const voci: number[][] = [];
    const max = MOBILE ? 14 : 30;
    layout.strade.forEach((st, i) => {
      const len = Math.hypot(st.bx - st.ax, st.bz - st.az);
      const ry = Math.atan2(st.bx - st.ax, st.bz - st.az);
      for (let k = 0; k < Math.min(3, Math.floor(len / 9)); k++) {
        if (voci.length >= max) return;
        const f = ((i * 0.618 + k * 0.37) % 1) * 0.8 + 0.1, lato = k % 2 ? 1 : -1, ox = Math.cos(ry) * lato * 0.25 * st.larghezza, oz = -Math.sin(ry) * lato * 0.25 * st.larghezza;
        voci.push([st.ax + (st.bx - st.ax) * f + ox, 0.32, st.az + (st.bz - st.az) * f + oz, 0.55, 0.4, 1.1, ry]);
      }
    });
    ripeti(scene, GEO.cubo, mat("#f4c20d"), voci);
    ripeti(scene, GEO.cubo, mat("#2a3440"), voci.map(([x, , z, , , , ry]) => [x, 0.62, z, 0.48, 0.25, 0.55, ry]));
  }
  for (const qq of centri) {
    const { q, ps, cx, cz } = qq;
    // nelle città fuse ogni isolato prende la pavimentazione dello stile della maggioranza delle sue case
    const conta: Record<string, number> = {};
    ps.forEach((p) => { const s = p.stile ?? stileCitta[0]; conta[s] = (conta[s] ?? 0) + 1; });
    const sq = STILI[(Object.entries(conta).sort((a, b) => b[1] - a[1])[0][0]) as Stile];
    const isolato = new THREE.Mesh(new THREE.PlaneGeometry(qq.w, qq.d), mat(sq.piazza));
    isolato.rotation.x = -Math.PI / 2; isolato.position.set(cx, 0.03, cz); isolato.receiveShadow = true; scene.add(isolato);
    // attività: nessun quartiere visibile (contratto D7/§7), quindi niente insegna né conteggio
    if (citta.tipo !== "attivita") {
      const insegna = etichetta(q.nome, `${ps.length} ${ps.length === 1 ? "edificio" : "edifici"}`, "#ff6b2c");
      insegna.scale.set(10, 2.9, 1);
      const iq = insegnaQ(qq);
      insegna.position.set(iq.x, 1.8, iq.z);
      (insegna.material as THREE.SpriteMaterial).depthTest = true;
      scene.add(insegna);
    }
    ps.forEach((p) => {
      const { x, z, rotY, wBase } = layout.pos[p.id];
      const { g, h, w } = edificio(p, wBase);
      g.position.set(x, 0, z);
      g.rotation.y = rotY;
      const fatte = mp[p.id]?.fatte ?? 0, aperte = mp[p.id]?.aperte ?? 0;
      const titolo = eMonumento(p, citta.tipo) ? (p.monumento ?? monumentoDi(p, citta)).etichetta : LIVELLI[piano.palazzi[p.id]?.livello.effettivo ?? p.livello].nome;
      const pp = piano.palazzi[p.id];
      const dettaglio = fatte + aperte > 0 || !pp ? `${fatte}/${fatte + aperte} milestone` : `${pp.piani.fatti}/${pp.piani.previsti} piani`;
      const lab = etichetta(p.nome, `${titolo} · ${dettaglio}`, p.colore);
      lab.position.set(x, h + 2.2, z);
      scene.add(lab);
      g.traverse((o) => { o.userData.id = p.id; });
      lab.userData.id = p.id;
      selezionabili.push(g, lab);
      scene.add(g);
      registro[p.id] = { p, g, h, w };
    });
  }

  // --- collegamenti tra progetti (collegamenti-scene.ts): strade grigie come prima senza relazioni,
  // forme tematiche per le relazioni dell'analisi; mai in `selezionabili`
  const coll = creaCollegamenti(kit, collegamentiCitta(layout, citta), { riduci: RIDUCI, mobile: MOBILE });
  scene.add(coll.gruppo);

  // --- paesaggio (landscape.ts): ogni stile occupa uno spicchio intorno (fusione = paesaggi affiancati),
  // con boschi, catene innevate, laghi, fiumi e ponti; seme proprio, stabile al variare degli edifici
  const paesaggio = generaPaesaggio(kit, {
    stili: stileCitta,
    centro: [0, 0],
    rInterno: estensione + 2,
    rEsterno: estensione * 3,
    seme: hashSeme(citta.id + "|paesaggio"),
    zone: zoneCitta(layout, citta),
    scala: MOBILE ? BUDGET.mobile : BUDGET.desktop,
  });
  scene.add(paesaggio.gruppo);

  // --- selezione e volo camera
  const ring = new THREE.Mesh(new THREE.RingGeometry(3.6, 4.1, 48), new THREE.MeshBasicMaterial({ color: "#ff6b2c", transparent: true, opacity: 0.9 }));
  ring.rotation.x = -Math.PI / 2; ring.visible = false; scene.add(ring);
  let volo: null | { t: number; da: { tg: THREE.Vector3; ps: THREE.Vector3 }; a: { tg: THREE.Vector3; ps: THREE.Vector3 } } = null;
  const vola = (tg: THREE.Vector3, ps: THREE.Vector3) => {
    if (RIDUCI) { controls.target.copy(tg); camera.position.copy(ps); return; }
    volo = { t: 0, da: { tg: controls.target.clone(), ps: camera.position.clone() }, a: { tg, ps } };
  };

  function seleziona(id: string | null) {
    coll.evidenzia(id && registro[id] ? id : null);
    if (!id || !registro[id]) { ring.visible = false; return; }
    const r = registro[id];
    controls.autoRotate = false;
    const s = r.w / 4;
    ring.scale.set(s, s, s);
    ring.position.set(r.g.position.x, 0.25, r.g.position.z);
    ring.visible = true;
    const gp = r.g.position;
    const dir = new THREE.Vector3(camera.position.x - gp.x, 0, camera.position.z - gp.z);
    if (dir.lengthSq() < 1) dir.set(0.6, 0, 1);
    dir.normalize();
    const tg = new THREE.Vector3(gp.x, r.h * 0.45, gp.z);
    if (window.innerWidth < 760) tg.y = Math.max(0, tg.y - 2.5); // mai sotto il prato
    const dist = 16 + r.h * 0.9;
    vola(tg, new THREE.Vector3(gp.x + dir.x * dist, r.h * 0.55 + dist * 0.55, gp.z + dir.z * dist));
  }

  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  let giu: { x: number; y: number } | null = null;
  const onDown = (e: PointerEvent) => { giu = { x: e.clientX, y: e.clientY }; controls.autoRotate = false; };
  const onUp = (e: PointerEvent) => {
    if (!giu || Math.hypot(e.clientX - giu.x, e.clientY - giu.y) > 6) return;
    const r = renderer.domElement.getBoundingClientRect();
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mouse, camera);
    const hit = ray.intersectObjects(selezionabili, true).find((h) => h.object.userData.id);
    if (hit) onClick(hit.object.userData.id);
  };
  renderer.domElement.addEventListener("pointerdown", onDown);
  renderer.domElement.addEventListener("pointerup", onUp);

  const resize = () => {
    renderer.setSize(host.clientWidth, host.clientHeight);
    camera.aspect = host.clientWidth / host.clientHeight;
    camera.updateProjectionMatrix();
  };
  window.addEventListener("resize", resize);

  crescita.forEach((c, i) => { c.scale.y = ANIMA ? 0.001 : 1; c.userData.ritardo = i * 0.08; });
  const clock = new THREE.Clock();
  let raf = 0;
  const loop = () => {
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    if (!RIDUCI) {
      if (ANIMA) crescita.forEach((c) => { const k = Math.min(1, Math.max(0, (t - c.userData.ritardo) / 1.1)); c.scale.y = Math.max(0.001, 1 - Math.pow(1 - k, 3)); });
      gru.forEach((b, i) => { b.rotation.y = Math.sin(t * 0.25 + i) * 0.9; });
      lampeggianti.forEach((l, i) => { l.visible = Math.sin(t * 3 + i) > -0.3; });
      avvisi.forEach((a, i) => { a.position.y = 1.8 + Math.sin(t * 2 + i) * 0.15; });
      paesaggio.aggiorna(t);
      coll.aggiorna(t);
      if (ring.visible) (ring.material as THREE.MeshBasicMaterial).opacity = 0.6 + 0.35 * Math.sin(t * 3);
    }
    if (volo) {
      volo.t = Math.min(1, volo.t + dt / 1.1);
      const k = 1 - Math.pow(1 - volo.t, 3);
      controls.target.lerpVectors(volo.da.tg, volo.a.tg, k);
      camera.position.lerpVectors(volo.da.ps, volo.a.ps, k);
      if (volo.t >= 1) volo = null;
    }
    controls.update();
    if (camera.position.y < 2) camera.position.y = 2; // mai sotto il prato
    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  };
  loop();

  return {
    seleziona,
    vistaCitta() { ring.visible = false; vola(VISTA.target.clone(), VISTA.pos.clone()); },
    vista: () => ({ pos: camera.position.toArray() as Vista["pos"], target: controls.target.toArray() as Vista["target"] }),
    distruggi() {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      renderer.domElement.removeEventListener("pointerdown", onDown);
      renderer.domElement.removeEventListener("pointerup", onUp);
      controls.dispose();
      paesaggio.dispose();
      coll.dispose();
      monumenti.forEach((m) => m.dispose());
      scene.traverse((o) => {
        if (o instanceof THREE.InstancedMesh) o.dispose(); // buffer instanceMatrix/instanceColor (impalcature, particolari)
        if (o instanceof THREE.Mesh || o instanceof THREE.Sprite) {
          o.geometry.dispose();
          const lista = (Array.isArray(o.material) ? o.material : [o.material]) as (THREE.Material & { map?: THREE.Texture | null })[];
          lista.forEach((m) => { m.map?.dispose(); m.dispose(); });
        }
      });
      kit.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
