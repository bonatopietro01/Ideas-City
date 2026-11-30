// Modello dati: un "mondo" di città. Ogni città ha un ambito (lavoro, personale…)
// e uno o più stili (mare, montagna…) che decidono l'aspetto delle case.

export type StatoTappa = "fatto" | "parziale" | "dafare" | "chiarire";

// Chi ha scritto la tappa: l'analisi della cartella o l'utente. Assente = "utente".
export type OrigineTappa = "analisi" | "utente";

export interface Tappa {
  t: string; // testo della tappa (= un piano dell'edificio)
  s: StatoTappa;
  origine?: OrigineTappa;
}

export type TipoLacuna = "passo-mancante" | "da-chiarire" | "collegamento" | "fermo" | "rischio";

export interface Lacuna {
  tipo: TipoLacuna;
  testo: string;
}

export interface Idea {
  id: string;
  testo: string;
  data: string; // YYYY-MM-DD
  usata: boolean; // già trasformata in piani
  origine?: "agente"; // proposta dall'agente nella fase idee
  motivo?: string; // perché l'agente la propone
  fonti?: string[]; // file del progetto a cui si riferisce
  integrazione?: IntegrazioneIdea; // stima locale di dove si integra l'idea
}

export type Ambito = "lavoro" | "personale" | "artistico" | "tempo-libero";
export type Stile = "citta" | "tech" | "mare" | "montagna" | "campagna" | "arte" | "savana" | "polo" | "cinese" | "russo" | "americano" | "italiano";
export type TipoEdificio = "progetto" | "attivita";

// ---------- second brain semplice (campi opzionali, versione 2) ----------
import type { ModelloMonumento } from "./monumenti";

export type TipoCitta = "progetto" | "documenti" | "attivita";
export type ContenutoOrigine = "codice" | "documenti" | "misto";

export interface StatoGrafo {
  motore: "graphify" | "documenti" | "misto";
  file: string; // relativo alla cartella base, sempre "graphify-out/aideacity/…/graph.json"
  aggiornato: string; // ISO
  impronta: string; // sha256(graph.json scritto).slice(0,16)
  nodi: number;
  link: number;
  html?: string; // ISO dell'ultimo export html riuscito; assente = nessuna vista
}

export type CodiceErroreContesto =
  | "file-assente" | "troppo-grande" | "frontmatter-assente" | "frontmatter-non-chiuso" | "frontmatter-riga-non-valida"
  | "versione-non-supportata" | "tipo-non-valido" | "nome-mancante" | "sezione-mancante" | "sezione-duplicata"
  | "sezione-vuota" | "milestone-non-valida" | "milestone-duplicata" | "riga-ignorata" | "troppe-milestone"
  | "palazzo-sconosciuto" | "tipo-diverso"
  | "file-lungo" | "file-troppo-lungo" | "sezione-lunga" | "ripete-dipendenze" | "ripete-struttura" | "blocco-codice";

export interface ErroreContesto {
  riga: number; // 1-based; 0 = intero file
  codice: CodiceErroreContesto;
  gravita: "errore" | "avviso";
  messaggio: string;
}

export interface MilestoneLetta {
  id: string; // "M1"
  titolo: string;
  criterio: string;
  palazzo?: string;
  fatta: boolean;
  riga: number;
}

export interface ContestoLetto {
  formato: 1;
  tipo?: TipoCitta;
  nome?: string;
  obiettivo: string;
  mvp: string[];
  milestone: MilestoneLetta[];
  prossimo: string;
  fuoriMvp: string[];
  vincoli?: string[];
  decisioni?: string[];
  convenzioni?: string[];
  righe?: number; // righe totali del file (D2)
  errori: ErroreContesto[];
  valido: boolean; // nessun errore con gravita "errore"
}

export interface ContestoCitta {
  file: string; // relativo alla cartella base: "CONTESTO.md" oppure "<base>.contesto.md"
  impronta: string | null; // sha256(testo).slice(0,16); null = file assente
  letto: string; // ISO
  dati: ContestoLetto | null;
}

export interface MonumentoProgetto {
  voce: string; // VoceMonumento.id
  modello: ModelloMonumento;
  etichetta: string;
}

export interface IntegrazioneIdea {
  palazzo: string | null;
  milestone: string | null; // id oppure "nuova"
  mvp: boolean;
  file: string[];
  stimata: string; // ISO
  collocazione?: "passo" | "nuovo" | "mvp" | "dopo";
  passo?: string; // id PassoPiano
}

// ---------- analisi di una cartella di progetto (campi opzionali, versione 2) ----------
export type StatoDeploy = "si" | "no" | "non-determinabile";
export type TipoEvidenza = "config-deploy" | "workflow-deploy" | "url-dichiarato" | "test" | "todo" | "non-implementato" | "stub";

export interface Evidenza {
  id: string;
  tipo: TipoEvidenza;
  file: string; // percorso relativo alla cartella, con "/"
  dettaglio: string; // al massimo 160 caratteri
}

// "Questo edificio usa `verso`"; peso = punti di contatto EXTRACTED nel grafo
export interface Relazione {
  verso: string;
  peso: number;
}

export interface AnalisiEdificio {
  genere: "feature" | "pagina";
  mvp: boolean;
  deploy: StatoDeploy;
  evidenze: Evidenza[];
  lacune: Lacuna[]; // lacune dell'analisi, conservate da ricalcola
  base: { nome: string; breve: string; livello: Progetto["livello"]; prossimo: string }; // valori proposti dall'analisi
  aggiornata: string; // ISO date-time
  rifiutate?: string[]; // testi normalizzati delle tappe dell'analisi cancellate dall'utente: non ritornano alla rianalisi
  etichette?: string[]; // al massimo 20 label del grafo (filtrate con contieneSegreto), per la stima delle idee
  segnali?: SegnaliEdificio;
}

// Segnali aggregati per palazzo, calcolati dal server sui file di codice di `fonti` (senza test e config).
export interface SegnaliEdificio {
  file: number; // file di codice tra le fonti
  nodi: number; // nodi "code" del grafo filtrato appartenenti a quei file (misura D7)
  grado: number; // somma dei gradi dei file
  todo: number; // somma dei marcatori TODO/FIXME/XXX/HACK
  ni: number; // somma dei "non implementato"
  stub: number; // file con stub
  coperti: number; // file con test
  incompletiN: number; // file con stub o ni>0
  incompleti: string[]; // max 5, (ni+stub) desc, poi percorso
  conTodo: string[]; // max 5, todo desc, poi percorso
  senzaTest: string[]; // max 5, grado desc, poi percorso
  principali: string[]; // max 5, grado desc
}

export interface OrigineCartella {
  tipo: "cartella" | "file"; // "file" = singolo documento .md
  percorso: string; // realpath assoluto
  nome: string; // basename
  analizzato: string; // ISO date-time
  impronta?: string;
  graphify?: string; // versione di Graphify
  deploy?: StatoDeploy;
  evidenze?: Evidenza[];
  contenuto?: ContenutoOrigine;
  firma?: string; // firma veloce della cartella, per l'aggiornamento all'apertura
  grafo?: StatoGrafo;
  script?: string[]; // nomi degli script di package.json, max 20, /^[\w:.-]{1,40}$/
}

export interface Progetto {
  id: string;
  nome: string;
  tipo: TipoEdificio; // progetto = edificio che cresce verso il lancio; attività = casa che cresce con quello che fai
  ambito: Ambito;
  quartiere: string;
  colore: string;
  stile?: Stile; // stile della casa; se manca usa quello della città
  accento?: Stile; // dopo una fusione: tetto e decorazioni presi da un altro stile
  livello: 0 | 1 | 2 | 3 | 4 | 5;
  breve: string;
  prossimo: string;
  tappe: Tappa[];
  lacune: Lacuna[];
  collegamenti: string[];
  fonti: string[];
  registro: string[];
  idee: Idea[];
  relazioni?: Relazione[]; // sottoinsieme coerente di `collegamenti`
  analisi?: AnalisiEdificio;
  monumento?: MonumentoProgetto; // solo negli edifici delle città "attivita"
  nascosto?: true; // "nascondi" al posto di eliminare
  livelloUtente?: Livello; // correzione dell'utente, sopravvive alla rianalisi
}

export type Livello = Progetto["livello"]; // 0..5

// ---------- piano (calcolato da piano.ts) ----------
export type OriginePasso = "milestone" | "non-implementato" | "stub" | "todo" | "test" | "isolato" | "idea" | "deploy";
export interface PassoPiano {
  id: string; // `${palazzoId}:${origine}:${indice}`
  palazzo: string;
  testo: string; // max 140 caratteri
  stato: Exclude<StatoTappa, "fatto">;
  origine: OriginePasso;
  file: string[]; // max 5
  idea?: string; // Idea.id quando origine = "idea"
  milestone?: string; // id "M<n>" quando origine = "milestone"
}
export interface LivelloPalazzo {
  stima: Livello;
  contesto: Livello | null;
  effettivo: Livello; // livelloUtente ?? contesto ?? stima
  motivo: string;
  fonte: "stima" | "contesto" | "utente";
}
export type StatoPalazzo = "fatto" | "in-corso" | "da-fare" | "da-chiarire";
export interface PianoPalazzo {
  livello: LivelloPalazzo;
  stato: StatoPalazzo;
  passi: PassoPiano[]; // ordinati, max 8
  impalcature: { piani: 0 | 1 | 2 | 3; rossa: boolean };
  piani: { previsti: number; fatti: number };
}
export interface PianoCitta {
  palazzi: Record<string, PianoPalazzo>; // solo palazzi visibili
  ordine: string[];
  adesso: string | null;
  livello: Livello;
  frase: string;
}

export interface Quartiere {
  id: string;
  nome: string;
  breve: string;
}

export interface Citta {
  id: string;
  nome: string;
  ambito: Ambito;
  stili: Stile[]; // più di uno se la città nasce da una fusione
  aggiornato: string;
  quartieri: Quartiere[];
  progetti: Progetto[];
  analisi: "ai" | "locale" | "manuale";
  origine?: OrigineCartella; // cartella di progetto collegata
  tipo?: TipoCitta;
  contesto?: ContestoCitta;
  idee?: Idea[]; // idee senza palazzo
  modello?: 2; // città creata o rianalizzata con il nuovo modello
  gantt?: Gantt;
  lavoro?: LavoroCitta;
}

// ---------- Gantt (R16) ----------
export type StatoVoce = "da-fare" | "in-corso" | "fatto" | "da-chiarire";
export const STATI_VOCE: readonly StatoVoce[] = ["da-fare", "in-corso", "fatto", "da-chiarire"];
export type CampoVoce = "titolo" | "inizio" | "durata" | "dipende" | "stato" | "note" | "ordine" | "criteri" | "milestone";

export interface VoceGantt {
  id: string; // "p:<palazzo>", "s:<palazzo>:<chiave>", "u:<nuovoId>"
  titolo: string; // 1..120
  madre: string | null; // un solo livello di sotto-voci
  origine: { tipo: "palazzo" | "passo" | "utente"; palazzo?: string; chiave?: string };
  inizio: number; // giorni da Gantt.inizio, 0..3650
  durata: number; // giorni di calendario, 1..365
  dipende: string[]; // fine→inizio, senza cicli
  stato: StatoVoce;
  note: string; // 0..2000
  ordine: number;
  criteri: string[]; // max 5 × 200
  milestone?: string; // "M<n>"
  proposta?: true;
  sparita?: true;
  modificata?: CampoVoce[];
  statoDa?: "app" | "agente" | "codice";
}
export interface Gantt {
  formato: 1;
  inizio: string; // YYYY-MM-DD del giorno 0
  creato: string;
  aggiornato: string;
  voci: VoceGantt[]; // max 300
  rifiutate?: string[];
  impronta?: string; // impronta di piano-gantt.json già applicata
  scaricato?: string; // ISO dell'ultimo "Scarica agente"
  base?: Record<string, StatoVoce>; // stati in piano-gantt.json al download / all'ultima rilettura (IMPORTANTE-1)
}

// ---------- file di lavoro dell'agente (R18, D1) ----------
export type CodiceErroreLavoro =
  | "file-assente" | "troppo-grande" | "frontmatter-assente" | "versione-non-supportata" | "sezione-mancante"
  | "sezione-vuota" | "riga-ignorata" | "file-lungo" | "json-non-valido" | "formato-non-valido"
  | "voce-sconosciuta" | "stato-non-valido" | "troppe-voci";
export interface ErroreLavoro { riga: number; codice: CodiceErroreLavoro; gravita: "errore" | "avviso"; messaggio: string }
export interface ProgressoLetto {
  formato: 1;
  milestone: string | null;
  voce: string | null;
  prossimo: string; // max 500
  checkpoint: { data: string | null; testo: string };
  bloccanti: string[]; // max 10 × 200
  errori: ErroreLavoro[];
  valido: boolean;
}
export interface PianoGanttLetto { formato: 1; stati: { id: string; stato: StatoVoce }[]; errori: ErroreLavoro[]; valido: boolean }
export interface FileLavoro<T> { file: string; impronta: string | null; letto: string; dati: T | null }
export interface LavoroCitta {
  progresso: FileLavoro<ProgressoLetto>; // "PROGRESSO.md"
  piano: FileLavoro<PianoGanttLetto>; // "piano-gantt.json"
  presenti: { agents: boolean; claude: boolean };
}

export interface Mondo {
  versione: 2;
  citta: Citta[];
}

// Risultato di un'analisi prima che l'utente decida come dividerlo in città (non persistito)
export interface Proposta {
  quartieri: Quartiere[];
  progetti: Progetto[];
  analisi: "ai" | "locale";
  nome: string;
  origine?: OrigineCartella;
  esclusi?: string[]; // id esclusi di default (extra-MVP)
  rianalisi?: { cittaId: string; differenze: Differenza[]; abbinamenti: Record<string, string> };
  tipo?: TipoCitta;
  contesto?: ContestoCitta;
  prompt?: string; // prompt di contesto copiabile, non persistito
  lavoro?: LavoroCitta;
}

// Una differenza tra la città e una nuova analisi della stessa cartella
export interface Differenza {
  id: string;
  tipo: "nuovo" | "aggiornato" | "sparito";
  edificio: string; // id nella proposta (nuovo) o nella città (aggiornato, sparito)
  nome: string;
  campi?: ("breve" | "fonti" | "livello" | "prossimo" | "deploy" | "lacune" | "tappe" | "collegamenti" | "monumento")[];
  predefinita: boolean;
}

// Idea proposta dall'agente nella fase idee
export interface IdeaProposta {
  id: string;
  edificio: string | null; // null = nuovo lotto
  nomeNuovo: string;
  quartiere: string;
  testo: string;
  motivo: string;
  fonti: string[];
}

export const LIVELLI = [
  { n: 0, nome: "Terreno", desc: "Idea annotata. Sul lotto c'è solo un cartello." },
  { n: 1, nome: "Fondamenta", desc: "Prime ricerche fatte. Fondamenta e impalcature." },
  { n: 2, nome: "Progetto", desc: "Decisioni chiave prese (per chi, come). Arrivano gli alberi." },
  { n: 3, nome: "Cantiere", desc: "In sviluppo. Arriva la gru." },
  { n: 4, nome: "Prototipo", desc: "Funziona e si può provare. L'edificio ha il tetto." },
  { n: 5, nome: "Inaugurato", desc: "Lanciato e in uso. Antenna accesa e bandiera." },
] as const;

export const LIVELLI_ATTIVITA = [
  { n: 0, nome: "Da iniziare", desc: "Attività annotata, non ancora fatta." },
  { n: 1, nome: "Primi passi", desc: "Fatta qualche volta." },
  { n: 2, nome: "Abitudine", desc: "Fatta con una certa costanza." },
  { n: 3, nome: "Costante", desc: "Parte della tua settimana." },
  { n: 4, nome: "Esperto", desc: "Tanta esperienza accumulata." },
  { n: 5, nome: "Maestro", desc: "Un punto fermo della tua vita." },
] as const;

export const STATI: Record<StatoTappa, string> = {
  fatto: "Fatto",
  parziale: "In corso",
  dafare: "Da fare",
  chiarire: "Da chiarire",
};

export const TIPI_LACUNA: Record<TipoLacuna, string> = {
  "passo-mancante": "Passo mancante",
  "da-chiarire": "Da chiarire",
  collegamento: "Collegamento possibile",
  fermo: "Progetto fermo",
  rischio: "Rischio",
};

export const PALETTE = [
  "#ff6b2c", "#56a3e8", "#9b7bea", "#3fb98a", "#f2994a", "#e0567a",
  "#2bb3a3", "#c9a227", "#5a67d8", "#b4643c", "#d65db1", "#6f8f3a",
];
