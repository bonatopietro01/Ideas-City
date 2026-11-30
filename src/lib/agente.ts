// File dell'agente da mettere nello ZIP (contratto contesto-gantt §8, R18, D1, D6, D7). Modulo puro e deterministico:
// formati di Claude Code verificati in P0 (subagent con name/description/model, skill con name/description).
import type { Citta, Gantt, PianoCitta } from "./types";
import { contieneSegreto } from "./progetto";
import { slug } from "./parse-vault";
import { milestoneAttiva } from "./contesto";
import { NOME_PIANO_GANTT, NOME_PROGRESSO, serializzaPianoGantt } from "./lavoro";
import { controlliProgetto, voceProssima } from "./istruzioni";

export interface FileAgente { percorso: string; contenuto: string }

const unaRiga = (s: string) => String(s ?? "").replace(/[\r\n]+/g, " ").trim();

/** "aideacity-" + slug del nome (max 30), solo [a-z0-9-]; fallback "aideacity-progetto". */
export function nomeAgente(c: Pick<Citta, "nome">): string {
  const n = String(c.nome ?? "");
  const s = /[a-z0-9]/i.test(n.normalize("NFD")) ? slug(n).slice(0, 30).replace(/[^a-z0-9-]/g, "").replace(/-+$/, "") : "";
  return s ? `aideacity-${s}` : "aideacity-progetto";
}

const nomeProgetto = (c: Citta) => {
  const t = unaRiga(c.nome).slice(0, 80);
  return t && !contieneSegreto(t) ? t.replace(/[<>`]/g, "") : "il progetto";
};

function agentsMd(c: Citta, oggi: string): string {
  const p = nomeProgetto(c);
  return [
    `# ${p} — istruzioni per agenti di codice`,
    `<!-- Generato da AIdeaCity il ${oggi}. Per cambiarlo rigeneralo dall'app. -->`,
    "",
    "## Da leggere a ogni sessione",
    "- CONTESTO.md — scopo, MVP, vincoli, decisioni, convenzioni e milestone (stabile).",
    "- PROGRESSO.md — milestone attiva, voce in corso, prossimo passo (si aggiorna ai checkpoint).",
    "- piano-gantt.json — voci, ordine e dipendenze. Modifica solo il campo \"stato\".",
    "",
    "## Routine di una sessione",
    "1. `pwd`, poi leggi PROGRESSO.md e `git log --oneline -20`.",
    "2. Scegli UNA voce: quella delle istruzioni incollate, oppure la prima pronta in piano-gantt.json (stato non \"fatto\", dipendenze fatte).",
    "3. Avvia il progetto e lancia i controlli prima di cambiare codice.",
    "4. Implementa solo quella voce.",
    "5. Verifica i criteri, anche end-to-end se tocca l'interfaccia.",
    "6. Commit (se il progetto usa git), stato della voce in piano-gantt.json, PROGRESSO.md; poi fermati.",
    "",
    "## Controlli",
    ...controlliProgetto(c).map((x) => `- ${x}`),
    "",
    "## Regole",
    "- Una voce per sessione, poi fermati.",
    "- Non aggiungere, togliere o riordinare voci in piano-gantt.json: lo fa AIdeaCity.",
    "- Non modificare graphify-out/.",
    "- PROGRESSO.md guarda avanti: la storia sta in git.",
    "- CONTESTO.md cambia solo se cambia una decisione, e le milestone si segnano [x] quando sono fatte.",
    "",
  ].join("\n");
}

function agenteMd(c: Citta, nome: string): string {
  const p = nomeProgetto(c);
  const desc = `Implementa una voce alla volta del piano di ${p} (piano-gantt.json), la verifica, aggiorna stato e PROGRESSO.md, poi si ferma. Usalo per la prossima voce o per le istruzioni copiate da AIdeaCity.`
    .replace(/[\r\n]/g, " ").slice(0, 290);
  return [
    "---",
    `name: ${nome}`,
    `description: ${JSON.stringify(desc)}`,
    "model: inherit",
    "---",
    `Sei l'agente di sviluppo di ${p}. Segui AGENTS.md.`,
    "",
    "Routine di ogni sessione:",
    "1. `pwd`, poi leggi PROGRESSO.md e `git log --oneline -20`.",
    "2. Scegli UNA voce: quella delle istruzioni incollate, oppure usa /prossima-voce.",
    "3. Avvia il progetto e lancia i controlli di AGENTS.md prima di cambiare codice.",
    "4. Implementa solo quella voce.",
    "5. Verificala con /verifica-voce, anche end-to-end nel browser se tocca l'interfaccia.",
    "6. Commit (se il progetto usa git), poi /aggiorna-contesto per stato, PROGRESSO.md e milestone.",
    "",
    "Una voce per sessione, poi fermati e riassumi in 3 righe cosa hai fatto e cosa resta.",
    "",
  ].join("\n");
}

const GRAMMATICA_PROGRESSO = [
  "```markdown",
  "---",
  "aideacity: 1",
  "file: progresso",
  "---",
  "## Milestone attiva",
  "M2 Titolo della milestone            (oppure: nessuna)",
  "## Voce in corso",
  "p:abc123 — Titolo della voce         (oppure: nessuna)",
  "## Prossimo passo",
  "Una sola azione concreta (max 500 caratteri).",
  "## Ultimo checkpoint",
  "YYYY-MM-DD — cosa è stato fatto, in una riga.",
  "## Bloccanti",
  "- (facoltativa)",
  "```",
];

const skill = (nome: string, descrizione: string, corpo: string[]): FileAgente => ({
  percorso: `.claude/skills/${nome}/SKILL.md`,
  contenuto: ["---", `name: ${nome}`, `description: ${JSON.stringify(descrizione)}`, "---", ...corpo, ""].join("\n"),
});

function skills(): FileAgente[] {
  return [
    skill("verifica-voce", "Controlla se una voce di piano-gantt.json è davvero completa: criteri, controlli, prova end-to-end. Usala prima di segnare una voce come fatta.", [
      "# Verifica voce",
      "",
      "1. Leggi la voce: id dall'argomento, altrimenti \"Voce in corso\" di PROGRESSO.md; prendi i suoi criteri da piano-gantt.json.",
      "2. Lancia i controlli elencati in AGENTS.md.",
      "3. Se la voce tocca l'interfaccia, prova il flusso nel browser come un utente.",
      "4. Per ogni criterio scrivi ✓ o ✗ con la prova (comando ed esito).",
      "5. Conclusione: `fatto` solo se tutti i criteri sono ✓, altrimenti `in-corso` o `da-chiarire` con il motivo.",
      "",
      "Questa skill non modifica file.",
    ]),
    skill("aggiorna-contesto", "Aggiorna lo stato ai checkpoint: piano-gantt.json (solo stato), PROGRESSO.md, milestone in CONTESTO.md. Usala a fine voce, dopo la verifica.", [
      "# Aggiorna contesto",
      "",
      "1. In piano-gantt.json cambia solo il campo \"stato\" della voce (da-fare, in-corso, fatto, da-chiarire). Non aggiungere, togliere o riordinare voci.",
      "2. Riscrivi PROGRESSO.md con questa grammatica, al massimo 40 righe, date YYYY-MM-DD:",
      ...GRAMMATICA_PROGRESSO,
      "3. In CONTESTO.md segna [x] sulla milestone della voce solo se il suo criterio è verificato.",
      "4. Non riscrivere la parte stabile di CONTESTO.md: se una decisione è cambiata, proponi la modifica all'utente in chat.",
      "5. Non raccontare le diff: la storia sta in git.",
    ]),
    skill("prossima-voce", "Legge piano-gantt.json e sceglie la prossima voce da fare. Usala quando non hai istruzioni incollate per una voce.", [
      "# Prossima voce",
      "",
      "1. Leggi piano-gantt.json e considera solo le voci con \"madre\": null.",
      "2. Tieni quelle con stato \"in-corso\" o \"da-fare\" e con tutte le voci di \"dipende\" in stato \"fatto\".",
      "3. Scegli prima una voce \"in-corso\" (ripresa), altrimenti la prima \"da-fare\".",
      "4. A parità vince \"ordine\" più basso, poi \"inizio\" più vicino, poi \"id\" in ordine alfabetico.",
      "5. Restituisci id, titolo, criteri e file della voce, con le sue sotto-voci aperte.",
      "6. Se nessuna voce è pronta, spiega perché (dipendenze non fatte, voci da chiarire, piano vuoto).",
      "",
      "Questa skill non modifica file.",
    ]),
  ];
}

function progressoIniziale(c: Citta, g: Gantt, oggi: string): string {
  const d = c.contesto?.dati;
  const ms = d?.valido ? milestoneAttiva(d) : null;
  const msTitolo = ms ? unaRiga(ms.titolo).slice(0, 120) : "";
  const v = voceProssima(g);
  const vt = v ? unaRiga(v.titolo).slice(0, 120) : "";
  return [
    "---",
    "aideacity: 1",
    "file: progresso",
    "---",
    "## Milestone attiva",
    ms && !contieneSegreto(msTitolo) ? `${ms.id} ${msTitolo}` : ms ? ms.id : "nessuna",
    "## Voce in corso",
    "nessuna",
    "## Prossimo passo",
    v ? `Esegui la voce ${v.id} «${contieneSegreto(vt) ? "" : vt}» (vedi piano-gantt.json).` : "Completa il piano in AIdeaCity.",
    "## Ultimo checkpoint",
    `${oggi} — piano generato da AIdeaCity.`,
    "",
  ].join("\n");
}

/** Elenco dei file dello ZIP (§8.1), in ordine fisso. */
export function fileAgente(c: Citta, piano: PianoCitta, g: Gantt, oggi: string): FileAgente[] {
  const presenti = c.lavoro?.presenti ?? { agents: false, claude: false };
  const nome = nomeAgente(c);
  const agents = agentsMd(c, oggi);
  const out: FileAgente[] = [];
  out.push({ percorso: presenti.agents ? "AGENTS.aideacity.md" : "AGENTS.md", contenuto: agents });
  if (!presenti.claude) {
    out.push({ percorso: "CLAUDE.md", contenuto: presenti.agents ? "@AGENTS.md\n@AGENTS.aideacity.md\n" : "@AGENTS.md\n" });
  }
  out.push({ percorso: `.claude/agents/${nome}.md`, contenuto: agenteMd(c, nome) });
  out.push(...skills());
  out.push({ percorso: NOME_PIANO_GANTT, contenuto: serializzaPianoGantt(c, piano, g, oggi) });
  if (!c.lavoro?.progresso.impronta) out.push({ percorso: NOME_PROGRESSO, contenuto: progressoIniziale(c, g, oggi) });
  return out;
}
