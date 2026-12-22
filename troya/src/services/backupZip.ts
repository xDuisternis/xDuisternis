import { strFromU8, strToU8, Unzip, UnzipInflate, UnzipPassThrough, Zip, ZipDeflate, ZipPassThrough } from 'fflate';

const BAD = 'El archivo está dañado o no es una copia de TROYA.';
export interface Sink { write: (b: Uint8Array) => void; close: () => void }

/** ZIP por trozos: datos.json más una entrada por foto, sin cargar todas las fotos en memoria a la vez. */
export async function packBackup(json: string, photos: { name: string; bytes: () => Promise<Uint8Array> }[], write: (b: Uint8Array) => void) {
  let failed: Error | null = null;
  const zip = new Zip((err, chunk) => { if (err) failed = err; else write(chunk); });
  const d = new ZipDeflate('datos.json', { level: 6 }); zip.add(d); d.push(strToU8(json), true);
  for (const p of photos) { const e = new ZipPassThrough(`fotos/${p.name}`); zip.add(e); e.push(await p.bytes(), true); }
  zip.end();
  if (failed) throw failed;
}
/** Solo acepta datos.json y fotos con nombre simple: ninguna ruta del ZIP puede salir de su carpeta. */
export function unpackBackup(chunks: Iterable<{ data: Uint8Array; final: boolean }>, open: (name: string) => Sink): { json: string; photos: number } {
  const json: Uint8Array[] = []; let photos = 0, opened = 0, broken = false, done = false;
  const unzip = new Unzip((entry) => {
    const photo = /^fotos\/([\w-]+\.jpg)$/.exec(entry.name);
    if (entry.name !== 'datos.json' && !photo) return;
    const out = photo ? open(photo[1]) : null; if (out) opened++;
    entry.ondata = (err, chunk, final) => {
      if (err) { broken = true; return; }
      if (out) { out.write(chunk); if (final) { out.close(); photos++; } } else { json.push(chunk); if (final) done = true; }
    };
    entry.start();
  });
  unzip.register(UnzipInflate); unzip.register(UnzipPassThrough);
  try { for (const c of chunks) unzip.push(c.data, c.final); } catch { throw new Error(BAD); }
  if (broken || !done || photos !== opened) throw new Error(BAD);
  const all = new Uint8Array(json.reduce((a, b) => a + b.length, 0)); let o = 0; for (const c of json) { all.set(c, o); o += c.length; }
  return { json: strFromU8(all), photos };
}
export function parseBackupJson(text: string): unknown { try { return JSON.parse(text); } catch { throw new Error(BAD); } }
