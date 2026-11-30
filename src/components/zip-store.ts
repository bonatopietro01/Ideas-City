// Scrittore ZIP "store" (contratto contesto-gantt §8.6, D6): senza compressione, senza ZIP64, senza DOM.
// Deterministico: stessi file e stessa data danno gli stessi byte.

export const ZIP_MAX_FILE = 64, ZIP_MAX_BYTE = 2 * 1024 * 1024;

let TABELLA: Uint32Array | null = null;
function tabella(): Uint32Array {
  if (TABELLA) return TABELLA;
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return (TABELLA = t);
}

export function crc32(dati: Uint8Array): number {
  const t = tabella();
  let c = 0xffffffff;
  for (let i = 0; i < dati.length; i++) c = t[(c ^ dati[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const PERCORSO = /^[A-Za-z0-9._/-]+$/;
function percorsoValido(p: string): boolean {
  if (!p || p.length > 200 || !PERCORSO.test(p)) return false;
  if (p.startsWith("/") || p.endsWith("/") || p.includes("\\") || p.includes(":") || p.includes("\0")) return false;
  return !p.split("/").some((s) => s === "" || s === "." || s === "..");
}

function dataDos(d: Date): { ora: number; giorno: number } {
  const anno = Math.min(Math.max(d.getFullYear(), 1980), 2107);
  return {
    ora: (d.getHours() << 11) | (d.getMinutes() << 5) | Math.floor(d.getSeconds() / 2),
    giorno: ((anno - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(),
  };
}

/** Crea uno ZIP non compresso. Lancia Error su input non valido. */
export function creaZip(file: { percorso: string; contenuto: string | Uint8Array }[], data: Date = new Date(1980, 0, 1)): Uint8Array {
  if (file.length > ZIP_MAX_FILE) throw new Error(`Troppi file nello ZIP (max ${ZIP_MAX_FILE}).`);
  const enc = new TextEncoder();
  const visti = new Set<string>();
  const voci = file.map((f) => {
    if (!percorsoValido(f.percorso)) throw new Error(`Percorso non valido nello ZIP: ${f.percorso.slice(0, 80)}`);
    if (visti.has(f.percorso)) throw new Error(`Percorso duplicato nello ZIP: ${f.percorso}`);
    visti.add(f.percorso);
    const dati = typeof f.contenuto === "string" ? enc.encode(f.contenuto) : f.contenuto;
    return { nome: enc.encode(f.percorso), dati, crc: crc32(dati) };
  });
  const totale = voci.reduce((s, v) => s + v.dati.length, 0);
  if (totale > ZIP_MAX_BYTE) throw new Error("Lo ZIP supera 2 MB.");
  const { ora, giorno } = dataDos(data);

  const dimLocali = voci.reduce((s, v) => s + 30 + v.nome.length + v.dati.length, 0);
  const dimCentrale = voci.reduce((s, v) => s + 46 + v.nome.length, 0);
  const out = new Uint8Array(dimLocali + dimCentrale + 22);
  const dv = new DataView(out.buffer);
  let o = 0;
  const u16 = (x: number) => { dv.setUint16(o, x, true); o += 2; };
  const u32 = (x: number) => { dv.setUint32(o, x >>> 0, true); o += 4; };
  const byte = (b: Uint8Array) => { out.set(b, o); o += b.length; };

  const offset: number[] = [];
  for (const v of voci) {
    offset.push(o);
    u32(0x04034b50); u16(20); u16(0x0800); u16(0); u16(ora); u16(giorno);
    u32(v.crc); u32(v.dati.length); u32(v.dati.length); u16(v.nome.length); u16(0);
    byte(v.nome); byte(v.dati);
  }
  const inizioCentrale = o;
  voci.forEach((v, i) => {
    u32(0x02014b50); u16(20); u16(20); u16(0x0800); u16(0); u16(ora); u16(giorno);
    u32(v.crc); u32(v.dati.length); u32(v.dati.length); u16(v.nome.length); u16(0); u16(0);
    u16(0); u16(0); u32(0); u32(offset[i]);
    byte(v.nome);
  });
  u32(0x06054b50); u16(0); u16(0); u16(voci.length); u16(voci.length);
  u32(dimCentrale); u32(inizioCentrale); u16(0);
  return out;
}
