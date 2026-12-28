import { View } from 'react-native';
import { joinEs } from '../domain/format';
import { EQUIPMENT_LABEL, MUSCLE_LABEL, type Exercise } from '../domain/types';
import { BodyMap } from '../ui/BodyMap';
import { box, Card, T } from '../ui/kit';
import { PoseView } from '../ui/PoseView';
import { C, heat, S } from '../ui/theme';
import { exerciseLevels } from './muscles';

export const musclesText = (e: Exercise) => (e.primary.length ? joinEs(e.primary.map((m) => MUSCLE_LABEL[m])) : 'Músculo sin asignar');
/** Recorrido animado, músculos implicados y claves de técnica. */
export function ExerciseGuide({ e }: { e: Exercise }) {
  return (
    <View style={{ gap: S.lg }}>
      {e.pose ? <View style={[box, { borderRadius: 28, alignItems: 'center', paddingVertical: S.md, overflow: 'hidden', backgroundImage: 'radial-gradient(ellipse 70% 70% at 50% 45%, rgba(120,130,190,0.20) 0%, rgba(120,130,190,0) 100%), linear-gradient(180deg, #171722 0%, #0E0E15 100%)' }]}><PoseView pose={e.pose} height={212} name={e.name} muscles={e.primary} /></View> : null}
      {e.cues.length > 0 && <Card style={{ gap: S.md }}>{e.cues.map((c, i) => <View key={c} style={{ flexDirection: 'row', gap: S.md }}><View style={{ width: 26, height: 26, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: C.emberDim }}><T v="strong" c={C.emberText} maxFontSizeMultiplier={1.1}>{i + 1}</T></View><T style={{ flex: 1, paddingTop: 1 }}>{c}</T></View>)}</Card>}
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: S.xs, paddingLeft: 6 }}>
        <BodyMap levels={exerciseLevels(e)} side="front" height={174} /><View style={{ marginLeft: -22 }}><BodyMap levels={exerciseLevels(e)} side="back" height={174} /></View>
        <View style={{ flex: 1, gap: S.md }}>
          <Fact label="Principal" text={musclesText(e)} color={heat(1)} />
          {e.secondary.length > 0 && <Fact label="Ayudan" text={joinEs(e.secondary.map((m) => MUSCLE_LABEL[m]))} color={heat(0.4)} />}
          <Fact label="Material" text={EQUIPMENT_LABEL[e.equipment]} />
        </View>
      </Card>
    </View>
  );
}
const Fact = ({ label, text, color }: { label: string; text: string; color?: string }) => <View><View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>{color && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />}<T v="small">{label}</T></View><T v="label" c={C.text}>{text}</T></View>;
