// Analisi deterministica di una cartella di codice, senza Claude (D10, contratto P1 §4). Solo server.
// Produce una UscitaAnalisi sintetica dal grafo già letto; la post-elaborazione resta postAnalisi (F2).
import path from "node:path";
import {
  MAX_FEATURE_EXTRA, MAX_FEATURE_MVP, contieneSegreto, type FileRiassunto,
} from "@/lib/progetto";
import type { Proposta, SegnaliEdificio, StatoDeploy } from "@/lib/types";
import { livelloDaSegnali } from "@/lib/livello";
import { pesiTraGruppi, riassumiCommunity, type ProgettoPreparato } from "./progetto-grafo";
import { postAnalisi, type ContestoAnalisi, type UscitaAnalisi } from "./prompt-progetto";

export const ETICHETTE_QUARTIERE = { interfaccia: "Interfaccia", server: "Server e API", logica: "Logica", altro: "Altro" } as const;
type ChiaveQuartiere = keyof typeof ETICHETTE_QUARTIERE;

const MAX_ETICHETTE = 20;
const NOME_ALTRI = "Altri file";
const confronto = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

interface Gruppo { id: string; etichetta: string; file: FileRiassunto[] }

const cartellaSecondoLivello = (p: string) => {
  const seg = path.posix.dirname(p).split("/").filter((s) => s && s !== ".");
  return seg.slice(0, 2).join("/") || ".";
};

/** "CittaView.tsx" → "Citta view"; "src/lib/server" → "Server"; "my_api-client" → "My api client". */
export function nomeLeggibile(etichetta: string): string {
  const ultimo = etichetta.replace(/\\/g, "/").split("/").filter(Boolean).pop() ?? etichetta;
  const senzaEst = ultimo.replace(/\.[A-Za-z0-9]+$/, "");
  const parole = senzaEst
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .split(/[\s_\-.]+/)
    .filter(Boolean)
    .map((w) => w.toLowerCase());
  const t = parole.join(" ");
  return t ? t[0].toUpperCase() + t.slice(1) : "Feature";
}

const FILE_GENERICI = /^(page|layout|route|index|main|mod|init|__init__|types?|utils?|helpers?|constants?)$/i;

/**
 * Nome leggibile di un singolo file. File generici (page, route, index...) prendono il nome dalla cartella;
 * le route API leggono i segmenti dopo "api" al contrario: api/progetto/aggiorna/route.ts → "Aggiorna progetto".
 */
export function nomeDaFile(p: string): string {
  const seg = p.replace(/\\/g, "/").split("/").filter((s) => s && s !== "." && !/^[([].*[)\]]$/.test(s));
  const file = seg.pop() ?? p;
  const base = file.replace(/\.[A-Za-z0-9]+$/, "");
  const iApi = seg.lastIndexOf("api");
  if (iApi >= 0 && FILE_GENERICI.test(base)) {
    const dopo = seg.slice(iApi + 1).slice(-2).reverse();
    return dopo.length ? nomeLeggibile(dopo.join(" ")) : "API";
  }
  if (FILE_GENERICI.test(base)) {
    const cartella = seg.pop();
    if (!cartella || cartella === "app" || cartella === "src") return base.toLowerCase() === "page" ? "Pagina principale" : nomeLeggibile(base);
    return nomeLeggibile(cartella);
  }
  return nomeLeggibile(base);
}

/** Candidati nome di un gruppo in ordine di rappresentatività (grado desc, poi percorso), senza ripetizioni. */
function nomiCandidati(g: Gruppo): string[] {
  const ord = [...g.file].sort((a, b) => b.grado - a.grado || confronto(a.p, b.p));
  const out: string[] = [];
  for (const f of ord) {
    const n = nomeDaFile(f.p);
    if (!out.includes(n)) out.push(n);
    if (out.length >= 4) break;
  }
  return out.length ? out : [nomeLeggibile(g.etichetta)];
}

function prefissoComune(a: string[], b: string[]): number {
  let best = 0;
  for (const x of a) {
    const sx = path.posix.dirname(x).split("/").filter((s) => s && s !== ".");
    for (const y of b) {
      const sy = path.posix.dirname(y).split("/").filter((s) => s && s !== ".");
      let k = 0;
      while (k < sx.length && k < sy.length && sx[k] === sy[k]) k++;
      if (k > best) best = k;
    }
  }
  return best;
}

function quartiereDi(fonti: FileRiassunto[]): ChiaveQuartiere {
  const voti: Record<ChiaveQuartiere, number> = { interfaccia: 0, server: 0, logica: 0, altro: 0 };
  for (const f of fonti) {
    if (f.ruolo === "pagina" || f.ruolo === "componente") voti.interfaccia++;
    else if (f.ruolo === "route" || /(^|\/)server\//.test(f.p)) voti.server++;
    else if (f.ruolo === "lib" || f.ruolo === "altro") voti.logica++;
    else voti.altro++;
  }
  const ordine: ChiaveQuartiere[] = ["interfaccia", "server", "logica", "altro"];
  return ordine.reduce((m, k) => (voti[k] > voti[m] ? k : m), ordine[0]);
}

const MAX_LISTA = 5;

/** Segnali aggregati di un palazzo (contratto §3) dai file di codice delle fonti, senza test e config. */
export function segnaliEdificio(fonti: string[], prep: Pick<ProgettoPreparato, "file" | "nodiPerFile">): SegnaliEdificio {
  const perFile = new Map(prep.file.map((f) => [f.p, f]));
  const file = [...new Set(fonti)]
    .map((p) => perFile.get(p))
    .filter((f): f is FileRiassunto => !!f && f.ruolo !== "test" && f.ruolo !== "config");
  const incompleto = (f: FileRiassunto) => f.stub || f.ni > 0;
  const lista = (xs: FileRiassunto[], cmp: (a: FileRiassunto, b: FileRiassunto) => number) =>
    [...xs].sort((a, b) => cmp(a, b) || confronto(a.p, b.p)).slice(0, MAX_LISTA).map((f) => f.p);
  const incompleti = file.filter(incompleto);
  return {
    file: file.length,
    nodi: file.reduce((n, f) => n + (prep.nodiPerFile[f.p] ?? 0), 0),
    grado: file.reduce((n, f) => n + f.grado, 0),
    todo: file.reduce((n, f) => n + f.todo, 0),
    ni: file.reduce((n, f) => n + f.ni, 0),
    stub: file.filter((f) => f.stub).length,
    coperti: file.filter((f) => f.test).length,
    incompletiN: incompleti.length,
    incompleti: lista(incompleti, (a, b) => b.ni + Number(b.stub) - (a.ni + Number(a.stub))),
    conTodo: lista(file.filter((f) => f.todo > 0), (a, b) => b.todo - a.todo),
    senzaTest: lista(file.filter((f) => !f.test), (a, b) => b.grado - a.grado),
    principali: lista(file, (a, b) => b.grado - a.grado),
  };
}

/** Livello D3 di un gruppo di fonti. */
function livelloFonti(fonti: string[], prep: ProgettoPreparato): { segnali: SegnaliEdificio; livello: ReturnType<typeof livelloDaSegnali> } {
  const segnali = segnaliEdificio(fonti, prep);
  const deploy: StatoDeploy = prep.segnali.deployProgetto;
  return { segnali, livello: livelloDaSegnali(segnali, deploy) };
}

/**
 * UscitaAnalisi deterministica (§4 punti 1-6): gruppi per community (o cartella di secondo livello),
 * ordinati per grado; i primi MAX_FEATURE_MVP sono MVP, poi MAX_FEATURE_EXTRA extra; gli altri si uniscono.
 */
export function analisiDeterministica(prep: ProgettoPreparato): UscitaAnalisi {
  // 1. candidati: file di codice, senza test e config come fonti
  const candidati = prep.file.filter((f) => f.ruolo !== "test" && f.ruolo !== "config");
  const etichetteCommunity = new Map(riassumiCommunity(prep.file).map((c) => [c.id, c.etichetta]));

  // 2. gruppi
  const perId = new Map<string, Gruppo>();
  for (const f of candidati) {
    const id = f.c !== null ? `c${String(f.c).padStart(6, "0")}` : `d:${cartellaSecondoLivello(f.p)}`;
    const etichetta = f.c !== null ? (etichetteCommunity.get(f.c) ?? f.p) : cartellaSecondoLivello(f.p);
    let g = perId.get(id);
    if (!g) perId.set(id, (g = { id, etichetta, file: [] }));
    g.file.push(f);
  }
  // 3. ordine: grado totale decrescente, poi id
  const grado = (g: Gruppo) => g.file.reduce((n, f) => n + f.grado, 0);
  const ordinati = [...perId.values()].sort((a, b) => grado(b) - grado(a) || confronto(a.id, b.id));
  const limite = MAX_FEATURE_MVP + MAX_FEATURE_EXTRA;
  const tenuti = ordinati.slice(0, limite);
  const oltre = ordinati.slice(limite);

  // 4. gruppi oltre il limite: al tenuto con peso massimo, poi prefisso di cartella più lungo, poi "Altri file"
  if (oltre.length) {
    const pesi = pesiTraGruppi(prep.relazioni, Object.fromEntries(ordinati.map((g) => [g.id, g.file.map((f) => f.p)])));
    const peso = (a: string, b: string) => (pesi[a]?.[b] ?? 0) + (pesi[b]?.[a] ?? 0);
    const orfani: FileRiassunto[] = [];
    const tenutiOrdinePerId = [...tenuti].sort((a, b) => confronto(a.id, b.id));
    for (const o of oltre) {
      let dest: Gruppo | null = null;
      let max = 0;
      for (const t of tenutiOrdinePerId) {
        const w = peso(o.id, t.id);
        if (w > max) {
          max = w;
          dest = t;
        }
      }
      if (!dest) {
        let lungo = 0;
        const fo = o.file.map((f) => f.p);
        for (const t of tenutiOrdinePerId) {
          const k = prefissoComune(fo, t.file.map((f) => f.p));
          if (k > lungo) {
            lungo = k;
            dest = t;
          }
        }
      }
      if (dest) dest.file.push(...o.file);
      else orfani.push(...o.file);
    }
    if (orfani.length) {
      const altri: Gruppo = { id: "~altri", etichetta: NOME_ALTRI, file: orfani };
      if (tenuti.length >= limite) altri.file.push(...tenuti.pop()!.file);
      tenuti.push(altri);
    }
  }

  // 5-6. nomi: dal file più rappresentativo (grado max); collisioni distinte col secondo, poi col terzo...
  const candidatiNome = tenuti.map((g) => (g.etichetta === NOME_ALTRI ? [NOME_ALTRI] : nomiCandidati(g)));
  const nomiFinali = candidatiNome.map((c) => c[0]);
  for (let giro = 1; giro < 4; giro++) {
    const conteggio = new Map<string, number>();
    for (const n of nomiFinali) conteggio.set(n, (conteggio.get(n) ?? 0) + 1);
    let cambiato = false;
    nomiFinali.forEach((n, i) => {
      const extra = candidatiNome[i][giro];
      if ((conteggio.get(n) ?? 0) > 1 && extra && !n.includes(extra)) {
        nomiFinali[i] = `${n} e ${extra.toLowerCase()}`;
        cambiato = true;
      }
    });
    if (!cambiato) break;
  }
  // ultima rete: se resta un duplicato (gruppi quasi identici), aggiunge la cartella principale
  const visti = new Set<string>();
  nomiFinali.forEach((n, i) => {
    if (visti.has(n)) nomiFinali[i] = `${n} (${cartellaSecondoLivello(tenuti[i].file[0]?.p ?? "")})`;
    visti.add(nomiFinali[i]);
  });

  // feature
  let indiceNome = 0;
  const evidenze = prep.segnali.evidenze;
  const quartieriUsati = new Set<ChiaveQuartiere>();
  const feature: UscitaAnalisi["feature"] = tenuti.map((g, i) => {
    const nome = nomiFinali[indiceNome++];
    const fonti = [...new Set(g.file.map((f) => f.p))];
    const insieme = new Set(fonti);
    const conteggioCartelle = new Map<string, number>();
    for (const p of fonti) {
      const d = path.posix.dirname(p);
      conteggioCartelle.set(d, (conteggioCartelle.get(d) ?? 0) + 1);
    }
    const cartelle = [...conteggioCartelle.entries()].sort((a, b) => b[1] - a[1] || confronto(a[0], b[0])).slice(0, 2).map(([d]) => d);
    const q = quartiereDi(g.file);
    quartieriUsati.add(q);
    return {
      nome,
      genere: g.file.some((f) => f.ruolo === "pagina") ? ("pagina" as const) : ("feature" as const),
      mvp: i < MAX_FEATURE_MVP,
      quartiere: q,
      breve: `${fonti.length} file · ${cartelle.join(", ")}`,
      fonti,
      livello: livelloFonti(fonti, prep).livello.livello,
      tappe: [],
      lacune: [],
      prossimo: "",
      evidenze: evidenze.filter((e) => insieme.has(e.file)).map((e) => e.id),
    };
  });

  const ordineQ: ChiaveQuartiere[] = ["interfaccia", "server", "logica", "altro"];
  return {
    citta: { nome: prep.nome, breve: "" },
    quartieri: ordineQ.filter((q) => quartieriUsati.has(q)).map((q) => ({ id: q, nome: ETICHETTE_QUARTIERE[q], breve: "", community: [] })),
    feature,
  };
}

/**
 * Proposta locale completa per una città di progetto (§4 punto 7): analisiDeterministica, poi postAnalisi invariato,
 * con `analisi: "locale"` e `etichette` = i primi 20 simboli delle fonti (filtrati con contieneSegreto).
 */
export function propostaProgetto(prep: ProgettoPreparato, ctx: ContestoAnalisi): Proposta {
  const proposta = postAnalisi(analisiDeterministica(prep), ctx, { locale: true });
  const perFile = new Map(prep.file.map((f) => [f.p, f]));
  for (const p of proposta.progetti) {
    const etichette = [...new Set(p.fonti.flatMap((f) => perFile.get(f)?.simboli ?? []))].filter((s) => !contieneSegreto(s)).slice(0, MAX_ETICHETTE);
    // D3 sulle fonti finali (postAnalisi può filtrarle): livello e segnali restano coerenti
    const { segnali, livello } = livelloFonti(p.fonti, prep);
    p.livello = livello.livello;
    if (p.analisi) p.analisi = { ...p.analisi, etichette, segnali, base: { ...p.analisi.base, livello: livello.livello } };
  }
  return { ...proposta, analisi: "locale", tipo: "progetto" };
}
