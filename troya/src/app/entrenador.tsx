import { router } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Pressable, ScrollView, TextInput, View } from 'react-native';
import { loadCoachData } from '../db/coachData';
import { pendingAdvice } from '../db/workouts';
import { answer, buildInsights, SUGGESTED_QUESTIONS } from '../domain/coach';
import { AdviceList } from '../features/Advice';
import { InsightCard } from '../features/Insight';
import { useData, useQuery } from '../hooks/data';
import { askAi } from '../services/coachAi';
import { IconSend } from '../ui/icons';
import { box, Chip, Loading, Rise, Screen, Section, T, Wrap } from '../ui/kit';
import { C, F, G, R, S } from '../ui/theme';

interface Msg { q: string; text: string; points: string[]; source: string; ai?: { loading?: boolean; text?: string; error?: string } }
export default function Coach() {
  const { today, settings } = useData(), { data } = useQuery(async (d) => ({ d: await loadCoachData(d, today), adv: await pendingAdvice(d) }), [today]);
  const [msgs, setMsgs] = useState<Msg[]>([]), [t, setT] = useState(''), list = useRef<ComponentRef<typeof ScrollView>>(null);
  if (!data) return <Loading />;
  const { d, adv } = data, insights = buildInsights(d);
  const ask = async (q: string) => {
    if (!q.trim()) return;
    setT('');
    const a = answer(q, d), ai = settings.ai.enabled && settings.ai.url;
    const n = msgs.length;
    setMsgs((m) => [...m, { q, ...a, ai: ai ? { loading: true } : undefined }]);
    const put = (x: Msg['ai']) => setMsgs((m) => m.map((y, i) => (i === n ? { ...y, ai: x } : y)));
    if (ai) try { put({ text: await askAi(q, d, settings.ai) }); } catch (e) { put({ error: e instanceof Error ? e.message : 'La IA no está disponible.' }); }
  };
  return (
    <Screen title="El Entrenador" scroll={false} pad={false}>
      <ScrollView ref={list} style={{ flex: 1 }} onContentSizeChange={() => { if (msgs.length) list.current?.scrollToEnd({ animated: true }); }} contentContainerStyle={{ padding: S.lg, paddingTop: S.sm, gap: S.xl }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {adv.length > 0 && <Section title="Ajustes propuestos"><AdviceList items={adv} /></Section>}
        <Section title="Lo que veo en tus datos">
          {insights.length ? insights.map((i, k) => <Rise key={i.id} i={Math.min(k, 8)}><InsightCard tone={i.tone} title={i.title} body={i.body} evidence={i.evidence} /></Rise>) : <T c={C.muted}>Aún no hay registros suficientes para sacar conclusiones. Con dos sesiones del mismo ejercicio podré comparar.</T>}
        </Section>
        {msgs.map((m, i) => (
          <View key={i} style={{ gap: S.md }}>
            <View style={{ alignSelf: 'flex-end', maxWidth: '85%', backgroundColor: C.ember, backgroundImage: G.ember, borderRadius: R.lg, borderBottomRightRadius: 6, paddingHorizontal: S.lg, paddingVertical: S.md }}><T v="strong" c={C.onEmber}>{m.q}</T></View>
            <View style={[box, { gap: S.sm, padding: S.lg, borderBottomLeftRadius: 6, marginRight: S.lg }]}><T>{m.text}</T>{m.points.map((p, k) => <View key={k} style={{ flexDirection: 'row', gap: S.sm }}><View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: C.ember, marginTop: 9 }} /><T style={{ flex: 1 }}>{p}</T></View>)}{m.source ? <T v="small">Basado en: {m.source}</T> : null}</View>
            {m.ai && <View style={[box, { padding: S.lg, gap: 4, marginRight: S.lg }]}><T v="small" c={C.emberText}>Con IA</T>{m.ai.loading ? <ActivityIndicator color={C.ember} style={{ alignSelf: 'flex-start' }} /> : <T c={m.ai.error ? C.muted : C.text}>{m.ai.text ?? m.ai.error}</T>}</View>}
          </View>
        ))}
        <Section title={msgs.length ? undefined : 'Pregúntame'}><Wrap>{SUGGESTED_QUESTIONS.filter((q) => !msgs.some((m) => m.q === q)).map((q) => <Chip key={q} label={q} onPress={() => ask(q)} />)}</Wrap>
          {!settings.ai.enabled && !msgs.length && <Pressable onPress={() => router.push('/ajustes/ia')}><T v="small">Respondo con reglas y tus registros, sin conexión. Puedes conectar una IA propia en Ajustes.</T></Pressable>}</Section>
      </ScrollView>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: S.sm, padding: S.md, borderTopWidth: 1, borderColor: 'rgba(255,255,255,0.06)', backgroundColor: '#101017' }}>
        <TextInput value={t} onChangeText={setT} onSubmitEditing={() => ask(t)} placeholder="Escribe tu pregunta" accessibilityLabel="Escribe tu pregunta" placeholderTextColor={C.faint} selectionColor="rgba(255,106,61,0.4)" cursorColor={C.ember} maxLength={300} returnKeyType="send" style={{ flex: 1, minHeight: 50, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: C.edge, borderRadius: 25, paddingHorizontal: S.lg, color: C.text, fontFamily: F.medium, fontSize: 16 }} />
        <Pressable onPress={() => ask(t)} disabled={!t.trim()} accessibilityRole="button" accessibilityLabel="Enviar pregunta" style={{ width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', backgroundColor: t.trim() ? C.ember : C.raised, backgroundImage: t.trim() ? G.ember : undefined }}><IconSend size={22} color={t.trim() ? C.onEmber : C.faint} /></Pressable>
      </View>
    </Screen>
  );
}
