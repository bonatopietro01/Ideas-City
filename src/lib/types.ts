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
}

export type Ambito = "lavoro" | "personale" | "artistico" | "tempo-libero";
export type Stile = "citta" | "tech" | "mare" | "montagna" | "campagna" | "arte";
export type TipoEdificio = "progetto" | "attivita";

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
}

export interface OrigineCartella {
  tipo: "cartella";
  percorso: string; // realpath assoluto
  nome: string; // basename
  analizzato: string; // ISO date-time
  impronta?: string;
  graphify?: string; // versione di Graphify
  deploy?: StatoDeploy;
  evidenze?: Evidenza[];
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
}

// Una differenza tra la città e una nuova analisi della stessa cartella
export interface Differenza {
  id: string;
  tipo: "nuovo" | "aggiornato" | "sparito";
  edificio: string; // id nella proposta (nuovo) o nella città (aggiornato, sparito)
  nome: string;
  campi?: ("breve" | "fonti" | "livello" | "prossimo" | "deploy" | "lacune" | "tappe" | "collegamenti")[];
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
