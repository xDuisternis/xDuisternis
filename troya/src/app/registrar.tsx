import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { allMetrics, saveMetric } from '../db/body';
import { addDays, isISODate, relativeDay } from '../domain/dates';
import { BODY_METRICS, type BodyMetric } from '../domain/types';
import { useData, useQuery, useUnits } from '../hooks/data';
import { success } from '../ui/haptics';
import { IconCheck } from '../ui/icons';
import { Button, Chip, Field, NumField, Screen, T, useDialog, Wrap } from '../ui/kit';
import { S } from '../ui/theme';

/** Registro de peso y medidas. Se guarda solo lo que se rellena. */
export default function LogBody() {
  const { m } = useLocalSearchParams<{ m?: string }>(), { db, today, bump } = useData(), u = useUnits(), { toast, confirm } = useDialog(), { data } = useQuery(allMetrics);
  const [date, setDate] = useState(today), [v, setV] = useState<Partial<Record<BodyMetric, number | null>>>({}), [busy, setBusy] = useState(false);
  const list = m ? [...BODY_METRICS].sort((a, b) => Number(b.id === m) - Number(a.id === m)) : BODY_METRICS;
  const show = (x: (typeof BODY_METRICS)[number], n: number) => (x.unit === 'kg' ? u.kg(n, 1) : u.cm(n)), base = (x: (typeof BODY_METRICS)[number], n: number) => (x.unit === 'kg' ? u.fromW(n) : u.fromL(n));
  const filled = list.filter((x) => v[x.id] != null), okDate = isISODate(date) && date <= today;
  const err = (x: (typeof BODY_METRICS)[number]) => { const n = v[x.id]; if (n == null) return null; const b = base(x, n); return b < x.min || b > x.max ? 'Revisa el valor: parece un error.' : null; };
  const save = async () => {
    // Un cambio brusco suele ser un error al teclear: se pregunta antes de guardarlo.
    const jump = filled.find((x) => { const last = data?.find((r) => r.metric === x.id && r.date !== date); return last && Math.abs(base(x, v[x.id]!) - last.value) > Math.max(5, last.value * 0.08); });
    if (jump && !(await confirm({ title: `¿${jump.label}: ${show(jump, base(jump, v[jump.id]!))}?`, body: `El último registro era ${show(jump, data!.find((r) => r.metric === jump.id)!.value)}.`, ok: 'Sí, es correcto', cancel: 'Corregir' }))) return;
    setBusy(true);
    try { for (const x of filled) await saveMetric(db, date, x.id, base(x, v[x.id]!)); success(); bump(); toast('Medidas guardadas'); if (router.canGoBack()) router.back(); else router.replace('/evolucion'); } catch { toast('No se ha podido guardar.'); } finally { setBusy(false); }
  };
  return (
    <Screen title="Registrar medidas" mood="blue" footer={<Button title="Guardar" icon={IconCheck} loading={busy} disabled={!filled.length || !okDate || filled.some((x) => err(x))} onPress={save} />}>
      <View style={{ gap: S.md }}><Wrap><Chip label="Hoy" on={date === today} onPress={() => setDate(today)} /><Chip label="Ayer" on={date === addDays(today, -1)} onPress={() => setDate(addDays(today, -1))} /></Wrap>{date !== today && <Field label="Fecha (AAAA-MM-DD)" value={date} onChangeText={setDate} maxLength={10} error={okDate ? null : 'Escribe una fecha válida que no sea futura.'} />}</View>
      <View style={{ gap: S.lg }}>{list.map((x, i) => { const last = data?.find((r) => r.metric === x.id); return <View key={x.id} style={{ gap: 4 }}><NumField autoFocus={i === 0 && !!m} label={x.label} suffix={x.unit === 'kg' ? u.w : u.l} value={v[x.id] ?? null} onChange={(n) => setV((s) => ({ ...s, [x.id]: n }))} error={err(x)} /><T v="small">{x.hint}{last ? ` Último: ${show(x, last.value)} (${relativeDay(last.date, today)}).` : ''}</T></View>; })}</View>
    </Screen>
  );
}
