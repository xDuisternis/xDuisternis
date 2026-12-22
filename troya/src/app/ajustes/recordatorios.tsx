import { useState } from 'react';
import { View } from 'react-native';
import type { Reminder, ReminderId } from '../../db/settings';
import { DAY_SHORT } from '../../domain/dates';
import { joinEs } from '../../domain/format';
import { useData } from '../../hooks/data';
import { askPermission, REMINDERS } from '../../services/notifications';
import { Button, Chip, Group, Row, Screen, Sheet, Stepper, T, Toggle, useDialog, Wrap } from '../../ui/kit';

const hh = (r: Reminder) => `${String(r.hour).padStart(2, '0')}:${String(r.minute).padStart(2, '0')}`;
export default function Reminders() {
  const { settings: s, setSetting } = useData(), { toast } = useDialog(), [ed, setEd] = useState<ReminderId | null>(null);
  const put = (id: ReminderId, p: Partial<Reminder>) => setSetting('reminders', { ...s.reminders, [id]: { ...s.reminders[id], ...p } });
  const cur = ed ? s.reminders[ed] : null, when = (id: ReminderId, r: Reminder) => (id === 'entreno' ? `Los días con sesión, a las ${hh(r)}` : r.monthly ? `El día 1 de cada mes, a las ${hh(r)}` : r.days.length === 7 ? `Cada día, a las ${hh(r)}` : `${joinEs(r.days.map((d) => DAY_SHORT[d - 1]))}, a las ${hh(r)}`);
  return (
    <Screen title="Recordatorios">
      <T v="small">Todos empiezan apagados. Activa solo los que te ayuden: los avisos se programan en el teléfono, sin conexión.</T>
      <Group>{REMINDERS.map((x, i) => { const r = s.reminders[x.id]; return <Row key={x.id} first={!i} title={x.label} sub={r.on ? when(x.id, r) : x.hint} chevron={false} onPress={() => setEd(x.id)} right={<Toggle label={x.label} value={r.on} onChange={async (on) => { if (on && !(await askPermission())) return toast('Activa las notificaciones de TROYA en los ajustes de Android.'); await put(x.id, { on }); }} />} />; })}</Group>
      <Sheet open={!!ed} onClose={() => setEd(null)} title={REMINDERS.find((x) => x.id === ed)?.label ?? ''}>
        {ed && cur && <>
          <View><Stepper label="Hora" value={cur.hour} step={1} min={0} max={23} format={(n) => String(n).padStart(2, '0')} onChange={(hour) => put(ed, { hour })} /><Stepper label="Minutos" value={cur.minute} step={5} min={0} max={55} format={(n) => String(n).padStart(2, '0')} onChange={(minute) => put(ed, { minute })} /></View>
          {ed !== 'entreno' && !cur.monthly && <Wrap>{DAY_SHORT.map((d, k) => <Chip key={d} label={d} on={cur.days.includes(k + 1)} onPress={() => { const days = cur.days.includes(k + 1) ? cur.days.filter((x) => x !== k + 1) : [...cur.days, k + 1].sort(); if (days.length) void put(ed, { days }); }} />)}</Wrap>}
          <Button title="Listo" onPress={() => setEd(null)} /></>}
      </Sheet>
    </Screen>
  );
}
