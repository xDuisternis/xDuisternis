import type { WeekStatus } from './adherence';
import type { DayEnergy } from './energy';
import { addDays, dayName, diffDays, relativeDay, shortDate, weekStart } from './dates';
import { joinEs, normalize, num, plural, signed } from './format';
import { goalProgress } from './goals';
import type { CalorieAdvice } from './nutrition';
import type { FatigueSignal, GroupAdvice } from './progression';
import { bestE1rm, isWorking, muscleLoad, sessionPoints, weekOverWeek, weeklyTrend, type PersonalRecord } from './stats';
import { ALL_MUSCLES, MUSCLE_LABEL, SET_KIND_LABEL, TRACKED_MUSCLES, type Exercise, type Goal, type Macros, type Measurement, type Muscle, type SetFact } from './types';

/** Todo lo que El Entrenador sabe. Se construye solo con registros guardados: nada se rellena. */
export interface CoachData {
  today: string; facts: SetFact[]; workouts: { id: string; date: string; title: string; effort: number | null }[];
  exercises: Map<string, Exercise>; weights: Measurement[]; waists: Measurement[]; goals: Goal[]; rate: [number, number];
  nutrition: { date: string; total: Macros }[]; target: Macros; week: WeekStatus; records: PersonalRecord[];
  next: { title: string; date: string | null; exercises: { exerciseId: string; name: string; advice: GroupAdvice[] }[] } | null;
  fatigue: FatigueSignal; calories: CalorieAdvice;
  /** Lo único que se estima: gasto del día, siempre presentado como tal. */
  energy: { steps: { steps: number } | null; sessions: number; energy: DayEnergy | null; extra: number };
}
export type Tone = 'good' | 'warn' | 'info';
export interface Insight { id: string; tone: Tone; title: string; body: string; evidence: string }

const kg = (n: number) => `${num(n, 2)} kg`;
const exName = (d: CoachData, id: string) => d.exercises.get(id)?.name ?? 'Ejercicio';

/** Compara las dos últimas sesiones de un ejercicio en el mismo equipo. */
export function compareLast(d: CoachData, exerciseId: string, machineId: string | null) {
  const pts = sessionPoints(d.facts, exerciseId, machineId);
  if (pts.length < 2) return null;
  const [prev, last] = pts.slice(-2);
  const setsOf = (id: string) => d.facts.filter((f) => f.workoutId === id && f.exerciseId === exerciseId && f.machineId === machineId && isWorking(f.kind));
  const a = setsOf(prev.workoutId), b = setsOf(last.workoutId);
  // Solo se comparan repeticiones en series con el mismo peso y posición.
  let repGain = 0, comparable = 0;
  b.forEach((s, i) => { if (a[i] && a[i].weight === s.weight) { comparable++; repGain += s.reps - a[i].reps; } });
  const ea = bestE1rm(a), eb = bestE1rm(b);
  const list = (xs: SetFact[]) => xs.map((s, i) => (i && xs[i - 1].weight === s.weight ? `/${s.reps}` : `${i ? ', ' : ''}${kg(s.weight)} × ${s.reps}`)).join('');
  return { prev, last, prevSets: list(a), lastSets: list(b), repGain: comparable ? repGain : null, comparable, e1rmDelta: ea != null && eb != null ? eb - ea : null, e1rmPct: ea != null && eb != null ? (eb / ea - 1) * 100 : null };
}

/** Tendencia de fuerza: media de las 2 últimas sesiones frente a las 2 anteriores. */
export function strengthTrend(d: CoachData, exerciseId: string, machineId?: string | null): { pct: number; sessions: number; from: string; to: string } | null {
  const pts = sessionPoints(d.facts, exerciseId, machineId).filter((p) => p.bestE1rm != null && diffDays(d.today, p.date) <= 120);
  if (pts.length < 3) return null;
  const recent = pts.slice(-2), before = pts.slice(0, -2).slice(-2);
  const avg = (xs: typeof pts) => xs.reduce((a, b) => a + b.bestE1rm!, 0) / xs.length;
  return { pct: (avg(recent) / avg(before) - 1) * 100, sessions: recent.length + before.length, from: before[0].date, to: recent[recent.length - 1].date };
}

/** Pares ejercicio+equipo con más sesiones, los principales primero. */
function keyLifts(d: CoachData): { exerciseId: string; machineId: string | null }[] {
  const count = new Map<string, Set<string>>();
  for (const f of d.facts) if (isWorking(f.kind)) { const k = `${f.exerciseId}|${f.machineId ?? ''}`; const s = count.get(k); if (s) s.add(f.workoutId); else count.set(k, new Set([f.workoutId])); }
  const main = (k: string) => (d.exercises.get(k.split('|')[0])?.role === 'main' ? 1 : 0);
  return [...count.entries()].sort((a, b) => main(b[0]) - main(a[0]) || b[1].size - a[1].size).map(([k]) => { const [e, m] = k.split('|'); return { exerciseId: e, machineId: m || null }; });
}

export function lastTrained(d: CoachData): Map<Muscle, string> {
  const m = new Map<Muscle, string>();
  for (const f of d.facts) if (isWorking(f.kind)) for (const p of f.primary) if ((m.get(p) ?? '') < f.date) m.set(p, f.date);
  return m;
}

export function buildInsights(d: CoachData): Insight[] {
  const out: Insight[] = [];
  const add = (id: string, tone: Tone, title: string, body: string, evidence: string) => out.push({ id, tone, title, body, evidence });
  const recent = (date: string, days: number) => diffDays(d.today, date) <= days;

  for (const { exerciseId, machineId } of keyLifts(d).slice(0, 8)) {
    const c = compareLast(d, exerciseId, machineId);
    if (!c || !recent(c.last.date, 14)) continue;
    const n = exName(d, exerciseId);
    const best = `${shortDate(c.prev.date)}: ${kg(c.prev.bestSet.weight)} × ${c.prev.bestSet.reps} → ${shortDate(c.last.date)}: ${kg(c.last.bestSet.weight)} × ${c.last.bestSet.reps}`;
    if (c.last.topWeight > c.prev.topWeight && (c.e1rmDelta ?? 0) > 0) add(`up-${exerciseId}`, 'good', `${n}: más peso y más rendimiento`, `Subiste de ${kg(c.prev.topWeight)} a ${kg(c.last.topWeight)} y tu 1RM estimado mejora un ${num(c.e1rmPct!, 1)} %.`, best);
    else if (c.comparable >= 2 && c.repGain! > 0) add(`reps-${exerciseId}`, 'good', `${n}: ${plural(c.repGain!, 'repetición más', 'repeticiones más')}`, `Con el mismo peso has sumado ${plural(c.repGain!, 'repetición', 'repeticiones')} respecto a la sesión anterior.`, `${shortDate(c.prev.date)}: ${c.prevSets} → ${shortDate(c.last.date)}: ${c.lastSets}`);
    else if ((c.e1rmPct ?? 0) < -5) add(`down-${exerciseId}`, 'warn', `${n}: por debajo de la última vez`, 'Una sesión floja es normal. Si se repite, revisa el descanso entre series, el sueño y las calorías.', best);
  }

  if (d.fatigue.fatigued) add('fatigue', 'warn', 'Señales de fatiga acumulada', 'Mantén las cargas esta semana, quita una serie de los accesorios y no busques el fallo.', joinEs(d.fatigue.reasons));

  const last = lastTrained(d);
  const legs: Muscle[] = ['cuadriceps', 'femoral'];
  const legsLast = legs.map((m) => last.get(m)).filter((x): x is string => !!x).sort().pop();
  if (legsLast && diffDays(d.today, legsLast) >= 10) add('legs', 'warn', `Llevas ${diffDays(d.today, legsLast)} días sin entrenar piernas`, 'Coloca la próxima sesión de piernas en tu siguiente día libre.', `Última sesión con cuádriceps o femoral: ${shortDate(legsLast)}`);

  // El equilibrio se mide en semanas completas para no juzgar una semana a medias.
  const from = addDays(weekStart(d.today), -14), to = addDays(weekStart(d.today), -1);
  const fullWeeks = new Set(d.workouts.filter((w) => w.date >= from && w.date <= to).map((w) => w.date)).size;
  if (fullWeeks >= 6) {
    const load = muscleLoad(d.facts, from, to);
    const per = TRACKED_MUSCLES.map((m) => ({ m, s: (load.get(m)?.effective ?? 0) / 2 })).sort((a, b) => b.s - a.s);
    const top = per[0], low = per.filter((x) => x.s < 4);
    const avg = per.reduce((a, x) => a + x.s, 0) / per.length;
    if (top.s > 20 || (top.s > 14 && top.s > avg * 2)) add('excess', 'warn', `Mucho volumen de ${MUSCLE_LABEL[top.m].toLowerCase()}`, `Acumulas unas ${num(top.s, 0)} series efectivas por semana frente a ${num(avg, 0)} de media. Reparte parte de ese trabajo.`, 'Media de las dos últimas semanas completas');
    if (low.length) add('low', 'info', `Poco trabajo de ${joinEs(low.slice(0, 3).map((x) => MUSCLE_LABEL[x.m].toLowerCase()))}`, 'Menos de 4 series efectivas semanales suele quedarse corto para mantener o ganar músculo.', 'Media de las dos últimas semanas completas');
  }

  const wt = weeklyTrend(d.weights, d.today), ww = weekOverWeek(d.weights, d.today);
  const st = keyLifts(d).slice(0, 4).map((k) => strengthTrend(d, k.exerciseId, k.machineId)).filter((x) => x != null);
  const avgSt = st.length ? st.reduce((a, b) => a + b.pct, 0) / st.length : null;
  if (ww && ww.delta <= -0.2 && avgSt != null && avgSt > -2) add('recomp', 'good', 'Bajas de peso sin perder fuerza', 'Es la combinación que buscas: la grasa baja y el rendimiento se mantiene.', `Peso medio ${signed(ww.delta, 2)} kg en una semana · fuerza ${signed(avgSt, 1)} %`);
  if (wt != null && avgSt != null && wt < -0.3 && avgSt < -4) add('losing', 'warn', 'Pierdes peso y también fuerza', 'Asegura la proteína y valora comer algo más antes de recortar.', `Peso ${signed(wt, 2)} kg por semana · fuerza ${signed(avgSt, 1)} %`);
  if (d.calories.action === 'lower' || d.calories.action === 'raise') add('kcal', 'info', d.calories.action === 'lower' ? 'Tu peso está estancado' : 'Vas demasiado rápido', d.calories.reason, `Ajuste sugerido: ${signed(d.calories.deltaKcal, 0)} kcal al día`);

  const w = d.waists.slice(-2);
  if (w.length === 2 && recent(w[1].date, 30)) {
    const dlt = w[1].value - w[0].value;
    if (dlt >= 0.5) add('waist-up', 'info', `La cintura marca ${num(dlt)} cm más`, 'Repite la medición en ayunas y en el mismo punto antes de sacar conclusiones: la digestión y la cinta mueven 1 o 2 cm.', `${shortDate(w[0].date)}: ${num(w[0].value)} cm → ${shortDate(w[1].date)}: ${num(w[1].value)} cm`);
    else if (dlt <= -0.5) add('waist-down', 'good', `${num(-dlt)} cm menos de cintura`, 'La cintura es una de las señales más fiables de que pierdes grasa.', `${shortDate(w[0].date)}: ${num(w[0].value)} cm → ${shortDate(w[1].date)}: ${num(w[1].value)} cm`);
  }

  const logged = d.nutrition.filter((n) => n.date < d.today && recent(n.date, 7) && n.total.kcal > 0);
  if (logged.length >= 4) {
    const p = logged.reduce((a, n) => a + n.total.protein, 0) / logged.length;
    if (p < d.target.protein * 0.85) add('protein', 'warn', 'Te falta proteína', `Tu media es de ${num(p, 0)} g y el objetivo ${num(d.target.protein, 0)} g. En definición es lo que más protege el músculo.`, `Media de ${logged.length} días registrados`);
  }

  if (d.week.target > 0 && d.week.completed >= d.week.target) add('week', 'good', 'Semana completa', `Has hecho ${d.week.completed} de ${d.week.target} entrenamientos.`, 'Semana en curso');
  else if (d.week.missed.length) add('missed', 'info', `Sin hacer: ${d.week.missed[0].title}`, 'No pasa nada. Muévelo a otro día o márcalo como omitido desde el calendario.', `Previsto para el ${dayName(d.week.missed[0].date)}`);

  const g = d.goals.find((x) => x.status === 'active');
  const series = g?.metric === 'peso' ? d.weights : g?.metric === 'cintura' ? d.waists : [];
  if (g && series.length && goalProgress(g, series[series.length - 1].value, series, d.today).reached) add('goal', 'good', `Objetivo alcanzado: ${g.title}`, 'Confírmalo en Objetivos y revisa cintura, fuerza y aspecto antes de fijar el siguiente.', `Último registro: ${num(series[series.length - 1].value)}`);
  if (!d.weights.length || diffDays(d.today, d.weights[d.weights.length - 1].date) > 7) add('weigh', 'info', 'Toca pesarse', 'Con 3 o 4 pesajes por semana puedo calcular una tendencia fiable.', d.weights.length ? `Último pesaje ${relativeDay(d.weights[d.weights.length - 1].date, d.today)}` : 'Sin pesajes');

  const order: Record<Tone, number> = { good: 0, warn: 1, info: 2 };
  return out.sort((a, b) => order[a.tone] - order[b.tone]);
}

/** Un único logro real para la portada. Si no hay ninguno, devuelve el siguiente paso concreto, nunca una frase hecha. */
export function headline(d: CoachData): { tone: Tone; text: string } {
  const pr = d.records.find((r) => diffDays(d.today, r.date) <= 14);
  if (pr) {
    const detail = pr.type === 'e1rm' ? `1RM estimado de ${kg(Math.round(pr.value * 10) / 10)}` : pr.type === 'peso' ? `${kg(pr.value)} de peso máximo` : `${pr.reps} repeticiones con ${kg(pr.weight)}`;
    return { tone: 'good', text: `Récord en ${pr.exerciseName.toLowerCase()} ${relativeDay(pr.date, d.today)}: ${detail}.` };
  }
  const good = buildInsights(d).find((i) => i.tone === 'good');
  if (good) return { tone: 'good', text: `${good.title}. ${good.body}` };
  if (d.next) return { tone: 'info', text: `Próxima sesión: ${d.next.title}. Registra el RIR de cada serie para afinar la progresión.` };
  return { tone: 'info', text: 'Registra tu primera sesión y empezaré a comparar tus marcas.' };
}

// ───────────────────────────── Preguntas ─────────────────────────────

export interface Answer { intent: string; text: string; points: string[]; source: string }
export const SUGGESTED_QUESTIONS = [
  '¿Qué peso debo levantar hoy?', '¿He progresado esta semana?', '¿Estoy perdiendo fuerza?', '¿Qué grupo muscular estoy descuidando?',
  '¿Cuántas series he hecho esta semana?', '¿Cómo voy respecto a mi objetivo?', '¿Qué debo mejorar en mi próximo entrenamiento?', '¿Cómo voy de proteína?', '¿Cuántas calorías he gastado hoy?',
];
const has = (q: string, ...w: string[]) => w.some((x) => q.includes(x));

function findExercise(q: string, d: CoachData): Exercise | null {
  const words = (s: string) => normalize(s).split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !['con', 'del', 'las', 'los', 'una', 'que', 'peso', 'maquina', 'barra', 'mancuernas'].includes(w));
  const qw = new Set(words(q)); const done = new Set(d.facts.map((f) => f.exerciseId));
  let best: Exercise | null = null, score = 0;
  for (const e of d.exercises.values()) {
    const ew = words(e.name); const hit = ew.filter((w) => qw.has(w)).length;
    const s = hit ? hit / ew.length + hit + (done.has(e.id) ? 0.4 : 0) : 0;
    if (s > score) { score = s; best = e; }
  }
  return score >= 1.4 ? best : null;
}
const adviceLine = (name: string, a: GroupAdvice[]) =>
  `${name}: ${a.map((g) => `${g.kind === 'top' || g.kind === 'backoff' ? `${SET_KIND_LABEL[g.kind].toLowerCase()} ` : ''}${g.to == null ? 'peso por ajustar' : kg(g.to)} × ${g.repGoals.join(' / ')}`).join(' · ')}`;

export function answer(question: string, d: CoachData): Answer {
  const q = normalize(question);
  const ws = weekStart(d.today);
  const ex = findExercise(q, d);

  if (has(q, 'quem', 'gast', 'pasos', 'camina')) {
    const e = d.energy, r = (n: number) => num(Math.round(n / 10) * 10, 0);
    if (!e.energy) return { intent: 'energy', text: 'Me falta tu peso para estimarlo. Regístralo en Evolución.', points: [], source: 'Mediciones' };
    return {
      intent: 'energy', text: `Hoy gastarás unas ${r(e.energy.total)} kcal, contando el día completo.`,
      points: [
        `Cuerpo y vida diaria: ${r(e.energy.base)} kcal.`,
        e.sessions ? `Entrenamiento: ${r(e.energy.training)} kcal.` : 'Hoy no hay ningún entrenamiento terminado.',
        e.steps ? `Pasos: ${num(e.steps.steps, 0)}, unas ${r(e.energy.walking)} kcal.` : 'Sin pasos de hoy. Conéctalos en Perfil, Pasos y gasto.',
        e.extra ? `Tu objetivo de comida sube ${num(e.extra, 0)} kcal por el ejercicio.` : `Tu objetivo de comida sigue en ${num(d.target.kcal, 0)} kcal: ya cuenta con que entrenas.`,
      ], source: 'Estimación con tu peso, sesiones y pasos',
    };
  }

  if (has(q, 'proteina', 'calorias', 'kcal', 'macros', 'dieta')) {
    const days = d.nutrition.filter((n) => n.total.kcal > 0 && diffDays(d.today, n.date) <= 7);
    if (!days.length) return { intent: 'nutrition', text: 'No hay comidas registradas en los últimos 7 días, así que no puedo valorarlo.', points: [`Tu objetivo es ${num(d.target.kcal, 0)} kcal y ${num(d.target.protein, 0)} g de proteína.`], source: 'Registro nutricional' };
    const past = days.filter((n) => n.date !== d.today), now = days.find((n) => n.date === d.today);
    const pts: string[] = [];
    if (now) pts.push(`Hoy: ${num(now.total.kcal, 0)} de ${num(d.target.kcal, 0)} kcal y ${num(now.total.protein, 0)} de ${num(d.target.protein, 0)} g de proteína.`);
    if (past.length) pts.push(`Media de ${plural(past.length, 'día')}: ${num(past.reduce((a, n) => a + n.total.kcal, 0) / past.length, 0)} kcal y ${num(past.reduce((a, n) => a + n.total.protein, 0) / past.length, 0)} g de proteína.`);
    pts.push(d.calories.reason);
    const left = d.target.protein - (now?.total.protein ?? 0);
    return { intent: 'nutrition', text: left > 0 ? `Hoy te faltan ${num(left, 0)} g de proteína.` : 'Hoy ya has cubierto la proteína.', points: pts, source: `Registro nutricional · ${plural(days.length, 'día')}` };
  }

  if (has(q, 'objetivo', 'meta', 'cuanto me falta', 'peso corporal', 'adelgaz', 'grasa', 'cintura')) {
    const g = d.goals.find((x) => x.status === 'active');
    if (!g) return { intent: 'goal', text: 'No tienes ningún objetivo activo. Puedes crear uno en Evolución → Objetivos.', points: [], source: 'Objetivos' };
    const series = g.metric === 'cintura' ? d.waists : d.weights, cur = series[series.length - 1];
    if (!cur) return { intent: 'goal', text: 'Aún no hay mediciones para calcular el progreso.', points: [], source: 'Mediciones' };
    const u = g.metric === 'peso' ? 'kg' : 'cm', p = goalProgress(g, cur.value, series, d.today, g.metric === 'peso' ? d.rate : undefined);
    const pts = [`Último registro: ${num(cur.value)} ${u} (${relativeDay(cur.date, d.today)}).`];
    const t = weeklyTrend(series, d.today);
    pts.push(t == null ? 'Aún no hay mediciones suficientes para una tendencia fiable: hacen falta 4 en al menos 10 días.' : `Ritmo real: ${signed(t, 2)} ${u} por semana.`);
    if (p.etaDate) pts.push(`A este ritmo llegarías hacia el ${shortDate(p.etaDate, d.today)}.`);
    else if (p.planWeeks) pts.push(`Al ritmo previsto son entre ${p.planWeeks[0]} y ${p.planWeeks[1]} semanas.`);
    if (d.waists.length > 1) pts.push(`Cintura: ${signed(d.waists[d.waists.length - 1].value - d.waists[0].value)} cm desde el ${shortDate(d.waists[0].date, d.today)}.`);
    return { intent: 'goal', text: p.reached ? `Has alcanzado «${g.title}».` : `«${g.title}»: llevas ${num(Math.max(0, p.done))} ${u} y te faltan ${num(p.left)} ${u}.`, points: pts, source: `${plural(series.length, 'medición', 'mediciones')}` };
  }

  if (has(q, 'descuid', 'grupo muscular', 'menos entren', 'olvid', 'equilibr')) {
    const load = muscleLoad(d.facts, addDays(d.today, -13), d.today), last = lastTrained(d);
    if (!load.size) return { intent: 'neglected', text: 'No hay entrenamientos en los últimos 14 días para comparar grupos musculares.', points: [], source: 'Historial' };
    const rows = TRACKED_MUSCLES.map((m) => ({ m, s: load.get(m)?.effective ?? 0 })).sort((a, b) => a.s - b.s).slice(0, 3);
    return {
      intent: 'neglected', text: `Lo que menos has trabajado es ${MUSCLE_LABEL[rows[0].m].toLowerCase()}.`,
      points: rows.map((r) => `${MUSCLE_LABEL[r.m]}: ${num(r.s)} series efectivas en 14 días${last.get(r.m) ? `, última vez ${relativeDay(last.get(r.m)!, d.today)}` : ', sin registros'}.`),
      source: 'Series de trabajo de los últimos 14 días',
    };
  }

  if (has(q, 'cuantas series', 'numero de series', 'series he hecho', 'series llevo', 'volumen')) {
    const f = d.facts.filter((x) => x.date >= ws && isWorking(x.kind)), load = muscleLoad(d.facts, ws, d.today);
    return {
      intent: 'sets', text: f.length ? `Esta semana llevas ${plural(f.length, 'serie')} de trabajo en ${plural(d.week.completed, 'sesión', 'sesiones')}.` : 'Esta semana aún no has registrado series.',
      points: ALL_MUSCLES.filter((m) => load.get(m)?.direct).sort((a, b) => load.get(b)!.direct - load.get(a)!.direct).map((m) => `${MUSCLE_LABEL[m]}: ${plural(load.get(m)!.direct, 'serie directa', 'series directas')}.`),
      source: 'Semana en curso, sin calentamientos',
    };
  }

  if (has(q, 'perdiendo fuerza', 'pierdo fuerza', 'mas debil', 'fuerza')) {
    const rows = (ex ? keyLifts(d).filter((k) => k.exerciseId === ex.id) : keyLifts(d).slice(0, 6)).map((k) => ({ k, t: strengthTrend(d, k.exerciseId, k.machineId) })).filter((x) => x.t);
    if (!rows.length) return { intent: 'strength', text: 'Necesito al menos 3 sesiones del mismo ejercicio para ver una tendencia.', points: [], source: 'Historial' };
    const down = rows.filter((r) => r.t!.pct < -3), up = rows.filter((r) => r.t!.pct > 1.5);
    return {
      intent: 'strength',
      text: down.length ? `Hay un descenso en ${joinEs(down.map((r) => exName(d, r.k.exerciseId).toLowerCase()))}.` : up.length ? 'No. Tu fuerza se mantiene o mejora.' : 'No. Tu fuerza está estable.',
      points: rows.map((r) => `${exName(d, r.k.exerciseId)}: ${signed(r.t!.pct)} % de 1RM estimado en ${r.t!.sessions} sesiones.`), source: 'Últimas sesiones con el mismo equipo',
    };
  }

  if (has(q, 'que peso', 'cuanto peso', 'peso debo', 'levantar hoy', 'cuanto levanto', 'con cuanto')) {
    if (!d.next) return { intent: 'weight', text: 'No hay ninguna sesión pendiente. Elige una rutina en Entrenar.', points: [], source: 'Plan semanal' };
    const xs = ex ? d.next.exercises.filter((e) => e.exerciseId === ex.id) : d.next.exercises;
    if (ex && !xs.length) {
      const p = sessionPoints(d.facts, ex.id).pop();
      return { intent: 'weight', text: `${ex.name} no está en tu próxima sesión (${d.next.title}).`, points: p ? [`Última vez (${shortDate(p.date, d.today)}): ${kg(p.bestSet.weight)} × ${p.bestSet.reps}.`] : [], source: 'Plan semanal' };
    }
    return {
      intent: 'weight', text: `${d.next.title}${d.next.date ? `, ${relativeDay(d.next.date, d.today)}` : ''}:`,
      points: xs.length === 1 ? [adviceLine(xs[0].name, xs[0].advice), ...xs[0].advice.map((a) => a.reason)] : xs.map((e) => adviceLine(e.name, e.advice)), source: 'Plan y última sesión de cada ejercicio',
    };
  }

  if (has(q, 'mejorar', 'proximo entrenamiento', 'siguiente entrenamiento', 'proxima sesion')) {
    const xs = (d.next?.exercises ?? []).flatMap((e) => e.advice.filter((a) => a.code !== 'no_history').map((a) => ({ e, a })));
    const rank: Record<string, number> = { increase: 0, decrease: 1, hold: 2, start: 3 };
    const top = xs.sort((x, y) => rank[x.a.action] - rank[y.a.action]).slice(0, 3);
    if (!d.next || !top.length) return { intent: 'improve', text: 'Aún no tengo sesiones comparables de tu próxima rutina. Registra peso, repeticiones y RIR en cada serie.', points: [], source: 'Plan semanal' };
    return { intent: 'improve', text: `Prioridades para ${d.next.title}:`, points: top.map(({ e, a }) => `${e.name}. ${a.reason}`), source: 'Motor de progresión' };
  }

  if (has(q, 'progres', 'esta semana', 'mejorado', 'avanz', 'record') || ex) {
    const lifts = keyLifts(d).filter((k) => (ex ? k.exerciseId === ex.id : true)).map((k) => ({ k, c: compareLast(d, k.exerciseId, k.machineId) })).filter((x) => x.c && (ex || x.c.last.date >= addDays(d.today, -6)));
    const recs = d.records.filter((r) => (ex ? r.exerciseId === ex.id : r.date >= ws));
    if (!lifts.length) return { intent: 'progress', text: ex ? `Todavía no hay dos sesiones de ${ex.name.toLowerCase()} con el mismo equipo para comparar.` : 'Esta semana aún no hay dos sesiones comparables del mismo ejercicio.', points: recs.slice(0, 3).map((r) => `Récord en ${r.exerciseName}: ${kg(r.weight)} × ${r.reps}.`), source: 'Historial' };
    const better = lifts.filter((l) => (l.c!.e1rmDelta ?? 0) > 0.1 || (l.c!.repGain ?? 0) > 0);
    return {
      intent: 'progress', text: better.length ? `Sí. Mejoras en ${better.length} de ${plural(lifts.length, 'ejercicio comparable', 'ejercicios comparables')}.` : 'Te mantienes: ningún ejercicio comparable ha superado su sesión anterior.',
      points: [
        ...lifts.slice(0, 6).map(({ k, c }) => `${exName(d, k.exerciseId)}: ${kg(c!.prev.bestSet.weight)} × ${c!.prev.bestSet.reps} → ${kg(c!.last.bestSet.weight)} × ${c!.last.bestSet.reps}${c!.e1rmPct != null ? ` (${signed(c!.e1rmPct)} %)` : ''}.`),
        ...(recs.length ? [`${plural(recs.length, 'récord')}${ex ? ' en tu historial' : ' esta semana'}.`] : []),
      ],
      source: 'Última sesión frente a la anterior, mismo equipo',
    };
  }

  return { intent: 'unknown', text: 'No sé responder a eso con tus datos. Prueba con una de estas preguntas:', points: SUGGESTED_QUESTIONS.slice(0, 5), source: '' };
}
