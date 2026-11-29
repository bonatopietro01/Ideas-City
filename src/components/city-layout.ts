// Layout puro (niente three, niente DOM) di una città e del mondo.
// Usato sia dalla scena della città sia dalla scena del mondo, così le due viste
// mettono quartieri, piazze ed edifici negli stessi punti.
import { SOGLIE_PESO } from "@/lib/progetto";
import type { Citta, Progetto, Quartiere, Stile } from "@/lib/types";
import type { Zona } from "./landscape";

export const FH = 1.25; // altezza di un piano

/** Lato della cella di un edificio, della cella di un monumento, spazio tra isolati, margine intorno alla città. */
export const LATO_LOTTO = 8.5, LATO_LOTTO_MONUMENTO = 8, STRADA_ISOLATI = 3, MARGINE_CITTA = 6;
/** Margine oltre l'isolato in cui il paesaggio non entra. */
export const MARGINE_ZONA = 1.5;
/** Spazio di bioma (paesaggio locale) intorno al nucleo di una città nella vista mondo. */
export const MARGINE_BIOMA = 22;
/** Distanza minima tra i bordi di due città nel mondo. */
export const GAP_MONDO = 14;
/** Quantizzazione del raggio di una città: piccole crescite non spostano le altre. */
export const QUANTO_MONDO = 6;
/** Raggio minimo del mondo (anche con 0 o 1 città). */
export const RAGGIO_MONDO_MIN = 70;
/** Altezza del monumento a scala base 1 (vista mondo). */
export const ALTEZZA_MONUMENTO = 2.5;

export interface PosEdificio { x: number; z: number; rotY: number; wBase: number }
export interface IsolatoLayout { q: Quartiere; ps: Progetto[]; cx: number; cz: number; w: number; d: number; colonne: number; righe: number }
export interface StradaLayout { ax: number; az: number; bx: number; bz: number; larghezza: number }
/** Rete ortogonale (R9): vicoli tra le celle, strade tra isolati e anello esterno. Nodi = incroci. */
export interface ReteCitta { nodi: [number, number][]; archi: [number, number][] }
export interface LayoutCitta { quartieri: IsolatoLayout[]; strade: StradaLayout[]; estensione: number; pos: Record<string, PosEdificio>; rete: ReteCitta }

/** true se l'edificio è disegnato come monumento (città attività o edificio attività). */
export const eMonumento = (p: Progetto, tipoCitta?: Citta["tipo"]) => tipoCitta === "attivita" || p.tipo === "attivita";

/**
 * Griglia di isolati (D8): un isolato per quartiere non vuoto (le città attività ne hanno uno solo),
 * edifici in celle per righe, isolati in una griglia centrata in (0, 0) con strade negli spazi.
 * Gli edifici `nascosto` non entrano nel layout.
 */
export function layoutCitta(c: Pick<Citta, "quartieri" | "progetti"> & Partial<Pick<Citta, "tipo">>): LayoutCitta {
  const visibili = c.progetti.filter((p) => p.nascosto !== true);
  const attivita = c.tipo === "attivita";
  const gruppi = attivita
    ? (c.quartieri.length && visibili.length ? [{ q: c.quartieri[0], ps: visibili }] : [])
    : c.quartieri.map((q) => ({ q, ps: visibili.filter((p) => p.quartiere === q.id) })).filter((x) => x.ps.length);
  const wBase = visibili.length === 1 ? 5 : 4;
  const lato = attivita ? LATO_LOTTO_MONUMENTO : LATO_LOTTO;
  const celle = gruppi.map((x) => {
    const colonne = Math.ceil(Math.sqrt(x.ps.length)), righe = Math.ceil(x.ps.length / colonne);
    return { ...x, colonne, righe, w: colonne * lato, d: righe * lato };
  });
  const N = celle.length, K = Math.max(1, Math.ceil(Math.sqrt(N))), R = Math.ceil(N / K);
  const colW = Array.from({ length: K }, (_, j) => Math.max(0, ...celle.filter((_, i) => i % K === j).map((x) => x.w)));
  const rigD = Array.from({ length: R }, (_, r) => Math.max(0, ...celle.filter((_, i) => Math.floor(i / K) === r).map((x) => x.d)));
  const usate = Math.min(K, N);
  const W = colW.slice(0, usate).reduce((a, b) => a + b, 0) + Math.max(0, usate - 1) * STRADA_ISOLATI;
  const D = rigD.reduce((a, b) => a + b, 0) + Math.max(0, R - 1) * STRADA_ISOLATI;
  const x0 = colW.map((_, j) => -W / 2 + colW.slice(0, j).reduce((a, b) => a + b, 0) + j * STRADA_ISOLATI);
  const z0 = rigD.map((_, r) => -D / 2 + rigD.slice(0, r).reduce((a, b) => a + b, 0) + r * STRADA_ISOLATI);

  const pos: Record<string, PosEdificio> = {};
  const quartieri: IsolatoLayout[] = celle.map((x, i) => {
    const j = i % K, r = Math.floor(i / K);
    const cx = x0[j] + colW[j] / 2, cz = z0[r] + rigD[r] / 2;
    x.ps.forEach((p, k) => {
      const col = k % x.colonne, riga = Math.floor(k / x.colonne);
      pos[p.id] = { x: cx - x.w / 2 + (col + 0.5) * lato, z: cz - x.d / 2 + (riga + 0.5) * lato, rotY: 0, wBase };
    });
    return { q: x.q, ps: x.ps, cx, cz, w: x.w, d: x.d, colonne: x.colonne, righe: x.righe };
  });

  const strade: StradaLayout[] = [];
  const larghezza = STRADA_ISOLATI - 0.6;
  for (let j = 1; j < usate; j++) {
    const x = x0[j] - STRADA_ISOLATI / 2;
    strade.push({ ax: x, az: -D / 2, bx: x, bz: D / 2, larghezza });
  }
  for (let r = 1; r < R; r++) {
    const z = z0[r] - STRADA_ISOLATI / 2;
    strade.push({ ax: -W / 2, az: z, bx: W / 2, bz: z, larghezza });
  }
  // anello perimetrale a STRADA_ISOLATI/2 fuori dagli isolati esterni (entra anche in zoneCitta)
  if (N > 0) {
    const ex = W / 2 + STRADA_ISOLATI / 2, ez = D / 2 + STRADA_ISOLATI / 2;
    strade.push(
      { ax: -ex, az: -ez, bx: ex, bz: -ez, larghezza }, { ax: ex, az: -ez, bx: ex, bz: ez, larghezza },
      { ax: ex, az: ez, bx: -ex, bz: ez, larghezza }, { ax: -ex, az: ez, bx: -ex, bz: -ez, larghezza },
    );
  }

  // segmenti della rete: vicoli (bordi delle celle, compresi i bordi dell'isolato) prolungati nella
  // fascia libera della colonna/riga fino a strade e anello, più strade e anello
  const seg: [number, number, number, number][] = [];
  const S2 = STRADA_ISOLATI / 2;
  quartieri.forEach((q, i) => {
    const j = i % K, r = Math.floor(i / K);
    const L = q.cx - q.w / 2, T = q.cz - q.d / 2;
    const xa = x0[j] - S2, xb = x0[j] + colW[j] + S2, za = z0[r] - S2, zb = z0[r] + rigD[r] + S2;
    for (let c = 0; c <= q.colonne; c++) {
      const x = L + c * lato;
      seg.push(c === 0 || c === q.colonne ? [x, za, x, zb] : [x, T, x, T + q.d]);
    }
    for (let rr = 0; rr <= q.righe; rr++) {
      const z = T + rr * lato;
      seg.push(rr === 0 || rr === q.righe ? [xa, z, xb, z] : [L, z, L + q.w, z]);
    }
  });
  for (const s of strade) seg.push([s.ax, s.az, s.bx, s.bz]);
  // 4 accessi per palazzo: dal centro di ogni facciata (a STACCO_FACCIATA) fino alla linea della cella
  for (const qq of quartieri) for (const p of qq.ps) {
    const o = pos[p.id];
    for (const [ux, uz] of DIREZIONI) {
      const f = accesso(o, latoCorpo(p, o.wBase), ux, uz);
      seg.push([f[0], f[1], o.x + (ux * lato) / 2, o.z + (uz * lato) / 2]);
    }
  }
  const estensione = Math.max(10, Math.hypot(W, D) / 2) + MARGINE_CITTA;
  return { quartieri, strade, estensione, pos, rete: costruisciRete(seg) };
}

/** Direzioni delle facciate: est, ovest, sud, nord (rotY = 0 in città). */
const DIREZIONI: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
/** Punto d'accesso al centro della facciata (ux, uz) del palazzo, a STACCO_FACCIATA. */
const accesso = (o: PosEdificio, w: number, ux: number, uz: number): [number, number] =>
  [o.x + ux * (w / 2 + STACCO_FACCIATA), o.z + uz * (w / 2 + STACCO_FACCIATA)];

const chiaveNodo =(x: number, z: number) => `${Math.round(x * 100)},${Math.round(z * 100)}`;

/** Divide i segmenti ortogonali negli incroci e restituisce nodi e archi (deterministico). */
function costruisciRete(seg: [number, number, number, number][]): ReteCitta {
  const nodi: [number, number][] = [], indice = new Map<string, number>(), archi: [number, number][] = [], visti = new Set<string>();
  const nodo = (x: number, z: number) => {
    const k = chiaveNodo(x, z);
    let i = indice.get(k);
    if (i === undefined) { i = nodi.length; indice.set(k, i); nodi.push([Math.round(x * 100) / 100, Math.round(z * 100) / 100]); }
    return i;
  };
  const EPS = 1e-6;
  for (const [ax, az, bx, bz] of seg) {
    const oriz = Math.abs(az - bz) < EPS;
    const lo = oriz ? Math.min(ax, bx) : Math.min(az, bz), hi = oriz ? Math.max(ax, bx) : Math.max(az, bz), fisso = oriz ? az : ax;
    if (hi - lo < EPS) continue;
    const tagli = new Set<number>([lo, hi]);
    for (const [cx, cz, dx, dz] of seg) {
      const o2 = Math.abs(cz - dz) < EPS;
      if (o2 === oriz) {
        // collineare: gli estremi dell'altro segmento sono incroci
        if (Math.abs((o2 ? cz : cx) - fisso) < EPS) for (const t of o2 ? [cx, dx] : [cz, dz]) if (t > lo + EPS && t < hi - EPS) tagli.add(t);
        continue;
      }
      const t = o2 ? cz : cx, a = o2 ? Math.min(cx, dx) : Math.min(cz, dz), b = o2 ? Math.max(cx, dx) : Math.max(cz, dz);
      if (t > lo - EPS && t < hi + EPS && fisso > a - EPS && fisso < b + EPS) tagli.add(Math.min(hi, Math.max(lo, t)));
    }
    const ord = [...tagli].sort((p, q) => p - q);
    for (let k = 1; k < ord.length; k++) {
      if (ord[k] - ord[k - 1] < 0.01) continue;
      const u = oriz ? nodo(ord[k - 1], fisso) : nodo(fisso, ord[k - 1]);
      const v = oriz ? nodo(ord[k], fisso) : nodo(fisso, ord[k]);
      const ka = u < v ? `${u}|${v}` : `${v}|${u}`;
      if (u !== v && !visti.has(ka)) { visti.add(ka); archi.push(u < v ? [u, v] : [v, u]); }
    }
  }
  return { nodi, archi };
}

// ---------------------------------------------------------------- collegamenti tra edifici (D6)

/** Forma di un collegamento: "strada" è quella di sempre, le altre seguono lo stile dell'edificio di partenza. */
export type FormaCollegamento = "strada" | "ponte-sospeso" | "passerella-vetrata" | "passerella-sospesa" | "pontile" | "liana" | "arco"
  | "sentiero" | "ponte-ghiaccio" | "ponte-curvo" | "viale" | "skybridge" | "acquedotto";
export const FORMA_PER_STILE: Record<Stile, Exclude<FormaCollegamento, "strada">> = {
  montagna: "ponte-sospeso", tech: "passerella-vetrata", citta: "passerella-sospesa", mare: "pontile", campagna: "liana", arte: "arco",
  savana: "sentiero", polo: "ponte-ghiaccio", cinese: "ponte-curvo", russo: "viale", americano: "skybridge", italiano: "acquedotto",
};

/** Classe di peso di una relazione: 0 debole, 1 media, 2 forte (soglie in SOGLIE_PESO). */
export type ClassePeso = 0 | 1 | 2;
export function classePeso(peso: number): ClassePeso {
  return peso < SOGLIE_PESO[0] ? 0 : peso < SOGLIE_PESO[1] ? 1 : 2;
}
/** Larghezza dell'impalcato per classe di peso. */
export const LARGHEZZA_CLASSE = [0.45, 0.75, 1.1] as const;
/** Larghezza della strada grigia tra collegamenti senza relazioni (identica alla versione precedente). */
export const LARGHEZZA_STRADA = 0.9;
export const QUOTA_PASSERELLA = 2.4, QUOTA_ARCO = 3.2, QUOTA_PONTILE = 0.35, OFFSET_DEVIAZIONE = 3, TENTATIVI_DEVIAZIONE = 4;
/** Punti con cui si campiona la curva di una deviazione. */
export const CAMPIONI_DEVIAZIONE = 8;
/** Distanza tra facciata ed estremo di una forma tematica. */
export const STACCO_FACCIATA = 0.3;
/** Passo con cui si controlla che un tratto non tocchi gli ostacoli. */
const PASSO_CONTROLLO = 0.5;
/** Spazio libero in più intorno agli ostacoli. */
const MARGINE_OSTACOLO = 0.2;
/** Il lotto di un edificio è un quadrato (wBase+3); il disco che lo copre ha raggio ≈ lato·0.71. */
const RAGGIO_LOTTO = 0.71;

/**
 * `percorso`: "diretto" = forma tematica (retta o curva); "rete" = spezzata lungo vicoli e strade.
 * `corsia`: 0..2 sugli archi condivisi (oltre 3 tratti si raggruppano sulla 2). `stile`: stile di partenza.
 */
export interface TrattoCollegamento {
  da: string; a: string; forma: FormaCollegamento; classe: ClassePeso; peso: number; punti: [number, number][];
  percorso: "diretto" | "rete"; corsia: number; stile?: Stile;
}
/** Costo di una svolta e di ogni tratto già passato sullo stesso arco (Dijkstra sulla rete). */
const COSTO_SVOLTA = 2, COSTO_CONDIVISO = 1.5;
/** Metà della larghezza utile di un vicolo (LATO_LOTTO − lotto 7) / 2. */
const MEZZO_VICOLO = 0.75;

/** `stili` è facoltativo per restare compatibile con i chiamanti che passano solo i progetti. */
export type CittaCollegamenti =Pick<Citta, "progetti"> & Partial<Pick<Citta, "stili">>;

/** Rettangolo dell'insegna di un quartiere (stessa posizione di city-scene). */
export function insegnaQ(q: IsolatoLayout) {
  return { x: q.cx, z: q.cz + q.d / 2 + 1.9, w: 10.5, d: 3.2 };
}

type Ostacolo =
  | { tipo: "cerchio"; x: number; z: number; r: number; margine: boolean }
  | { tipo: "rettangolo"; x: number; z: number; w: number; d: number; rot: number; margine: boolean };

function dentro(x: number, z: number, hw: number, o: Ostacolo): boolean {
  const m = o.margine ? hw + MARGINE_OSTACOLO : 0;
  if (o.tipo === "cerchio") return Math.hypot(x - o.x, z - o.z) < o.r + m;
  // stessa convenzione di Object3D.rotation.y
  const dx = x - o.x, dz = z - o.z, c = Math.cos(o.rot), s = Math.sin(o.rot);
  const lx = dx * c - dz * s, lz = dx * s + dz * c;
  return Math.abs(lx) < o.w / 2 + m && Math.abs(lz) < o.d / 2 + m;
}

/** true se la spezzata (campionata ogni PASSO_CONTROLLO) tocca un ostacolo. */
function colpisce(punti: [number, number][], hw: number, ostacoli: Ostacolo[]): boolean {
  for (let i = 1; i < punti.length; i++) {
    const [ax, az] = punti[i - 1], [bx, bz] = punti[i];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / PASSO_CONTROLLO));
    for (let k = 0; k <= n; k++) {
      const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n;
      for (const o of ostacoli) if (dentro(x, z, hw, o)) return true;
    }
  }
  return false;
}

/** Lato del corpo dell'edificio (come in edificio(): le attività sono più larghe). */
const latoCorpo = (p: Progetto | undefined, wBase: number) => (p?.tipo === "attivita" ? wBase * 1.15 : wBase);

/** Punto sulla facciata dell'edificio in `pos` (quadrato ruotato di lato `w`) verso (tx, tz), staccato di STACCO_FACCIATA. */
function facciata(pos: PosEdificio, w: number, tx: number, tz: number): [number, number] {
  const dx = tx - pos.x, dz = tz - pos.z, l = Math.hypot(dx, dz) || 1;
  const ux = dx / l, uz = dz / l, c = Math.cos(pos.rotY), s = Math.sin(pos.rotY);
  const lx = ux * c - uz * s, lz = ux * s + uz * c;
  const t = w / 2 / Math.max(Math.abs(lx), Math.abs(lz), 1e-6) + STACCO_FACCIATA;
  return [pos.x + ux * t, pos.z + uz * t];
}

const pesoVerso = (p: Progetto | undefined, id: string) =>
  (p?.relazioni ?? []).filter((r) => r.verso === id).reduce((s, r) => s + r.peso, 0);

/** Larghezza a terra dei tratti deboli (peso 0, solo `collegamenti`). */
export const LARGHEZZA_DEBOLE = 0.35;
/** Metà larghezza a terra di un tratto. */
export const mezzaLarghezza = (t: Pick<TrattoCollegamento, "peso" | "classe">) =>
  (t.peso > 0 ? LARGHEZZA_CLASSE[t.classe] : LARGHEZZA_DEBOLE) / 2;

/** Ostacoli senza margine per il controllo dei tratti `rete`: lotti degli altri palazzi, insegne, corpi. */
function ostacoliRete(l: LayoutCitta, perId: Map<string, Progetto>, esclusi: string[]): Ostacolo[] {
  const ost: Ostacolo[] = [];
  for (const [id, o] of Object.entries(l.pos)) {
    const w = latoCorpo(perId.get(id), o.wBase);
    ost.push({ tipo: "rettangolo", x: o.x, z: o.z, w, d: w, rot: o.rotY, margine: false });
    if (!esclusi.includes(id)) ost.push({ tipo: "rettangolo", x: o.x, z: o.z, w: o.wBase + 3, d: o.wBase + 3, rot: o.rotY, margine: false });
  }
  for (const q of l.quartieri) ost.push({ tipo: "rettangolo", ...insegnaQ(q), rot: 0, margine: false });
  return ost;
}

/** Numero di tratti `rete` che toccano un lotto (non dei due palazzi collegati), un'insegna o un corpo. Deve essere 0. */
export function collisioniRete(l: LayoutCitta, c: CittaCollegamenti, tratti = collegamentiCitta(l, c)): number {
  const perId = new Map(c.progetti.map((p) => [p.id, p] as const));
  return tratti.filter((t) => t.percorso === "rete" && colpisce(t.punti, 0, ostacoliRete(l, perId, [t.da, t.a]))).length;
}

/** Heap minimo su (costo, indice): a parità di costo vince l'indice minore. */
class Heap {
  private a: [number, number][] = [];
  get vuoto() { return this.a.length === 0; }
  private meno(i: number, j: number) { const x = this.a[i], y = this.a[j]; return x[0] < y[0] || (x[0] === y[0] && x[1] < y[1]); }
  push(c: number, i: number) {
    const a = this.a; a.push([c, i]);
    let k = a.length - 1;
    while (k > 0) { const p = (k - 1) >> 1; if (!this.meno(k, p)) break; [a[k], a[p]] = [a[p], a[k]]; k = p; }
  }
  pop(): [number, number] {
    const a = this.a, top = a[0], last = a.pop()!;
    if (a.length) {
      a[0] = last;
      let k = 0;
      for (;;) {
        const l = 2 * k + 1, r = l + 1;
        let m = k;
        if (l < a.length && this.meno(l, m)) m = l;
        if (r < a.length && this.meno(r, m)) m = r;
        if (m === k) break;
        [a[k], a[m]] = [a[m], a[k]]; k = m;
      }
    }
    return top;
  }
}

/** Rete pronta per Dijkstra: adiacenze, archi bloccati dalle insegne (con lo spazio di tutte le corsie). */
function preparaRete(l: LayoutCitta, perId: Map<string, Progetto>) {
  const { nodi, archi } = l.rete;
  const indice = new Map(nodi.map(([x, z], i) => [chiaveNodo(x, z), i] as const));
  const insegne: Ostacolo[] = l.quartieri.map((q) => ({ tipo: "rettangolo", ...insegnaQ(q), rot: 0, margine: false }));
  const corpi: Ostacolo[] = Object.entries(l.pos).map(([id, o]) => {
    const w = latoCorpo(perId.get(id), o.wBase);
    return { tipo: "rettangolo", x: o.x, z: o.z, w, d: w, rot: o.rotY, margine: false };
  });
  // insegna: si tiene libera mezza larghezza di vicolo (corsie comprese)
  const largo = (o: Ostacolo): Ostacolo => (o.tipo === "rettangolo" ? { ...o, w: o.w + 2 * MEZZO_VICOLO, d: o.d + 2 * MEZZO_VICOLO } : o);
  const vietati = [...insegne.map(largo), ...corpi];
  const adj: [number, number, number, number][][] = nodi.map(() => []); // [vicino, arco, direzione, lunghezza]
  archi.forEach(([u, v], ai) => {
    const [ux, uz] = nodi[u], [vx, vz] = nodi[v];
    if (colpisce([[ux, uz], [vx, vz]], 0, vietati)) return;
    const len = Math.hypot(vx - ux, vz - uz);
    const dir = (dx: number, dz: number) => (Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 0 : 1) : dz > 0 ? 2 : 3);
    adj[u].push([v, ai, dir(vx - ux, vz - uz), len]);
    adj[v].push([u, ai, dir(ux - vx, uz - vz), len]);
  });
  const accessi = (id: string) => {
    const o = l.pos[id], w = latoCorpo(perId.get(id), o.wBase);
    return DIREZIONI.map(([ux, uz]) => indice.get(chiaveNodo(...accesso(o, w, ux, uz)))).filter((i): i is number => i !== undefined);
  };
  const uso = new Map<number, number>();
  /** Dijkstra tra i 4 accessi di A e i 4 di B: lunghezza + svolte + archi già usati. Stati = (nodo, direzione). */
  function percorso(da: string, a: string): { nodi: number[]; archi: number[] } | null {
    const sorg = accessi(da), dest = new Set(accessi(a));
    if (!sorg.length || !dest.size) return null;
    const S = nodi.length * 5, dist = new Float64Array(S).fill(Infinity), prec = new Int32Array(S).fill(-1), precArco = new Int32Array(S).fill(-1);
    const h = new Heap();
    for (const s of sorg) { dist[s * 5 + 4] = 0; h.push(0, s * 5 + 4); }
    let fine = -1;
    while (!h.vuoto) {
      const [d, st] = h.pop();
      if (d > dist[st]) continue;
      const n = Math.floor(st / 5), dir = st % 5;
      if (dest.has(n)) { fine = st; break; }
      for (const [m, ai, nd, len] of adj[n]) {
        const c = d + len + (dir !== 4 && dir !== nd ? COSTO_SVOLTA : 0) + COSTO_CONDIVISO * (uso.get(ai) ?? 0);
        const s2 = m * 5 + nd;
        if (c < dist[s2]) { dist[s2] = c; prec[s2] = st; precArco[s2] = ai; h.push(c, s2); }
      }
    }
    if (fine < 0) return null;
    const ns: number[] = [], as: number[] = [];
    for (let st = fine; st >= 0; st = prec[st]) { ns.push(Math.floor(st / 5)); if (precArco[st] >= 0) as.push(precArco[st]); }
    ns.reverse(); as.reverse();
    for (const ai of as) uso.set(ai, (uso.get(ai) ?? 0) + 1);
    return { nodi: ns, archi: as };
  }
  return { percorso, nodi };
}

/** Spezzata ortogonale spostata lateralmente di `off` (orizzontali verso +z, verticali verso +x), senza punti allineati. */
function spostaSpezzata(pts: [number, number][], off: number): [number, number][] {
  const p: [number, number][] = [];
  for (const q of pts) {
    if (p.length >= 2) {
      const [a, b] = [p[p.length - 2], p[p.length - 1]];
      if ((Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(b[0] - q[0]) < 1e-6) || (Math.abs(a[1] - b[1]) < 1e-6 && Math.abs(b[1] - q[1]) < 1e-6)) p.pop();
    }
    p.push(q);
  }
  if (!off) return p;
  const oriz = (i: number) => Math.abs(p[i][1] - p[i + 1][1]) < 1e-6;
  return p.map(([x, z], i) => {
    const prima = i > 0 ? (oriz(i - 1) ? "h" : "v") : null, dopo = i < p.length - 1 ? (oriz(i) ? "h" : "v") : null;
    const dx = prima === "v" || dopo === "v" ? off : 0, dz = prima === "h" || dopo === "h" ? off : 0;
    return [x + dx, z + dz];
  });
}

/**
 * Collegamenti di una città (R9). Coppie deduplicate nello stesso ordine di sempre.
 * - Con relazioni: forma dello stile dell'edificio di partenza (verso più pesante, parità: id minore),
 *   estremi sulle facciate, retta o curva se non copre lotti o insegne (C4.3) → `percorso: "diretto"`.
 * - Altrimenti (forma bloccata o nessuna relazione): percorso su rete lungo vicoli, strade e anello,
 *   dalle facciate, con corsie affiancate sugli archi condivisi → `percorso: "rete"`.
 *   Se la rete non trova un percorso libero il tratto non si disegna (niente più centro-centro).
 */
export function collegamentiCitta(l: LayoutCitta, c: CittaCollegamenti): TrattoCollegamento[] {
  const perId = new Map(c.progetti.map((p) => [p.id, p] as const));
  const fatti = new Set<string>();
  const tratti: TrattoCollegamento[] = [];
  const rete = preparaRete(l, perId);
  const percorsi = new Map<TrattoCollegamento, { nodi: number[]; archi: number[] }>();
  for (const p of c.progetti) for (const k of [...p.collegamenti, ...(p.relazioni ?? []).map((r) => r.verso)]) {
    const chiave = [p.id, k].sort().join("|");
    const a = l.pos[p.id], b = l.pos[k];
    if (fatti.has(chiave) || !a || !b || p.id === k) continue;
    fatti.add(chiave);
    const q = perId.get(k);
    const pPQ = pesoVerso(p, k), pQP = pesoVerso(q, p.id), peso = q ? pPQ + pQP : 0;
    const classe: ClassePeso = peso > 0 ? classePeso(peso) : 0;
    const daP = !(peso > 0) || pPQ > pQP || (pPQ === pQP && p.id < k);
    const [part, arr] = daP ? [p, q] : [q!, p];
    const [pp, pa] = daP ? [a, b] : [b, a];
    const stile: Stile = part.stile ?? c.stili?.[0] ?? "citta";

    if (q && peso > 0) {
      const forma = FORMA_PER_STILE[stile];
      const P0 = facciata(pp, latoCorpo(part, pp.wBase), pa.x, pa.z);
      const P2 = facciata(pa, latoCorpo(arr, pa.wBase), pp.x, pp.z);
      const dx = P2[0] - P0[0], dz = P2[1] - P0[1], L = Math.hypot(dx, dz);
      if (L >= 1 && dx * (pa.x - pp.x) + dz * (pa.z - pp.z) > 0) {
        const ostacoli: Ostacolo[] = [];
        for (const [id, o] of Object.entries(l.pos)) {
          if (id === part.id || id === arr!.id) {
            const w = latoCorpo(perId.get(id), o.wBase);
            ostacoli.push({ tipo: "rettangolo", x: o.x, z: o.z, w, d: w, rot: o.rotY, margine: false });
          } else ostacoli.push({ tipo: "cerchio", x: o.x, z: o.z, r: (o.wBase + 3) * RAGGIO_LOTTO, margine: true });
        }
        for (const qq of l.quartieri) ostacoli.push({ tipo: "rettangolo", ...insegnaQ(qq), rot: 0, margine: true });
        const hw = LARGHEZZA_CLASSE[classe] / 2;
        const candidati: [number, number][][] = [[P0, P2]];
        const nx = -dz / L, nz = dx / L, mx = (P0[0] + P2[0]) / 2, mz = (P0[1] + P2[1]) / 2;
        for (let i = 1; i <= TENTATIVI_DEVIAZIONE; i++) for (const segno of [1, -1]) {
          const cx = mx + nx * segno * i * OFFSET_DEVIAZIONE, cz = mz + nz * segno * i * OFFSET_DEVIAZIONE;
          const curva: [number, number][] = [];
          for (let j = 0; j < CAMPIONI_DEVIAZIONE; j++) {
            const t = j / (CAMPIONI_DEVIAZIONE - 1), u = 1 - t;
            curva.push([u * u * P0[0] + 2 * u * t * cx + t * t * P2[0], u * u * P0[1] + 2 * u * t * cz + t * t * P2[1]]);
          }
          candidati.push(curva);
        }
        const punti = candidati.find((cand) => !colpisce(cand, hw, ostacoli));
        if (punti) { tratti.push({ da: part.id, a: arr!.id, forma, classe, peso, punti, percorso: "diretto", corsia: 0, stile }); continue; }
      }
    }

    const da = daP ? p.id : k, aId = daP ? k : p.id;
    const per = rete.percorso(da, aId);
    if (!per) continue;
    const t: TrattoCollegamento = {
      da, a: aId, forma: peso > 0 ? FORMA_PER_STILE[stile] : "strada", classe, peso,
      punti: per.nodi.map((n) => rete.nodi[n]), percorso: "rete", corsia: 0, stile,
    };
    percorsi.set(t, per);
    tratti.push(t);
  }

  // corsie: sullo stesso arco 0, 1, 2 nell'ordine di elaborazione; oltre 3 si raggruppano sulla 2
  const suArco = new Map<number, TrattoCollegamento[]>();
  for (const [t, per] of percorsi) for (const ai of per.archi) { const v = suArco.get(ai) ?? []; v.push(t); suArco.set(ai, v); }
  for (const [t, per] of percorsi) {
    let corsia = 0, n = 1;
    for (const ai of per.archi) { const v = suArco.get(ai)!; corsia = Math.max(corsia, Math.min(2, v.indexOf(t))); n = Math.max(n, Math.min(3, v.length)); }
    const hw = mezzaLarghezza(t), lim = Math.max(0, MEZZO_VICOLO - hw - 0.05);
    const off = Math.max(-lim, Math.min(lim, (corsia - (n - 1) / 2) * (2 * hw + 0.15)));
    t.corsia = corsia;
    t.punti = spostaSpezzata(t.punti, off);
  }
  return tratti;
}

/** Zone vietate al paesaggio: isolati e insegne (rettangoli), strade tra isolati e anello, collegamenti (segmenti, anche i tratti `rete`). */
export function zoneCitta(l: LayoutCitta, c: CittaCollegamenti, dx = 0, dz = 0): Zona[] {
  const zone: Zona[] = [];
  for (const q of l.quartieri) {
    zone.push({ tipo: "rettangolo", x: q.cx + dx, z: q.cz + dz, w: q.w + 2 * MARGINE_ZONA, d: q.d + 2 * MARGINE_ZONA });
    const r = insegnaQ(q);
    zone.push({ tipo: "rettangolo", x: r.x + dx, z: r.z + dz, w: r.w, d: r.d });
  }
  for (const s of l.strade)
    zone.push({ tipo: "segmento", ax: s.ax + dx, az: s.az + dz, bx: s.bx + dx, bz: s.bz + dz, larghezza: s.larghezza, strada: true });
  for (const t of collegamentiCitta(l, c)) {
    const larghezza = (t.percorso === "rete" ? 2 * mezzaLarghezza(t) : LARGHEZZA_CLASSE[t.classe]) + MARGINE_ZONA;
    for (let i = 1; i < t.punti.length; i++) {
      const [ax, az] = t.punti[i - 1], [bx, bz] = t.punti[i];
      zone.push({ tipo: "segmento", ax: ax + dx, az: az + dz, bx: bx + dx, bz: bz + dz, larghezza, strada: true });
    }
  }
  return zone;
}

export interface SlotCitta { id: string; x: number; z: number; raggio: number }

/**
 * Posizioni deterministiche delle città (D2): la prima all'origine, le altre nell'ordine
 * dell'elenco sul primo punto libero di una spirale di Archimede. Nessuna casualità.
 */
export function layoutMondo(citta: Citta[], p: { gap?: number; quanto?: number } = {}): { slot: SlotCitta[]; raggioMondo: number } {
  const gap = p.gap ?? GAP_MONDO, quanto = p.quanto ?? QUANTO_MONDO;
  const A0 = 0.6; // angolo iniziale della spirale
  const B = 4; // crescita del raggio per radiante
  const slot: SlotCitta[] = [];
  citta.forEach((c, i) => {
    const raggio = Math.ceil((layoutCitta(c).estensione + MARGINE_BIOMA) / quanto) * quanto;
    if (i === 0) { slot.push({ id: c.id, x: 0, z: 0, raggio }); return; }
    let t = A0;
    for (let k = 0; k < 400000; k++) {
      const r = B * t;
      const x = Math.cos(t) * r, z = Math.sin(t) * r;
      if (slot.every((s) => Math.hypot(x - s.x, z - s.z) >= raggio + s.raggio + gap)) { slot.push({ id: c.id, x, z, raggio }); return; }
      t += Math.min(0.3, 2.5 / Math.max(r, 1));
    }
    // ripiego (mai raggiunto in pratica): in fila sull'asse x
    const lontano = Math.max(...slot.map((s) => Math.abs(s.x) + s.raggio)) + raggio + gap;
    slot.push({ id: c.id, x: lontano, z: 0, raggio });
  });
  const raggioMondo = Math.max(RAGGIO_MONDO_MIN, ...slot.map((s) => Math.hypot(s.x, s.z) + s.raggio + gap));
  return { slot, raggioMondo };
}
