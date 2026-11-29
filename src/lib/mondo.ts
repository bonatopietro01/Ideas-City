// Operazioni sul mondo: creare, unire, modificare ed eliminare città ed edifici.
// Tutte le funzioni sono pure: ricevono e restituiscono nuovi oggetti.
import { lacuneLocali, livelloAttivita } from "./parse-vault";
import { AMBITI, ELENCO_STILI } from "./stili";
import { MODELLI_NOTI, monumentoDi, monumentoPer } from "./monumenti";
import {
  AnalisiEdificio, Ambito, Citta, ContenutoOrigine, ContestoCitta, ContestoLetto, Evidenza, Idea, IdeaProposta, IntegrazioneIdea,
  Lacuna, Mondo, MonumentoProgetto, OrigineCartella, PALETTE, Progetto, Proposta, Relazione, StatoDeploy, StatoGrafo, Stile, Tappa,
  SegnaliEdificio, TipoCitta, TipoEdificio,
} from "./types";

export const oggi = () => new Date().toISOString().slice(0, 10);
const dataIt = () => new Date().toLocaleDateString("it-IT");
export const nuovoId = (p = "x") => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export { livelloAttivita };

// Unisce due elenchi di lacune senza doppioni (stesso tipo e testo); le prime hanno la precedenza
export function unisciLacune(a: Lacuna[], b: Lacuna[]): Lacuna[] {
  const visti = new Set<string>();
  const r: Lacuna[] = [];
  for (const l of [...a, ...b]) {
    const k = `${l.tipo}|${l.testo}`;
    if (visti.has(k)) continue;
    visti.add(k);
    r.push(l);
  }
  return r;
}

// Ricalcola ciò che dipende dalle tappe (livello delle attività, lacune semplici).
// Le lacune dell'analisi della cartella (p.analisi.lacune) restano sempre.
export function ricalcola(p: Progetto, lacuneAI = false): Progetto {
  const q = { ...p };
  if (q.tipo === "attivita") q.livello = livelloAttivita(q.tappe.filter((t) => t.s === "fatto").length);
  // se il prossimo passo è appena stato fatto, passa al successivo
  if (q.tappe.some((t) => t.s === "fatto" && t.t === q.prossimo)) {
    q.prossimo = q.tappe.find((t) => t.s === "parziale")?.t ?? q.tappe.find((t) => t.s !== "fatto")?.t ?? (q.tipo === "attivita" ? "Rifarla presto" : "Tutte le tappe fatte: qual è il prossimo traguardo?");
  }
  if (!lacuneAI) q.lacune = q.analisi ? unisciLacune(q.analisi.lacune, lacuneLocali(q)) : lacuneLocali(q);
  return q;
}

// ---------- validazione dei campi opzionali (dati salvati, import, AI) ----------
const TIPI_LACUNA_VALIDI = new Set(["passo-mancante", "da-chiarire", "collegamento", "fermo", "rischio"]);
const TIPI_EVIDENZA_VALIDI = new Set(["config-deploy", "workflow-deploy", "url-dichiarato", "test", "todo", "non-implementato", "stub"]);
const STATI_DEPLOY = new Set<StatoDeploy>(["si", "no", "non-determinabile"]);
const ogg = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const str = (x: unknown): x is string => typeof x === "string";

const lacuneValide = (x: unknown): Lacuna[] =>
  Array.isArray(x)
    ? x.filter((l) => ogg(l) && str(l.tipo) && TIPI_LACUNA_VALIDI.has(l.tipo) && str(l.testo)).map((l) => ({ tipo: l.tipo, testo: l.testo }) as Lacuna)
    : [];

const evidenzeValide = (x: unknown): Evidenza[] =>
  Array.isArray(x)
    ? x
        .filter((e) => ogg(e) && str(e.id) && str(e.tipo) && TIPI_EVIDENZA_VALIDI.has(e.tipo) && str(e.file) && str(e.dettaglio))
        .map((e) => ({ id: e.id, tipo: e.tipo, file: e.file, dettaglio: e.dettaglio }) as Evidenza)
    : [];

const deployValido = (x: unknown): StatoDeploy | undefined => (STATI_DEPLOY.has(x as StatoDeploy) ? (x as StatoDeploy) : undefined);
const livello05 = (x: unknown): Progetto["livello"] =>
  Math.max(0, Math.min(5, Math.round(typeof x === "number" && Number.isFinite(x) ? x : 0))) as Progetto["livello"];

// Analisi di un edificio: scarta un oggetto malformato (senza `base.nome`), riempie gli array mancanti
function normAnalisi(x: unknown): AnalisiEdificio | undefined {
  if (!ogg(x) || !ogg(x.base) || !str(x.base.nome)) return undefined;
  const b = x.base;
  return {
    genere: x.genere === "pagina" ? "pagina" : "feature",
    mvp: x.mvp === true,
    deploy: deployValido(x.deploy) ?? "non-determinabile",
    evidenze: evidenzeValide(x.evidenze),
    lacune: lacuneValide(x.lacune),
    base: { nome: b.nome as string, breve: str(b.breve) ? b.breve : "", livello: livello05(b.livello), prossimo: str(b.prossimo) ? b.prossimo : "" },
    aggiornata: str(x.aggiornata) ? x.aggiornata : "",
    ...rifiutateValide(x.rifiutate),
    ...etichetteValide(x.etichette),
    ...segnaliValidi(x.segnali),
  };
}

// Segnali del palazzo (contratto focus-graphify §3): tutti i numeri finiti e >= 0, array di stringhe (max 5)
const CAMPI_NUM_SEGNALI = ["file", "nodi", "grado", "todo", "ni", "stub", "coperti", "incompletiN"] as const;
const CAMPI_LISTA_SEGNALI = ["incompleti", "conTodo", "senzaTest", "principali"] as const;
function segnaliValidi(x: unknown): { segnali?: SegnaliEdificio } {
  if (!ogg(x)) return {};
  const out: Record<string, unknown> = {};
  for (const k of CAMPI_NUM_SEGNALI) {
    const v = x[k];
    if (typeof v !== "number" || !Number.isFinite(v) || v < 0) return {};
    out[k] = v;
  }
  for (const k of CAMPI_LISTA_SEGNALI) {
    const v = x[k];
    if (!Array.isArray(v) || !v.every((s) => typeof s === "string")) return {};
    out[k] = v.slice(0, 5);
  }
  return { segnali: out as unknown as SegnaliEdificio };
}

const COLLOCAZIONI = new Set(["passo", "nuovo", "mvp", "dopo"]);

export const MAX_ETICHETTE = 20;
function etichetteValide(x: unknown): { etichette?: string[] } {
  if (!Array.isArray(x)) return {};
  return { etichette: x.filter(str).slice(0, MAX_ETICHETTE) };
}

// Testo di una tappa normalizzato per i confronti (rianalisi, tappe rifiutate)
export const normTestoTappa = (t: string) => t.normalize("NFC").trim().toLowerCase().replace(/\s+/g, " ");
export const MAX_RIFIUTATE = 500;

// Testi rifiutati: solo stringhe non vuote, normalizzate, senza doppioni; campo assente se l'elenco è vuoto
function rifiutateValide(x: unknown): { rifiutate?: string[] } {
  if (!Array.isArray(x)) return {};
  const r = [...new Set(x.filter(str).map(normTestoTappa).filter(Boolean))].slice(-MAX_RIFIUTATE);
  return r.length ? { rifiutate: r } : {};
}

const TIPI_CITTA = new Set<TipoCitta>(["progetto", "documenti", "attivita"]);
const CONTENUTI = new Set<ContenutoOrigine>(["codice", "documenti", "misto"]);
const MOTORI = new Set<StatoGrafo["motore"]>(["graphify", "documenti", "misto"]);
const num = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);
const strArr = (x: unknown): x is string[] => Array.isArray(x) && x.every(str);
export const tipoValido = (x: unknown): TipoCitta | undefined => (TIPI_CITTA.has(x as TipoCitta) ? (x as TipoCitta) : undefined);

// Stato del grafo dell'app: solo sotto graphify-out/aideacity/, senza "..", con conteggi finiti
function normGrafo(x: unknown): StatoGrafo | undefined {
  if (!ogg(x) || !MOTORI.has(x.motore as StatoGrafo["motore"])) return undefined;
  const { file, aggiornato, impronta, nodi, link, html } = x;
  if (!str(file) || !file.startsWith("graphify-out/aideacity/") || file.includes("..") || file.includes("\\")) return undefined;
  if (!str(aggiornato) || !str(impronta) || !num(nodi) || !num(link)) return undefined;
  return { motore: x.motore as StatoGrafo["motore"], file, aggiornato, impronta, nodi, link, ...(str(html) ? { html } : {}) };
}

// Cartella o file collegato: richiede tipo valido e percorso, nome, analizzato non vuoti; altrimenti scarta.
// I sottocampi nuovi non validi si scartano singolarmente, il resto dell'origine si conserva.
function normOrigine(x: unknown): OrigineCartella | undefined {
  if (!ogg(x) || (x.tipo !== "cartella" && x.tipo !== "file")) return undefined;
  const { percorso, nome, analizzato, impronta, graphify, evidenze, contenuto, firma } = x;
  if (!str(percorso) || !percorso || !str(nome) || !nome || !str(analizzato) || !analizzato) return undefined;
  const deploy = deployValido(x.deploy);
  const grafo = x.grafo === undefined ? undefined : normGrafo(x.grafo);
  return {
    tipo: x.tipo,
    percorso,
    nome,
    analizzato,
    ...(str(impronta) ? { impronta } : {}),
    ...(str(graphify) ? { graphify } : {}),
    ...(deploy ? { deploy } : {}),
    ...(Array.isArray(evidenze) ? { evidenze: evidenzeValide(evidenze) } : {}),
    ...(CONTENUTI.has(contenuto as ContenutoOrigine) ? { contenuto: contenuto as ContenutoOrigine } : {}),
    ...(str(firma) ? { firma } : {}),
    ...(grafo ? { grafo } : {}),
  };
}

// ---------- contesto (CONTESTO.md letto) ----------
function datiContestoValidi(x: unknown): ContestoLetto | null {
  if (!ogg(x) || x.formato !== 1) return null;
  if (!str(x.obiettivo) || !strArr(x.mvp) || !str(x.prossimo) || !strArr(x.fuoriMvp) || typeof x.valido !== "boolean") return null;
  if (!Array.isArray(x.milestone) || !Array.isArray(x.errori)) return null;
  const okM = x.milestone.every(
    (m) => ogg(m) && str(m.id) && str(m.titolo) && str(m.criterio) && typeof m.fatta === "boolean" && num(m.riga) && (m.palazzo === undefined || str(m.palazzo)),
  );
  const okE = x.errori.every(
    (e) => ogg(e) && num(e.riga) && str(e.codice) && (e.gravita === "errore" || e.gravita === "avviso") && str(e.messaggio),
  );
  if (!okM || !okE) return null;
  const tipo = tipoValido(x.tipo);
  return {
    formato: 1,
    ...(tipo ? { tipo } : {}),
    ...(str(x.nome) ? { nome: x.nome } : {}),
    obiettivo: x.obiettivo,
    mvp: x.mvp,
    milestone: x.milestone as ContestoLetto["milestone"],
    prossimo: x.prossimo,
    fuoriMvp: x.fuoriMvp,
    errori: x.errori as ContestoLetto["errori"],
    valido: x.valido,
  };
}

// Il contesto si scarta solo se il nome del file non è valido; dati non validi → null (mai l'intero contesto)
export function normContesto(x: unknown): ContestoCitta | undefined {
  if (!ogg(x) || !str(x.file)) return undefined;
  const file = x.file;
  const nomeOk = file === "CONTESTO.md" || (file.endsWith(".contesto.md") && file.length > ".contesto.md".length);
  if (!nomeOk || file.includes("/") || file.includes("\\")) return undefined;
  return { file, impronta: str(x.impronta) ? x.impronta : null, letto: str(x.letto) ? x.letto : "", dati: datiContestoValidi(x.dati) };
}

const relazioniValide = (x: unknown, id: string): Relazione[] =>
  Array.isArray(x)
    ? x
        .filter((r) => ogg(r) && str(r.verso) && r.verso !== id && typeof r.peso === "number" && Number.isFinite(r.peso) && r.peso > 0)
        .map((r) => ({ verso: r.verso, peso: r.peso }) as Relazione)
    : [];

// Tappa: `origine` resta solo se valida; il resto passa invariato come prima
function normTappa(t: Tappa): Tappa {
  if (!ogg(t) || !("origine" in t)) return t;
  const { origine, ...resto } = t;
  return origine === "analisi" || origine === "utente" ? { ...resto, origine } : resto;
}

// Idea: i campi opzionali della fase idee restano solo se validi
function normIdea(i: Idea): Idea {
  if (!ogg(i) || !("origine" in i || "motivo" in i || "fonti" in i || "integrazione" in i)) return i;
  const { origine, motivo, fonti, integrazione, ...resto } = i;
  const integ = integrazioneValida(integrazione);
  return {
    ...resto,
    ...(origine === "agente" ? { origine } : {}),
    ...(str(motivo) ? { motivo } : {}),
    ...(Array.isArray(fonti) ? { fonti: fonti.filter(str) } : {}),
    ...(integ ? { integrazione: integ } : {}),
  };
}

function integrazioneValida(x: unknown): IntegrazioneIdea | undefined {
  if (!ogg(x)) return undefined;
  const { palazzo, milestone, mvp, file, stimata, collocazione, passo } = x;
  if (!(palazzo === null || str(palazzo)) || !(milestone === null || str(milestone))) return undefined;
  if (typeof mvp !== "boolean" || !strArr(file) || !str(stimata)) return undefined;
  return {
    palazzo, milestone, mvp, file: [...file], stimata,
    ...(str(collocazione) && COLLOCAZIONI.has(collocazione) ? { collocazione: collocazione as IntegrazioneIdea["collocazione"] } : {}),
    ...(str(passo) ? { passo } : {}),
  };
}

function monumentoValido(x: unknown): MonumentoProgetto | undefined {
  if (!ogg(x) || !str(x.voce) || !str(x.etichetta) || !MODELLI_NOTI.has(x.modello as MonumentoProgetto["modello"])) return undefined;
  return { voce: x.voce, modello: x.modello as MonumentoProgetto["modello"], etichetta: x.etichetta };
}

// Toglie da un edificio le relazioni verso id non ammessi; senza relazioni il campo sparisce
function filtraRelazioni(p: Progetto, ammessa: (verso: string) => boolean): Progetto {
  if (!p.relazioni) return p;
  const { relazioni, ...resto } = p;
  const rel = relazioni.filter((r) => ammessa(r.verso));
  return rel.length ? { ...resto, relazioni: rel } : resto;
}

// Completa i campi mancanti (dati vecchi, import, AI)
export function normalizzaProgetto(p: Partial<Progetto> & { nome: string }, i = 0, ambito: Ambito = "lavoro"): Progetto {
  const id = p.id ?? nuovoId("p");
  const rel = relazioniValide(p.relazioni, id);
  const a = p.analisi === undefined ? undefined : normAnalisi(p.analisi);
  const mon = p.monumento === undefined ? undefined : monumentoValido(p.monumento);
  return {
    id,
    nome: p.nome,
    tipo: p.tipo ?? "progetto",
    ambito: p.ambito ?? ambito,
    quartiere: p.quartiere ?? "centro",
    colore: p.colore ?? PALETTE[i % PALETTE.length],
    stile: p.stile,
    accento: p.accento,
    livello: (Math.max(0, Math.min(5, p.livello ?? 0)) as Progetto["livello"]),
    breve: p.breve ?? "",
    prossimo: p.prossimo ?? "Definire il primo passo",
    tappe: (p.tappe ?? []).map(normTappa),
    lacune: p.lacune ?? [],
    collegamenti: p.collegamenti ?? [],
    fonti: p.fonti ?? [],
    registro: p.registro ?? [],
    idee: (p.idee ?? []).map(normIdea),
    ...(rel.length ? { relazioni: rel } : {}),
    ...(a ? { analisi: a } : {}),
    ...(mon ? { monumento: mon } : {}),
    ...(p.nascosto === true ? { nascosto: true as const } : {}),
    ...(typeof p.livelloUtente === "number" && Number.isFinite(p.livelloUtente) ? { livelloUtente: livello05(p.livelloUtente) } : {}),
  };
}

// Tipo di una città senza `tipo` salvato (R11): deterministico, senza perdite
export function deduciTipo(c: Pick<Citta, "nome" | "ambito" | "progetti" | "origine">): TipoCitta {
  if (c.origine) return c.origine.tipo === "file" || c.origine.contenuto === "documenti" ? "documenti" : "progetto";
  return monumentoPer([c.nome, c.ambito, ...c.progetti.map((p) => p.nome)]).modello !== "obelisco" ? "attivita" : "documenti";
}

export function normalizzaCitta(c: Partial<Citta> & { progetti: Progetto[] }): Citta {
  const ambito = c.ambito ?? "lavoro";
  const quartieri = c.quartieri?.length ? c.quartieri : [{ id: "centro", nome: "Centro", breve: "" }];
  const qIds = new Set(quartieri.map((q) => q.id));
  const o = c.origine === undefined ? undefined : normOrigine(c.origine);
  const progetti = c.progetti.map((p, i) => {
    const n = normalizzaProgetto(p, i, ambito);
    if (!qIds.has(n.quartiere)) n.quartiere = quartieri[0].id;
    return n;
  });
  // relazioni solo verso edifici della città già presenti in `collegamenti`
  const pIds = new Set(progetti.map((p) => p.id));
  const nome = c.nome ?? "La mia città";
  const tipo = tipoValido(c.tipo) ?? deduciTipo({ nome, ambito, progetti, origine: o });
  const ctx = c.contesto === undefined ? undefined : normContesto(c.contesto);
  const idee = Array.isArray(c.idee) ? c.idee.map(normIdea) : undefined;
  const conMonumento = (p: Progetto): Progetto => (tipo === "attivita" && !p.monumento ? { ...p, monumento: monumentoDi(p, { nome, ambito }) } : p);
  return {
    id: c.id ?? nuovoId("c"),
    nome,
    ambito,
    stili: c.stili?.length ? c.stili : [AMBITI[ambito].stile],
    aggiornato: c.aggiornato ?? oggi(),
    quartieri,
    analisi: c.analisi ?? "manuale",
    progetti: progetti.map((p) => conMonumento(filtraRelazioni(p, (v) => pIds.has(v) && p.collegamenti.includes(v)))),
    ...(o ? { origine: o } : {}),
    tipo,
    ...(ctx ? { contesto: ctx } : {}),
    ...(idee ? { idee } : {}),
    ...(c.modello === 2 ? { modello: 2 as const } : {}),
  };
}

export function normalizzaMondo(dati: unknown): Mondo {
  const d = dati as Partial<Mondo> & Partial<Citta>;
  if (d && Array.isArray(d.citta)) return { versione: 2, citta: d.citta.map((c) => normalizzaCitta(c)) };
  if (d && Array.isArray(d.progetti)) return { versione: 2, citta: [normalizzaCitta(d as Citta)] };
  return { versione: 2, citta: [] };
}

// ---------- dalla proposta di import alle città ----------
export interface Gruppo {
  includi: boolean;
  nome: string;
  ambito: Ambito;
  stile: Stile;
  destinazione: string; // "nuova" oppure id di una città esistente
  progetti: string[]; // id dei progetti della proposta
}

// Rinomina gli id degli edifici aggiunti che collidono con quelli già presenti (F4) e tiene
// collegamenti e relazioni solo verso gli edifici dello stesso gruppo effettivamente inclusi.
function rimappaGruppo(progetti: Progetto[], occupati: Set<string>): Progetto[] {
  const mappa = new Map<string, string>();
  for (const p of progetti) mappa.set(p.id, occupati.has(p.id) ? nuovoId("p") : p.id);
  const inclusi = new Set(mappa.values());
  const verso = (id: string) => mappa.get(id) ?? id;
  return progetti.map((p) => {
    const id = verso(p.id);
    const q: Progetto = { ...p, id, collegamenti: [...new Set(p.collegamenti.map(verso))].filter((x) => x !== id && inclusi.has(x)) };
    if (p.relazioni) q.relazioni = p.relazioni.map((r) => ({ ...r, verso: verso(r.verso) }));
    return filtraRelazioni(q, (v) => v !== id && inclusi.has(v));
  });
}

export function applicaProposta(m: Mondo, prop: Proposta, gruppi: Gruppo[]): Mondo {
  const citta = [...m.citta];
  const perId = Object.fromEntries(prop.progetti.map((p) => [p.id, p]));
  for (const g of gruppi) {
    if (!g.includi || !g.progetti.length) continue;
    const scelti = g.progetti.filter((id) => perId[id]).map((id) => ({ ...perId[id], ambito: g.ambito }));
    if (!scelti.length) continue;
    if (g.destinazione === "nuova") {
      const progetti = rimappaGruppo(scelti, new Set());
      const qUsati = new Set(progetti.map((p) => p.quartiere));
      const quartieri = prop.quartieri.filter((q) => qUsati.has(q.id));
      citta.push(
        normalizzaCitta({
          nome: g.nome,
          ambito: g.ambito,
          stili: [g.stile],
          progetti,
          quartieri,
          // con una cartella collegata la città è "ai": CittaView conserva le lacune dell'analisi
          analisi: prop.origine ? "ai" : prop.analisi,
          ...(prop.origine ? { origine: prop.origine } : {}),
          ...(prop.tipo ? { tipo: prop.tipo } : {}),
          ...(prop.contesto ? { contesto: prop.contesto } : {}),
          modello: 2,
        }),
      );
    } else {
      const i = citta.findIndex((c) => c.id === g.destinazione);
      if (i < 0) continue;
      const c = citta[i];
      const progetti = rimappaGruppo(scelti, new Set(c.progetti.map((x) => x.id)));
      const qUsati = new Set(progetti.map((p) => p.quartiere));
      const quartieri = prop.quartieri.filter((q) => qUsati.has(q.id));
      const esistenti = new Set(c.quartieri.map((q) => q.id));
      // la cartella si lega alla città solo se non ne ha già un'altra
      const origine = prop.origine && (!c.origine || c.origine.percorso === prop.origine.percorso) ? prop.origine : c.origine;
      // città esistente senza origine: tipo, contesto e modello arrivano insieme all'origine
      const legata = !!prop.origine && !c.origine;
      citta[i] = normalizzaCitta({
        ...c,
        aggiornato: oggi(),
        quartieri: [...c.quartieri, ...quartieri.filter((q) => !esistenti.has(q.id))],
        progetti: [...c.progetti, ...progetti],
        origine,
        ...(legata && prop.tipo ? { tipo: prop.tipo } : {}),
        ...(legata && prop.contesto ? { contesto: prop.contesto } : {}),
        ...(legata ? { modello: 2 as const } : {}),
      });
    }
  }
  return { ...m, citta };
}

// ---------- fusione ----------
// I quartieri restano (prefissati con la città d'origine); ogni casa tiene il suo stile
// ma prende tetto e decorazioni (accento) da uno stile di un'altra città: gli stili si mescolano.
export function unisci(m: Mondo, ids: string[], nome: string): Mondo {
  const sorgenti = m.citta.filter((c) => ids.includes(c.id));
  if (sorgenti.length < 2) return m;
  const stili = [...new Set(sorgenti.flatMap((c) => c.stili))];
  const conteggio: Record<string, number> = {};
  sorgenti.forEach((c) => c.progetti.forEach((p) => (conteggio[p.ambito] = (conteggio[p.ambito] ?? 0) + 1)));
  const ambito = (Object.entries(conteggio).sort((a, b) => b[1] - a[1])[0]?.[0] as Ambito) ?? sorgenti[0].ambito;

  let k = 0;
  const progetti: Progetto[] = [];
  const quartieri = sorgenti.flatMap((c) =>
    c.quartieri.map((q) => ({ ...q, id: `${c.id}~${q.id}`, nome: c.quartieri.length > 1 ? `${c.nome} · ${q.nome}` : c.nome })),
  );
  for (const c of sorgenti) {
    const altri = stili.filter((s) => !c.stili.includes(s));
    for (const p of c.progetti) {
      const proprio = p.stile ?? c.stili[0];
      const accento = altri.length ? altri[k++ % altri.length] : p.accento;
      progetti.push({
        ...p,
        stile: proprio,
        accento: accento && accento !== proprio ? accento : undefined,
        quartiere: `${c.id}~${p.quartiere}`,
        registro: [...p.registro, `${dataIt()} · Entrato in ${nome} (fusione)`],
      });
    }
  }
  // la città fusa non eredita `origine` (potrebbe venire da più cartelle); gli edifici tengono le relazioni
  const fusa = normalizzaCitta({ nome, ambito, stili, quartieri, progetti, analisi: "manuale" });
  return { ...m, citta: [...m.citta.filter((c) => !ids.includes(c.id)), fusa] };
}

// ---------- modifiche ----------
export const aggiornaCitta = (m: Mondo, id: string, f: (c: Citta) => Citta): Mondo => ({
  ...m,
  citta: m.citta.map((c) => (c.id === id ? { ...f(c), aggiornato: oggi() } : c)),
});

export const eliminaCitta = (m: Mondo, id: string): Mondo => ({ ...m, citta: m.citta.filter((c) => c.id !== id) });

export const salvaProgetto = (m: Mondo, cittaId: string, p: Progetto): Mondo =>
  aggiornaCitta(m, cittaId, (c) => {
    const esiste = c.progetti.some((x) => x.id === p.id);
    return { ...c, progetti: esiste ? c.progetti.map((x) => (x.id === p.id ? p : x)) : [...c.progetti, p] };
  });

export const eliminaProgetto = (m: Mondo, cittaId: string, pid: string): Mondo =>
  aggiornaCitta(m, cittaId, (c) => ({
    ...c,
    progetti: c.progetti
      .filter((p) => p.id !== pid)
      .map((p) => filtraRelazioni({ ...p, collegamenti: p.collegamenti.filter((x) => x !== pid) }, (v) => v !== pid)),
  }));

// "Nascondi" al posto di eliminare: non tocca collegamenti né relazioni
export const nascondiProgetto = (m: Mondo, cittaId: string, pid: string, nascosto: boolean): Mondo =>
  aggiornaCitta(m, cittaId, (c) => ({
    ...c,
    progetti: c.progetti.map((p) => {
      if (p.id !== pid) return p;
      if (nascosto) return { ...p, nascosto: true as const };
      const { nascosto: _n, ...resto } = p;
      void _n;
      return resto;
    }),
  }));

// Aggiornamenti strutturali immediati (origine, contesto, tipo, modello); i campi non passati restano
export function aggiornaOrigine(c: Citta, x: { origine?: OrigineCartella; contesto?: ContestoCitta; tipo?: TipoCitta; modello?: 2 }): Citta {
  return normalizzaCitta({
    ...c,
    ...(x.origine ? { origine: x.origine } : {}),
    ...(x.contesto ? { contesto: x.contesto } : {}),
    ...(x.tipo ? { tipo: x.tipo } : {}),
    ...(x.modello === 2 ? { modello: 2 as const } : {}),
    aggiornato: oggi(),
  });
}

// Aggiunge un'idea a un palazzo; palazzo null (o non più presente) → Citta.idee
export function aggiungiIdeaCitta(c: Citta, idea: Idea, palazzo: string | null): Citta {
  if (palazzo !== null && c.progetti.some((p) => p.id === palazzo)) {
    return { ...c, aggiornato: oggi(), progetti: c.progetti.map((p) => (p.id === palazzo ? { ...p, idee: [...p.idee, idea] } : p)) };
  }
  return { ...c, aggiornato: oggi(), idee: [...(c.idee ?? []), idea] };
}

export function nuovoEdificio(c: Citta, dati: { nome: string; tipo: TipoEdificio; stile: Stile; quartiere: string; breve: string; idee: string[] }): Progetto {
  const p = normalizzaProgetto(
    {
      nome: dati.nome,
      tipo: dati.tipo,
      stile: dati.stile,
      quartiere: dati.quartiere,
      breve: dati.breve,
      idee: dati.idee.filter(Boolean).map((t): Idea => ({ id: nuovoId("i"), testo: t, data: oggi(), usata: false })),
      registro: [`${dataIt()} · Lotto creato`],
    },
    c.progetti.length,
    c.ambito,
  );
  return ricalcola(p);
}

// ---------- fase idee ----------
// Aggiunge le idee accettate a un edificio esistente oppure a un nuovo lotto (livello 0).
// Le idee per lo stesso nuovo lotto (stesso nome) finiscono nello stesso edificio.
// Un `edificio` che nel frattempo non esiste più nella città viene ignorato.
export function applicaIdee(m: Mondo, cittaId: string, idee: IdeaProposta[]): Mondo {
  if (!idee.length || !m.citta.some((c) => c.id === cittaId)) return m;
  return aggiornaCitta(m, cittaId, (c) => {
    let progetti = [...c.progetti];
    const nuoviPerNome = new Map<string, string>();
    for (const ip of idee) {
      const idea: Idea = { id: nuovoId("i"), testo: ip.testo, data: oggi(), usata: false, origine: "agente", motivo: ip.motivo, fonti: [...ip.fonti] };
      let pid = ip.edificio;
      if (pid === null) {
        const chiave = ip.nomeNuovo.trim().toLowerCase();
        pid = nuoviPerNome.get(chiave) ?? null;
        if (pid === null) {
          const quartiere = c.quartieri.some((q) => q.id === ip.quartiere) ? ip.quartiere : (c.quartieri[0]?.id ?? "centro");
          const nuovo = nuovoEdificio(
            { ...c, progetti },
            { nome: ip.nomeNuovo.trim() || "Nuovo lotto", tipo: "progetto", stile: c.stili[0], quartiere, breve: ip.motivo, idee: [] },
          );
          progetti = [...progetti, nuovo];
          pid = nuovo.id;
          nuoviPerNome.set(chiave, pid);
        }
      }
      const destinazione = pid;
      if (!progetti.some((p) => p.id === destinazione)) continue;
      progetti = progetti.map((p) => (p.id === destinazione ? { ...p, idee: [...p.idee, idea] } : p));
    }
    return { ...c, progetti };
  });
}

export const STILI_ORDINE = ELENCO_STILI;
