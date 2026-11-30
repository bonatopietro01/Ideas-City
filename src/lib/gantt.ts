// Gantt della città (contratto contesto-gantt §1.2–§2). Modulo puro e isomorfo: generazione deterministica dal piano,
// riconciliazione dopo un aggiornamento e modifiche dell'utente. Nessun I/O; solo `aggiungiVoce` usa nuovoId.
import type { Citta, Gantt, PassoPiano, PianoCitta, PianoPalazzo, StatoVoce, VoceGantt, CampoVoce } from "./types";
import { nuovoId } from "./mondo";
import { pianoCitta } from "./piano";
import { applicaStatoAgente, chiavePassoBase } from "./lavoro";

export const MAX_VOCI = 300, DURATA_MAX = 365, INIZIO_MAX = 3650;
const MAX_DIPENDENZE_GENERATE = 5, MAX_CRITERI = 5, MAX_SOTTO = 8;

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const int = (x: number, a: number, b: number, d: number) => (Number.isFinite(x) ? clamp(Math.round(x), a, b) : d);
const unaRiga = (s: string) => String(s ?? "").replace(/[\r\n]+/g, " ").trim();
const perId = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const fine = (v: Pick<VoceGantt, "inizio" | "durata">) => v.inizio + v.durata; // primo giorno dopo la voce

/** §1.3: identità stabile di un passo dentro il suo palazzo. */
export function chiavePasso(x: PassoPiano): string { return chiavePassoBase(x); }

/** D3: durata della voce di un palazzo, 1..10 giorni. */
export function durataD3(pp: PianoPalazzo): number {
  return clamp(1 + pp.passi.length + Math.round((pp.piani.previsti - pp.piani.fatti) / 2), 1, 10);
}

const STATO_DA_PALAZZO: Record<PianoPalazzo["stato"], StatoVoce> = {
  "in-corso": "in-corso", "da-chiarire": "da-chiarire", "da-fare": "da-fare", fatto: "da-fare",
};
const STATO_DA_PASSO: Record<PassoPiano["stato"], StatoVoce> = { dafare: "da-fare", parziale: "in-corso", chiarire: "da-chiarire" };

/** Genera il Gantt dal piano (C16.1): voci madre per palazzo in serie, sotto-voci per passo, dipendenze dal grafo. */
export function generaGantt(c: Citta, piano: PianoCitta, oggi: string, adesso: string): Gantt {
  const progetti = new Map(c.progetti.map((p) => [p.id, p]));
  const milestone = new Map((c.contesto?.dati?.valido ? c.contesto.dati.milestone : []).map((m) => [m.id, m]));
  const ids = piano.ordine.filter((id) => {
    const pp = piano.palazzi[id];
    return pp && progetti.has(id) && (pp.livello.effettivo < 4 || pp.passi.length > 0);
  });
  const posizione = new Map(ids.map((id, i) => [id, i]));
  const voci: VoceGantt[] = [];
  let giorno = 0;
  ids.forEach((id, i) => {
    const pp = piano.palazzi[id];
    const p = progetti.get(id)!;
    const durata = durataD3(pp);
    const inizio = Math.min(giorno, INIZIO_MAX);
    giorno += durata;

    let criteri = pp.passi.filter((x) => x.origine === "milestone" && x.milestone && milestone.has(x.milestone))
      .map((x) => unaRiga(milestone.get(x.milestone!)!.criterio).slice(0, 200)).filter(Boolean);
    criteri = [...new Set(criteri)].slice(0, MAX_CRITERI);
    if (!criteri.length) criteri = ["I controlli del progetto passano", ...(pp.passi[0] ? [unaRiga(pp.passi[0].testo).slice(0, 200)] : [])];

    // dipendenze: A usa B (peso > 0) e B viene prima di A; senza relazioni si usano i collegamenti
    const rel = (p.relazioni ?? []).filter((r) => r.peso > 0);
    const candidati = (rel.length ? rel : (p.collegamenti ?? []).map((verso) => ({ verso, peso: 0 })))
      .filter((r) => r.verso !== id && posizione.has(r.verso) && posizione.get(r.verso)! < i);
    const dipende = [...new Map(candidati.map((r) => [r.verso, r.peso])).entries()]
      .sort((a, b) => b[1] - a[1] || perId(a[0], b[0])).slice(0, MAX_DIPENDENZE_GENERATE).map(([v]) => `p:${v}`);

    const idMadre = `p:${id}`;
    const pm = pp.passi.find((x) => x.origine === "milestone" && x.milestone)?.milestone;
    voci.push({
      id: idMadre, titolo: unaRiga(p.nome).slice(0, 120) || "Palazzo", madre: null, origine: { tipo: "palazzo", palazzo: id },
      inizio, durata, dipende, stato: STATO_DA_PALAZZO[pp.stato], note: "", ordine: i + 1, criteri,
      ...(pm ? { milestone: pm } : {}), statoDa: "app",
    });

    const passi = pp.passi.slice(0, MAX_SOTTO);
    const n = passi.length;
    if (n) {
      const base = Math.floor(durata / n), resto = durata % n;
      let g = inizio;
      passi.forEach((x, k) => {
        const d = Math.max(1, base + (k < resto ? 1 : 0));
        voci.push({
          id: `s:${id}:${chiavePasso(x)}`, titolo: unaRiga(x.testo).slice(0, 120) || "Passo", madre: idMadre,
          origine: { tipo: "passo", palazzo: id, chiave: chiavePasso(x) },
          inizio: Math.min(g, INIZIO_MAX), durata: d, dipende: [], stato: STATO_DA_PASSO[x.stato], note: "", ordine: k + 1, criteri: [],
          ...(x.milestone ? { milestone: x.milestone } : {}), statoDa: "app",
        });
        g += d;
      });
    }
  });
  // sotto-voci con chiave ripetuta (stesso passo due volte): tiene la prima
  const visti = new Set<string>();
  const uniche = voci.filter((v) => (visti.has(v.id) ? false : (visti.add(v.id), true))).slice(0, MAX_VOCI);
  return { formato: 1, inizio: oggi, creato: adesso, aggiornato: adesso, voci: uniche };
}

/** Una voce "fatto" il cui lavoro il codice non conferma ancora (§1.5). */
export function voceDaConfermare(v: VoceGantt, piano: PianoCitta): boolean {
  if (v.stato !== "fatto" || !v.origine.palazzo) return false;
  const pp = piano.palazzi[v.origine.palazzo];
  if (!pp) return false;
  if (v.origine.tipo === "passo") return pp.passi.some((x) => chiavePasso(x) === v.origine.chiave);
  if (v.origine.tipo === "palazzo") return pp.passi.length > 0 || pp.livello.effettivo < 4;
  return false;
}

// ---------- riconciliazione (§1.4) ----------
export function riconciliaGantt(
  g: Gantt, c: Citta, piano: PianoCitta, adesso: string,
): { gantt: Gantt; nuove: string[]; sparite: string[]; chiuse: string[] } {
  const G = generaGantt(c, piano, g.inizio, adesso).voci;
  const cand = new Map(G.map((v) => [v.id, v]));
  const nuove: string[] = [], sparite: string[] = [], chiuse: string[] = [];
  const voci: VoceGantt[] = [];
  for (const v of g.voci) {
    if (v.origine.tipo === "utente") { voci.push(v); continue; }
    const k = cand.get(v.id);
    const mod = new Set(v.modificata ?? []);
    if (k) {
      const nv: VoceGantt = { ...v };
      if (!mod.has("titolo")) nv.titolo = k.titolo;
      if (!mod.has("criteri")) nv.criteri = [...k.criteri];
      if (!mod.has("milestone")) { if (k.milestone) nv.milestone = k.milestone; else delete nv.milestone; }
      delete nv.sparita;
      voci.push(nv);
      continue;
    }
    if (v.proposta) continue; // proposta mai accettata e non più nel piano: non è lavoro dell'utente
    const pal = v.origine.palazzo;
    if (pal && piano.palazzi[pal]) {
      const nv: VoceGantt = { ...v };
      delete nv.sparita;
      if (v.stato !== "fatto" && !mod.has("stato")) { nv.stato = "fatto"; nv.statoDa = "codice"; chiuse.push(v.id); }
      voci.push(nv);
    } else {
      if (!v.sparita) sparite.push(v.id);
      voci.push({ ...v, sparita: true });
    }
  }
  const rifiutate = new Set(g.rifiutate ?? []);
  const presenti = new Map(voci.map((v) => [v.id, v]));
  const aggiunte = new Map<string, { nuova: VoceGantt; cand: VoceGantt }>();
  for (const k of G) {
    if (presenti.has(k.id) || rifiutate.has(k.id) || voci.length >= MAX_VOCI) continue;
    if (!k.madre) {
      const attive = voci.filter((v) => !v.sparita && !v.madre);
      const maxOrdine = Math.max(0, ...attive.map((v) => v.ordine));
      const maxFine = Math.max(0, ...voci.filter((v) => !v.sparita).map(fine));
      const nv: VoceGantt = {
        ...k, inizio: clamp(maxFine, 0, INIZIO_MAX), ordine: maxOrdine + 1,
        dipende: k.dipende.filter((d) => presenti.has(d) || aggiunte.has(d)), proposta: true,
      };
      voci.push(nv); presenti.set(nv.id, nv); aggiunte.set(nv.id, { nuova: nv, cand: k }); nuove.push(nv.id);
      continue;
    }
    const madre = presenti.get(k.madre);
    if (!madre) continue; // madre scartata: la sotto-voce non arriva da sola
    const nuovaMadre = aggiunte.get(k.madre);
    const fratelli = voci.filter((v) => v.madre === k.madre);
    const inizio = nuovaMadre ? madre.inizio + (k.inizio - nuovaMadre.cand.inizio) : fine(madre) - 1;
    const nv: VoceGantt = {
      ...k, inizio: clamp(inizio, 0, INIZIO_MAX), durata: nuovaMadre ? k.durata : 1,
      ordine: Math.max(0, ...fratelli.map((v) => v.ordine)) + 1, dipende: [], proposta: true,
    };
    voci.push(nv); presenti.set(nv.id, nv); nuove.push(nv.id);
  }
  return { gantt: { ...g, voci, aggiornato: adesso }, nuove, sparite, chiuse };
}

/** Helper unico per P4: riconciliazione con il piano attuale, poi stati scritti dall'agente. */
export function dopoAggiornamento(c: Citta, adesso: string): { citta: Citta; avvisi: string[] } {
  if (!c.gantt) return { citta: c, avvisi: [] };
  const r = riconciliaGantt(c.gantt, c, pianoCitta(c), adesso);
  const a = applicaStatoAgente(r.gantt, c.lavoro?.piano, adesso);
  const avvisi: string[] = [];
  const n = (k: number, uno: string, piu: string) => `${k} ${k === 1 ? uno : piu}`;
  if (r.nuove.length) avvisi.push(`${n(r.nuove.length, "voce nuova", "voci nuove")} da accettare`);
  if (r.sparite.length) avvisi.push(n(r.sparite.length, "voce sparita", "voci sparite"));
  if (a.cambiate.length) avvisi.push(`L'agente ha aggiornato ${n(a.cambiate.length, "voce", "voci")}`);
  if (a.conflitti.length) avvisi.push(`Conflitto su ${n(a.conflitti.length, "voce", "voci")} (${a.conflitti.slice(0, 5).join(", ")}${a.conflitti.length > 5 ? ", …" : ""}): stato cambiato sia nell'app sia dall'agente, tenuto quello dell'app`);
  if (a.sconosciute.length) avvisi.push(`piano-gantt.json ha ${n(a.sconosciute.length, "voce sconosciuta", "voci sconosciute")}: ignorate`);
  if (r.chiuse.length) avvisi.push(`${n(r.chiuse.length, "voce chiusa", "voci chiuse")} dal codice`);
  return { citta: { ...c, gantt: a.gantt }, avvisi };
}

// ---------- modifiche (§2) ----------
type Esito = { ok: true; gantt: Gantt } | { ok: false; motivo: string };

const segna = (v: VoceGantt, ...campi: CampoVoce[]): VoceGantt => ({ ...v, modificata: [...new Set([...(v.modificata ?? []), ...campi])] });
const conVoci = (g: Gantt, voci: VoceGantt[], adesso: string): Gantt => ({ ...g, voci, aggiornato: adesso });

/** Allarga ogni madre fino a contenere le sue figlie (non la restringe). */
function contieniFiglie(voci: VoceGantt[], soloMadre?: string): VoceGantt[] {
  return voci.map((m) => {
    if (m.madre || (soloMadre && m.id !== soloMadre)) return m;
    const figlie = voci.filter((v) => v.madre === m.id);
    if (!figlie.length) return m;
    const a = Math.min(m.inizio, ...figlie.map((f) => f.inizio));
    const b = Math.max(fine(m), ...figlie.map(fine));
    if (a === m.inizio && b === fine(m)) return m;
    return segna({ ...m, inizio: a, durata: clamp(b - a, 1, DURATA_MAX) }, "inizio", "durata");
  });
}

export function aggiungiVoce(
  g: Gantt, v: { titolo: string; madre?: string | null; inizio?: number; durata?: number }, adesso: string,
): Gantt {
  if (g.voci.length >= MAX_VOCI) return g;
  const titolo = unaRiga(v.titolo).slice(0, 120);
  if (!titolo) return g;
  const madre = v.madre ? g.voci.find((x) => x.id === v.madre && !x.madre) : undefined;
  const fratelli = g.voci.filter((x) => x.madre === (madre?.id ?? null));
  const predefinito = madre ? madre.inizio : Math.max(0, ...g.voci.filter((x) => !x.sparita).map(fine));
  const nv: VoceGantt = {
    id: `u:${nuovoId("v")}`, titolo, madre: madre?.id ?? null,
    origine: { tipo: "utente", ...(madre?.origine.palazzo ? { palazzo: madre.origine.palazzo } : {}) },
    inizio: int(v.inizio ?? predefinito, 0, INIZIO_MAX, 0), durata: int(v.durata ?? 1, 1, DURATA_MAX, 1),
    dipende: [], stato: "da-fare", note: "", ordine: Math.max(0, ...fratelli.map((x) => x.ordine)) + 1, criteri: [], statoDa: "app",
  };
  const voci = [...g.voci, nv];
  return conVoci(g, madre ? contieniFiglie(voci, madre.id) : voci, adesso);
}

export function modificaVoce(
  g: Gantt, id: string, campi: Partial<Pick<VoceGantt, "titolo" | "note" | "stato" | "criteri" | "milestone">>, adesso: string,
): Gantt {
  let cambiato = false;
  const voci = g.voci.map((v) => {
    if (v.id !== id) return v;
    let nv: VoceGantt = { ...v };
    const toccati: CampoVoce[] = [];
    if (campi.titolo !== undefined) {
      const t = unaRiga(campi.titolo).slice(0, 120);
      if (t) { nv.titolo = t; toccati.push("titolo"); }
    }
    if (campi.note !== undefined) { nv.note = String(campi.note).slice(0, 2000); toccati.push("note"); }
    if (campi.stato !== undefined && (["da-fare", "in-corso", "fatto", "da-chiarire"] as const).includes(campi.stato)) {
      nv.stato = campi.stato; nv.statoDa = "app"; toccati.push("stato");
    }
    if (campi.criteri !== undefined) {
      nv.criteri = campi.criteri.map((c) => unaRiga(c).slice(0, 200)).filter(Boolean).slice(0, MAX_CRITERI); toccati.push("criteri");
    }
    if ("milestone" in campi) {
      if (campi.milestone && /^M[1-9]\d{0,2}$/.test(campi.milestone)) nv.milestone = campi.milestone; else delete nv.milestone;
      toccati.push("milestone");
    }
    if (!toccati.length) return v;
    cambiato = true;
    nv = segna(nv, ...toccati);
    return nv;
  });
  return cambiato ? conVoci(g, voci, adesso) : g;
}

/** Dipendenti diretti: id → voci che dipendono da id. */
function dipendentiDi(voci: VoceGantt[]): Map<string, string[]> {
  const m = new Map<string, string[]>();
  for (const v of voci) for (const d of v.dipende) (m.get(d) ?? m.set(d, []).get(d)!).push(v.id);
  return m;
}
/** Chiusura transitiva dei dipendenti di `radici` (escluse le radici). */
function transitivi(voci: VoceGantt[], radici: string[]): Set<string> {
  const dip = dipendentiDi(voci);
  const out = new Set<string>();
  const coda = [...radici];
  while (coda.length) {
    const x = coda.shift()!;
    for (const y of dip.get(x) ?? []) if (!out.has(y) && !radici.includes(y)) { out.add(y); coda.push(y); }
  }
  return out;
}

/** Sposta una voce (con le figlie, se è madre) di `delta` giorni, con clamp. */
function trasla(voci: VoceGantt[], id: string, delta: number): VoceGantt[] {
  if (!delta) return voci;
  return voci.map((v) => (v.id === id || v.madre === id ? segna({ ...v, inizio: clamp(v.inizio + delta, 0, INIZIO_MAX) }, "inizio") : v));
}

/** Spinge in avanti, in ordine topologico, i dipendenti (transitivi) di `id`; mai indietro. */
function spingi(voci: VoceGantt[], id: string): { voci: VoceGantt[]; mosse: string[] } {
  const radici = [id, ...voci.filter((v) => v.madre === id).map((v) => v.id)];
  const insieme = transitivi(voci, radici);
  // ordine topologico (Kahn) ristretto all'insieme, a parità per id
  const per = () => new Map(voci.map((v) => [v.id, v]));
  const gradi = new Map<string, number>();
  for (const x of insieme) gradi.set(x, per().get(x)!.dipende.filter((d) => insieme.has(d)).length);
  const pronti = [...insieme].filter((x) => !gradi.get(x)).sort(perId);
  const ordine: string[] = [];
  const dip = dipendentiDi(voci);
  while (pronti.length) {
    const x = pronti.shift()!;
    ordine.push(x);
    for (const y of dip.get(x) ?? []) {
      if (!insieme.has(y)) continue;
      gradi.set(y, gradi.get(y)! - 1);
      if (!gradi.get(y)) { pronti.push(y); pronti.sort(perId); }
    }
  }
  const mosse: string[] = [];
  for (const x of ordine) {
    const m = per();
    const v = m.get(x)!;
    const minimo = Math.max(0, ...v.dipende.map((d) => m.get(d)).filter((d): d is VoceGantt => !!d).map(fine));
    if (v.inizio < minimo) {
      voci = trasla(voci, x, minimo - v.inizio);
      if (v.madre) voci = contieniFiglie(voci, v.madre);
      mosse.push(x);
    }
  }
  return { voci, mosse };
}

export function spostaVoce(g: Gantt, id: string, inizio: number, durata: number, adesso: string): { gantt: Gantt; dipendenti: string[] } {
  const v = g.voci.find((x) => x.id === id);
  if (!v) return { gantt: g, dipendenti: [] };
  const ni = int(inizio, 0, INIZIO_MAX, v.inizio);
  let nd = int(durata, 1, DURATA_MAX, v.durata);
  let voci = trasla(g.voci, id, ni - v.inizio);
  if (!v.madre) {
    // la madre contiene sempre le figlie
    const figlie = voci.filter((x) => x.madre === id);
    if (figlie.length) nd = clamp(Math.max(nd, Math.max(...figlie.map(fine)) - ni), 1, DURATA_MAX);
  }
  voci = voci.map((x) => (x.id === id ? segna({ ...x, inizio: ni, durata: nd }, "inizio", "durata") : x));
  if (v.madre) voci = contieniFiglie(voci, v.madre);
  const gantt = conVoci(g, voci, adesso);
  return { gantt, dipendenti: spingi(voci, id).mosse };
}

export function spostaDipendenti(g: Gantt, id: string, adesso: string): Gantt {
  const r = spingi(g.voci, id);
  return r.mosse.length ? conVoci(g, r.voci, adesso) : g;
}

/** Percorso di un ciclo che si creerebbe dando a `id` le dipendenze `dipende`, es. ["p:a","p:b","p:a"]; null se nessuno. */
export function trovaCiclo(g: Gantt, id: string, dipende: string[]): string[] | null {
  const deps = new Map(g.voci.map((v) => [v.id, v.id === id ? [...dipende] : [...v.dipende]]));
  if (!deps.has(id)) deps.set(id, [...dipende]);
  const visti = new Set<string>();
  const cammino: string[] = [id];
  const visita = (x: string): boolean => {
    for (const d of [...(deps.get(x) ?? [])].sort(perId)) {
      if (d === id) { cammino.push(id); return true; }
      if (visti.has(d) || !deps.has(d)) continue;
      visti.add(d);
      cammino.push(d);
      if (visita(d)) return true;
      cammino.pop();
    }
    return false;
  };
  return visita(id) ? cammino : null;
}

export function impostaDipendenze(g: Gantt, id: string, dipende: string[], adesso: string): Esito {
  const per = new Map(g.voci.map((v) => [v.id, v]));
  const v = per.get(id);
  if (!v) return { ok: false, motivo: "Voce non trovata." };
  const lista = [...new Set(dipende)];
  for (const d of lista) {
    const x = per.get(d);
    if (!x) return { ok: false, motivo: `La voce ${d} non esiste.` };
    if (d === id) return { ok: false, motivo: "Una voce non può dipendere da sé stessa." };
    if (v.madre === d || x.madre === id) return { ok: false, motivo: "Una voce non può dipendere dalla sua voce madre o da una sua sotto-voce" };
  }
  const ciclo = trovaCiclo(g, id, lista);
  if (ciclo) {
    const nomi = ciclo.map((x) => per.get(x)?.titolo ?? x);
    return { ok: false, motivo: `Si creerebbe un giro: ${nomi.join(" → ")}. Togli una delle due dipendenze.` };
  }
  return { ok: true, gantt: conVoci(g, g.voci.map((x) => (x.id === id ? segna({ ...x, dipende: lista }, "dipende") : x)), adesso) };
}

export function riordina(g: Gantt, id: string, verso: "su" | "giu", adesso: string): Gantt {
  const v = g.voci.find((x) => x.id === id);
  if (!v) return g;
  const fratelli = g.voci.filter((x) => x.madre === v.madre)
    .sort((a, b) => a.ordine - b.ordine || a.inizio - b.inizio || perId(a.id, b.id));
  const i = fratelli.findIndex((x) => x.id === id);
  const j = verso === "su" ? i - 1 : i + 1;
  if (j < 0 || j >= fratelli.length) return g;
  // ordini distinti e compatti tra i fratelli, poi scambio
  const nuovi = new Map(fratelli.map((x, k) => [x.id, k + 1]));
  nuovi.set(fratelli[i].id, j + 1);
  nuovi.set(fratelli[j].id, i + 1);
  return conVoci(g, g.voci.map((x) => {
    const o = nuovi.get(x.id);
    return o === undefined || o === x.ordine ? x : segna({ ...x, ordine: o }, "ordine");
  }), adesso);
}

/** Elimina una voce (e le figlie, se è madre) e toglie i suoi id da tutti i `dipende`. Le voci generate non tornano. */
export function eliminaVoce(g: Gantt, id: string, adesso: string): Gantt {
  const v = g.voci.find((x) => x.id === id);
  if (!v) return g;
  const via = new Set([id, ...g.voci.filter((x) => x.madre === id).map((x) => x.id)]);
  const generate = g.voci.filter((x) => via.has(x.id) && x.origine.tipo !== "utente").map((x) => x.id);
  const voci = g.voci.filter((x) => !via.has(x.id))
    .map((x) => (x.dipende.some((d) => via.has(d)) ? { ...x, dipende: x.dipende.filter((d) => !via.has(d)) } : x));
  const rif = [...new Set([...(g.rifiutate ?? []), ...generate])];
  return { ...conVoci(g, voci, adesso), ...(rif.length ? { rifiutate: rif } : {}) };
}

export function accettaProposta(g: Gantt, id: string, adesso: string): Gantt {
  const v = g.voci.find((x) => x.id === id);
  if (!v?.proposta) return g;
  const ids = new Set([id, ...(v.madre ? [] : g.voci.filter((x) => x.madre === id).map((x) => x.id))]);
  let voci = g.voci.map((x) => {
    if (!ids.has(x.id) || !x.proposta) return x;
    const nv = { ...x };
    delete nv.proposta;
    return nv;
  });
  if (v.madre) voci = contieniFiglie(voci, v.madre);
  return conVoci(g, voci, adesso);
}

export function scartaProposta(g: Gantt, id: string, adesso: string): Gantt {
  const v = g.voci.find((x) => x.id === id);
  if (!v?.proposta) return g;
  const via = new Set([id, ...g.voci.filter((x) => x.madre === id).map((x) => x.id)]);
  const voci = g.voci.filter((x) => !via.has(x.id))
    .map((x) => (x.dipende.some((d) => via.has(d)) ? { ...x, dipende: x.dipende.filter((d) => !via.has(d)) } : x));
  return { ...conVoci(g, voci, adesso), rifiutate: [...new Set([...(g.rifiutate ?? []), ...via])] };
}

/** Rigenera (§2.6): sostituisce tutto, tiene `rifiutate`, `impronta`, `scaricato` e `base`. */
export function rigeneraGantt(g: Gantt, c: Citta, piano: PianoCitta, oggi: string, adesso: string): Gantt {
  const n = generaGantt(c, piano, oggi, adesso);
  const rif = new Set(g.rifiutate ?? []);
  return {
    ...n, voci: n.voci.filter((v) => !rif.has(v.id) && !(v.madre && rif.has(v.madre))),
    ...(g.rifiutate?.length ? { rifiutate: [...g.rifiutate] } : {}),
    ...(g.impronta ? { impronta: g.impronta } : {}),
    ...(g.scaricato ? { scaricato: g.scaricato } : {}),
    ...(g.base ? { base: { ...g.base } } : {}),
  };
}

/** Voci in conflitto di calendario: iniziano prima della fine di una loro dipendenza (§2.5). */
export function conflitti(g: Gantt): { voce: string; dipendenza: string }[] {
  const per = new Map(g.voci.map((v) => [v.id, v]));
  const out: { voce: string; dipendenza: string }[] = [];
  for (const v of g.voci) for (const d of v.dipende) {
    const x = per.get(d);
    if (x && v.inizio < fine(x)) out.push({ voce: v.id, dipendenza: d });
  }
  return out;
}
