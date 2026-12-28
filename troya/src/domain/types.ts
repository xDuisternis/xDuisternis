export type Muscle =
  | 'pecho' | 'espalda' | 'trapecio' | 'lumbar' | 'hombro' | 'hombro_post' | 'biceps' | 'triceps' | 'antebrazo'
  | 'cuadriceps' | 'femoral' | 'gluteo' | 'gemelo' | 'aductor' | 'abdomen' | 'oblicuo';

export const MUSCLE_LABEL: Record<Muscle, string> = {
  pecho: 'Pecho', espalda: 'Espalda', trapecio: 'Trapecio', lumbar: 'Lumbar', hombro: 'Hombro', hombro_post: 'Hombro posterior',
  biceps: 'Bíceps', triceps: 'Tríceps', antebrazo: 'Antebrazo', cuadriceps: 'Cuádriceps', femoral: 'Femoral', gluteo: 'Glúteo',
  gemelo: 'Gemelo', aductor: 'Aductor', abdomen: 'Abdomen', oblicuo: 'Oblicuos',
};
export const ALL_MUSCLES = Object.keys(MUSCLE_LABEL) as Muscle[];
/** Grupos que la rutina debe cubrir cada semana; el resto se muestra pero no se considera «descuidado». */
export const TRACKED_MUSCLES: Muscle[] = ['pecho', 'espalda', 'hombro', 'hombro_post', 'biceps', 'triceps', 'cuadriceps', 'femoral', 'gemelo', 'abdomen'];

export type SetKind = 'normal' | 'top' | 'backoff' | 'warmup' | 'drop' | 'rest_pause' | 'failure';
export const SET_KIND_LABEL: Record<SetKind, string> = {
  normal: 'Normal', top: 'Principal', backoff: 'Back-off', warmup: 'Calentamiento', drop: 'Drop set', rest_pause: 'Rest-pause', failure: 'Al fallo',
};

/** total: peso completo · per_hand: peso de cada mancuerna · bodyweight: solo el lastre añadido */
export type LoadMode = 'total' | 'per_hand' | 'bodyweight';
export type Role = 'main' | 'accessory';
export type Equipment = 'barra' | 'mancuernas' | 'maquina' | 'polea' | 'smith' | 'corporal' | 'otro';
export const EQUIPMENT_LABEL: Record<Equipment, string> = {
  barra: 'Barra', mancuernas: 'Mancuernas', maquina: 'Máquina', polea: 'Polea', smith: 'Smith', corporal: 'Peso corporal', otro: 'Otro',
};

export interface Exercise {
  id: string; name: string; variant: string; equipment: Equipment; loadMode: LoadMode; role: Role; compound: boolean;
  primary: Muscle[]; secondary: Muscle[]; cues: string[]; pose: string;
  incrementKg: number; restSeconds: number; rirMin: number; rirMax: number; isCustom: boolean;
}
export interface Machine { id: string; exerciseId: string; name: string }

export interface PlanSet { kind: SetKind; repMin: number; repMax: number; weight: number | null; rirMin: number; rirMax: number }
/** `load` es lo que se mueve de verdad: en dominadas o fondos, el cuerpo más el lastre. Si falta, vale `weight`. */
export interface DoneSet { kind: SetKind; weight: number | null; reps: number | null; rir: number | null; load?: number | null }
export type Technique = 'good' | 'poor' | null;
/** Una sesión pasada de un ejercicio concreto en un equipo concreto. */
export interface SessionLog { workoutId: string; date: string; sets: DoneSet[]; technique: Technique; discomfort: number; effort: number | null }

/** Serie registrada junto a los datos que necesitan las estadísticas. */
export interface SetFact {
  workoutId: string; date: string; exerciseId: string; machineId: string | null; exerciseName: string;
  primary: Muscle[]; secondary: Muscle[]; loadMode: LoadMode; compound: boolean; kind: SetKind; weight: number; reps: number; rir: number | null;
  /** Peso movido, con la parte del cuerpo que se levanta. */
  load: number;
  /** Hueco de la rutina: el banco pesado del lunes y el ligero del jueves no se comparan entre sí. */
  slot: string | null;
  /** Hecha en una semana de descarga: no cuenta para récords, tendencias ni progresión. */
  deload: boolean;
}
/** Parte del peso corporal que se levanta en cada repetición. En ejercicios de tronco no es comparable y se ignora. */
export const bodyShare = (e: { id: string; loadMode: LoadMode; compound: boolean }) => (e.loadMode !== 'bodyweight' || !e.compound ? 0 : e.id === 'flexiones' ? 0.64 : 1);

export type BodyMetric = 'peso' | 'cintura' | 'pecho' | 'brazo_relajado' | 'brazo_contraido' | 'muslo' | 'cadera';
export const BODY_METRICS: { id: BodyMetric; label: string; unit: 'kg' | 'cm'; hint: string; min: number; max: number }[] = [
  { id: 'peso', label: 'Peso', unit: 'kg', hint: 'En ayunas, después de ir al baño.', min: 30, max: 300 },
  { id: 'cintura', label: 'Cintura', unit: 'cm', hint: 'A la altura del ombligo, al final de una espiración normal.', min: 40, max: 220 },
  { id: 'pecho', label: 'Pecho', unit: 'cm', hint: 'A la altura de los pezones, brazos relajados.', min: 50, max: 220 },
  { id: 'brazo_relajado', label: 'Brazo relajado', unit: 'cm', hint: 'Punto medio entre hombro y codo, siempre el mismo brazo.', min: 15, max: 80 },
  { id: 'brazo_contraido', label: 'Brazo contraído', unit: 'cm', hint: 'En el pico del bíceps, sin congestión.', min: 15, max: 80 },
  { id: 'muslo', label: 'Muslo', unit: 'cm', hint: 'Punto medio entre cadera y rodilla.', min: 25, max: 120 },
  { id: 'cadera', label: 'Cadera', unit: 'cm', hint: 'En la zona más ancha del glúteo.', min: 50, max: 220 },
];
export interface Measurement { date: string; value: number }

export interface Macros { kcal: number; protein: number; fat: number; carbs: number }
export interface Goal {
  id: string; position: number; title: string; metric: BodyMetric; startValue: number; targetValue: number;
  status: 'active' | 'pending' | 'achieved'; note: string; achievedAt: string | null;
}
