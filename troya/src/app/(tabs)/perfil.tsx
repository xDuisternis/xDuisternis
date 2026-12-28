import { router } from 'expo-router';
import { View } from 'react-native';
import { latestWeight } from '../../db/body';
import { lastUndo } from '../../db/undo';
import { relativeDay, toISODate } from '../../domain/dates';
import { num } from '../../domain/format';
import { useUndo } from '../../features/Undo';
import { useData, useQuery, useUnits } from '../../hooks/data';
import { IconBell, IconCoach, IconFlame, IconHistory, IconImport, IconInfo, IconList, IconLock, IconPause, IconRuler, IconShare, IconSteps, IconTarget, IconUndo, IconUser } from '../../ui/icons';
import { Group, Row, Screen, Section, Segmented, T } from '../../ui/kit';
import { C, S } from '../../ui/theme';

export default function Profile() {
  const { settings: s, setSetting, today } = useData(), u = useUnits(), { undo } = useUndo(), { data } = useQuery(async (d) => ({ last: await lastUndo(d), w: await latestWeight(d), n: (await d.get<{ n: number }>("SELECT COUNT(*) AS n FROM workouts WHERE status = 'completed'"))!.n }));
  const p = s.profile, go = (x: string) => () => router.push(x);
  return (
    <Screen title="Perfil" back={false}>
      <View style={{ gap: S.md, marginTop: -S.sm }}>
        <T v="heading" c={C.gold}>Forja tu mejor versión.</T>
        <View style={{ flexDirection: 'row' }}>{[[String(p.age), 'años'], [num(u.toL(p.heightCm), u.l === 'in' ? 1 : 0), u.l], [data?.w ? num(u.toW(data.w), 1) : '—', u.w], [num(data?.n ?? 0, 0), 'sesiones']].map(([a, b]) => <View key={b} style={{ flex: 1 }}><T v="figure">{a}</T><T v="small">{b}</T></View>)}</View>
        {p.goal ? <T c={C.muted}>{p.goal}</T> : null}
      </View>
      <Section title="Mi plan"><Group>
        <Row first icon={IconUser} title="Datos y objetivos diarios" sub={`${num(s.targets.kcal, 0)} kcal · ${num(s.targets.protein, 0)} g de proteína`} onPress={go('/ajustes/datos')} />
        <Row icon={IconSteps} title="Pasos y gasto" sub={s.health.steps ? 'Health Connect activado' : 'Conecta los pasos de tu móvil o reloj'} onPress={go('/ajustes/actividad')} />
        <Row icon={IconTarget} title="Objetivos y referencia" onPress={go('/objetivos')} />
        <Row icon={IconFlame} title="Plan Heavy" sub={s.heavy.on ? `Activo · descarga cada ${s.heavy.deloadWeeks} semanas` : 'Alta intensidad y bajo volumen'} onPress={go('/heavy')} />
        <Row icon={IconList} title="Rutinas y semana tipo" onPress={go('/rutinas')} />
        <Row icon={IconPause} title="Descansos y temporizador" sub={`Básicos ${s.rest.compound} s · aislamiento ${s.rest.isolation} s`} onPress={go('/ajustes/descansos')} />
        <Row icon={IconBell} title="Recordatorios" sub={Object.values(s.reminders).some((r) => r.on) ? undefined : 'Desactivados'} onPress={go('/ajustes/recordatorios')} />
      </Group></Section>
      <Section title="Unidades"><View style={{ flexDirection: 'row', gap: S.md }}><View style={{ flex: 1 }}><Segmented value={s.units.weight} onChange={(weight) => setSetting('units', { ...s.units, weight })} options={[{ id: 'kg', label: 'kg' }, { id: 'lb', label: 'lb' }]} /></View><View style={{ flex: 1 }}><Segmented value={s.units.length} onChange={(length) => setSetting('units', { ...s.units, length })} options={[{ id: 'cm', label: 'cm' }, { id: 'in', label: 'pulgadas' }]} /></View></View></Section>
      <Section title="Datos y privacidad"><Group>
        <Row first icon={IconUndo} title="Deshacer último cambio" sub={data?.last ? `${data.last.label} · ${relativeDay(toISODate(new Date(data.last.createdAt)), today)}` : 'No hay cambios recientes'} onPress={data?.last ? undo : undefined} chevron={false} />
        <Row icon={IconImport} title="Importar" sub="Hevy o un CSV de TROYA" onPress={go('/ajustes/importar')} />
        <Row icon={IconHistory} title="Copia de seguridad" sub={s.lastBackupAt ? `Última: ${new Date(s.lastBackupAt).toLocaleDateString('es-ES')}` : 'Todavía no has hecho ninguna'} onPress={go('/ajustes/copias')} />
        <Row icon={IconShare} title="Exportar en JSON o CSV" onPress={go('/ajustes/copias')} />
        <Row icon={IconLock} title="Privacidad y permisos" onPress={go('/ajustes/privacidad')} />
      </Group></Section>
      <Group>
        <Row first icon={IconCoach} title="IA de El Entrenador" sub={s.ai.enabled ? 'Conectada a tu servidor' : 'Funciona sin IA'} onPress={go('/ajustes/ia')} />
        <Row icon={IconRuler} title="Biblioteca de ejercicios" onPress={go('/ejercicios')} />
        <Row icon={IconInfo} title="Acerca de TROYA" onPress={go('/ajustes/acerca')} />
      </Group>
    </Screen>
  );
}
