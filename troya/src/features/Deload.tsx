import { View } from 'react-native';
import { endDeload, startDeload } from '../db/deloads';
import { deloadState } from '../db/heavy';
import { addDays, shortDate } from '../domain/dates';
import { joinEs, plural } from '../domain/format';
import { deloadDaysLeft } from '../domain/heavy';
import { useData, useQuery } from '../hooks/data';
import { IconFeather } from '../ui/icons';
import { Button, Card, T } from '../ui/kit';
import { C, S } from '../ui/theme';
import { useUndo } from './Undo';

/** Descarga en curso, recomendada o próxima. Se propone y se decide aquí: la rutina nunca se modifica. */
export function DeloadCard({ always = false, dueOnly = false }: { always?: boolean; dueOnly?: boolean }) {
  const { db, today, bump, settings: { heavy }, setSetting } = useData(), { offer } = useUndo(), { data } = useQuery((d) => deloadState(d, today), [today]);
  if (!data) return null;
  const { active, signal } = data, due = signal.level === 'due';
  const start = async () => { await startDeload(db, today, joinEs(signal.reasons)); bump(); offer('Semana de descarga en marcha'); };
  if (active) return (
    <Card tone="steel" style={{ gap: S.md }}>
      <View style={{ flexDirection: 'row', gap: S.md, alignItems: 'center' }}><IconFeather size={22} color={C.steel} /><View style={{ flex: 1 }}><T v="heading" c={C.steel}>Semana de descarga</T><T v="small">Hasta el {shortDate(active.endDate, today)} · {plural(deloadDaysLeft(active.endDate, today), 'día')}</T></View></View>
      <T v="label" c={C.text}>Mitad de series, un 10 % menos de peso y tres o más repeticiones en reserva. Al terminar vuelven tus cargas de siempre.</T>
      <Button small kind="secondary" title="Terminar la descarga" onPress={async () => { await endDeload(db, today); bump(); offer('Descarga terminada'); }} />
    </Card>
  );
  if (!always && (signal.level === 'none' || (dueOnly && !due) || (heavy.snooze && heavy.snooze > today))) return null;
  return (
    <Card tone={due ? 'warn' : undefined} style={{ gap: S.md }}>
      <View style={{ flexDirection: 'row', gap: S.md, alignItems: 'center' }}><IconFeather size={22} color={due ? C.terracotta : C.steel} /><T v="heading" style={{ flex: 1 }}>{due ? 'Te toca una semana de descarga' : signal.level === 'soon' ? 'Se acerca una descarga' : 'No necesitas descargar'}</T></View>
      {signal.reasons.length > 0 ? <View style={{ gap: 4 }}>{signal.reasons.map((r) => <T key={r} v="label" c={C.text}>· {r.replace(/^./, (c) => c.toUpperCase())}</T>)}</View>
        : <T v="label">Llevas {plural(signal.weeks, 'semana seguida', 'semanas seguidas')} entrenando y no hay señales de fatiga. Avisaré a las {heavy.deloadWeeks}, o antes si baja tu rendimiento.</T>}
      <View style={{ flexDirection: 'row', gap: S.sm }}>
        <Button small kind={due ? 'primary' : 'secondary'} title="Empezar descarga" style={{ flex: 1 }} onPress={start} />
        {!always && <Button small kind="secondary" title="Ahora no" style={{ flex: 0.7 }} onPress={() => setSetting('heavy', { ...heavy, snooze: addDays(today, 5) })} />}
      </View>
    </Card>
  );
}
