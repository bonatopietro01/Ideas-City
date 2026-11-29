"use client";
// R12 (C12.1, C12.2, C12.4): grafo per palazzi in SVG, layout deterministico (cerchio), senza rete né simulazione.
// Nodi = palazzi (colore e nome, area ~ nodi nel grafo); archi orientati pesati, colore del palazzo di partenza.
import { useMemo, useState } from "react";
import type { PalazzoGrafo, SintesiGrafoVista } from "./progetto-client";

const L = 640;
const C = L / 2;
const MAX_FILE = 8;

interface Arco { da: string; a: string; peso: number }

export function GrafoPalazzi({ palazzi, sintesi }: { palazzi: PalazzoGrafo[]; sintesi: SintesiGrafoVista }) {
  const [sel, setSel] = useState<string | null>(null);
  const [sopra, setSopra] = useState<string | null>(null);

  const dati = useMemo(() => {
    const palDi = new Map<string, string>();
    for (const p of palazzi) for (const f of p.fonti) if (!palDi.has(f)) palDi.set(f, p.id);
    const nodi = new Map(palazzi.map((p) => [p.id, 0]));
    for (const [f, s] of Object.entries(sintesi.file)) {
      const p = palDi.get(f);
      if (p) nodi.set(p, (nodi.get(p) ?? 0) + s.nodi);
    }
    const pesi = new Map<string, number>();
    for (const [da, a, w] of sintesi.archi) {
      const pa = palDi.get(da);
      const pb = palDi.get(a);
      if (!pa || !pb || pa === pb) continue;
      const k = `${pa}\u0000${pb}`;
      pesi.set(k, (pesi.get(k) ?? 0) + w);
    }
    const archi: Arco[] = [...pesi.entries()].map(([k, peso]) => {
      const [da, a] = k.split("\u0000");
      return { da, a, peso };
    }).sort((x, y) => x.peso - y.peso);
    const ordinati = [...palazzi].sort((x, y) => (nodi.get(y.id) ?? 0) - (nodi.get(x.id) ?? 0) || (x.nome < y.nome ? -1 : 1));
    const maxN = Math.max(1, ...nodi.values());
    const R = ordinati.length <= 1 ? 0 : C - 90;
    const pos = new Map(ordinati.map((p, i) => {
      const t = -Math.PI / 2 + (i * 2 * Math.PI) / Math.max(1, ordinati.length);
      return [p.id, { x: C + R * Math.cos(t), y: C + R * Math.sin(t), r: 10 + 26 * Math.sqrt((nodi.get(p.id) ?? 0) / maxN) }];
    }));
    const maxW = Math.max(1, ...archi.map((a) => a.peso));
    return { palDi, nodi, archi, pos, maxW, colore: new Map(palazzi.map((p) => [p.id, p.colore])) };
  }, [palazzi, sintesi]);

  const fuoco = sopra ?? sel;
  const vicini = useMemo(() => {
    if (!fuoco) return null;
    const s = new Set([fuoco]);
    for (const a of dati.archi) {
      if (a.da === fuoco) s.add(a.a);
      if (a.a === fuoco) s.add(a.da);
    }
    return s;
  }, [fuoco, dati.archi]);

  const dettaglio = useMemo(() => {
    if (!sel) return null;
    const p = palazzi.find((x) => x.id === sel);
    if (!p) return null;
    const file = p.fonti.filter((f) => sintesi.file[f]).map((f) => ({ f, ...sintesi.file[f] }))
      .sort((a, b) => b.grado - a.grado || b.nodi - a.nodi || (a.f < b.f ? -1 : 1));
    const nome = new Map(palazzi.map((x) => [x.id, x.nome]));
    const verso = dati.archi.filter((a) => a.da === sel).sort((a, b) => b.peso - a.peso).map((a) => ({ id: a.a, nome: nome.get(a.a) ?? a.a, peso: a.peso }));
    const da = dati.archi.filter((a) => a.a === sel).sort((a, b) => b.peso - a.peso).map((a) => ({ id: a.da, nome: nome.get(a.da) ?? a.da, peso: a.peso }));
    return { p, file, verso, da, nodi: dati.nodi.get(sel) ?? 0 };
  }, [sel, palazzi, sintesi, dati]);

  if (!palazzi.length) return <p className="nota">Questa città non ha palazzi da mostrare.</p>;

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "flex-start" }}>
      <svg viewBox={`0 0 ${L} ${L}`} role="img" aria-label="Grafo dei palazzi"
        style={{ flex: "1 1 360px", maxWidth: "100%", maxHeight: "68vh", background: "#fbfaf7", border: "1px solid var(--line)", borderRadius: 10 }}
        onClick={() => setSel(null)}>
        <defs>
          {palazzi.map((p) => (
            <marker key={p.id} id={`fr-${idSvg(p.id)}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M0,1 L10,5 L0,9 z" fill={p.colore} />
            </marker>
          ))}
        </defs>
        {dati.archi.map((a) => {
          const s = dati.pos.get(a.da)!;
          const t = dati.pos.get(a.a)!;
          const r = Math.log(1 + a.peso) / Math.log(1 + dati.maxW);
          const debole = r < 0.25;
          const acceso = vicini ? a.da === fuoco || a.a === fuoco : true;
          const op = !acceso ? 0.05 : vicini ? 0.9 : debole ? 0.18 : 0.3 + 0.5 * r;
          const d = curva(s, t);
          return (
            <path key={`${a.da}>${a.a}`} d={d} fill="none" stroke={dati.colore.get(a.da)} strokeOpacity={op}
              strokeWidth={debole ? 1 : 1.2 + 5 * r} strokeLinecap="round" markerEnd={`url(#fr-${idSvg(a.da)})`}>
              <title>{`${nomeDi(palazzi, a.da)} → ${nomeDi(palazzi, a.a)}: ${a.peso}`}</title>
            </path>
          );
        })}
        {palazzi.map((p) => {
          const q = dati.pos.get(p.id)!;
          const spento = vicini !== null && !vicini.has(p.id);
          return (
            <g key={p.id} style={{ cursor: "pointer" }} opacity={spento ? 0.25 : 1}
              onMouseEnter={() => setSopra(p.id)} onMouseLeave={() => setSopra(null)}
              onClick={(e) => { e.stopPropagation(); setSel(sel === p.id ? null : p.id); }}>
              <circle cx={q.x} cy={q.y} r={q.r} fill={p.colore} stroke={sel === p.id ? "#1d2430" : "#fff"} strokeWidth={sel === p.id ? 3 : 2} />
              <text x={q.x} y={q.y + q.r + 14} textAnchor="middle" fontSize="13" fill="#2b3340"
                stroke="#fbfaf7" strokeWidth="3" paintOrder="stroke">{p.nome}</text>
              <title>{`${p.nome}: ${dati.nodi.get(p.id) ?? 0} nodi`}</title>
            </g>
          );
        })}
      </svg>
      <div style={{ flex: "1 1 220px", minWidth: 0 }}>
        {dettaglio ? (
          <div>
            <p><b style={{ color: dettaglio.p.colore }}>●</b> <b>{dettaglio.p.nome}</b> <span className="sotto">{dettaglio.nodi} nodi · {dettaglio.file.length} file nel grafo</span></p>
            {dettaglio.file.length > 0 && (
              <ul style={{ paddingLeft: 18, margin: "4px 0" }}>
                {dettaglio.file.slice(0, MAX_FILE).map((f) => (
                  <li key={f.f} style={{ wordBreak: "break-word" }}>
                    <code>{f.f}</code> <span className="sotto">({f.nodi})</span>
                    {f.simboli.length > 0 && <div className="sotto">{f.simboli.join(", ")}</div>}
                  </li>
                ))}
              </ul>
            )}
            {dettaglio.verso.length > 0 && <p className="sotto">Usa: {dettaglio.verso.map((v) => `${v.nome} (${v.peso})`).join(", ")}</p>}
            {dettaglio.da.length > 0 && <p className="sotto">Usato da: {dettaglio.da.map((v) => `${v.nome} (${v.peso})`).join(", ")}</p>}
            {!dettaglio.verso.length && !dettaglio.da.length && <p className="sotto">Nessun collegamento con altri palazzi.</p>}
          </div>
        ) : (
          <p className="nota">Clicca un palazzo per vedere i suoi file principali e i collegamenti. Lo spessore di un collegamento è il numero di link nel grafo.</p>
        )}
      </div>
    </div>
  );
}

const idSvg = (id: string) => id.replace(/[^a-zA-Z0-9_-]/g, "_");
const nomeDi = (p: PalazzoGrafo[], id: string) => p.find((x) => x.id === id)?.nome ?? id;

/** Curva quadratica che parte e arriva al bordo dei cerchi; A→B e B→A curvano da lati opposti. */
function curva(s: { x: number; y: number; r: number }, t: { x: number; y: number; r: number }): string {
  const dx = t.x - s.x;
  const dy = t.y - s.y;
  const d = Math.hypot(dx, dy) || 1;
  const ux = dx / d, uy = dy / d;
  const nx = -uy, ny = ux;
  const k = d * 0.12;
  const mx = (s.x + t.x) / 2 + nx * k;
  const my = (s.y + t.y) / 2 + ny * k;
  const sx = s.x + ux * s.r + nx * s.r * 0.25;
  const sy = s.y + uy * s.r + ny * s.r * 0.25;
  const ex = t.x - ux * (t.r + 3) + nx * t.r * 0.25;
  const ey = t.y - uy * (t.r + 3) + ny * t.r * 0.25;
  return `M${sx.toFixed(1)},${sy.toFixed(1)} Q${mx.toFixed(1)},${my.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`;
}
