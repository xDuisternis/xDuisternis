import { View } from 'react-native';
import { decideAdvice, type StoredAdvice } from '../db/workouts';
import { SET_KIND_LABEL } from '../domain/types';
import { useData, useUnits } from '../hooks/data';
import { useUndo } from './Undo';
import { IconCheck, IconDown, IconUp } from '../ui/icons';
import { Button, T } from '../ui/kit';
import { C, S } from '../ui/theme';

/** Propuestas del motor de progresión: nada cambia en la rutina hasta que se aceptan. */
export function AdviceList({ items }: { items: StoredAdvice[] }) {
  const { db, bump } = useData(), u = useUnits(), { offer } = useUndo();
  return (
    <View style={{ gap: S.lg }}>
      {items.map((a) => {
        const up = (a.to ?? 0) > (a.from ?? 0), change = a.to != null && a.from != null && a.to !== a.from;
        return (
          <View key={a.id} style={{ gap: S.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
              <View style={{ flex: 1 }}><T v="strong">{a.exerciseName}</T>{a.kind !== 'normal' && <T v="small">Serie {SET_KIND_LABEL[a.kind].toLowerCase()}</T>}</View>
              {change ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><T v="label">{u.kg(a.from!)}</T>{up ? <IconUp size={18} color={C.patina} /> : <IconDown size={18} color={C.terracotta} />}<T v="heading">{u.kg(a.to!)}</T></View> : <T v="label">{a.to != null ? `Mantener ${u.kg(a.to)}` : 'Mantener'}</T>}
            </View>
            <T v="small">{a.reason}</T>
            {change && a.status === 'pending' && <View style={{ flexDirection: 'row', gap: S.sm }}>
              <Button small title="Aceptar" icon={IconCheck} style={{ flex: 1 }} onPress={async () => { await decideAdvice(db, a.id, true); bump(); offer(`${u.kg(a.to!)} en tu rutina`); }} />
              <Button small kind="secondary" title="Rechazar" style={{ flex: 1 }} onPress={async () => { await decideAdvice(db, a.id, false); bump(); offer('Propuesta rechazada'); }} />
            </View>}
            {change && a.status === 'accepted' && <T v="label" c={C.patina}>Aplicado a la rutina</T>}
            {a.status === 'rejected' && <T v="label">Rechazado: el plan no cambia</T>}
          </View>
        );
      })}
    </View>
  );
}
