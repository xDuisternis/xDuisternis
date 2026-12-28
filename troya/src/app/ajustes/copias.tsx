import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { mealsCsv, metricsCsv, workoutsCsv } from '../../db/backup';
import { ensurePlan } from '../../db/plan';
import type { Db } from '../../db/types';
import { num, plural } from '../../domain/format';
import { useData, useQuery } from '../../hooks/data';
import { useUndo } from '../../features/Undo';
import { undoSteps } from '../../db/undo';
import { AUTO_KEEP, createBackup, exportJson, listAutoCopies, openAutoCopy, pickBackup, saveAutoCopy, shareText, type AutoCopy, type PickedBackup } from '../../services/files';
import { rest } from '../../services/restTimer';
import { IconUndo } from '../../ui/icons';
import { Button, Group, Note, Row, Screen, Section, T, Toggle, useDialog } from '../../ui/kit';
import { C } from '../../ui/theme';

const when = (d: Date) => `${d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}, ${d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`;
export default function Backups() {
  const { db, today, bump, setSetting, reloadSettings, settings } = useData(), { confirm, toast } = useDialog(), { undo } = useUndo(), [photos, setPhotos] = useState(true), [busy, setBusy] = useState<string | null>(null), [copies, setCopies] = useState<AutoCopy[]>([]);
  const { data: steps } = useQuery((d) => undoSteps(d, 5));
  const refresh = () => setCopies(listAutoCopies());
  useEffect(refresh, []);
  const run = async (id: string, f: () => Promise<void>) => { setBusy(id); try { await f(); } catch (e) { toast(e instanceof Error && /[áéíóú.]/.test(e.message) ? e.message : 'No se ha podido completar.'); } finally { setBusy(null); } };
  const csv = (id: string, f: (d: Db) => Promise<string>) => run(id, async () => shareText(`troya-${id}-${today}.csv`, await f(db), 'text/csv'));
  const restore = async (b: PickedBackup) => {
    const n = b.data.tables.workouts?.length ?? 0, d = new Date(b.data.exportedAt).toLocaleDateString('es-ES');
    if (!(await confirm({ title: `Restaurar la copia del ${d}`, body: `Contiene ${plural(n, 'sesión', 'sesiones')} y ${plural(b.photos, 'foto')}. Reemplazará todos los datos actuales.${Platform.OS === 'web' ? '' : ' Antes guardaré una copia de los de ahora, sin fotos.'}`, ok: 'Restaurar copia', danger: true }))) return;
    await saveAutoCopy(db, 'antes');
    rest.skip(); await b.apply(db); await ensurePlan(db, today); await reloadSettings(); bump(); toast(`Copia restaurada: ${num(n, 0)} sesiones`); router.replace('/');
  };
  return (
    <Screen title="Copias y exportación">
      <Section title="Copia de seguridad">
        <T v="small">Un archivo con todo: sesiones, rutinas, medidas, comidas, objetivos y ajustes. Guárdalo donde quieras desde el menú de compartir.</T>
        <Group><Row first title="Incluir fotos" sub="El archivo ocupará más" right={<Toggle label="Incluir fotos" value={photos} onChange={setPhotos} />} /></Group>
        <Button title="Crear copia" loading={busy === 'copia'} onPress={() => run('copia', async () => { await createBackup(db, photos); await setSetting('lastBackupAt', new Date().toISOString()); })} />
        <Note>La copia no va cifrada. No la compartas con nadie que no deba ver tus datos.</Note>
      </Section>
      <Section title="Restaurar">
        <T v="small">Sustituye los datos actuales por los de la copia. Si el archivo está dañado, no cambia nada.</T>
        <Button kind="secondary" title="Elegir copia" loading={busy === 'restaurar'} onPress={() => run('restaurar', async () => { const b = await pickBackup(); if (b) await restore(b); })} />
      </Section>
      <Section title="Copias automáticas">
        <Group><Row first title="Guardar una copia cada día" sub="También al terminar de entrenar" right={<Toggle label="Guardar una copia cada día" value={settings.autoBackup} onChange={(v) => setSetting('autoBackup', v)} />} />
          {copies.map((c) => <Row key={c.name} title={when(c.at)} sub={`${c.reason === 'antes' ? 'Antes de restaurar' : 'Automática'} · ${num(c.bytes / 1024, 0)} kB`} onPress={() => run(c.name, async () => restore(await openAutoCopy(c.name)))} />)}</Group>
        <T v="small">Se conservan las {AUTO_KEEP} últimas dentro de TROYA, sin fotos. Sirven para volver atrás tras un error, no si pierdes el teléfono o desinstalas la app: para eso, crea una copia y guárdala fuera.</T>
      </Section>
      <Section title="Deshacer">
        {steps?.length ? <><Group>{steps.map((s, i) => <Row key={s.id} first={!i} title={s.label} sub={when(new Date(s.createdAt))} />)}</Group><Button kind="secondary" icon={IconUndo} title="Deshacer el último" onPress={undo} /></> : <T c={C.muted}>No hay cambios recientes que deshacer.</T>}
      </Section>
      <Section title="Exportar los datos">
        <T v="small">CSV para abrir en Excel; JSON con todo, sin fotos. TROYA puede volver a importar los dos, menos el CSV de comidas.</T>
        <Group>
          <Row first title="Entrenamientos (CSV)" onPress={() => csv('entrenamientos', workoutsCsv)} /><Row title="Peso y medidas (CSV)" onPress={() => csv('medidas', metricsCsv)} /><Row title="Comidas (CSV)" onPress={() => csv('comidas', mealsCsv)} />
          <Row title="Todos los datos (JSON)" onPress={() => run('json', () => exportJson(db))} />
        </Group>
        <Button kind="secondary" title="Importar un CSV" onPress={() => router.push('/ajustes/importar')} />
      </Section>
    </Screen>
  );
}
