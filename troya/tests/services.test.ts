import { zipSync, strToU8 } from 'fflate';
import { exportData, validateBackup } from '../src/db/backup';
import { importWorkouts, previewImport } from '../src/db/importer';
import { parseHevyCsv } from '../src/domain/hevyCsv';
import { packBackup, parseBackupJson, unpackBackup } from '../src/services/backupZip';
import { fetchHevyWorkouts, fromApi, type ApiWorkout } from '../src/services/hevyApi';
import { searchRemote, toFood } from '../src/services/openFoodFacts';
import { freshDb } from './helpers';

const cat = (xs: Uint8Array[]) => { const o = new Uint8Array(xs.reduce((a, b) => a + b.length, 0)); let i = 0; for (const x of xs) { o.set(x, i); i += x.length; } return o; };
function* cut(b: Uint8Array, n: number) { for (let i = 0; i < b.length; i += n) yield { data: b.subarray(i, i + n), final: i + n >= b.length }; }
const sink = () => { const files = new Map<string, Uint8Array[]>(); return { files, open: (n: string) => { const l: Uint8Array[] = []; files.set(n, l); return { write: (b: Uint8Array) => { l.push(b.slice()); }, close: () => undefined }; } }; };

describe('copia en ZIP', () => {
  const photo = new Uint8Array(300_000).map((_, i) => (i * 31) % 251);
  const make = async (json: string) => { const out: Uint8Array[] = []; await packBackup(json, [{ name: 'a-1.jpg', bytes: async () => photo }, { name: 'b-2.jpg', bytes: async () => photo.slice(0, 10) }], (b) => out.push(b)); return cat(out); };
  test('ida y vuelta con datos reales y fotos, leyendo por trozos', async () => {
    const db = await freshDb(), data = await exportData(db), z = await make(JSON.stringify(data));
    for (const n of [997, 65536, 1e7]) { const s = sink(), r = unpackBackup(cut(z, n), s.open); expect(r.photos).toBe(2); expect(cat(s.files.get('a-1.jpg')!)).toEqual(photo); expect(validateBackup(parseBackupJson(r.json))).toEqual(data); }
  });
  test('rechaza archivos cortados, ajenos o vacíos', async () => {
    const z = await make('{"a":1}');
    expect(() => unpackBackup(cut(z.slice(0, 150_000), 4096), sink().open)).toThrow('dañado');
    expect(() => unpackBackup(cut(strToU8('esto no es un zip'), 5), sink().open)).toThrow('dañado');
    expect(() => unpackBackup(cut(zipSync({ 'otro.txt': strToU8('x') }), 50), sink().open)).toThrow('dañado');
    expect(() => parseBackupJson('{')).toThrow('dañado');
  });
  test('ignora rutas que intenten salir de la carpeta', () => {
    const s = sink(); unpackBackup(cut(zipSync({ 'datos.json': strToU8('{}'), 'fotos/../../x.jpg': strToU8('x'), '../y.jpg': strToU8('y') }), 64), s.open); expect(s.files.size).toBe(0);
  });
});

describe('Open Food Facts', () => {
  const p = { code: '123', product_name: 'Yogur', brands: 'Marca, Otra', serving_quantity: '125', nutriments: { 'energy-kcal_100g': 60, proteins_100g: 4, fat_100g: '3', carbohydrates_100g: 5 } };
  test('convierte un producto completo', () => expect(toFood(p)).toMatchObject({ name: 'Yogur', brand: 'Marca', kcal: 60, fat: 3, servingG: 125, source: 'off', barcode: '123' }));
  test('usa kJ si faltan kcal y descarta lo incompleto o imposible', () => {
    expect(toFood({ ...p, nutriments: { ...p.nutriments, 'energy-kcal_100g': undefined, 'energy-kj_100g': 418.4 } })?.kcal).toBe(100);
    expect(toFood({ ...p, nutriments: { ...p.nutriments, proteins_100g: undefined } })).toBeNull();
    expect(toFood({ ...p, nutriments: { ...p.nutriments, fat_100g: 140 } })).toBeNull();
  });
  test('sin red da un mensaje claro', async () => { const f = globalThis.fetch; globalThis.fetch = (async () => { throw new TypeError('x'); }) as typeof fetch; await expect(searchRemote('pan')).rejects.toThrow('Sin conexión'); globalThis.fetch = f; });
});

describe('API de Hevy', () => {
  const at = new Date(2025, 1, 3, 18, 0), w: ApiWorkout = { id: '1', title: 'Pecho', start_time: at.toISOString(), end_time: new Date(+at + 36e5).toISOString(), exercises: [{ title: 'Bench Press (Barbell)', sets: [{ type: 'warmup', weight_kg: 20, reps: 15 }, { type: 'normal', weight_kg: 42.5, reps: 9, rpe: 8 }] }] };
  const page = (n: number, total: number, ws: ApiWorkout[]) => new Response(JSON.stringify({ page: n, page_count: total, workouts: ws }));
  test('recorre las páginas y envía la clave solo en la cabecera', async () => {
    const urls: string[] = [], heads: unknown[] = [];
    const f = (async (u: string, i: RequestInit) => { urls.push(u); heads.push(i.headers); return page(urls.length, 2, [{ ...w, title: `S${urls.length}` }]); }) as unknown as typeof fetch;
    expect(await fetchHevyWorkouts('secreta', () => undefined, f)).toHaveLength(2); expect(urls.join()).not.toContain('secreta'); expect(heads[0]).toMatchObject({ 'api-key': 'secreta' });
  });
  test('explica una clave rechazada', async () => { await expect(fetchHevyWorkouts('x', () => undefined, (async () => new Response('', { status: 401 })) as unknown as typeof fetch)).rejects.toThrow('rechazado la clave'); });
  test('API y CSV de la misma sesión no se duplican', async () => {
    const db = await freshDb(), csv = parseHevyCsv('title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe\n"Pecho","3 Feb 2025, 18:00","3 Feb 2025, 19:00","","Bench Press (Barbell)",,"",0,"normal",42.5,9,,,').workouts;
    expect((await importWorkouts(db, [fromApi(w)], 'hevy_api')).imported).toBe(1); expect((await previewImport(db, csv)).fresh).toBe(0); expect((await importWorkouts(db, csv, 'hevy_csv')).imported).toBe(0);
  });
});
