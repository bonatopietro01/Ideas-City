// Layout puro (niente three, niente DOM) di una città e del mondo.
// Usato sia dalla scena della città sia dalla scena del mondo, così le due viste
// mettono quartieri, piazze ed edifici negli stessi punti.
import { SOGLIE_PESO } from "@/lib/progetto";
import type { Citta, Progetto, Quartiere, Stile } from "@/lib/types";
import type { Zona } from "./landscape";

export const FH = 1.25; // altezza di un piano

/** Raggio dell'anello di edifici di un quartiere con n edifici (formula originale di city-scene). */
export const raggioQ = (n: number) => (n <= 1 ? 0 : Math.max(5.5, n * 2.3));

/** Margine oltre l'anello stradale di un quartiere in cui il paesaggio non entra. */
export const MARGINE_ZONA = 1.5;
/** Spazio di bioma (paesaggio locale) intorno al nucleo di una città nella vista mondo. */
export const MARGINE_BIOMA = 22;
/** Distanza minima tra i bordi di due città nel mondo. */
export const GAP_MONDO = 14;
/** Quantizzazione del raggio di una città: piccole crescite non spostano le altre. */
export const QUANTO_MONDO = 6;
/** Raggio minimo del mondo (anche con 0 o 1 città). */
export const RAGGIO_MONDO_MIN = 70;

export interface PosEdificio { x: number; z: number; rotY: number; wBase: number }
export interface QuartiereLayout { q: Quartiere; ps: Progetto[]; cx: number; cz: number; r: number; rPiazza: number; rAnello: number }
export interface LayoutCitta { quartieri: QuartiereLayout[]; RQ: number; estensione: number; pos: Record<string, PosEdificio> }

/** Quartieri su un cerchio, edifici ad anello nel quartiere. Formule identiche alla versione precedente. */
export function layoutCitta(c: Pick<Citta, "quartieri" | "progetti">): LayoutCitta {
  const perQ = c.quartieri.map((q) => ({ q, ps: c.progetti.filter((p) => p.quartiere === q.id) })).filter((x) => x.ps.length);
  const RQ = perQ.length <= 1 ? 0 : Math.max(...perQ.map((x) => raggioQ(x.ps.length))) * 2 + 14;
  const pos: Record<string, PosEdificio> = {};
  const quartieri = perQ.map((x, i) => {
    const a = (i / perQ.length) * Math.PI * 2 - Math.PI / 2;
    const cx = Math.cos(a) * RQ, cz = Math.sin(a) * RQ;
    const r = raggioQ(x.ps.length);
    x.ps.forEach((p, k) => {
      const wBase = x.ps.length === 1 ? 5 : 4;
      const b = (k / x.ps.length) * Math.PI * 2 - Math.PI / 2;
      pos[p.id] = { x: cx + Math.cos(b) * r, z: cz + Math.sin(b) * r, rotY: r ? -b + Math.PI / 2 : 0, wBase };
    });
    return { ...x, cx, cz, r, rPiazza: r + 4.5, rAnello: r + 7 };
  });
  const estensione = RQ + Math.max(10, ...quartieri.map((q) => q.r)) + 10;
  return { quartieri, RQ, estensione, pos };
}

// ---------------------------------------------------------------- collegamenti tra edifici (D6)

/** Forma di un collegamento: "strada" è quella di sempre, le altre seguono lo stile dell'edificio di partenza. */
export type FormaCollegamento = "strada" | "ponte-sospeso" | "passerella-vetrata" | "passerella-sospesa" | "pontile" | "liana" | "arco";
export const FORMA_PER_STILE: Record<Stile, Exclude<FormaCollegamento, "strada">> = {
  montagna: "ponte-sospeso", tech: "passerella-vetrata", citta: "passerella-sospesa", mare: "pontile", campagna: "liana", arte: "arco",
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

export interface TrattoCollegamento { da: string; a: string; forma: FormaCollegamento; classe: ClassePeso; peso: number; punti: [number, number][] }

/** `stili` è facoltativo per restare compatibile con i chiamanti che passano solo i progetti. */
export type CittaCollegamenti =Pick<Citta, "progetti"> & Partial<Pick<Citta, "stili">>;

/** Rettangolo dell'insegna di un quartiere (stessa posizione di city-scene). */
function insegnaQ(q: QuartiereLayout) {
  return { x: q.cx, z: q.cz + q.r + (q.r ? 5.7 : 8.5), w: 10.5, d: 3.2 };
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

/**
 * Collegamenti di una città. Coppie deduplicate nello stesso ordine di sempre.
 * - Senza relazioni: "strada" tra i centri, geometria identica alla versione precedente (C4.4).
 * - Con relazioni: forma dello stile dell'edificio di partenza (verso più pesante, parità: id minore),
 *   estremi sulle facciate, deviazione a curva se il segmento diretto copre lotti o insegne (C4.3);
 *   se nessuna curva è libera, il tratto ricade in "strada".
 */
export function collegamentiCitta(l: LayoutCitta, c: CittaCollegamenti): TrattoCollegamento[] {
  const perId = new Map(c.progetti.map((p) => [p.id, p] as const));
  const fatti = new Set<string>();
  const tratti: TrattoCollegamento[] = [];
  for (const p of c.progetti) for (const k of [...p.collegamenti, ...(p.relazioni ?? []).map((r) => r.verso)]) {
    const chiave = [p.id, k].sort().join("|");
    const a = l.pos[p.id], b = l.pos[k];
    if (fatti.has(chiave) || !a || !b) continue;
    fatti.add(chiave);
    const q = perId.get(k);
    const pPQ = pesoVerso(p, k), pQP = pesoVerso(q, p.id), peso = pPQ + pQP;
    const strada = (classe: ClassePeso): TrattoCollegamento =>
      ({ da: p.id, a: k, forma: "strada", classe, peso, punti: [[a.x, a.z], [b.x, b.z]] });
    if (!q || p.id === k || !(peso > 0)) { tratti.push(strada(0)); continue; }

    const classe = classePeso(peso);
    const daP = pPQ > pQP || (pPQ === pQP && p.id < k);
    const [part, arr] = daP ? [p, q] : [q, p];
    const [pp, pa] = daP ? [a, b] : [b, a];
    const stile: Stile = part.stile ?? c.stili?.[0] ?? "citta";
    const forma = FORMA_PER_STILE[stile];
    const P0 = facciata(pp, latoCorpo(part, pp.wBase), pa.x, pa.z);
    const P2 = facciata(pa, latoCorpo(arr, pa.wBase), pp.x, pp.z);
    const dx = P2[0] - P0[0], dz = P2[1] - P0[1], L = Math.hypot(dx, dz);
    // facciate troppo vicine (o rivolte all'indietro): resta la strada di sempre
    if (L < 1 || dx * (pa.x - pp.x) + dz * (pa.z - pp.z) <= 0) { tratti.push(strada(classe)); continue; }

    const ostacoli: Ostacolo[] = [];
    for (const [id, o] of Object.entries(l.pos)) {
      if (id === part.id || id === arr.id) {
        // il corpo dei due edifici collegati, senza margine: gli estremi sono già fuori dalla facciata
        const w = latoCorpo(perId.get(id), o.wBase);
        ostacoli.push({ tipo: "rettangolo", x: o.x, z: o.z, w, d: w, rot: o.rotY, margine: false });
      } else ostacoli.push({ tipo: "cerchio", x: o.x, z: o.z, r: (o.wBase + 3) * RAGGIO_LOTTO, margine: true });
    }
    for (const qq of l.quartieri) { const r = insegnaQ(qq); ostacoli.push({ tipo: "rettangolo", ...r, rot: 0, margine: true }); }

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
    tratti.push(punti ? { da: part.id, a: arr.id, forma, classe, peso, punti } : strada(classe));
  }
  return tratti;
}

/** Zone vietate al paesaggio: piazze + anelli (cerchi), insegne (rettangoli), collegamenti (segmenti). */
export function zoneCitta(l: LayoutCitta, c: CittaCollegamenti, dx = 0, dz = 0): Zona[] {
  const zone: Zona[] = [];
  for (const q of l.quartieri) {
    zone.push({ tipo: "cerchio", x: q.cx + dx, z: q.cz + dz, r: q.rAnello + MARGINE_ZONA });
    // stessa espressione di prima (anche nell'ordine delle somme): zone identiche per le città esistenti (C4.4)
    zone.push({ tipo: "rettangolo", x: q.cx + dx, z: q.cz + dz + q.r + (q.r ? 5.7 : 8.5), w: 10.5, d: 3.2 });
  }
  for (const t of collegamentiCitta(l, c)) {
    const larghezza = (t.forma === "strada" ? LARGHEZZA_STRADA : LARGHEZZA_CLASSE[t.classe]) + MARGINE_ZONA;
    for (let i = 1; i < t.punti.length; i++) {
      const [ax, az] = t.punti[i - 1], [bx, bz] = t.punti[i];
      zone.push({ tipo: "segmento", ax: ax + dx, az: az + dz, bx: bx + dx, bz: bz + dz, larghezza, strada: true });
    }
  }
  return zone;
}

/**
 * Altezza del corpo semplificato (vista mondo). 0 = lotto vuoto (solo cartello), come in edificio().
 * Progetto: 0.68 + FH per tappa. Attività: stessa regola dei piani di edificio().
 */
export function altezzaSemplice(p: Progetto): number {
  if (p.tipo === "attivita") {
    const f = p.tappe.filter((t) => t.s === "fatto").length;
    if (!f) return 0;
    const piani = Math.min(6, Math.max(1, Math.ceil(f / Math.max(1, Math.ceil(f / 6)))));
    const daFare = p.tappe.some((t) => t.s !== "fatto");
    return 0.68 + piani * 1.0 + (daFare ? 0.9 : 0);
  }
  if (p.livello === 0 || p.tappe.length === 0) return 0;
  return 0.68 + FH * p.tappe.length;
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
