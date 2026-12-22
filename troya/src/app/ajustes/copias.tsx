import { router } from 'expo-router';
import { useState } from 'react';
import { mealsCsv, metricsCsv, workoutsCsv } from '../../db/backup';
import { ensurePlan } from '../../db/plan';
import type { Db } from '../../db/types';
import { num, plural } from '../../domain/format';
import { useData } from '../../hooks/data';
import { createBackup, pickBackup, shareText } from '../../services/files';
import { rest } from '../../services/restTimer';
import { Button, Group, Note, Row, Screen, Section, T, Toggle, useDialog } from '../../ui/kit';

export default function Backups() {
  const { db, today, bump, setSetting, reloadSettings } = useData(), { confirm, toast } = useDialog(), [photos, setPhotos] = useState(true), [busy, setBusy] = useState<string | null>(null);
  const run = async (id: string, f: () => Promise<void>) => { setBusy(id); try { await f(); } catch (e) { toast(e instanceof Error && /[áéíóú.]/.test(e.message) ? e.message : 'No se ha podido completar.'); } finally { setBusy(null); } };
  const csv = (id: string, f: (d: Db) => Promise<string>) => run(id, async () => shareText(`troya-${id}-${today}.csv`, await f(db), 'text/csv'));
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
        <Button kind="secondary" title="Elegir copia" loading={busy === 'restaurar'} onPress={() => run('restaurar', async () => {
          const b = await pickBackup(); if (!b) return;
          const n = b.data.tables.workouts?.length ?? 0, d = new Date(b.data.exportedAt).toLocaleDateString('es-ES');
          if (!(await confirm({ title: `Restaurar la copia del ${d}`, body: `Contiene ${plural(n, 'sesión', 'sesiones')} y ${plural(b.photos, 'foto')}. Reemplazará todos los datos actuales.`, ok: 'Restaurar copia', danger: true }))) return;
          rest.skip(); await b.apply(db); await ensurePlan(db, today); await reloadSettings(); bump(); toast(`Copia restaurada: ${num(n, 0)} sesiones`); router.replace('/');
        })} />
      </Section>
      <Section title="Exportar en CSV"><T v="small">Para abrir en Excel u hojas de cálculo.</T><Group>
        <Row first title="Entrenamientos" onPress={() => csv('entrenamientos', workoutsCsv)} /><Row title="Peso y medidas" onPress={() => csv('medidas', metricsCsv)} /><Row title="Comidas" onPress={() => csv('comidas', mealsCsv)} />
      </Group></Section>
    </Screen>
  );
}
