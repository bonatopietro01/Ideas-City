// Ambiti di vita e stili delle case. Ogni ambito ha uno stile predefinito;
// lo stile decide muri, finestre, tetto, terreno e decorazioni intorno alla città.
import { Ambito, Stile } from "./types";

export const AMBITI: Record<Ambito, { nome: string; colore: string; stile: Stile; desc: string }> = {
  lavoro: { nome: "Lavoro", colore: "#5a67d8", stile: "tech", desc: "Progetti, carriera, aziende, studio" },
  personale: { nome: "Personale", colore: "#3fb98a", stile: "campagna", desc: "Casa, salute, famiglia, crescita" },
  artistico: { nome: "Artistico", colore: "#d65db1", stile: "arte", desc: "Musica, scrittura, disegno, foto" },
  "tempo-libero": { nome: "Tempo libero", colore: "#2bb3a3", stile: "mare", desc: "Sport, viaggi, hobby, amici" },
};

export type Tetto = "piatto" | "terrazza" | "spiovente" | "cupola" | "vetro"
  | "paglia" | "igloo" | "ghiaccio" | "pagoda" | "cipolla" | "gradoni" | "timpano";

/** Sagome dei palazzi degli stili "amplificati" (D8/R11), una per fascia di livello. */
export type FormaPalazzo = "blocco" | "capanna" | "igloo" | "torre-ghiaccio" | "pagoda" | "isba" | "cremlino" | "grattacielo" | "romano" | "gotico" | "rinascimentale";
export type Decoro = "boma" | "granaio" | "iceberg" | "lanterna" | "paifang" | "stagno" | "lampione" | "taxi" | "insegna" | "statua" | "fontana";
export type TipoAlbero = "cono" | "palma" | "pino" | "tondo"
  | "acacia" | "baobab" | "pino-neve" | "bambu" | "ciliegio" | "betulla" | "cipresso" | "pino-marittimo";

export interface Amplificato {
  forma: [basso: FormaPalazzo, medio: FormaPalazzo, alto: FormaPalazzo]; // livello effettivo 0-1 / 2-3 / 4-5
  tetto: [Tetto, Tetto, Tetto];
  facciata: "fango" | "ghiaccio" | "legno-rosso" | "fasce" | "vetro-specchio" | "pietra";
  decori: Decoro[];
  alberi: TipoAlbero[]; // il primo è quello di default
  cielo?: "aurora"; // ferma con prefers-reduced-motion
  neve?: boolean;
  terreno2?: string; // seconda tinta del terreno (savana: rosso)
  attrezzi?: "legno" | "ghiaccio"; // variante di gru e impalcature (C11.7)
}

export interface DefStile {
  nome: string;
  desc: string;
  muro: string | null; // null = usa il colore del progetto
  bordo: string; // fasce e cornici
  finestraAccesa: string;
  finestraSpenta: string;
  tetto: Tetto;
  coloreTetto: string;
  terreno: string;
  piazza: string;
  cielo: string;
  albero: TipoAlbero;
  amplificato?: Amplificato;
}

export const STILI: Record<Stile, DefStile> = {
  citta: {
    nome: "Città", desc: "Palazzi colorati, tetti piatti con giardino",
    muro: null, bordo: "#3a4651", finestraAccesa: "#ffd779", finestraSpenta: "#3c4a57",
    tetto: "piatto", coloreTetto: "#3a4651", terreno: "#9cc283", piazza: "#e4d7bd", cielo: "#bcd7ea", albero: "cono",
  },
  tech: {
    nome: "Tech", desc: "Vetro scuro, luci al neon, tetti di vetro",
    muro: "#2c3a55", bordo: "#58e1ff", finestraAccesa: "#7fe9ff", finestraSpenta: "#1a2333",
    tetto: "vetro", coloreTetto: "#58e1ff", terreno: "#8fb38a", piazza: "#cfd6de", cielo: "#b9cde6", albero: "tondo",
  },
  mare: {
    nome: "Mare", desc: "Case bianche, fasce blu, terrazze e palme",
    muro: "#f7f4ec", bordo: "#2f7fc1", finestraAccesa: "#7cc4f0", finestraSpenta: "#2f5f86",
    tetto: "terrazza", coloreTetto: "#e9e2d2", terreno: "#e8d9a8", piazza: "#f3ead3", cielo: "#a9dcf2", albero: "palma",
  },
  montagna: {
    nome: "Montagna", desc: "Legno e pietra, tetti spioventi con neve",
    muro: "#8a5a36", bordo: "#9a9a94", finestraAccesa: "#ffcf73", finestraSpenta: "#3d2a1c",
    tetto: "spiovente", coloreTetto: "#4a3a30", terreno: "#86a97a", piazza: "#d8d2c4", cielo: "#c4d8ea", albero: "pino",
  },
  campagna: {
    nome: "Campagna", desc: "Casali color ocra, tegole rosse, campi",
    muro: "#e8c98f", bordo: "#a0522d", finestraAccesa: "#ffe08a", finestraSpenta: "#5a4630",
    tetto: "spiovente", coloreTetto: "#b5482f", terreno: "#a9c779", piazza: "#e6d6ad", cielo: "#c7e0ee", albero: "tondo",
  },
  arte: {
    nome: "Arte", desc: "Muri vivaci, cupole e sculture nelle piazze",
    muro: null, bordo: "#1f2a33", finestraAccesa: "#fff3a6", finestraSpenta: "#2e2440",
    tetto: "cupola", coloreTetto: "#f2b632", terreno: "#a6c98d", piazza: "#efe1f0", cielo: "#d3d6f0", albero: "tondo",
  },
  savana: {
    nome: "Savana", desc: "Capanne di fango e paglia, acacie e baobab",
    muro: "#b9743f", bordo: "#7a3e1d", finestraAccesa: "#ffc46b", finestraSpenta: "#4a2a15",
    tetto: "paglia", coloreTetto: "#d9b45a", terreno: "#cf9b52", piazza: "#e2b97c", cielo: "#f3d9a4", albero: "acacia",
    amplificato: {
      forma: ["capanna", "blocco", "blocco"], tetto: ["paglia", "paglia", "paglia"], facciata: "fango",
      decori: ["boma", "granaio"], alberi: ["acacia", "baobab"], terreno2: "#b5532f", attrezzi: "legno",
    },
  },
  polo: {
    nome: "Polo Nord", desc: "Igloo, torri di ghiaccio e aurora boreale",
    muro: "#dff2fb", bordo: "#5fb4dc", finestraAccesa: "#bff0ff", finestraSpenta: "#6c93a8",
    tetto: "ghiaccio", coloreTetto: "#bfe9fb", terreno: "#eef4f8", piazza: "#d6e6ef", cielo: "#8fb4d6", albero: "pino-neve",
    amplificato: {
      forma: ["igloo", "torre-ghiaccio", "torre-ghiaccio"], tetto: ["igloo", "ghiaccio", "ghiaccio"], facciata: "ghiaccio",
      decori: ["iceberg"], alberi: ["pino-neve"], cielo: "aurora", neve: true, attrezzi: "ghiaccio",
    },
  },
  cinese: {
    nome: "Cinese", desc: "Pagode con gronde all'insù, lanterne e giardini",
    muro: "#f1e4c8", bordo: "#b8322a", finestraAccesa: "#ffcf6b", finestraSpenta: "#5a2a20",
    tetto: "pagoda", coloreTetto: "#2f7d5b", terreno: "#9fc27f", piazza: "#e3d6bd", cielo: "#cfe0e8", albero: "bambu",
    amplificato: {
      forma: ["pagoda", "pagoda", "pagoda"], tetto: ["pagoda", "pagoda", "pagoda"], facciata: "legno-rosso",
      decori: ["lanterna", "paifang", "stagno"], alberi: ["bambu", "ciliegio"],
    },
  },
  russo: {
    nome: "Russo", desc: "Cupole a cipolla, mura a fasce e isbe di legno",
    muro: "#f4efe6", bordo: "#b23a2c", finestraAccesa: "#ffd27a", finestraSpenta: "#4a3a34",
    tetto: "cipolla", coloreTetto: "#e3b23c", terreno: "#b9c9a8", piazza: "#e6e1d8", cielo: "#cad8e6", albero: "betulla",
    amplificato: {
      forma: ["isba", "cremlino", "cremlino"], tetto: ["spiovente", "cipolla", "cipolla"], facciata: "fasce",
      decori: ["lampione"], alberi: ["betulla", "pino-neve"], neve: true,
    },
  },
  americano: {
    nome: "Americano", desc: "Grattacieli a specchio, art déco e taxi gialli",
    muro: "#7f9fb8", bordo: "#2a3440", finestraAccesa: "#ffe9a8", finestraSpenta: "#3d5468",
    tetto: "gradoni", coloreTetto: "#c9ced3", terreno: "#93b27d", piazza: "#c9c9c4", cielo: "#b8d4ee", albero: "tondo",
    amplificato: {
      forma: ["blocco", "grattacielo", "grattacielo"], tetto: ["piatto", "gradoni", "gradoni"], facciata: "vetro-specchio",
      decori: ["taxi", "insegna"], alberi: ["tondo"],
    },
  },
  italiano: {
    nome: "Italiano", desc: "Colonne, archi gotici, cupole e cipressi",
    muro: "#e6d3b0", bordo: "#9a7b55", finestraAccesa: "#ffd98a", finestraSpenta: "#5c4a36",
    tetto: "timpano", coloreTetto: "#b5563a", terreno: "#b4c486", piazza: "#e8dcc2", cielo: "#cfe3f0", albero: "cipresso",
    amplificato: {
      forma: ["romano", "gotico", "rinascimentale"], tetto: ["timpano", "timpano", "cupola"], facciata: "pietra",
      decori: ["statua", "fontana"], alberi: ["cipresso", "pino-marittimo"],
    },
  },
};

/** Fascia di livello effettivo: 0-1 → 0, 2-3 → 1, 4-5 → 2. */
export function fascia(lv: number): 0 | 1 | 2 {
  return lv <= 1 ? 0 : lv <= 3 ? 1 : 2;
}
/** Sagoma del palazzo per livello (solo stili amplificati; gli altri: "blocco"). */
export function formaDi(def: DefStile, lv: number): FormaPalazzo {
  return def.amplificato?.forma[fascia(lv)] ?? "blocco";
}
/** Tetto per livello: negli stili amplificati cambia con la fascia. */
export function tettoDi(def: DefStile, lv: number): Tetto {
  return def.amplificato?.tetto[fascia(lv)] ?? def.tetto;
}
/** Tetto semplificato della vista mondo (cinque geometrie istanziate). */
export const TETTO_MONDO: Record<Tetto, "piatto" | "terrazza" | "spiovente" | "cupola" | "vetro"> = {
  piatto: "piatto", terrazza: "terrazza", spiovente: "spiovente", cupola: "cupola", vetro: "vetro",
  paglia: "spiovente", igloo: "cupola", ghiaccio: "vetro", pagoda: "spiovente", cipolla: "cupola", gradoni: "piatto", timpano: "spiovente",
};

export const ELENCO_AMBITI = Object.keys(AMBITI) as Ambito[];
export const ELENCO_STILI = Object.keys(STILI) as Stile[];
