import { View } from 'react-native';
import { joinEs } from '../domain/format';
import { EQUIPMENT_LABEL, MUSCLE_LABEL, type Exercise } from '../domain/types';
import { BodyMap } from '../ui/BodyMap';
import { Card, T } from '../ui/kit';
import { PoseView } from '../ui/PoseView';
import { C, S } from '../ui/theme';
import { exerciseLevels } from './muscles';

export const musclesText = (e: Exercise) => (e.primary.length ? joinEs(e.primary.map((m) => MUSCLE_LABEL[m])) : 'Músculo sin asignar');
/** Recorrido animado, músculos implicados y claves de técnica. */
export function ExerciseGuide({ e }: { e: Exercise }) {
  return (
    <View style={{ gap: S.lg }}>
      {e.pose ? <Card style={{ alignItems: 'center', backgroundColor: C.bg }}><PoseView pose={e.pose} height={170} name={e.name} /></Card> : null}
      {e.cues.length > 0 && <View style={{ gap: S.md }}>{e.cues.map((c, i) => <View key={c} style={{ flexDirection: 'row', gap: S.md }}><T v="heading" c={C.bronze} style={{ width: 16 }}>{i + 1}</T><T style={{ flex: 1 }}>{c}</T></View>)}</View>}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm }}>
        <BodyMap levels={exerciseLevels(e)} side="front" height={170} /><BodyMap levels={exerciseLevels(e)} side="back" height={170} />
        <View style={{ flex: 1, gap: S.sm }}>
          <View><T v="small">Principal</T><T v="strong">{musclesText(e)}</T></View>
          {e.secondary.length > 0 && <View><T v="small">Ayudan</T><T v="label" c={C.text}>{joinEs(e.secondary.map((m) => MUSCLE_LABEL[m]))}</T></View>}
          <View><T v="small">Material</T><T v="label" c={C.text}>{EQUIPMENT_LABEL[e.equipment]}</T></View>
        </View>
      </View>
    </View>
  );
}
