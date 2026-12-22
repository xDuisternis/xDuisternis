import type { BodyMetric } from '../domain/types';
import raw from './perfil.generated.json';

export interface SeedConfig {
  profile: { age: number; ageAsOf: string; sex: 'hombre' | 'mujer'; heightCm: number; experience: string; goal: string };
  startDate: string;
  metrics: Partial<Record<BodyMetric, number>>;
  targets: { kcal: number; protein: number; fat: number; carbs: number };
  lossRateKgPerWeek: [number, number];
  weekTarget: number;
  goals: { title: string; metric: BodyMetric; start: number; target: number; note: string }[];
  loads: Record<string, Record<string, number[]>>;
  history: { date: string; exercise: string; machine: string | null; sets: [number, number][] }[];
  hevyReference: { total: number; from: string; to: string; last45Days: number; perWeek: number } | null;
}
export const seedConfig = raw as unknown as SeedConfig;
