// R12 — Grafo veloce (C12.1–C12.4, C12.6). Solo server.
// - sintesi per file del grafo dell'app (nodi, simboli principali, archi pesati tra file) per la vista per palazzi;
// - layout deterministico del grafo completo, calcolato una volta e salvato accanto al graph.json dell'app
//   (graphify-out/aideacity/aideacity-layout.json), ricalcolato solo se cambia l'impronta di graph.json;
// - pagina leggera per vis-network@9.1.6 (physics spenta, archi dritti, archi nascosti in drag/zoom).
// Scrive solo sotto <base>/graphify-out/ (tmp + rename, niente symlink). Nessun percorso assoluto in uscita.
import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { ErroreProgetto } from "./errori";
import { dentroRadice } from "./percorso";
import { CDN_VIS_NETWORK } from "./vista-grafo";

export const MAX_BYTES_GRAFO_APP = 64 * 1024 * 1024;
export const FILE_LAYOUT = "aideacity-layout.json";
const VERSIONE_LAYOUT = 1;
const MAX_SIMBOLI = 4;
const MAX_LABEL = 80;

export interface PalazzoVista { id: string; nome: string; colore: string; fonti: string[] }
export interface FileSintesi { nodi: number; grado: number; simboli: string[] }
export interface SintesiGrafo {
  file: Record<string, FileSintesi>;
  /** [da, a, peso]: archi orientati tra file diversi, peso = numero di link */
  archi: [string, string, number][];
  nodi: number;
  link: number;
}

interface NodoApp { id: string; label: string; file: string; community: number }
interface LinkApp { s: string; t: string }
interface GrafoApp { nodi: NodoApp[]; link: LinkApp[]; impronta: string }

const confronto = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const taglia = (s: string) => (s.length > MAX_LABEL ? `${s.slice(0, MAX_LABEL - 1)}…` : s);

/** Legge <base>/<dirRel>/graph.json (già filtrato dall'app, percorsi relativi). */
async function leggiGrafoApp(base: string, dirRel: string): Promise<GrafoApp> {
  const rel = `${dirRel}/graph.json`;
  const p = await dentroRadice(base, rel);
  if (!p) throw new ErroreProgetto("grafo-assente", "Il grafo non c'è ancora: aggiorna dalla cartella.");
  const st = await fs.lstat(path.join(base, ...rel.split("/")));
  if (st.isSymbolicLink() || !st.isFile()) throw new ErroreProgetto("grafo-assente", "Il grafo non c'è ancora: aggiorna dalla cartella.");
  if (st.size > MAX_BYTES_GRAFO_APP) throw new ErroreProgetto("grafo-troppo-grande", "Il grafo è troppo grande per essere mostrato.");
  const testo = await fs.readFile(p, "utf8");
  let g: { nodes?: unknown; links?: unknown; edges?: unknown };
  try {
    g = JSON.parse(testo);
  } catch {
    throw new ErroreProgetto("grafo-non-valido", "graph.json non è un JSON valido.");
  }
  const nodi: NodoApp[] = [];
  const visti = new Set<string>();
  for (const n of Array.isArray(g.nodes) ? g.nodes : []) {
    if (!n || typeof n !== "object") continue;
    const o = n as Record<string, unknown>;
    if (typeof o.id !== "string" && typeof o.id !== "number") continue;
    const id = String(o.id);
    if (visti.has(id)) continue;
    visti.add(id);
    const file = typeof o.source_file === "string" ? o.source_file.replace(/\\/g, "/") : "";
    // difesa: niente percorsi assoluti verso il browser
    const fileSicuro = /^([a-zA-Z]:|\/)/.test(file) ? path.posix.basename(file) : file;
    nodi.push({
      id,
      label: taglia(typeof o.label === "string" ? o.label : id),
      file: fileSicuro,
      community: typeof o.community === "number" && Number.isInteger(o.community) ? o.community : -1,
    });
  }
  const link: LinkApp[] = [];
  const grezzi = Array.isArray(g.links) ? g.links : Array.isArray(g.edges) ? g.edges : [];
  for (const l of grezzi) {
    if (!l || typeof l !== "object") continue;
    const o = l as Record<string, unknown>;
    const s = String(o.source);
    const t = String(o.target);
    if (s === t || !visti.has(s) || !visti.has(t)) continue;
    link.push({ s, t });
  }
  return { nodi, link, impronta: createHash("sha256").update(testo, "utf8").digest("hex").slice(0, 32) };
}

// ---------- sintesi per file (vista per palazzi) ----------
function sintesi(g: GrafoApp): SintesiGrafo {
  const fileDi = new Map(g.nodi.map((n) => [n.id, n.file]));
  const grado = new Map<string, number>();
  const archi = new Map<string, number>();
  for (const l of g.link) {
    grado.set(l.s, (grado.get(l.s) ?? 0) + 1);
    grado.set(l.t, (grado.get(l.t) ?? 0) + 1);
    const da = fileDi.get(l.s)!;
    const a = fileDi.get(l.t)!;
    if (!da || !a || da === a) continue;
    const k = `${da}\u0000${a}`;
    archi.set(k, (archi.get(k) ?? 0) + 1);
  }
  const perFile = new Map<string, NodoApp[]>();
  for (const n of g.nodi) {
    if (!n.file) continue;
    const v = perFile.get(n.file);
    if (v) v.push(n);
    else perFile.set(n.file, [n]);
  }
  const file: Record<string, FileSintesi> = {};
  for (const f of [...perFile.keys()].sort(confronto)) {
    const ns = perFile.get(f)!;
    const ord = [...ns].sort((x, y) => (grado.get(y.id) ?? 0) - (grado.get(x.id) ?? 0) || confronto(x.label, y.label));
    file[f] = {
      nodi: ns.length,
      grado: ns.reduce((s, n) => s + (grado.get(n.id) ?? 0), 0),
      simboli: [...new Set(ord.map((n) => n.label))].slice(0, MAX_SIMBOLI),
    };
  }
  const lista = [...archi.entries()]
    .map(([k, peso]): [string, string, number] => {
      const [da, a] = k.split("\u0000");
      return [da, a, peso];
    })
    .sort((x, y) => y[2] - x[2] || confronto(x[0], y[0]) || confronto(x[1], y[1]));
  return { file, archi: lista, nodi: g.nodi.length, link: g.link.length };
}

// ---------- layout deterministico ----------
/** RNG con seme fisso (mulberry32). */
function rng(seme: number): () => number {
  let a = seme >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ANGOLO_AUREO = Math.PI * (3 - Math.sqrt(5));
const PASSO = 22; // distanza tipica tra nodi

/**
 * Layout per community: dentro ogni community un piccolo force-directed (seme fisso), poi le community,
 * trattate come dischi, si dispongono con attrazione per peso dei link tra community e repulsione senza
 * sovrapposizione. Costo O(Σk² + C²) per iterazione: pochi ms su un migliaio di nodi.
 */
export function calcolaLayout(nodi: { id: string; community: number }[], link: LinkApp[]): Record<string, [number, number]> {
  const caso = rng(0x41dea);
  const gruppi = new Map<number, string[]>();
  for (const n of nodi) {
    const g = gruppi.get(n.community);
    if (g) g.push(n.id);
    else gruppi.set(n.community, [n.id]);
  }
  const ordine = [...gruppi.keys()].sort((a, b) => gruppi.get(b)!.length - gruppi.get(a)!.length || a - b);
  const comDi = new Map<string, number>();
  for (const c of ordine) for (const id of gruppi.get(c)!) comDi.set(id, c);

  const interni = new Map<number, [string, string][]>();
  const traCom = new Map<string, number>();
  for (const l of link) {
    const a = comDi.get(l.s)!;
    const b = comDi.get(l.t)!;
    if (a === b) {
      const v = interni.get(a);
      if (v) v.push([l.s, l.t]);
      else interni.set(a, [[l.s, l.t]]);
    } else {
      const k = a < b ? `${a}|${b}` : `${b}|${a}`;
      traCom.set(k, (traCom.get(k) ?? 0) + 1);
    }
  }

  // 1. dentro ogni community (coordinate locali)
  const locale = new Map<string, [number, number]>();
  const raggio = new Map<number, number>();
  for (const c of ordine) {
    const ids = [...gruppi.get(c)!].sort(confronto);
    const k = ids.length;
    const x = new Float64Array(k);
    const y = new Float64Array(k);
    const idx = new Map(ids.map((id, i) => [id, i]));
    for (let i = 0; i < k; i++) {
      const r = PASSO * 0.6 * Math.sqrt(i + 0.5);
      const t = i * ANGOLO_AUREO + caso() * 0.3;
      x[i] = r * Math.cos(t);
      y[i] = r * Math.sin(t);
    }
    const archi = (interni.get(c) ?? []).map(([s, t]) => [idx.get(s)!, idx.get(t)!] as const);
    const ideale = PASSO;
    const iter = k > 1 ? Math.min(80, 20 + k) : 0;
    const dx = new Float64Array(k);
    const dy = new Float64Array(k);
    for (let it = 0; it < iter; it++) {
      const temp = ideale * (1 - it / iter) + 0.5;
      dx.fill(0);
      dy.fill(0);
      for (let i = 0; i < k; i++) {
        for (let j = i + 1; j < k; j++) {
          let ex = x[i] - x[j];
          let ey = y[i] - y[j];
          let d2 = ex * ex + ey * ey;
          if (d2 < 0.01) { ex = 0.1 * (i - j); ey = 0.1; d2 = ex * ex + ey * ey; }
          const f = (ideale * ideale) / d2;
          dx[i] += ex * f; dy[i] += ey * f;
          dx[j] -= ex * f; dy[j] -= ey * f;
        }
      }
      for (const [a, b] of archi) {
        const ex = x[a] - x[b];
        const ey = y[a] - y[b];
        const d = Math.sqrt(ex * ex + ey * ey) || 0.01;
        const f = d / ideale;
        dx[a] -= ex * f; dy[a] -= ey * f;
        dx[b] += ex * f; dy[b] += ey * f;
      }
      for (let i = 0; i < k; i++) {
        // gravità verso il centro della community
        dx[i] -= x[i] * 0.05; dy[i] -= y[i] * 0.05;
        const m = Math.sqrt(dx[i] * dx[i] + dy[i] * dy[i]) || 1;
        const s = Math.min(m, temp) / m;
        x[i] += dx[i] * s;
        y[i] += dy[i] * s;
      }
    }
    let cx = 0, cy = 0;
    for (let i = 0; i < k; i++) { cx += x[i]; cy += y[i]; }
    cx /= k; cy /= k;
    let rmax = 0;
    for (let i = 0; i < k; i++) {
      const px = x[i] - cx, py = y[i] - cy;
      locale.set(ids[i], [px, py]);
      rmax = Math.max(rmax, Math.sqrt(px * px + py * py));
    }
    raggio.set(c, rmax + PASSO);
  }

  // 2. community come dischi
  const C = ordine.length;
  const X = new Float64Array(C);
  const Y = new Float64Array(C);
  const R = ordine.map((c) => raggio.get(c)!);
  const iC = new Map(ordine.map((c, i) => [c, i]));
  let acc = 0;
  for (let i = 0; i < C; i++) {
    acc += R[i];
    const r = Math.sqrt(acc) * 14;
    X[i] = r * Math.cos(i * ANGOLO_AUREO);
    Y[i] = r * Math.sin(i * ANGOLO_AUREO);
  }
  const molle = [...traCom.entries()].map(([k, w]) => {
    const [a, b] = k.split("|").map(Number);
    return [iC.get(a)!, iC.get(b)!, w] as const;
  });
  const DX = new Float64Array(C);
  const DY = new Float64Array(C);
  const ITER = 300;
  for (let it = 0; it < ITER; it++) {
    const temp = 40 * (1 - it / ITER) + 1;
    DX.fill(0);
    DY.fill(0);
    for (const [a, b, w] of molle) {
      const ex = X[a] - X[b];
      const ey = Y[a] - Y[b];
      const d = Math.sqrt(ex * ex + ey * ey) || 0.01;
      const target = R[a] + R[b] + PASSO;
      if (d <= target) continue;
      const f = (Math.min(w, 20) * 0.02 * (d - target)) / d;
      DX[a] -= ex * f; DY[a] -= ey * f;
      DX[b] += ex * f; DY[b] += ey * f;
    }
    for (let i = 0; i < C; i++) {
      DX[i] -= X[i] * 0.01; DY[i] -= Y[i] * 0.01;
      for (let j = i + 1; j < C; j++) {
        let ex = X[i] - X[j];
        let ey = Y[i] - Y[j];
        let d = Math.sqrt(ex * ex + ey * ey);
        if (d < 0.01) { ex = 0.01 * (i - j); ey = 0.01; d = Math.sqrt(ex * ex + ey * ey); }
        const min = R[i] + R[j] + PASSO * 0.8;
        if (d < min) {
          const f = ((min - d) * 0.5) / d;
          DX[i] += ex * f; DY[i] += ey * f;
          DX[j] -= ex * f; DY[j] -= ey * f;
        }
      }
    }
    for (let i = 0; i < C; i++) {
      const m = Math.sqrt(DX[i] * DX[i] + DY[i] * DY[i]) || 1;
      const s = Math.min(m, temp) / m;
      X[i] += DX[i] * s;
      Y[i] += DY[i] * s;
    }
  }
  const out: Record<string, [number, number]> = {};
  for (const n of [...nodi].sort((a, b) => confronto(a.id, b.id))) {
    const i = iC.get(comDi.get(n.id)!)!;
    const [lx, ly] = locale.get(n.id)!;
    out[n.id] = [Math.round(X[i] + lx), Math.round(Y[i] + ly)];
  }
  return out;
}

/** Scrive un file sotto <base>/<dirRel>/ senza attraversare symlink (tmp + rename). */
async function scriviAccanto(base: string, dirRel: string, nome: string, testo: string): Promise<void> {
  if (!dirRel.startsWith("graphify-out/") || dirRel.split("/").includes("..") || nome.includes("/") || nome.includes("\\")) {
    throw new ErroreProgetto("percorso-vietato", "Si scrive solo dentro graphify-out/.");
  }
  const dir = await dentroRadice(base, dirRel);
  if (!dir) throw new ErroreProgetto("percorso-vietato", "La cartella del grafo uscirebbe dalla cartella collegata.");
  const stDir = await fs.lstat(path.join(base, ...dirRel.split("/")));
  if (stDir.isSymbolicLink() || !stDir.isDirectory()) throw new ErroreProgetto("percorso-vietato", "graphify-out/ non è una cartella normale: non si scrive.");
  const finale = path.join(dir, nome);
  const st = await fs.lstat(finale).catch(() => null);
  if (st && (st.isSymbolicLink() || !st.isFile())) throw new ErroreProgetto("percorso-vietato", "Il file del layout non è un file normale: non si scrive.");
  const tmp = `${finale}.${process.pid}.tmp`;
  await fs.writeFile(tmp, testo, "utf8");
  await fs.rename(tmp, finale);
}

interface LayoutSalvato { versione: number; impronta: string; posizioni: Record<string, [number, number]> }

/** Layout dalla cache se l'impronta di graph.json coincide, altrimenti calcolato e salvato. */
async function layoutPer(base: string, dirRel: string, g: GrafoApp): Promise<{ posizioni: Record<string, [number, number]>; calcolato: boolean; ms: number }> {
  const inizio = Date.now();
  const rel = `${dirRel}/${FILE_LAYOUT}`;
  const p = await dentroRadice(base, rel);
  if (p) {
    try {
      const st = await fs.lstat(path.join(base, ...rel.split("/")));
      if (!st.isSymbolicLink() && st.isFile() && st.size < MAX_BYTES_GRAFO_APP) {
        const j = JSON.parse(await fs.readFile(p, "utf8")) as LayoutSalvato;
        if (j && j.versione === VERSIONE_LAYOUT && j.impronta === g.impronta && j.posizioni && typeof j.posizioni === "object") {
          return { posizioni: j.posizioni, calcolato: false, ms: Date.now() - inizio };
        }
      }
    } catch {
      /* cache illeggibile: si ricalcola */
    }
  }
  const posizioni = calcolaLayout(g.nodi, g.link);
  const salvato: LayoutSalvato = { versione: VERSIONE_LAYOUT, impronta: g.impronta, posizioni };
  try {
    await scriviAccanto(base, dirRel, FILE_LAYOUT, JSON.stringify(salvato));
  } catch {
    /* cache non scrivibile: il layout vale comunque per questa apertura */
  }
  return { posizioni, calcolato: true, ms: Date.now() - inizio };
}

/** Da chiamare dopo l'aggiornamento del grafo: calcola e salva il layout (errori ignorati). */
export async function preparaLayout(base: string, dirRel: string): Promise<void> {
  try {
    const g = await leggiGrafoApp(base, dirRel);
    await layoutPer(base, dirRel, g);
  } catch {
    /* la vista lo ricalcolerà all'apertura */
  }
}

// ---------- pagina leggera ----------
const PALETTE = ["#7a8699", "#8f9bb3", "#6f7d8c", "#9aa5b1", "#85929e"];

/** JSON sicuro dentro <script type="application/json">. */
const jsonInline = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");

const SCRIPT_PAGINA = `(function(){
var D=JSON.parse(document.getElementById('dati').textContent);
function rgba(h,a){var n=parseInt(h.slice(1),16);return 'rgba('+(n>>16&255)+','+(n>>8&255)+','+(n&255)+','+a+')';}
var maxW=1;D.e.forEach(function(e){if(e[3]>maxW)maxW=e[3];});
var nodes=new vis.DataSet(D.n.map(function(n){return {id:n[0],label:n[1],x:n[3],y:n[4],value:n[5],color:{background:n[2],border:n[2],highlight:{background:n[2],border:'#1d2430'},hover:{background:n[2],border:'#1d2430'}},font:{color:'#2b3340',size:11,strokeWidth:2,strokeColor:'#ffffff'},_c:n[2]};}));
function stileArco(e){var w=e[3],r=Math.log(1+w)/Math.log(1+maxW);var debole=w<=1;var a=debole?0.14:0.25+0.5*r;return {width:debole?0.6:0.8+3.2*r,color:{color:rgba(e[2],a),highlight:rgba(e[2],0.95),hover:rgba(e[2],0.9),inherit:false},_a:a};}
var edges=new vis.DataSet(D.e.map(function(e,i){var s=stileArco(e);return {id:i,from:e[0],to:e[1],width:s.width,color:s.color,_e:e,_a:s._a};}));
var net=new vis.Network(document.getElementById('g'),{nodes:nodes,edges:edges},{
physics:{enabled:false},layout:{improvedLayout:false,randomSeed:1},
interaction:{hover:true,hideEdgesOnDrag:true,hideEdgesOnZoom:true,tooltipDelay:120},
nodes:{shape:'dot',borderWidth:1,scaling:{min:4,max:22,label:{enabled:true,min:9,max:16,drawThreshold:7,maxVisible:22}}},
edges:{smooth:false,arrows:{to:{enabled:true,scaleFactor:0.35}},selectionWidth:1.5,hoverWidth:1}});
var info=document.getElementById('info');var vicini=null;
function evidenzia(id){var nb={};nb[id]=1;net.getConnectedNodes(id).forEach(function(x){nb[x]=1;});
var un=[];nodes.forEach(function(n){var on=!!nb[n.id];un.push({id:n.id,color:{background:on?n._c:'#e3e6ea',border:on?n._c:'#d5d9de'},font:{color:on?'#2b3340':'rgba(43,51,64,0.15)'}});});nodes.update(un);
var ue=[];edges.forEach(function(e){var on=e.from===id||e.to===id;ue.push({id:e.id,color:{color:on?rgba(e._e[2],0.85):rgba(e._e[2],0.04),highlight:rgba(e._e[2],0.95),hover:rgba(e._e[2],0.9),inherit:false}});});edges.update(ue);vicini=id;}
function ripristina(){if(vicini===null)return;var un=[];nodes.forEach(function(n){un.push({id:n.id,color:{background:n._c,border:n._c},font:{color:'#2b3340'}});});nodes.update(un);
var ue=[];edges.forEach(function(e){ue.push({id:e.id,color:{color:rgba(e._e[2],e._a),highlight:rgba(e._e[2],0.95),hover:rgba(e._e[2],0.9),inherit:false}});});edges.update(ue);vicini=null;}
function mostra(id){var n=D.n[D.i[id]];info.textContent='';var b=document.createElement('b');b.textContent=n[1];info.appendChild(b);
var p=document.createElement('div');p.textContent=(n[6]?n[6]+' · ':'')+n[7];info.appendChild(p);
var c=document.createElement('div');c.textContent=net.getConnectedNodes(id).length+' collegamenti';info.appendChild(c);info.hidden=false;}
net.on('click',function(p){if(p.nodes.length){evidenzia(p.nodes[0]);mostra(p.nodes[0]);}else{ripristina();info.hidden=true;}});
var cerca=document.getElementById('cerca');cerca.addEventListener('keydown',function(ev){if(ev.key!=='Enter')return;var q=cerca.value.trim().toLowerCase();if(!q)return;
for(var i=0;i<D.n.length;i++){if(String(D.n[i][1]).toLowerCase().indexOf(q)>=0){var id=D.n[i][0];net.selectNodes([id]);net.focus(id,{scale:1.2,animation:false});evidenzia(id);mostra(id);return;}}});
net.once('afterDrawing',function(){document.getElementById('carico').hidden=true;});
try{parent.postMessage({tipo:'aideacity-grafo-pronto'},'*');}catch(_){}
})();`;

const STILE_PAGINA = `html,body{margin:0;height:100%;background:#fbfaf7;font:13px system-ui,sans-serif;color:#2b3340}
#g{position:absolute;inset:0}
#barra{position:absolute;top:8px;left:8px;display:flex;gap:8px;align-items:center;background:rgba(255,255,255,.92);border:1px solid #e1e4e8;border-radius:8px;padding:4px 8px;z-index:2}
#barra input{border:1px solid #d5d9de;border-radius:6px;padding:3px 6px;font:inherit;width:180px}
#barra span{color:#6b7380}
#info{position:absolute;bottom:8px;left:8px;max-width:360px;background:rgba(255,255,255,.95);border:1px solid #e1e4e8;border-radius:8px;padding:8px 10px;z-index:2;word-break:break-word}
#carico{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);color:#6b7380}`;

/**
 * Pagina leggera del grafo completo. I nodi prendono il colore del palazzo del loro file (se c'è), gli archi
 * quello del palazzo di partenza; il peso di un arco è il numero di link tra i due file.
 */
function paginaLeggera(g: GrafoApp, posizioni: Record<string, [number, number]>, palazzi: PalazzoVista[]): string {
  const palDi = new Map<string, PalazzoVista>();
  for (const p of palazzi) for (const f of p.fonti) if (!palDi.has(f)) palDi.set(f, p);
  const fileDi = new Map(g.nodi.map((n) => [n.id, n.file]));
  const pesoFile = new Map<string, number>();
  for (const l of g.link) {
    const k = `${fileDi.get(l.s)}\u0000${fileDi.get(l.t)}`;
    pesoFile.set(k, (pesoFile.get(k) ?? 0) + 1);
  }
  const grado = new Map<string, number>();
  for (const l of g.link) {
    grado.set(l.s, (grado.get(l.s) ?? 0) + 1);
    grado.set(l.t, (grado.get(l.t) ?? 0) + 1);
  }
  const colore = (n: NodoApp) => palDi.get(n.file)?.colore ?? PALETTE[((n.community % PALETTE.length) + PALETTE.length) % PALETTE.length];
  const coloreDi = new Map(g.nodi.map((n) => [n.id, colore(n)]));
  const indice: Record<string, number> = {};
  // [id, label, colore, x, y, valore, palazzo, file]
  const n = g.nodi.map((x, i) => {
    indice[x.id] = i;
    const [px, py] = posizioni[x.id] ?? [0, 0];
    return [x.id, x.label, coloreDi.get(x.id)!, px, py, 1 + (grado.get(x.id) ?? 0), palDi.get(x.file)?.nome ?? "", x.file];
  });
  // archi unici per coppia orientata: [da, a, colore, peso]
  const visti = new Set<string>();
  const e: [string, string, string, number][] = [];
  for (const l of g.link) {
    const k = `${l.s}\u0000${l.t}`;
    if (visti.has(k)) continue;
    visti.add(k);
    e.push([l.s, l.t, coloreDi.get(l.s)!, pesoFile.get(`${fileDi.get(l.s)}\u0000${fileDi.get(l.t)}`) ?? 1]);
  }
  return `<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Grafo completo</title><style>${STILE_PAGINA}</style>
<script src="${CDN_VIS_NETWORK}standalone/umd/vis-network.min.js"></script></head><body>
<div id="g"></div><div id="barra"><input id="cerca" type="search" placeholder="Cerca un simbolo e premi Invio" autocomplete="off"><span>${g.nodi.length} nodi · ${e.length} collegamenti</span></div>
<div id="info" hidden></div><div id="carico">Disegno il grafo…</div>
<script type="application/json" id="dati">${jsonInline({ n, e, i: indice })}</script>
<script>${SCRIPT_PAGINA}</script></body></html>`;
}

export interface VistaVeloce { sintesi: SintesiGrafo; html: string; layout: { calcolato: boolean; ms: number } }

/** Sintesi per palazzi + pagina leggera del grafo completo per la cartella del grafo dell'app. */
export async function vistaVeloce(base: string, dirRel: string, palazzi: PalazzoVista[]): Promise<VistaVeloce> {
  const g = await leggiGrafoApp(base, dirRel);
  const lay = await layoutPer(base, dirRel, g);
  return { sintesi: sintesi(g), html: paginaLeggera(g, lay.posizioni, palazzi), layout: { calcolato: lay.calcolato, ms: lay.ms } };
}
