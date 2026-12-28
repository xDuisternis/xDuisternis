import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { exerciseMap } from '../../db/exercises';
import { importMetrics, importTroyaWorkouts, importWorkouts, previewImport, previewTroyaWorkouts, type CsvPreview, type ImportPreview } from '../../db/importer';
import { isTroyaCsv, parseTroyaCsv, type TroyaCsv } from '../../domain/troyaCsv';
import { useUndo } from '../../features/Undo';
import { shortDate } from '../../domain/dates';
import { plural } from '../../domain/format';
import { parseHevyCsv, type ImportedWorkout } from '../../domain/hevyCsv';
import { ExercisePicker } from '../../features/ExercisePicker';
import { useData, useQuery } from '../../hooks/data';
import { pickTextFile } from '../../services/files';
import { fetchHevyWorkouts } from '../../services/hevyApi';
import { getSecret, setSecret } from '../../services/secrets';
import { IconCheck } from '../../ui/icons';
import { Button, Field, Group, Note, Row, Screen, Section, T, useDialog } from '../../ui/kit';
import { C, S } from '../../ui/theme';

type Src = 'hevy_csv' | 'hevy_api';
export default function ImportHevy() {
  const { db, bump } = useData(), { confirm, toast } = useDialog(), { data: exs } = useQuery(exerciseMap);
  const [ws, setWs] = useState<ImportedWorkout[] | null>(null), [src, setSrc] = useState<Src>('hevy_csv'), [pv, setPv] = useState<ImportPreview | null>(null), [map, setMap] = useState<Record<string, string>>({}), [pick, setPick] = useState<string | null>(null), [busy, setBusy] = useState<string | null>(null), [warn, setWarn] = useState<string[]>([]), [key, setKey] = useState(''), [saved, setSaved] = useState(false);
  const [own, setOwn] = useState<{ csv: TroyaCsv; pv: CsvPreview | null } | null>(null), { offer } = useUndo();
  useEffect(() => { void getSecret('hevy_api_key').then((k) => setSaved(!!k)); }, []);
  const show = async (list: ImportedWorkout[], s: Src, w: string[]) => { if (!list.length) return toast('No hay entrenamientos en ese origen.'); setSrc(s); setWarn(w); setMap({}); setPv(await previewImport(db, list)); setWs(list); };
  const fail = (e: unknown) => toast(e instanceof Error ? e.message : 'No se ha podido importar.');
  const file = async () => { setBusy('csv'); try { const f = await pickTextFile(); if (f && isTroyaCsv(f.text)) { const csv = parseTroyaCsv(f.text); setOwn({ csv, pv: csv.kind === 'workouts' ? await previewTroyaWorkouts(db, csv.workouts) : null }); } else if (f) { const r = parseHevyCsv(f.text); await show(r.workouts, 'hevy_csv', r.warnings); } } catch (e) { fail(e); } finally { setBusy(null); } };
  const api = async () => {
    const k = key.trim() || (await getSecret('hevy_api_key')); if (!k) return toast('Escribe tu clave de Hevy.');
    setBusy('Conectando…');
    try { const list = await fetchHevyWorkouts(k, (a, b) => setBusy(`Página ${a} de ${b}`)); if (key.trim()) { await setSecret('hevy_api_key', key.trim()); setKey(''); setSaved(true); } await show(list, 'hevy_api', []); } catch (e) { fail(e); } finally { setBusy(null); }
  };
  const go = async () => {
    setBusy('import');
    try { const r = await importWorkouts(db, ws!, src, map); bump(); await confirm({ title: `${plural(r.imported, 'sesión importada', 'sesiones importadas')}`, body: `${r.skipped ? `${plural(r.skipped, 'ya estaba', 'ya estaban')} en TROYA y no se ${r.skipped === 1 ? 'ha duplicado' : 'han duplicado'}. ` : ''}${r.created.length ? `Se han creado ${plural(r.created.length, 'ejercicio')} con su nombre de Hevy: asígnales músculo para que cuenten en el volumen.` : ''}`, ok: 'Ver historial', cancel: null }); router.replace('/historial'); } catch (e) { fail(e); } finally { setBusy(null); }
  };
  const goOwn = async () => {
    setBusy('import');
    try {
      const c = own!.csv, r = c.kind === 'workouts' ? await importTroyaWorkouts(db, c.workouts) : await importMetrics(db, c.metrics);
      bump(); router.replace(c.kind === 'workouts' ? '/historial' : '/medidas'); offer(c.kind === 'workouts' ? `${plural(r.imported, 'sesión importada', 'sesiones importadas')}` : `${plural(r.imported, 'registro importado', 'registros importados')}`);
    } catch (e) { fail(e); } finally { setBusy(null); }
  };
  if (own) { const { csv, pv: p } = own, n = csv.kind === 'workouts' ? p!.fresh : csv.metrics.length; return (
    <Screen title="Revisar importación" footer={<View style={{ gap: S.sm }}><Button title={n ? (csv.kind === 'workouts' ? `Importar ${plural(n, 'sesión', 'sesiones')}` : `Importar ${plural(n, 'registro')}`) : 'Nada nuevo que importar'} disabled={!n} loading={busy === 'import'} onPress={goOwn} /><Button kind="ghost" title="Cancelar" onPress={() => setOwn(null)} /></View>}>
      <View><T v="hero">{n}</T><T c={C.muted}>{csv.kind === 'workouts' ? `${plural(n, 'sesión nueva', 'sesiones nuevas')} de ${p!.total}, del ${shortDate(p!.from)} al ${shortDate(p!.to)}` : `${plural(n, 'registro')} de peso, medidas o pasos`}</T></View>
      <Note>{csv.kind === 'workouts' ? 'Es un CSV de TROYA. Las sesiones que ya tengas no se duplican.' : 'Es un CSV de TROYA. Solo se rellenan los días que falten: lo que ya hayas registrado no cambia.'}</Note>
      {csv.warnings.slice(0, 8).map((w) => <Note key={w} tone="warn">{w}</Note>)}
      {csv.warnings.length > 8 && <T v="small">Y {plural(csv.warnings.length - 8, 'aviso')} más.</T>}
      {!!p?.newExercises.length && <Section title="Ejercicios nuevos"><T v="small">No están en tu biblioteca y se crearán. Asígnales músculo para que cuenten en el volumen.</T><Group>{p.newExercises.map((x, i) => <Row key={x} first={!i} title={x} />)}</Group></Section>}
    </Screen>); }
  if (ws && pv) return (
    <Screen title="Revisar importación" footer={<View style={{ gap: S.sm }}><Button title={pv.fresh ? `Importar ${plural(pv.fresh, 'sesión', 'sesiones')}` : 'Nada nuevo que importar'} disabled={!pv.fresh} loading={busy === 'import'} onPress={go} /><Button kind="ghost" title="Cancelar" onPress={() => { setWs(null); setPv(null); }} /></View>}>
      <View><T v="hero">{pv.fresh}</T><T c={C.muted}>{plural(pv.fresh, 'sesión nueva', 'sesiones nuevas')} de {pv.total}, del {shortDate(pv.from)} al {shortDate(pv.to)}</T></View>
      {pv.duplicates > 0 && <Note tone="good">{plural(pv.duplicates, 'sesión ya estaba importada', 'sesiones ya estaban importadas')}. No se duplicarán.</Note>}
      {pv.replacesSeed > 0 && <Note>{plural(pv.replacesSeed, 'registro parcial', 'registros parciales')} con los que se configuró la app se sustituirán por la sesión completa.</Note>}
      {warn.map((w) => <Note key={w} tone="warn">{w}</Note>)}
      {pv.unmatched.length > 0 && <Section title="Sin equivalencia"><T v="small">Elige a qué ejercicio corresponden o déjalos: se crearán con su nombre original.</T><Group>{pv.unmatched.map((n, i) => <Row key={n} first={!i} title={n} sub={map[n] ? `→ ${exs?.get(map[n])?.name}` : 'Se creará como ejercicio nuevo'} onPress={() => setPick(n)} />)}</Group></Section>}
      <Section title="Reconocidos"><Group>{pv.matched.map((m, i) => <Row key={m.name} first={!i} title={m.name} sub={`→ ${exs?.get(m.exerciseId)?.name ?? ''}`} right={<IconCheck size={16} color={C.patina} />} />)}</Group></Section>
      <Note>Hevy no guarda qué máquina concreta usaste. Las sesiones importadas quedan como «sin especificar» y no se mezclan con tus equipos.</Note>
      <ExercisePicker open={!!pick} title="¿Qué ejercicio es?" onClose={() => setPick(null)} onPick={(e) => { setMap({ ...map, [pick!]: e.id }); setPick(null); }} />
    </Screen>
  );
  return (
    <Screen title="Importar">
      <Section title="Con el archivo CSV">
        <T c={C.muted}>Sirve para cualquier cuenta. En Hevy: Perfil, Ajustes, Exportar e importar datos, Exportar entrenamientos. Guarda el archivo y elígelo aquí. También acepta los CSV que exporta TROYA, aunque los hayas retocado en Excel.</T>
        <Button title="Elegir archivo CSV" loading={busy === 'csv'} onPress={file} />
        <T v="small">Antes de importar verás un resumen. Puedes repetirlo cuando quieras: las sesiones que ya estén no se duplican.</T>
      </Section>
      <Section title="Conexión directa (Hevy Pro)">
        <T c={C.muted}>Con la suscripción Pro puedes crear una clave en hevy.com, Ajustes, Developer. TROYA solo lee tus entrenamientos; nunca modifica tu cuenta.</T>
        <Field label={saved ? 'Clave guardada. Escribe otra para cambiarla' : 'Clave de la API'} value={key} onChangeText={setKey} secureTextEntry autoCapitalize="none" autoCorrect={false} />
        <Button kind="secondary" title={busy && busy !== 'csv' ? busy : 'Leer mis entrenamientos'} disabled={!!busy || (!key.trim() && !saved)} onPress={api} />
        {saved && <Button small kind="ghost" title="Olvidar la clave" onPress={async () => { await setSecret('hevy_api_key', ''); setSaved(false); toast('Clave eliminada'); }} />}
        <T v="small">La clave se cifra en este teléfono y solo se envía a Hevy.</T>
      </Section>
    </Screen>
  );
}
