// Id stabili degli edifici e merge di una nuova analisi della stessa cartella (D9).
// Funzioni pure: nessun accesso a rete, file o orologio (l'istante arriva come parametro).
import { MAX_RIFIUTATE, normalizzaCitta, normTestoTappa, ricalcola } from "./mondo";
import { slug } from "./parse-vault";
import { monumentoPer } from "./monumenti";
import { SOGLIA_JACCARD } from "./progetto";
import type { Citta, Differenza, Lacuna, MonumentoProgetto, Progetto, Proposta, Quartiere, StatoTappa, Tappa } from "./types";

// FNV-1a a 32 bit sui byte UTF-8, in base 36
export function hash36(s: string): string {
  let h = 0x811c9dc5;
  for (const b of new TextEncoder().encode(s)) {
    h ^= b;
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

// Id di una feature: stabile finché nome e file sorgente restano gli stessi
export function idFeature(nome: string, fonti: string[]): string {
  return `f-${slug(nome).slice(0, 40)}-${hash36([...fonti].sort().join("\n"))}`;
}

// ---------- helper ----------
const norm = normTestoTappa;
const RANGO: Record<StatoTappa, number> = { dafare: 0, chiarire: 1, parziale: 2, fatto: 3 };
const piuAvanzato = (a: StatoTappa, b: StatoTappa): StatoTappa => (RANGO[b] > RANGO[a] ? b : a);
const chiaveLacuna = (l: Lacuna) => `${l.tipo}|${l.testo}`;
const stessiInsiemi = (a: string[], b: string[]) => {
  const x = new Set(a);
  const y = new Set(b);
  return x.size === y.size && [...x].every((v) => y.has(v));
};
const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

function jaccard(a: string[], b: string[]): number {
  const x = new Set(a);
  const y = new Set(b);
  if (!x.size && !y.size) return 0;
  let comuni = 0;
  for (const v of x) if (y.has(v)) comuni++;
  return comuni / (x.size + y.size - comuni);
}

function dataLeggibile(adesso: string): string {
  const d = new Date(adesso);
  return Number.isNaN(d.getTime()) ? adesso.slice(0, 10) : d.toLocaleDateString("it-IT");
}

const daVoce = (v: { id: string; modello: MonumentoProgetto["modello"]; etichetta: string }): MonumentoProgetto => ({
  voce: v.id,
  modello: v.modello,
  etichetta: v.etichetta,
});

const LACUNA_SPARITO: Lacuna = { tipo: "fermo", testo: "Non trovato nell'ultima analisi" };

// ---------- abbinamento ----------
// abbinamenti: id nella proposta → id nella città. Solo gli edifici della città con `analisi` partecipano.
function abbina(c: Citta, nuova: Proposta): Record<string, string> {
  const vecchi = c.progetti.filter((p) => p.analisi);
  const abbinamenti: Record<string, string> = {};
  const usatiVecchi = new Set<string>();
  const liberiNuovi = () => nuova.progetti.filter((n) => !(n.id in abbinamenti));

  // 1. stesso id
  const perIdVecchio = new Map(vecchi.map((v) => [v.id, v]));
  for (const n of nuova.progetti) {
    if (perIdVecchio.has(n.id) && !usatiVecchi.has(n.id)) {
      abbinamenti[n.id] = n.id;
      usatiVecchi.add(n.id);
    }
  }

  // 2. Jaccard sulle fonti ≥ SOGLIA_JACCARD, greedy per punteggio decrescente (parità: id nuovo, poi id vecchio)
  const coppie: { n: string; v: string; j: number }[] = [];
  for (const n of liberiNuovi())
    for (const v of vecchi) {
      if (usatiVecchi.has(v.id)) continue;
      const j = jaccard(n.fonti, v.fonti);
      if (j >= SOGLIA_JACCARD) coppie.push({ n: n.id, v: v.id, j });
    }
  coppie.sort((a, b) => b.j - a.j || cmp(a.n, b.n) || cmp(a.v, b.v));
  for (const k of coppie) {
    if (k.n in abbinamenti || usatiVecchi.has(k.v)) continue;
    abbinamenti[k.n] = k.v;
    usatiVecchi.add(k.v);
  }

  // 3. stesso nome (slug) del nome proposto dall'analisi precedente
  for (const n of liberiNuovi()) {
    const v = vecchi.find((x) => !usatiVecchi.has(x.id) && slug(x.analisi!.base.nome) === slug(n.nome));
    if (!v) continue;
    abbinamenti[n.id] = v.id;
    usatiVecchi.add(v.id);
  }
  return abbinamenti;
}

// Tappe proposte dall'analisi (normalizzate per testo)
const tappeAnalisi = (p: Progetto) => p.tappe.filter((t) => t.origine === "analisi");

function campiCambiati(v: Progetto, n: Progetto, abbinamenti: Record<string, string>): NonNullable<Differenza["campi"]> {
  const a = v.analisi!;
  const campi: NonNullable<Differenza["campi"]> = [];
  if (a.base.breve !== n.breve) campi.push("breve");
  if (!stessiInsiemi(v.fonti, n.fonti)) campi.push("fonti");
  if (a.base.livello !== n.livello) campi.push("livello");
  if (a.base.prossimo !== n.prossimo) campi.push("prossimo");
  if (a.deploy !== (n.analisi?.deploy ?? "non-determinabile")) campi.push("deploy");
  if (!stessiInsiemi(a.lacune.map(chiaveLacuna), (n.analisi?.lacune ?? []).map(chiaveLacuna))) campi.push("lacune");
  // solo testi: un cambio di stato fatto dall'utente non è una differenza; le tappe nuove uguali
  // a una tappa dell'utente o rifiutate non verrebbero aggiunte, quindi non contano
  const utente = new Set(v.tappe.filter((t) => t.origine !== "analisi").map((t) => norm(t.t)));
  const rifiutate = new Set(a.rifiutate ?? []);
  const tv = tappeAnalisi(v).map((t) => norm(t.t));
  const tn = n.tappe.map((t) => norm(t.t)).filter((k) => !utente.has(k) && !rifiutate.has(k));
  if (!stessiInsiemi(tv, tn)) campi.push("tappe");
  const rv = (v.relazioni ?? []).map((r) => r.verso);
  const rn = (n.relazioni ?? []).map((r) => abbinamenti[r.verso] ?? r.verso);
  if (!stessiInsiemi(rv, rn)) campi.push("collegamenti");
  if (n.monumento && v.monumento?.voce !== n.monumento.voce) campi.push("monumento");
  return campi;
}

export function confrontaRianalisi(c: Citta, nuova: Proposta): { differenze: Differenza[]; abbinamenti: Record<string, string> } {
  const abbinamenti = abbina(c, nuova);
  const perIdCitta = new Map(c.progetti.map((p) => [p.id, p]));
  const esclusi = new Set(nuova.esclusi ?? []);
  const differenze: Differenza[] = [];
  const abbinatiVecchi = new Set(Object.values(abbinamenti));

  for (const n of nuova.progetti) {
    const vid = abbinamenti[n.id];
    if (vid === undefined) {
      const mvp = n.analisi ? n.analisi.mvp : !esclusi.has(n.id);
      differenze.push({ id: `nuovo:${n.id}`, tipo: "nuovo", edificio: n.id, nome: n.nome, predefinita: mvp });
      continue;
    }
    const v = perIdCitta.get(vid)!;
    const campi = campiCambiati(v, n, abbinamenti);
    if (campi.length) differenze.push({ id: `aggiornato:${v.id}`, tipo: "aggiornato", edificio: v.id, nome: v.nome, campi, predefinita: true });
  }
  for (const v of c.progetti) {
    // un palazzo nascosto non abbinato non produce "sparito"
    if (!v.analisi || v.nascosto || abbinatiVecchi.has(v.id)) continue;
    differenze.push({ id: `sparito:${v.id}`, tipo: "sparito", edificio: v.id, nome: v.nome, predefinita: true });
  }
  return { differenze, abbinamenti };
}

// ---------- applicazione ----------
// Tappe: restano quelle dell'utente; le vecchie "analisi" ritrovate prendono lo stato più avanzato;
// le nuove uguali a una tappa utente o rifiutata dall'utente si scartano; le vecchie "analisi" sparite
// restano tutte come storico (C11.3). Ordine: quello attuale, poi le tappe nuove dell'analisi nell'ordine proposto.
function unisciTappe(attuali: Tappa[], nuove: Tappa[], rifiutate: string[] = []): Tappa[] {
  const utente = new Set(attuali.filter((t) => t.origine !== "analisi").map((t) => norm(t.t)));
  const scartate = new Set(rifiutate);
  const perTesto = new Map<string, Tappa>();
  for (const t of nuove) {
    const k = norm(t.t);
    if (utente.has(k) || scartate.has(k) || perTesto.has(k)) continue;
    perTesto.set(k, { t: t.t, s: t.s, origine: "analisi" });
  }
  const usate = new Set<string>();
  const r: Tappa[] = [];
  for (const t of attuali) {
    if (t.origine !== "analisi") {
      r.push(t);
      continue;
    }
    const k = norm(t.t);
    const nuova = perTesto.get(k);
    if (nuova && !usate.has(k)) {
      usate.add(k);
      r.push({ ...nuova, s: piuAvanzato(t.s, nuova.s) });
    } else if (!nuova) r.push(t);
  }
  for (const [k, t] of perTesto) if (!usate.has(k)) r.push(t);
  return r;
}

export function applicaRianalisi(c: Citta, nuova: Proposta, abbinamenti: Record<string, string>, accettate: string[], adesso: string): Citta {
  const scelte = new Set(accettate);
  const data = dataLeggibile(adesso);
  const vecchiPerId = new Map(c.progetti.map((p) => [p.id, p]));
  const nuoviAbbinati = new Map<string, Progetto>(); // id nella città → edificio della proposta
  for (const n of nuova.progetti) if (abbinamenti[n.id] !== undefined && vecchiPerId.has(abbinamenti[n.id])) nuoviAbbinati.set(abbinamenti[n.id], n);

  // id finale di ogni edificio della proposta: quello abbinato, oppure il suo (deduplicato contro la città)
  const occupati = new Set(c.progetti.map((p) => p.id));
  const finale = new Map<string, string>();
  for (const n of nuova.progetti) {
    const vid = abbinamenti[n.id];
    if (vid !== undefined && vecchiPerId.has(vid)) {
      finale.set(n.id, vid);
      continue;
    }
    let id = n.id;
    for (let k = 2; occupati.has(id); k++) id = `${n.id}-${k}`;
    occupati.add(id);
    finale.set(n.id, id);
  }
  const aggiunti = nuova.progetti.filter((n) => !nuoviAbbinati.has(finale.get(n.id)!) && scelte.has(`nuovo:${n.id}`));
  const presenti = new Set([...c.progetti.map((p) => p.id), ...aggiunti.map((n) => finale.get(n.id)!)]);
  const mappa = (id: string) => finale.get(id) ?? id;

  // collegamenti che venivano dall'analisi precedente (in uscita e in entrata), da sostituire
  const vecchiDaAnalisi = (p: Progetto) =>
    new Set([...(p.relazioni ?? []).map((r) => r.verso), ...c.progetti.filter((x) => x.relazioni?.some((r) => r.verso === p.id)).map((x) => x.id)]);

  const relazioniNuove = (n: Progetto, id: string) =>
    (n.relazioni ?? []).map((r) => ({ verso: mappa(r.verso), peso: r.peso })).filter((r) => r.verso !== id && presenti.has(r.verso));
  const collegamentiNuovi = (n: Progetto, id: string) => n.collegamenti.map(mappa).filter((x) => x !== id && presenti.has(x));

  const progetti: Progetto[] = c.progetti.map((v) => {
    if (!v.analisi) return v;
    const n = nuoviAbbinati.get(v.id);
    if (!n) {
      if (!scelte.has(`sparito:${v.id}`)) return v;
      const giaPresente = v.analisi.lacune.some((l) => chiaveLacuna(l) === chiaveLacuna(LACUNA_SPARITO));
      return ricalcola({ ...v, analisi: { ...v.analisi, lacune: giaPresente ? v.analisi.lacune : [...v.analisi.lacune, LACUNA_SPARITO] } });
    }
    // segnali: misura del codice, si aggiornano sempre (contratto focus-graphify §3); livelloUtente e idee restano da `v`
    if (!scelte.has(`aggiornato:${v.id}`)) return n.analisi?.segnali ? { ...v, analisi: { ...v.analisi, segnali: n.analisi.segnali } } : v;
    const base = v.analisi.base;
    const na = n.analisi;
    const rel = relazioniNuove(n, v.id);
    const vecchiColl = vecchiDaAnalisi(v);
    const collegamenti = [...new Set([...v.collegamenti.filter((x) => !vecchiColl.has(x)), ...collegamentiNuovi(n, v.id), ...rel.map((r) => r.verso)])];
    const { relazioni: _vecchie, ...senzaRelazioni } = v;
    void _vecchie;
    // nascosto, idee (con integrazione) e il resto dei campi utente restano da `v`
    const rinominato = v.nome !== base.nome;
    const etichette = na?.etichette;
    const monumento: MonumentoProgetto | undefined = n.monumento
      ? rinominato
        ? daVoce(monumentoPer(v.nome.trim() ? [v.nome, ...(etichette ?? [])] : [c.nome, c.ambito])) // come monumentoDi
        : n.monumento
      : v.monumento;
    const q: Progetto = {
      ...senzaRelazioni,
      nome: rinominato ? v.nome : n.nome,
      breve: v.breve === base.breve ? n.breve : v.breve,
      livello: v.livello === base.livello ? n.livello : v.livello,
      prossimo: v.prossimo === base.prossimo ? n.prossimo : v.prossimo,
      fonti: [...n.fonti],
      collegamenti,
      tappe: unisciTappe(v.tappe, n.tappe, v.analisi.rifiutate),
      registro: [...v.registro, `${data} · Rianalizzato`],
      ...(rel.length ? { relazioni: rel } : {}),
      ...(monumento ? { monumento } : {}),
      analisi: {
        genere: na?.genere ?? v.analisi.genere,
        mvp: na?.mvp ?? v.analisi.mvp,
        deploy: na?.deploy ?? "non-determinabile",
        evidenze: na?.evidenze ?? [],
        lacune: na?.lacune ?? [],
        base: na?.base ?? { nome: n.nome, breve: n.breve, livello: n.livello, prossimo: n.prossimo },
        aggiornata: adesso,
        ...(v.analisi.rifiutate?.length ? { rifiutate: v.analisi.rifiutate } : {}),
        ...(etichette ? { etichette: [...etichette] } : {}),
        ...(na?.segnali ? { segnali: na.segnali } : {}),
      },
    };
    return ricalcola(q);
  });

  for (const n of aggiunti) {
    const id = finale.get(n.id)!;
    const rel = relazioniNuove(n, id);
    const { relazioni: _r, ...resto } = n;
    void _r;
    progetti.push(
      ricalcola({
        ...resto,
        id,
        ambito: c.ambito,
        tappe: n.tappe.map((t) => ({ ...t, origine: "analisi" as const })),
        collegamenti: [...new Set([...collegamentiNuovi(n, id), ...rel.map((r) => r.verso)])],
        ...(rel.length ? { relazioni: rel } : {}),
      }),
    );
  }

  // quartieri mancanti per gli edifici aggiunti
  const qEsistenti = new Set(c.quartieri.map((q) => q.id));
  const qServono = new Set(aggiunti.map((n) => n.quartiere));
  const quartieri: Quartiere[] = [...c.quartieri, ...nuova.quartieri.filter((q) => qServono.has(q.id) && !qEsistenti.has(q.id))];

  const o = nuova.origine;
  const origine = o
    ? c.origine
      ? {
          ...senzaScript(c.origine),
          analizzato: o.analizzato, impronta: o.impronta, graphify: o.graphify, deploy: o.deploy, evidenze: o.evidenze,
          ...(o.contenuto ? { contenuto: o.contenuto } : {}),
          ...(o.firma ? { firma: o.firma } : {}),
          ...(o.grafo ? { grafo: o.grafo } : {}),
          ...(o.script ? { script: o.script } : {}), // script spariti: non restano quelli vecchi
        }
      : o
    : c.origine;

  // normalizzaCitta tiene le relazioni solo verso edifici presenti e collegati; il contesto riletto sostituisce il vecchio
  return normalizzaCitta({
    ...c, quartieri, progetti, origine,
    ...(nuova.contesto ? { contesto: nuova.contesto } : {}),
    ...(nuova.lavoro ? { lavoro: nuova.lavoro } : {}),
  });
}

// Dopo "Aiutami a costruire": le tappe restituite perdono `origine`; la si recupera per testo uguale
export function riassociaOrigine(prima: Tappa[], dopo: Tappa[]): Tappa[] {
  const perTesto = new Map<string, Tappa["origine"]>();
  for (const t of prima) {
    const k = norm(t.t);
    if (t.origine && !perTesto.has(k)) perTesto.set(k, t.origine);
  }
  return dopo.map((t) => {
    const origine = perTesto.get(norm(t.t));
    if (origine) return { ...t, origine };
    if (!("origine" in t)) return t;
    const { origine: _o, ...resto } = t;
    void _o;
    return resto;
  });
}

// Da chiamare quando l'utente salva un edificio modificato (es. EdificioForm → onSalva), con l'edificio
// prima e dopo la modifica: ogni tappa con origine "analisi" che non c'è più (cancellata, svuotata o
// riscritta) va in `analisi.rifiutate`, così la rianalisi non la riaggiunge. Funzione pura.
export function registraTappeRifiutate(prima: Progetto, dopo: Progetto): Progetto {
  if (!dopo.analisi) return dopo;
  const restano = new Set(dopo.tappe.map((t) => norm(t.t)));
  const nuove = tappeAnalisi(prima).map((t) => norm(t.t)).filter((k) => k && !restano.has(k));
  // un testo rifiutato che l'utente ha rimesso non è più rifiutato
  const vecchie = (dopo.analisi.rifiutate ?? []).filter((k) => !restano.has(k));
  const rifiutate = [...new Set([...vecchie, ...nuove])].slice(-MAX_RIFIUTATE);
  const { rifiutate: _r, ...resto } = dopo.analisi;
  void _r;
  return { ...dopo, analisi: rifiutate.length ? { ...resto, rifiutate } : resto };
}

/** Copia di `origine` senza `script`: alla rianalisi gli script vengono solo dalla nuova lettura. */
function senzaScript<T extends { script?: unknown }>(o: T): T {
  const r = { ...o };
  delete r.script;
  return r;
}
