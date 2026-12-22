import { hevyKey, rpeToRir, HEVY_KIND, type ImportedWorkout } from '../domain/hevyCsv';
import { toISODate } from '../domain/dates';

/**
 * Lectura opcional desde la API pública de Hevy (requiere Hevy Pro y una clave personal: hevy.com/settings?developer).
 * TROYA solo lee. No escribe ni borra nada en Hevy.
 */
interface ApiSet { type?: string; weight_kg?: number | null; reps?: number | null; rpe?: number | null; duration_seconds?: number | null; distance_meters?: number | null }
export interface ApiWorkout { id: string; title: string; description?: string | null; start_time: string; end_time?: string | null; exercises?: { title: string; notes?: string | null; sets?: ApiSet[] }[] }
const p2 = (n: number) => String(n).padStart(2, '0');

/** La clave usa la hora local y el título, igual que el CSV: importar por las dos vías no duplica sesiones. */
export function fromApi(w: ApiWorkout): ImportedWorkout {
  const d = new Date(w.start_time), date = toISODate(d);
  return {
    externalKey: hevyKey(`${date}T${p2(d.getHours())}:${p2(d.getMinutes())}`, w.title), title: w.title || 'Entrenamiento', date, startedAt: d.toISOString(), endedAt: w.end_time ? new Date(w.end_time).toISOString() : null, notes: w.description ?? '',
    exercises: (w.exercises ?? []).map((e) => ({ externalName: e.title, notes: e.notes ?? '', sets: (e.sets ?? []).map((s) => ({ kind: HEVY_KIND[s.type ?? 'normal'] ?? 'normal', weightKg: s.weight_kg ?? null, reps: s.reps ?? null, rir: s.rpe == null ? null : rpeToRir(s.rpe), durationSec: s.duration_seconds ?? null, distanceKm: s.distance_meters == null ? null : s.distance_meters / 1000 })) })),
  };
}
export async function fetchHevyWorkouts(apiKey: string, onProgress: (done: number, pages: number) => void, fetcher: typeof fetch = fetch): Promise<ImportedWorkout[]> {
  const out: ImportedWorkout[] = [];
  for (let page = 1, pages = 1; page <= pages; page++) {
    let r: Response;
    try { r = await fetcher(`https://api.hevyapp.com/v1/workouts?page=${page}&pageSize=10`, { headers: { 'api-key': apiKey, accept: 'application/json' } }); } catch { throw new Error('No hay conexión con Hevy.'); }
    if (r.status === 401 || r.status === 403) throw new Error('Hevy ha rechazado la clave. Comprueba que tu cuenta es Pro y que la clave sigue activa.');
    if (!r.ok) throw new Error(`Hevy no responde (error ${r.status}). Prueba más tarde o importa el CSV.`);
    const j = (await r.json()) as { page_count?: number; workouts?: ApiWorkout[] };
    pages = Math.min(500, j.page_count ?? 1);
    out.push(...(j.workouts ?? []).map(fromApi));
    onProgress(page, pages);
  }
  return out.sort((a, b) => a.startedAt.localeCompare(b.startedAt));
}
