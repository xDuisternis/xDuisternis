import type { SeedConfig } from '../config';
import type { LengthUnit, WeightUnit } from '../domain/format';
import type { HeavySettings } from '../domain/heavy';
import type { Macros } from '../domain/types';
import type { Db } from './types';

export type ReminderId = 'entreno' | 'pesaje' | 'cintura' | 'nutricion' | 'fotos' | 'revision';
export interface Reminder { on: boolean; hour: number; minute: number; /** 1 = lunes … 7 = domingo */ days: number[]; /** Solo la primera semana de cada mes */ monthly?: boolean }
export interface AppSettings {
  profile: SeedConfig['profile'];
  targets: Macros;
  lossRate: [number, number];
  weekTarget: number;
  units: { weight: WeightUnit; length: LengthUnit };
  rest: { compound: number; isolation: number };
  timer: { sound: boolean; vibrate: boolean; auto: boolean };
  reminders: Record<ReminderId, Reminder>;
  lockPhotos: boolean;
  hidePhotosInScreenshots: boolean;
  /** Lectura de pasos desde Health Connect. */
  health: { steps: boolean };
  /** Sumar parte del ejercicio a las calorías del día. */
  energy: { eatBack: boolean };
  /** Plan de alta intensidad, discos pequeños y aviso de descarga. */
  heavy: HeavySettings;
  /** Peso de la barra, en kg, para calcular los discos. */
  barKg: number;
  /** Copia automática diaria dentro del teléfono. */
  autoBackup: boolean;
  ai: { enabled: boolean; url: string };
  hevyReference: SeedConfig['hevyReference'];
  referencePhoto: string | null;
  lastBackupAt: string | null;
  seededAt: string | null;
  catalogVersion: number;
  /** Último día del calendario ya generado: evita que reaparezcan sesiones movidas o borradas. */
  planThrough: string | null;
}
export const DEFAULTS: AppSettings = {
  profile: { age: 30, ageAsOf: '2026-01-01', sex: 'hombre', heightCm: 175, experience: '', goal: '' },
  targets: { kcal: 2000, protein: 150, fat: 65, carbs: 200 }, lossRate: [0.3, 0.5], weekTarget: 4,
  units: { weight: 'kg', length: 'cm' }, rest: { compound: 150, isolation: 75 }, timer: { sound: true, vibrate: true, auto: true },
  reminders: {
    entreno: { on: false, hour: 17, minute: 30, days: [] }, pesaje: { on: false, hour: 8, minute: 0, days: [1, 3, 5] }, cintura: { on: false, hour: 8, minute: 5, days: [1] },
    nutricion: { on: false, hour: 21, minute: 30, days: [1, 2, 3, 4, 5, 6, 7] }, fotos: { on: false, hour: 9, minute: 0, days: [7], monthly: true }, revision: { on: false, hour: 19, minute: 0, days: [7] },
  },
  lockPhotos: false, hidePhotosInScreenshots: true, health: { steps: false }, energy: { eatBack: false }, heavy: { on: false, since: null, deloadWeeks: 6, microKg: 0, previous: null, snooze: null }, barKg: 20, autoBackup: true, ai: { enabled: false, url: '' }, hevyReference: null, referencePhoto: null,
  lastBackupAt: null, seededAt: null, catalogVersion: 0, planThrough: null,
};

export async function loadSettings(db: Db): Promise<AppSettings> {
  const rows = await db.all<{ id: string; value: string }>('SELECT id, value FROM settings');
  const out: Record<string, unknown> = { ...DEFAULTS };
  for (const r of rows) {
    if (!(r.id in DEFAULTS)) continue;
    const v = JSON.parse(r.value) as unknown, d = DEFAULTS[r.id as keyof AppSettings];
    // Los objetos se combinan con los valores por defecto para que una versión nueva pueda añadir campos.
    out[r.id] = d && v && typeof d === 'object' && typeof v === 'object' && !Array.isArray(d) ? { ...d, ...v } : v;
  }
  return out as unknown as AppSettings;
}
export const saveSetting = <K extends keyof AppSettings>(db: Db, key: K, value: AppSettings[K]) =>
  db.run('INSERT INTO settings (id, value) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET value = excluded.value', [key, JSON.stringify(value)]);
