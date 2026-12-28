import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, FileMode, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { exportData, restoreData, validateBackup, type BackupData } from '../db/backup';
import { loadSettings } from '../db/settings';
import type { Db } from '../db/types';
import { today } from '../domain/dates';
import { packBackup, parseBackupJson, unpackBackup } from './backupZip';

const web = Platform.OS === 'web';
const dir = (name: string) => { const d = new Directory(Paths.document, name); if (!d.exists) d.create({ intermediates: true }); return d; };

/** Copia automática previa a una actualización del esquema. Se guardan las dos últimas. */
export function prepareUpgradeCopy(from: number): string {
  const d = dir('copias-actualizacion');
  const old = d.list().filter((f): f is File => f instanceof File).sort((a, b) => a.name.localeCompare(b.name));
  old.slice(0, Math.max(0, old.length - 1)).forEach((f) => f.delete());
  return decodeURIComponent(new File(d, `troya-v${from}-${Date.now()}.db`).uri.replace(/^file:\/\//, ''));
}

// ───────── Fotografías ─────────
// Viven en el almacenamiento interno de la app: no aparecen en la galería ni las leen otras aplicaciones.
// En web (solo pruebas) no hay almacenamiento de archivos: la propia imagen viaja en el nombre.
export const photoUri = (fileName: string) => (web ? fileName : new File(dir('fotos'), fileName).uri);
/** Reduce la foto a 1600 px y la recodifica, lo que además elimina los metadatos (ubicación, dispositivo). */
export async function storePhoto(uri: string, id: string): Promise<string> {
  const ref = await ImageManipulator.manipulate(uri).renderAsync();
  const big = Math.max(ref.width, ref.height) > 1600;
  const out = big ? await ImageManipulator.manipulate(uri).resize(ref.width >= ref.height ? { width: 1600 } : { height: 1600 }).renderAsync() : ref;
  const saved = await out.saveAsync({ compress: 0.85, format: SaveFormat.JPEG, base64: web });
  if (web) return `data:image/jpeg;base64,${saved.base64}`;
  const name = `${id}.jpg`, src = new File(saved.uri);
  await src.move(new File(dir('fotos'), name));
  // El selector deja una copia temporal en la caché: no debe quedarse ahí.
  try { const tmp = new File(uri); if (uri.includes('/cache/') && tmp.exists) tmp.delete(); } catch { /* el sistema limpiará la caché */ }
  return name;
}
export function removePhoto(fileName: string) { if (web) return; const f = new File(dir('fotos'), fileName); if (f.exists) f.delete(); }
export function removeAllPhotos() { if (web) return; const d = dir('fotos'); d.delete(); dir('fotos'); }

// ───────── Compartir ─────────
export async function shareText(name: string, content: string, mimeType: string) {
  if (web) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([content], { type: mimeType })); a.download = name; a.click();
    return;
  }
  const f = new File(Paths.cache, name);
  if (f.exists) f.delete();
  await f.write(content);
  await Sharing.shareAsync(f.uri, { mimeType, dialogTitle: name });
}

// ───────── Copia de seguridad ─────────
/** ZIP con datos.json y, si se pide, las fotos. Se escribe por partes para no cargar todas las fotos en memoria. */
export async function createBackup(db: Db, withPhotos: boolean): Promise<void> {
  const data = await exportData(db), json = JSON.stringify(data), name = `troya-${today()}`;
  if (web) return shareText(`${name}.json`, json, 'application/json');
  const out = new File(Paths.cache, `${name}.zip`);
  if (out.exists) out.delete();
  out.create();
  const names = (data.tables.photos ?? []).map((p) => String(p.file_name)), { referencePhoto } = await loadSettings(db);
  if (referencePhoto) names.push(referencePhoto);
  const photos = withPhotos ? names.map((n) => new File(dir('fotos'), n)).filter((f) => f.exists).map((f) => ({ name: f.name, bytes: () => f.bytes() })) : [];
  const h = out.open(FileMode.WriteOnly);
  try { await packBackup(json, photos, (b) => h.writeBytesSync(b)); } finally { h.close(); }
  await Sharing.shareAsync(out.uri, { mimeType: 'application/zip', dialogTitle: 'Guardar copia de TROYA' });
}

/** Solo los datos, sin fotos, en un JSON que se puede leer, guardar y volver a importar. */
export async function exportJson(db: Db) { await shareText(`troya-datos-${today()}.json`, JSON.stringify(await exportData(db), null, 1), 'application/json'); }

// ───────── Copias automáticas ─────────
// Se guardan dentro de la app: cubren un error o un borrado, no la pérdida del teléfono.
export const AUTO_KEEP = 10;
export interface AutoCopy { name: string; at: Date; reason: 'auto' | 'antes'; bytes: number }
const AUTO = /^(auto|antes)-(\d+)\.json$/;
const autoFiles = () => dir('copias').list().filter((f): f is File => f instanceof File && AUTO.test(f.name));
export function listAutoCopies(): AutoCopy[] {
  if (web) return [];
  return autoFiles().map((f) => { const m = AUTO.exec(f.name)!; return { name: f.name, reason: m[1] as AutoCopy['reason'], at: new Date(Number(m[2])), bytes: f.size ?? 0 }; }).sort((a, b) => b.at.getTime() - a.at.getTime());
}
/** Escribe primero un archivo provisional y después lo renombra: una copia a medias nunca sustituye a una buena. */
export async function saveAutoCopy(db: Db, reason: AutoCopy['reason'] = 'auto') {
  if (web) return;
  const tmp = new File(dir('copias'), 'provisional.tmp'); if (tmp.exists) tmp.delete();
  await tmp.write(JSON.stringify(await exportData(db)));
  await tmp.move(new File(dir('copias'), `${reason}-${Date.now()}.json`));
  for (const kind of ['auto', 'antes'] as const) listAutoCopies().filter((c) => c.reason === kind).slice(kind === 'auto' ? AUTO_KEEP : 2).forEach((c) => new File(dir('copias'), c.name).delete());
}
/** Una al día como mucho. */
export async function dailyCopy(db: Db) {
  if (web) return;
  const last = listAutoCopies().find((c) => c.reason === 'auto');
  if (!last || Date.now() - last.at.getTime() > 20 * 3600_000) await saveAutoCopy(db);
}
export async function openAutoCopy(name: string): Promise<PickedBackup> {
  const data = validateBackup(parseBackupJson(await new File(dir('copias'), name).text()));
  return { data, photos: 0, apply: (db) => restoreData(db, data) };
}
/** Al borrar todos los datos también desaparecen las copias internas. */
export function removeAutoCopies() { if (web) return; for (const n of ['copias', 'copias-actualizacion']) { dir(n).delete(); dir(n); } }

/** Borra las fotos que ya no pertenecen a ningún registro, por ejemplo tras restaurar otra copia. */
async function removeOrphans(db: Db) {
  const keep = new Set((await db.all<{ file_name: string }>('SELECT file_name FROM photos')).map((p) => p.file_name)), { referencePhoto } = await loadSettings(db);
  if (referencePhoto) keep.add(referencePhoto);
  for (const f of dir('fotos').list()) if (f instanceof File && !keep.has(f.name)) f.delete();
}
export interface PickedBackup { data: BackupData; photos: number; apply: (db: Db) => Promise<void> }
export async function pickBackup(): Promise<PickedBackup | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: ['application/zip', 'application/json', 'application/octet-stream', '*/*'], copyToCacheDirectory: true });
  if (r.canceled) return null;
  const asset = r.assets[0];
  if (web) { const data = validateBackup(parseBackupJson(await asset.file!.text())); return { data, photos: 0, apply: (db) => restoreData(db, data) }; }
  const file = new File(asset.uri);
  if (/\.json$/i.test(asset.name)) { const data = validateBackup(parseBackupJson(await file.text())); return { data, photos: 0, apply: (db) => restoreData(db, data) }; }

  // Las fotos se extraen a una carpeta temporal y solo sustituyen a las actuales si los datos se restauran bien.
  const tmp = new Directory(Paths.cache, 'restaurar'); if (tmp.exists) tmp.delete(); tmp.create();
  const h = file.open(FileMode.ReadOnly);
  function* read() { const total = file.size ?? 0; for (let at = 0; at < total;) { const data = h.readBytesSync(Math.min(262144, total - at)); if (!data.length) return; at += data.length; yield { data, final: at >= total }; } }
  let r2: { json: string; photos: number };
  try { r2 = unpackBackup(read(), (name) => { const t = new File(tmp, name); t.create(); const w = t.open(FileMode.WriteOnly); return { write: (b) => w.writeBytesSync(b), close: () => w.close() }; }); } finally { h.close(); }
  const { photos } = r2, data = validateBackup(parseBackupJson(r2.json));
  return {
    data, photos,
    apply: async (db) => {
      await restoreData(db, data);
      if (photos) { const cur = dir('fotos'); for (const f of tmp.list()) if (f instanceof File) { const to = new File(cur, f.name); if (to.exists) to.delete(); await f.move(to); } }
      tmp.delete();
      await removeOrphans(db);
    },
  };
}

export async function pickTextFile(): Promise<{ name: string; text: string } | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: ['text/csv', 'text/comma-separated-values', 'text/tab-separated-values', 'text/plain', '*/*'], copyToCacheDirectory: true });
  if (r.canceled) return null;
  const a = r.assets[0];
  return { name: a.name, text: web ? await a.file!.text() : await new File(a.uri).text() };
}
