import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import type { PlanDay } from '../domain/adherence';
import { DAY_SHORT, longDate, weekday } from '../domain/dates';
import { IconCheck } from '../ui/icons';
import { T } from '../ui/kit';
import { C } from '../ui/theme';

const TXT = { done: 'completado', planned: 'pendiente', skipped: 'omitido' };
export function WeekStrip({ dates, plan, trained, today }: { dates: string[]; plan: PlanDay[]; trained: string[]; today: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      {dates.map((d) => {
        const p = plan.filter((x) => x.date === d).sort((a, b) => Number(b.kind === 'routine') - Number(a.kind === 'routine'))[0];
        const extra = trained.includes(d), train = p?.kind === 'routine' || extra, done = p?.status === 'done' || extra, now = d === today;
        return (
          <Pressable key={d} onPress={() => router.push('/calendario')} accessibilityRole="button" accessibilityLabel={`${longDate(d)}: ${extra ? 'entrenado' : p ? `${p.title}, ${TXT[p.status]}` : 'libre'}`} style={{ flex: 1, alignItems: 'center', gap: 6, paddingVertical: 4 }}>
            <T v="small" c={now ? C.gold : C.muted}>{DAY_SHORT[weekday(d) - 1]}</T>
            <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? (train ? C.bronze : C.patinaDim) : train ? C.surface : 'transparent', borderWidth: train || now ? 1.5 : 0, borderColor: done ? C.bronze : now ? C.gold : C.line }}>
              {done ? <IconCheck size={16} color={train ? C.onBronze : C.patina} strokeWidth={3} /> : <T v="label" c={train ? C.text : C.faint}>{Number(d.slice(8))}</T>}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
