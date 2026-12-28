import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import type { PlanDay } from '../domain/adherence';
import { DAY_SHORT, longDate, weekday } from '../domain/dates';
import { IconCheck } from '../ui/icons';
import { T } from '../ui/kit';
import { C, F, G } from '../ui/theme';

const TXT = { done: 'completado', planned: 'pendiente', skipped: 'omitido' };
/** La semana de un vistazo: encendido lo entrenado, con borde lo previsto y sin caja lo libre. */
export function WeekStrip({ dates, plan, trained, today }: { dates: string[]; plan: PlanDay[]; trained: string[]; today: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 5 }}>
      {dates.map((d) => {
        const p = plan.filter((x) => x.date === d).sort((a, b) => Number(b.kind === 'routine') - Number(a.kind === 'routine'))[0];
        const extra = trained.includes(d), train = p?.kind === 'routine' || extra, done = p?.status === 'done' || extra, now = d === today, hot = done && train;
        return (
          <Pressable key={d} onPress={() => router.push('/calendario')} accessibilityRole="button" accessibilityLabel={`${longDate(d)}: ${extra ? 'entrenado' : p ? `${p.title}, ${TXT[p.status]}` : 'libre'}`}
            style={({ pressed }) => ({ flex: 1, height: 62, borderRadius: 16, alignItems: 'center', justifyContent: 'center', gap: 3, opacity: pressed ? 0.7 : 1, borderWidth: 1.5, borderColor: now && !hot ? C.ember : 'transparent', backgroundColor: hot ? C.ember : done ? C.mintDim : train ? C.raised : 'transparent', backgroundImage: hot ? G.ember : undefined })}>
            <T v="small" c={hot ? C.onEmber : now ? C.emberText : C.faint} style={{ fontFamily: F.semi, fontSize: 11.5, lineHeight: 15 }}>{DAY_SHORT[weekday(d) - 1]}</T>
            {done ? <View style={{ height: 22, justifyContent: 'center' }}><IconCheck size={18} color={train ? C.onEmber : C.mint} strokeWidth={3.2} /></View> : <T v="strong" c={train || now ? C.text : C.faint} style={{ fontFamily: F.heading, lineHeight: 22 }}>{Number(d.slice(8))}</T>}
          </Pressable>
        );
      })}
    </View>
  );
}
