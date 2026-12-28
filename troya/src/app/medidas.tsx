import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView } from 'react-native';
import { allMetrics, deleteMetric } from '../db/body';
import { longDate } from '../domain/dates';
import { BODY_METRICS, type BodyMetric } from '../domain/types';
import { useUndo } from '../features/Undo';
import { useData, useQuery, useUnits } from '../hooks/data';
import { IconPlus, IconRuler, IconTrash } from '../ui/icons';
import { Button, Chip, Empty, Group, IconBtn, Row, Screen } from '../ui/kit';
import { C, S } from '../ui/theme';

export default function Measures() {
  const { db, bump } = useData(), u = useUnits(), { offer } = useUndo(), { data = [] } = useQuery(allMetrics), [m, setM] = useState<BodyMetric | null>(null);
  const rows = data.filter((r) => !m || r.metric === m).slice(0, 300), def = (id: BodyMetric) => BODY_METRICS.find((x) => x.id === id)!;
  return (
    <Screen title="Registros" mood="blue" footer={<Button title="Registrar medidas" icon={IconPlus} onPress={() => router.push('/registrar')} />}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -S.lg }} contentContainerStyle={{ gap: S.sm, paddingHorizontal: S.lg }}><Chip label="Todas" on={!m} onPress={() => setM(null)} />{BODY_METRICS.map((x) => <Chip key={x.id} label={x.label} on={m === x.id} onPress={() => setM(x.id)} />)}</ScrollView>
      {rows.length ? <Group>{rows.map((r, i) => { const d = def(r.metric), v = d.unit === 'kg' ? u.kg(r.value, 1) : u.cm(r.value); return <Row key={r.id} first={!i} title={`${d.label}: ${v}`} sub={longDate(r.date)} right={<IconBtn icon={IconTrash} label={`Eliminar ${d.label} del ${longDate(r.date)}`} size={18} color={C.muted} onPress={async () => { await deleteMetric(db, r.id); bump(); offer(`Registro eliminado: ${v}`); }} />} />; })}</Group> : <Empty icon={IconRuler} text="No hay registros todavía." />}
    </Screen>
  );
}
