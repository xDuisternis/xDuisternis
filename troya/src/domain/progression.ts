import { diffDays } from './dates';
import { num, plural } from './format';
import { bestE1rm, isWorking } from './stats';
import type { DoneSet, PlanSet, Role, SessionLog, SetKind } from './types';

export type Action = 'start' | 'increase' | 'hold' | 'decrease';
export type ReasonCode =
  | 'no_history' | 'top_of_range' | 'in_range' | 'too_hard' | 'poor_technique' | 'discomfort' | 'fatigue' | 'below_range'
  | 'load_too_high' | 'drop_off' | 'long_break' | 'plan_below_last' | 'plan_above_last' | 'big_jump' | 'stagnation' | 'no_reps';
export type Confidence = 'alta' | 'media' | 'baja';

export interface GroupAdvice {
  kind: SetKind; action: Action; code: ReasonCode; from: number | null; to: number | null;
  repGoals: number[]; reason: string; confidence: Confidence;
}
export interface ProgressionInput {
  role: Role; incrementKg: number; plan: PlanSet[];
  /** Mismo ejercicio y mismo equipo, de la más reciente a la más antigua. */
  history: SessionLog[]; today: string; fatigued?: boolean;
}

const kg = (w: number) => `${num(w, 2)} kg`;
const list = (xs: number[]) => xs.join(' / ');
const eq = (a: number, b: number) => Math.abs(a - b) < 0.01;

/** Separa las series planificadas en grupos (principal, descargas, normales) y empareja con lo realizado. */
export function matchGroups(plan: PlanSet[], done: DoneSet[]): { kind: SetKind; plan: PlanSet[]; done: DoneSet[] }[] {
  const working = done.filter((s) => isWorking(s.kind) && s.reps != null && s.kind !== 'drop');
  const groups: { kind: SetKind; plan: PlanSet[]; done: DoneSet[] }[] = [];
  for (const p of plan) {
    if (!isWorking(p.kind)) continue;
    const g = groups.find((x) => x.kind === p.kind);
    if (g) g.plan.push(p); else groups.push({ kind: p.kind, plan: [p], done: [] });
  }
  const tagged = working.some((s) => s.kind === 'top' || s.kind === 'backoff');
  if (tagged) {
    for (const s of working) (groups.find((g) => g.kind === s.kind) ?? groups[groups.length - 1])?.done.push(s);
  } else {
    // Series sin etiquetar (Hevy): se reparten en el orden en que se hicieron.
    let i = 0;
    groups.forEach((g, gi) => { const n = gi === groups.length - 1 ? Infinity : g.plan.length; g.done = working.slice(i, i + n); i += g.done.length; });
  }
  return groups;
}

export function lowerLoad(weight: number, incrementKg: number, pct = 0.06): number {
  const steps = Math.max(1, Math.round((weight * pct) / incrementKg));
  return Math.max(incrementKg, Math.round((weight - steps * incrementKg) * 100) / 100);
}

function evaluateGroup(kind: SetKind, plan: PlanSet[], done: DoneSet[], input: ProgressionInput, older: DoneSet[][]): GroupAdvice {
  const { repMin, repMax, rirMin } = plan[0];
  const planW = plan[0].weight;
  const last = input.history[0];
  const inc = input.incrementKg;
  const goals = (base: number[]) => plan.map((_, i) => base[i] ?? base[base.length - 1] ?? repMin);
  const make = (action: Action, code: ReasonCode, to: number | null, repGoals: number[], reason: string, confidence: Confidence = 'alta', from: number | null = planW): GroupAdvice =>
    ({ kind, action, code, from, to, repGoals: goals(repGoals), reason, confidence });

  if (!last || !done.length) {
    return make('start', last ? 'no_reps' : 'no_history', planW, [repMin],
      planW == null ? 'Sin registros en este equipo. Busca un peso que te deje en el rango con 2 repeticiones en reserva.'
        : `Primera vez con este plan. Empieza con ${kg(planW)} y ajusta si te sobran más de 3 repeticiones.`, 'media');
  }

  const reps = done.map((s) => s.reps ?? 0);
  const weights = done.map((s) => s.weight ?? 0);
  // Peso de referencia: el que más se repitió en el grupo; si hay empate, el mayor.
  const used = [...new Set(weights)].sort((a, b) => weights.filter((w) => w === b).length - weights.filter((w) => w === a).length || b - a)[0];
  const rirs = done.map((s) => s.rir).filter((r): r is number => r != null);
  const minRir = rirs.length ? Math.min(...rirs) : null;
  const enough = done.length >= plan.length;
  const allTop = enough && reps.every((r) => r >= repMax);
  const inRange = reps.filter((r) => r >= repMin).length;
  const plusOne = () => { const i = reps.findIndex((r) => r < repMax); return reps.map((r, j) => Math.min(repMax, Math.max(repMin, r + (j === i || r < repMin ? 1 : 0)))); };
  const daysOff = diffDays(input.today, last.date);

  if (last.discomfort >= 2) {
    const to = lowerLoad(used, inc, 0.1);
    return make('decrease', 'discomfort', to, [repMin], `Anotaste molestias en la última sesión. Baja a ${kg(to)}, controla el recorrido y para si vuelve a doler. Si persiste, consúltalo con un profesional.`, 'alta', used);
  }
  if (daysOff > 21) {
    const to = lowerLoad(used, inc);
    return make('decrease', 'long_break', to, [repMin], `Han pasado ${daysOff} días desde la última vez. Retoma con ${kg(to)} y recupera la carga en una o dos sesiones.`, 'media', used);
  }

  // El plan y lo último que se levantó no coinciden: primero hay que decidir desde dónde se parte.
  if (planW != null && used > planW && !eq(used, planW)) {
    const proven = minRir == null ? allTop : enough && reps.every((r) => r >= repMin) && minRir >= rirMin;
    if (proven && last.technique !== 'poor' && last.discomfort === 0) {
      return make('increase', 'plan_below_last', used, plusOne(), `Ya cumples el rango con ${kg(used)} (${list(reps)}). El plan de ${kg(planW)} se te queda corto.`, minRir == null ? 'media' : 'alta');
    }
    const under = reps.length - inRange;
    return make('hold', 'load_too_high', planW, plan.map(() => Math.min(repMax, repMin + 1)),
      under > 0
        ? `Con ${kg(used)} hiciste ${list(reps)}: ${under === 1 ? 'una serie quedó' : `${under} series quedaron`} por debajo de ${repMin}. Con ${kg(planW)} podrás mantener todas en ${repMin}–${repMax}.`
        : `Con ${kg(used)} hiciste ${list(reps)}${minRir == null ? ', sin RIR registrado' : `, con RIR ${minRir}`}. Consolida ${kg(planW)} con RIR ${rirMin} o más y sube desde ahí.`);
  }

  const base = used || (planW ?? 0);
  if (allTop) {
    if (last.technique === 'poor') return make('hold', 'poor_technique', base, [repMax], `Llegaste a ${list(reps)}, pero marcaste la técnica como mejorable. Repite ${kg(base)} con recorrido completo antes de subir.`, 'alta', base);
    if (last.discomfort === 1) return make('hold', 'discomfort', base, [repMax], `Alcanzaste el tope del rango, pero notaste una molestia leve. Repite ${kg(base)} y sube cuando no la notes.`, 'alta', base);
    if (minRir != null && minRir < rirMin) return make('hold', 'too_hard', base, [repMax], `Hiciste ${list(reps)}, pero con RIR ${minRir}. Repite ${kg(base)} hasta terminar con RIR ${rirMin} o más.`, 'alta', base);
    if (input.fatigued && input.role === 'main') return make('hold', 'fatigue', base, [repMax], `Te ganaste la subida, pero tus últimas sesiones muestran fatiga. Repite ${kg(base)} y sube en la siguiente.`, 'media', base);
    const to = Math.round((base + inc) * 100) / 100;
    const jump = base > 0 ? inc / base : 0;
    const avg = reps.reduce((a, b) => a + b, 0) / reps.length;
    if (jump > 0.1 && avg < repMax + 2 && !(minRir != null && minRir >= 2)) {
      return make('hold', 'big_jump', base, [repMax + 2], `El siguiente peso (${kg(to)}) supone un salto del ${num(jump * 100, 0)} %. Llega antes a ${repMax + 2} repeticiones o termina con RIR 2.`, 'media', base);
    }
    return make('increase', 'top_of_range', to, [repMin],
      `Completaste ${list(reps)} con ${kg(base)}${minRir == null ? '. No registraste el RIR: sube solo si te quedaba al menos una repetición' : ` y RIR ${minRir} o más`}. Pasa a ${kg(to)} y vuelve a ${repMin}–${repMax}.`,
      minRir == null ? 'media' : 'alta', base);
  }

  if (inRange === 0 || (inRange <= done.length / 2 && inRange < done.length && reps[0] < repMin)) {
    if (input.fatigued) return make('hold', 'fatigue', base, [repMin], `${list(reps)} queda por debajo de ${repMin}, pero otros ejercicios también han bajado. Parece fatiga, no exceso de peso: repite ${kg(base)} descansado.`, 'media', base);
    const to = lowerLoad(base, inc);
    const repeated = older[0]?.length ? older[0].every((s) => (s.reps ?? 0) < repMin) : false;
    return make('decrease', 'below_range', to, [Math.round((repMin + repMax) / 2)],
      `${list(reps)} con ${kg(base)}: ${repeated ? 'segunda sesión seguida' : 'todas las series'} por debajo de ${repMin}. Baja a ${kg(to)} para trabajar dentro de ${repMin}–${repMax}.`, repeated ? 'alta' : 'media', base);
  }

  const drop = reps.length > 1 ? 1 - reps[reps.length - 1] / reps[0] : 0;
  if (inRange < done.length && drop >= 0.35) {
    return make('hold', 'drop_off', base, plusOne(), `Empezaste con ${reps[0]} y acabaste con ${reps[reps.length - 1]}. Mantén ${kg(base)}, descansa más entre series y deja 1–2 repeticiones en la primera.`, 'media', base);
  }

  // Cuatro sesiones con la misma carga sin sumar repeticiones.
  const sameLoad = [done, ...older].slice(0, 4);
  const totals = sameLoad.map((s) => s.reduce((a, x) => a + (x.reps ?? 0), 0));
  if (sameLoad.length === 4 && sameLoad.every((s) => s.length === done.length && s.every((x) => x.weight != null && eq(x.weight, base))) && Math.max(totals[0], totals[1]) <= Math.max(totals[2], totals[3])) {
    const to = lowerLoad(base, inc, 0.1);
    return make('decrease', 'stagnation', to, [repMax], `Llevas 4 sesiones con ${kg(base)} sin sumar repeticiones. Una semana con ${kg(to)} puede ayudarte a recuperar y volver a progresar.`, 'media', base);
  }

  const next = plusOne();
  if (planW != null && used < planW && !eq(used, planW)) {
    return make('decrease', 'plan_above_last', base, next, `La última vez usaste ${kg(base)} (${list(reps)}). Sigue ahí hasta completar ${repMax} en todas las series.`, 'alta');
  }
  return make('hold', 'in_range', base, next,
    enough ? `${list(reps)} con ${kg(base)}. Mantén la carga y busca ${list(goals(next))}.`
      : `Hiciste ${plural(done.length, 'serie')} de ${plan.length}. Mantén ${kg(base)} y completa todas antes de subir.`, 'alta', base);
}

export function recommend(input: ProgressionInput): GroupAdvice[] {
  const [last, ...older] = input.history;
  const groups = matchGroups(input.plan, last?.sets ?? []);
  const olderGroups = older.slice(0, 3).map((h) => matchGroups(input.plan, h.sets));
  return groups.map((g) => evaluateGroup(g.kind, g.plan, g.done, input, olderGroups.map((o) => o.find((x) => x.kind === g.kind)?.done ?? [])));
}

export interface FatigueSignal { fatigued: boolean; reasons: string[] }
/**
 * Señal de fatiga general. Hacen falta dos indicios distintos, o dos ejercicios principales a la baja,
 * para no confundir un mal día con un problema de recuperación.
 */
export function detectFatigue(recentEfforts: (number | null)[], mainLifts: { name: string; history: SessionLog[] }[], today: string): FatigueSignal {
  const reasons: string[] = [];
  const efforts = recentEfforts.slice(0, 3).filter((e): e is number => e != null);
  const hard = efforts.length === 3 && efforts.reduce((a, b) => a + b, 0) / 3 >= 8.7;
  if (hard) reasons.push('esfuerzo medio de 9 o más en las 3 últimas sesiones');
  let down = 0;
  for (const l of mainLifts) {
    const [a, ...rest] = l.history;
    if (!a || diffDays(today, a.date) > 10) continue;
    const now = bestE1rm(a.sets);
    const prev = rest.slice(0, 3).map((h) => bestE1rm(h.sets)).filter((x): x is number => x != null);
    if (now != null && prev.length >= 2 && now < (prev.reduce((x, y) => x + y, 0) / prev.length) * 0.96) { down++; reasons.push(`${l.name} por debajo de tu media reciente`); }
  }
  return { fatigued: down >= 2 || (hard && down >= 1), reasons };
}
