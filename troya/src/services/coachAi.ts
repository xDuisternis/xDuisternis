import { addDays } from '../domain/dates';
import { num } from '../domain/format';
import { answer, buildInsights, type CoachData } from '../domain/coach';
import { sessionPoints } from '../domain/stats';
import type { AppSettings } from '../db/settings';
import { getSecret } from './secrets';

/** Resumen compacto que se envía al servidor propio del usuario. Nunca incluye fotos, notas, molestias ni nombres. */
export function aiContext(d: CoachData): string {
  const since = addDays(d.today, -60), seen = new Set<string>(), lifts: string[] = [];
  for (const f of d.facts) {
    const k = `${f.exerciseId}|${f.machineId}`; if (seen.has(k) || f.date < since) continue; seen.add(k);
    lifts.push(`${f.exerciseName}: ${sessionPoints(d.facts, f.exerciseId, f.machineId).filter((p) => p.date >= since).slice(-6).map((p) => `${p.date} mejor serie ${num(p.bestSet.weight, 2)}kg×${p.bestSet.reps}, ${p.sets} series`).join('; ')}`);
  }
  const g = d.goals.find((x) => x.status === 'active');
  return [
    `Fecha: ${d.today}`, g ? `Objetivo activo: ${g.title} (${g.startValue} → ${g.targetValue})` : 'Sin objetivo activo',
    `Peso: ${d.weights.slice(-10).map((w) => `${w.date} ${w.value}kg`).join('; ') || 'sin datos'}`, `Cintura: ${d.waists.slice(-6).map((w) => `${w.date} ${w.value}cm`).join('; ') || 'sin datos'}`,
    `Semana: ${d.week.completed} de ${d.week.target} sesiones`, `Objetivo diario: ${d.target.kcal} kcal, ${d.target.protein} g proteína`,
    `Ingesta: ${d.nutrition.slice(-7).map((n) => `${n.date} ${Math.round(n.total.kcal)}kcal ${Math.round(n.total.protein)}g prot`).join('; ') || 'sin registros'}`,
    `Fuerza (60 días):\n${lifts.join('\n') || 'sin datos'}`,
    `Próxima sesión: ${d.next ? `${d.next.title}. ${d.next.exercises.map((e) => `${e.name}: ${e.advice.map((a) => a.reason).join(' ')}`).join(' | ')}` : 'ninguna'}`,
    `Avisos del motor local: ${buildInsights(d).map((i) => `${i.title} (${i.evidence})`).join('; ') || 'ninguno'}`,
  ].join('\n').slice(0, 11000);
}
export async function askAi(question: string, d: CoachData, ai: AppSettings['ai']): Promise<string> {
  const token = await getSecret('coach_token');
  if (!/^https:\/\//.test(ai.url)) throw new Error('La dirección del servidor debe empezar por https://');
  const ctrl = new AbortController(), t = setTimeout(() => ctrl.abort(), 60000);
  try {
    const r = await fetch(`${ai.url.replace(/\/+$/, '')}/coach`, { method: 'POST', signal: ctrl.signal, headers: { 'content-type': 'application/json', authorization: `Bearer ${token ?? ''}` }, body: JSON.stringify({ question: question.slice(0, 500), context: aiContext(d), local: answer(question, d).text }) });
    if (r.status === 401) throw new Error('El servidor ha rechazado el código de acceso.');
    if (!r.ok) throw new Error(`El servidor de IA ha fallado (error ${r.status}).`);
    const j = (await r.json()) as { text?: string };
    if (!j.text) throw new Error('El servidor no ha devuelto respuesta.');
    return j.text;
  } catch (e) { if (e instanceof Error && /^(El|La) /.test(e.message)) throw e; throw new Error('No hay conexión con tu servidor de IA.'); } finally { clearTimeout(t); }
}
