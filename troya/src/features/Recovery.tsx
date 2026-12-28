import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { recovery } from '../domain/recovery';
import { joinEs, num, plural } from '../domain/format';
import { MUSCLE_LABEL, TRACKED_MUSCLES, type Muscle, type SetFact } from '../domain/types';
import { BodyMap } from '../ui/BodyMap';
import { IconDown, IconUp } from '../ui/icons';
import { Bar, Button, T, Tile } from '../ui/kit';
import { C, S } from '../ui/theme';

const LOOK = { ready: ['Listo', C.mint], almost: ['Casi', C.gold], tired: ['Cargado', C.ember] } as const;
/** Mapa de lo que sigue cargado de las últimas sesiones. Se presenta siempre como estimación. */
export function RecoveryCard({ facts, today, full = false }: { facts: SetFact[]; today: string; full?: boolean }) {
  const [open, setOpen] = useState(full), r = recovery(facts, today), levels: Partial<Record<Muscle, number>> = Object.fromEntries([...r].map(([m, v]) => [m, v.ready >= 0.85 ? 0 : Math.min(1, (1 - v.ready) * 1.15)]));
  const rows = TRACKED_MUSCLES.map((m) => ({ m, v: r.get(m) ?? { ready: 1, state: 'ready' as const, days: 99 } })).sort((a, b) => a.v.ready - b.v.ready), tired = rows.filter((x) => x.v.state === 'tired'), ready = rows.filter((x) => x.v.state === 'ready');
  const name = (x: { m: Muscle }) => MUSCLE_LABEL[x.m].toLowerCase(), head = !r.size ? 'Todo descansado' : tired.length ? `${joinEs(tired.slice(0, 2).map((x) => MUSCLE_LABEL[x.m]).map((s, i) => (i ? s.toLowerCase() : s)))}${tired.length > 2 ? ` y ${tired.length - 2} más` : ''} todavía ${tired.length > 1 ? 'cargados' : 'en ello'}` : 'Sin músculos cargados';
  return (
    <Tile onPress={full ? undefined : () => router.push('/volumen')} label={`Recuperación estimada. ${head}`} style={{ gap: S.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
        <View style={{ flexDirection: 'row', marginLeft: -6 }}><BodyMap levels={levels} side="front" height={132} /><View style={{ marginLeft: -12 }}><BodyMap levels={levels} side="back" height={132} /></View></View>
        <View style={{ flex: 1, gap: 6 }}>
          <T v="strong" style={{ fontSize: 16.5 }}>{head}</T>
          <T v="small">{ready.length === rows.length ? 'Puedes entrenar cualquier grupo.' : ready.length ? `Listos: ${joinEs(ready.slice(0, 4).map(name))}${ready.length > 4 ? '…' : '.'}` : 'Hoy conviene algo suave.'}</T>
        </View>
      </View>
      {open && <View style={{ gap: 10 }}>{rows.map(({ m, v }) => <View key={m} style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm }} accessible accessibilityLabel={`${MUSCLE_LABEL[m]}: ${LOOK[v.state][0].toLowerCase()}, ${num(v.ready * 100, 0)} %`}><T v="label" c={C.text} style={{ width: 116 }} numberOfLines={1}>{MUSCLE_LABEL[m]}</T><View style={{ flex: 1 }}><Bar ratio={v.ready} color={LOOK[v.state][1]} height={6} /></View><T v="small" c={LOOK[v.state][1]} style={{ width: 56, textAlign: 'right' }}>{LOOK[v.state][0]}</T></View>)}</View>}
      <T v="small">Estimación a partir de tus series, su cercanía al fallo y los días de descanso. No mide tu cuerpo{r.size ? `. Último trabajo: ${plural(Math.min(...[...r.values()].map((v) => v.days)), 'día')} atrás` : ''}.</T>
      {full && <Button small kind="secondary" icon={open ? IconUp : IconDown} title={open ? 'Ocultar detalle' : 'Ver músculo a músculo'} onPress={() => setOpen(!open)} />}
    </Tile>
  );
}
