import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { getTemplate, saveTemplate, type TemplateDay } from '../db/plan';
import { listRoutines } from '../db/routines';
import { DAY_NAMES } from '../domain/dates';
import { useData, useQuery } from '../hooks/data';
import { IconDinner, IconFlame, IconSteps, IconTrain } from '../ui/icons';
import { Button, Group, Row, Screen, Sheet, T, useDialog } from '../ui/kit';
import { C } from '../ui/theme';

const ICON = { routine: IconTrain, rest: IconDinner, cardio: IconFlame, light: IconSteps };
const KIND = { routine: 'Entrenamiento', rest: 'Descanso', cardio: 'Cardio', light: 'Actividad ligera' };
export default function WeekTemplate() {
  const { db, today, settings, setSetting, bump } = useData(), { toast } = useDialog(), { data } = useQuery(async (d) => ({ t: await getTemplate(d), r: await listRoutines(d) }));
  const [days, setDays] = useState<TemplateDay[] | null>(null), [ed, setEd] = useState<number | null>(null);
  useEffect(() => { if (data && !days) setDays(data.t); }, [data, days]);
  const pick = (p: Omit<TemplateDay, 'id'>) => { setDays((ds) => ds!.map((d) => (d.id === ed ? { id: d.id, ...p } : d))); setEd(null); };
  const n = days?.filter((d) => d.kind === 'routine').length ?? 0;
  return (
    <Screen title="Semana tipo" footer={<Button title="Guardar semana" onPress={async () => { await saveTemplate(db, days!, today); if (n) await setSetting('weekTarget', n); bump(); toast('Semana tipo actualizada'); router.back(); }} disabled={!days} />}>
      <T c={C.muted}>Se aplica a partir de mañana. Los días que hayas movido a mano no se tocan. Objetivo semanal: {n || settings.weekTarget} sesiones.</T>
      {days && <Group>{days.map((d, i) => <Row key={d.id} first={!i} icon={ICON[d.kind]} title={DAY_NAMES[d.id - 1].replace(/^./, (c) => c.toUpperCase())} sub={d.title} onPress={() => setEd(d.id)} />)}</Group>}
      <Sheet open={ed != null} onClose={() => setEd(null)} title={ed ? DAY_NAMES[ed - 1].replace(/^./, (c) => c.toUpperCase()) : ''}>
        <Group>{(data?.r ?? []).map((r, i) => <Row key={r.id} first={!i} chevron={false} title={r.name} onPress={() => pick({ kind: 'routine', routineId: r.id, title: r.name })} />)}{(['cardio', 'light', 'rest'] as const).map((k) => <Row key={k} chevron={false} title={KIND[k]} onPress={() => pick({ kind: k, routineId: null, title: KIND[k] })} />)}</Group>
      </Sheet>
    </Screen>
  );
}
