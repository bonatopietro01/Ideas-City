// Istruzioni da copiare per una voce del Gantt (contratto contesto-gantt §7, R17, D5). Modulo puro e deterministico:
// solo percorsi relativi filtrati, nessun contenuto di file, nessun percorso della cartella dell'utente.
import type { Citta, Gantt, PianoCitta, VoceGantt } from "./types";
import { contieneSegreto } from "./progetto";
import { percorsoSicuro } from "./contesto";
import { fileVoce, NOMI_STATO_VOCE } from "./lavoro";

export const MAX_ISTRUZIONI = 6_000;
export const NESSUNA_VOCE_PRONTA = "Nessuna voce pronta: completa le dipendenze, chiarisci le voci rosse o aggiungi voci al Gantt.";

const unaRiga = (s: string) => String(s ?? "").replace(/[\r\n]+/g, " ").trim();
const sicura = (s: string) => { const t = unaRiga(s); return !!t && !contieneSegreto(t); };
const testo = (s: string, max: number) => (sicura(s) ? unaRiga(s).slice(0, max) : "");
const perId = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const NOMI_STATO_PALAZZO = { fatto: "fatto", "in-corso": "in corso", "da-fare": "da fare", "da-chiarire": "da chiarire" } as const;

/** Prossima voce madre pronta (C17.2): prima le in corso, poi le da fare; a parità ordine, inizio, id. */
export function voceProssima(g: Gantt): VoceGantt | null {
  const per = new Map(g.voci.map((v) => [v.id, v]));
  const pronte = g.voci.filter((v) => !v.madre && !v.proposta && !v.sparita && (v.stato === "in-corso" || v.stato === "da-fare")
    && v.dipende.every((d) => per.get(d)?.stato === "fatto"));
  pronte.sort((a, b) => (a.stato === "in-corso" ? 0 : 1) - (b.stato === "in-corso" ? 0 : 1)
    || a.ordine - b.ordine || a.inizio - b.inizio || perId(a.id, b.id));
  return pronte[0] ?? null;
}

const SCRIPT_CONTROLLI = ["typecheck", "lint", "test", "build"] as const;

/** Righe dei controlli da eseguire, condivise con AGENTS.md (§8.2). */
export function controlliProgetto(c: Citta, ui = false): string[] {
  const script = new Set(c.origine?.script ?? []);
  const out = SCRIPT_CONTROLLI.filter((s) => script.has(s)).map((s) => `\`npm run ${s}\``);
  const fileNoti = c.progetti.flatMap((p) => [...(p.analisi?.segnali?.principali ?? []), ...(p.fonti ?? [])]);
  if (!script.has("typecheck") && fileNoti.some((f) => /\.tsx?$/i.test(f))) out.push("`npx tsc --noEmit`");
  if (!out.length) out.push("i controlli del progetto (tipi, lint, test)");
  if (ui) out.push("Prova end-to-end: apri l'app nel browser e prova il flusso come un utente (con uno strumento di automazione del browser se lo hai).");
  return out;
}

const RE_UI = /\.(tsx|jsx|vue|svelte|html|css)$/i;

export function istruzioniVoce(c: Citta, piano: PianoCitta, g: Gantt, id: string): string {
  const per = new Map(g.voci.map((v) => [v.id, v]));
  const v = per.get(id);
  if (!v) return "Voce non trovata nel Gantt.";
  const progetto = testo(c.nome, 120) || "Progetto";
  const pal = v.origine.palazzo ? c.progetti.find((p) => p.id === v.origine.palazzo) : undefined;
  const pp = pal ? piano.palazzi[pal.id] : undefined;
  const madre = v.madre ? per.get(v.madre) : undefined;
  const figlie = v.madre ? [] : g.voci.filter((x) => x.madre === v.id && !x.proposta)
    .sort((a, b) => a.ordine - b.ordine || perId(a.id, b.id));
  const ms = v.milestone ? c.contesto?.dati?.milestone.find((m) => m.id === v.milestone) : undefined;

  const tuttiFile = [...new Set([
    ...fileVoce(c, piano, v, 8),
    ...figlie.flatMap((f) => fileVoce(c, piano, f, 8)),
  ])].filter(percorsoSicuro).slice(0, 8);
  const ui = tuttiFile.some((f) => RE_UI.test(f)) || pal?.analisi?.genere === "pagina";
  const controlli = controlliProgetto(c, ui);
  const criteriBase = [
    ...v.criteri.map((x) => testo(x, 200)),
    ...(ms && !ms.fatta ? [testo(ms.criterio, 240)] : []),
    ...figlie.filter((f) => f.stato !== "fatto").map((f) => testo(f.titolo, 200)),
  ].filter(Boolean);
  const criteriUnici = [...new Set(criteriBase)];
  const dipendenze = v.dipende.map((d) => per.get(d)).filter((x): x is VoceGantt => !!x);

  let maxNote = 2000, maxFile = 8, maxCriteri = 99, maxSotto = 99, maxDip = 99, conNote = true, maxTitolo = 120;
  const tt = (s: string) => { const x = testo(s, 120); return x.length > maxTitolo ? x.slice(0, maxTitolo - 1) + "…" : x; };

  const componi = (): string => {
    const titolo = tt(v.titolo) || "Voce";
    const r: string[] = [
      `# ${progetto} — voce ${v.id}: ${titolo}`,
      "",
      "Regola: UNA voce per sessione. Implementa solo questa voce, verificala, aggiorna lo stato e fermati.",
      "",
      "## Prima di iniziare",
      `1. Leggi AGENTS.md, CONTESTO.md, PROGRESSO.md e la voce ${v.id} in piano-gantt.json.`,
      "2. Guarda `git log --oneline -20` e `git status`.",
      "3. Avvia il progetto e lancia i controlli qui sotto PRIMA di cambiare codice: se qualcosa è già rotto, sistemalo o segnalalo e fermati.",
      "",
      "## Obiettivo",
    ];
    const nomePal = pal ? testo(pal.nome, 120) : "";
    r.push(nomePal && pp
      ? `${titolo} — palazzo «${nomePal}» (livello ${pp.livello.effettivo}/5, ${NOMI_STATO_PALAZZO[pp.stato]}).`
      : titolo);
    const note = conNote ? testo(v.note.replace(/\s+/g, " "), maxNote) : "";
    if (note) r.push(note);
    if (figlie.length) {
      r.push("Sotto-voci:");
      for (const f of figlie.slice(0, maxSotto)) r.push(`- ${tt(f.titolo)} (${NOMI_STATO_VOCE[f.stato]})`);
    }
    if (madre) r.push(`Fa parte di ${madre.id} «${tt(madre.titolo)}»: lavora solo su questa sotto-voce.`);
    r.push("", "## Criteri di completamento (verificabili)");
    for (const x of criteriUnici.slice(0, maxCriteri)) r.push(`- ${x.length > maxTitolo * 2 ? x.slice(0, maxTitolo * 2) : x}`);
    r.push("- I controlli qui sotto passano senza errori.");
    const file = tuttiFile.slice(0, maxFile);
    if (file.length) { r.push("", "## File da cui partire"); for (const f of file) r.push(`- ${f}`); }
    r.push("", "## Dipendenze (già completate: non romperle)");
    if (!dipendenze.length) r.push("- Nessuna.");
    for (const d of dipendenze.slice(0, maxDip)) {
      r.push(`- ${d.id} «${tt(d.titolo)}» — ${NOMI_STATO_VOCE[d.stato]}`);
      if (d.stato !== "fatto") r.push(`ATTENZIONE: ${d.id} non è completata. Fermati e segnalalo.`);
    }
    r.push(
      "", "## Cosa non toccare",
      "- Le altre voci del piano: niente lavoro fuori da questa voce se non è indispensabile; in quel caso spiegalo nel commit.",
      "- graphify-out/ (la genera AIdeaCity).",
      `- piano-gantt.json, tranne il campo "stato" della voce ${v.id}.`,
      "- La parte stabile di CONTESTO.md, salvo una decisione davvero cambiata (proponila, non riscriverla).",
      "- Nessuna dipendenza nuova senza chiederlo.",
      "", "## Controlli da eseguire",
      ...controlli.map((x) => `- ${x}`),
      "", "## Alla fine",
      `1. Se il progetto usa git, fai un commit che cita ${v.id}.`,
      `2. In piano-gantt.json cambia solo "stato" di ${v.id}: "fatto" se tutti i criteri sono verificati, altrimenti "in-corso" o "da-chiarire".`,
      `3. Aggiorna PROGRESSO.md (milestone attiva, voce in corso, prossimo passo, ultimo checkpoint con la data).${v.milestone ? ` Se la voce chiude ${v.milestone}, segna [x] sulla riga ${v.milestone} di CONTESTO.md.` : ""}`,
      "4. Fermati: non iniziare la voce successiva.",
    );
    return r.join("\n");
  };

  let out = componi();
  const tagli: (() => void)[] = [
    () => { maxNote = 300; }, () => { maxFile = 5; }, () => { maxCriteri = 5; },
    () => { maxSotto = 5; }, () => { maxDip = 5; }, () => { conNote = false; }, () => { maxTitolo = 80; },
  ];
  for (const t of tagli) { if (out.length <= MAX_ISTRUZIONI) break; t(); out = componi(); }
  return out;
}

export function istruzioniProssima(c: Citta, piano: PianoCitta, g: Gantt): { voce: VoceGantt | null; testo: string } {
  const voce = voceProssima(g);
  return voce ? { voce, testo: istruzioniVoce(c, piano, g, voce.id) } : { voce: null, testo: NESSUNA_VOCE_PRONTA };
}
