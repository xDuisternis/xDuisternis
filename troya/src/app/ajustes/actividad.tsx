import { useEffect, useState } from 'react';
import { AppState, View } from 'react-native';
import { clearSteps, energyOn, saveSteps, stepsBetween } from '../../db/activity';
import { addDays, DAY_SHORT, shortDate, weekday } from '../../domain/dates';
import { validSteps } from '../../domain/energy';
import { num, plural } from '../../domain/format';
import { useData, useQuery } from '../../hooks/data';
import { askStepsPermission, hasStepsPermission, healthStatus, openHealthSettings, type HealthStatus } from '../../services/healthConnect';
import { syncSteps } from '../../services/stepSync';
import { BarChart } from '../../ui/charts';
import { IconSteps } from '../../ui/icons';
import { Button, Card, Group, Note, NumField, Row, Screen, Section, T, Toggle, useDialog } from '../../ui/kit';
import { C, S } from '../../ui/theme';

export default function Activity() {
  const { db, today, settings: s, setSetting, bump } = useData(), { toast } = useDialog();
  const [status, setStatus] = useState<HealthStatus | null>(null), [granted, setGranted] = useState(false), [busy, setBusy] = useState(false), [manual, setManual] = useState<number | null | undefined>(undefined);
  const { data } = useQuery(async (d) => ({ week: await stepsBetween(d, addDays(today, -6), today), e: await energyOn(d, today, s) }), [today, s.energy.eatBack]);
  useEffect(() => {
    const check = () => { void healthStatus().then(setStatus); void hasStepsPermission().then(setGranted); };
    check(); const sub = AppState.addEventListener('change', (x) => { if (x === 'active') check(); });
    return () => sub.remove();
  }, []);
  const on = s.health.steps, now = data?.e.steps ?? null;
  const connect = async () => {
    setBusy(true);
    try {
      if (!(await askStepsPermission())) { toast('Falta el permiso. Actívalo en Health Connect: Permisos de aplicaciones, TROYA, Pasos.'); return openHealthSettings(); }
      setGranted(true); await setSetting('health', { steps: true });
      if (await syncSteps(db, today)) bump();
      toast('Pasos conectados');
    } catch { toast('No se han podido leer los pasos. Inténtalo de nuevo.'); } finally { setBusy(false); }
  };
  const bars = Array.from({ length: 7 }, (_, i) => { const d = addDays(today, i - 6); return { key: d, label: DAY_SHORT[weekday(d) - 1], detail: shortDate(d), value: data?.week.find((x) => x.date === d)?.steps ?? 0 }; });
  const full = (data?.week ?? []).filter((x) => x.date !== today && x.steps > 0);
  const value = manual === undefined ? now?.steps ?? null : manual;
  return (
    <Screen title="Pasos y gasto">
      <Section title="Pasos automáticos">
        {status === 'unavailable' ? <Note>Health Connect no está disponible en este dispositivo. Puedes apuntar los pasos a mano aquí debajo.</Note>
          : status === 'update' ? <><T c={C.muted}>Hace falta instalar o actualizar Health Connect, la app de salud de Google.</T><Button kind="secondary" title="Abrir en Google Play" onPress={openHealthSettings} /></>
          : on && granted ? <Group>
            <Row first icon={IconSteps} title="Health Connect" sub="Conectado. Se actualiza al abrir TROYA" right={<Toggle label="Leer pasos de Health Connect" value onChange={() => setSetting('health', { steps: false })} />} />
            <Row title="Gestionar en Health Connect" sub="Permisos y apps que aportan pasos" onPress={openHealthSettings} />
          </Group>
          : <>
            <T c={C.muted}>Se leen de Health Connect, el sustituto de Google Fit en Android. TROYA solo pide los pasos, no escribe nada y los guarda en este teléfono.</T>
            {on && !granted && <Note tone="warn">Android ha retirado el permiso. Vuelve a conectar para seguir leyendo tus pasos.</Note>}
            <Button icon={IconSteps} title="Conectar mis pasos" loading={busy} disabled={!status} onPress={connect} />
          </>}
        {status === 'ready' && <T v="small">Con Android 14 o posterior, el propio móvil puede contar los pasos desde que lo conectas. Si usas reloj, Google Fit o Samsung Health, activa en esa app la sincronización con Health Connect.</T>}
      </Section>
      {!(on && granted) && <Section title="Apuntar los de hoy">
        <View style={{ flexDirection: 'row', gap: S.sm, alignItems: 'flex-end' }}><NumField style={{ flex: 1 }} label="Pasos de hoy" decimals={0} value={value} onChange={setManual} />
          <Button title="Guardar" disabled={manual === undefined || (manual !== null && !validSteps(manual))} onPress={async () => { if (manual == null) await clearSteps(db, today); else await saveSteps(db, today, manual, 'manual'); setManual(undefined); bump(); toast('Pasos guardados'); }} /></View>
      </Section>}
      <Section title="Últimos 7 días">
        {bars.some((b) => b.value > 0) && <Card><BarChart label="Pasos por día" data={bars} unit="pasos" color={C.chartB} /></Card>}
        <T v="small">{full.length ? `Media de ${plural(full.length, 'día completo', 'días completos')}: ${num(full.reduce((a, x) => a + x.steps, 0) / full.length, 0)} pasos.` : now ? 'La media aparecerá cuando haya un día completo.' : on && granted ? 'Conectado, pero todavía no ha llegado ningún paso. Camina un poco y vuelve a abrir TROYA. Si los cuenta otra app, comprueba que figure en Health Connect como fuente de datos de actividad.' : 'Aún no hay pasos.'}</T>
      </Section>
      <Section title="Calorías del ejercicio"><Group>
        <Row first title="Sumar ejercicio a mi comida" sub={`Añade la mitad de lo gastado${s.energy.eatBack && data?.e.extra ? `. Hoy: ${num(data.e.extra, 0)} kcal` : ''}`} right={<Toggle label="Sumar ejercicio a mi comida" value={s.energy.eatBack} onChange={(eatBack) => setSetting('energy', { eatBack })} />} />
      </Group>
      <T v="small">Apagado es lo recomendable para perder grasa: tu objetivo ya cuenta con que entrenas, y comer ese extra frena la bajada. Actívalo si rindes peor, pasas hambre o adelgazas demasiado rápido.</T></Section>
      <Section title="Cómo se calcula">
        <T c={C.muted}>Cuerpo y vida diaria: metabolismo basal según tu peso, altura, edad y sexo, más un 20 %.</T>
        <T c={C.muted}>Entrenamiento: duración de la sesión, tu peso y el esfuerzo que marcas al terminar. Una hora de pesas gasta menos de lo que parece.</T>
        <T c={C.muted}>Pasos: distancia según tu altura y tu peso.</T>
        <T c={C.muted}>Son estimaciones y pueden fallar varios cientos de kcal, también las de un reloj. Lo más fiable es la báscula: con 4 pesajes en 10 días, TROYA te propone ajustar las calorías según lo que de verdad cambia tu peso.</T>
      </Section>
    </Screen>
  );
}
