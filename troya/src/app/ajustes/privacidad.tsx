import * as LocalAuth from 'expo-local-authentication';
import { router } from 'expo-router';
import { Linking } from 'react-native';
import { seedConfig } from '../../config';
import { wipeData } from '../../db/backup';
import { ensurePlan } from '../../db/plan';
import { seedDatabase } from '../../db/seed';
import { useData } from '../../hooks/data';
import { removeAllPhotos, removeAutoCopies } from '../../services/files';
import { setSecret } from '../../services/secrets';
import { rest } from '../../services/restTimer';
import { IconTrash } from '../../ui/icons';
import { Button, Group, Row, Screen, Section, T, Toggle, useDialog } from '../../ui/kit';
import { C } from '../../ui/theme';

const POLICY = [
  ['Dónde están tus datos', 'En una base de datos dentro del almacenamiento privado de TROYA. Otras aplicaciones no pueden leerla y Android no la incluye en sus copias automáticas en la nube.'],
  ['Tus fotos', 'Se guardan en la misma zona privada, sin ubicación ni datos de la cámara. No aparecen en la galería.'],
  ['Qué sale del teléfono', 'Nada por defecto. Solo si tú lo pides: el texto o código que buscas en Open Food Facts, la lectura de tu cuenta de Hevy con tu clave, y un resumen sin fotos ni notas si conectas tu propia IA.'],
  ['Claves', 'La clave de Hevy y el código de tu servidor de IA se cifran con el almacén de claves de Android. No se incluyen en las copias.'],
  ['Copias de seguridad', 'El archivo que exportas no va cifrado. Guárdalo en un lugar de confianza.'],
  ['Copias automáticas', 'TROYA guarda una copia diaria de tus datos, sin fotos, en la misma zona privada. No salen del teléfono y se borran con el resto de tus datos.'],
  ['Si desinstalas TROYA', 'Android borra todo lo guardado. Haz antes una copia de seguridad.'],
];
export default function Privacy() {
  const { db, bump, today, settings: s, setSetting, reloadSettings } = useData(), { confirm, toast } = useDialog();
  const wipe = async () => {
    if (!(await confirm({ title: 'Borrar todos mis datos', body: 'Se eliminarán entrenamientos, medidas, comidas, fotos y ajustes de este teléfono. Haz antes una copia si quieres conservarlos.', ok: 'Continuar', danger: true }))) return;
    if (!(await confirm({ title: '¿Seguro del todo?', body: 'Esta acción no se puede deshacer. TROYA volverá a su estado inicial.', ok: 'Borrar definitivamente', danger: true }))) return;
    try { rest.skip(); await wipeData(db); removeAllPhotos(); removeAutoCopies(); await setSecret('hevy_api_key', ''); await setSecret('coach_token', ''); await seedDatabase(db, seedConfig); await ensurePlan(db, today); await reloadSettings(); bump(); toast('Datos borrados'); router.replace('/'); } catch { toast('No se han podido borrar los datos.'); }
  };
  return (
    <Screen title="Privacidad y permisos">
      <Section title="Fotos"><Group>
        <Row first title="Pedir huella o PIN" sub="Cada vez que abras tus fotos" right={<Toggle label="Pedir huella o PIN" value={s.lockPhotos} onChange={async (v) => {
          const ready = await LocalAuth.getEnrolledLevelAsync();
          if (v && ready === LocalAuth.SecurityLevel.NONE) return toast('Configura antes un bloqueo de pantalla en Android.');
          const r = await LocalAuth.authenticateAsync({ promptMessage: v ? 'Confirma para proteger tus fotos' : 'Confirma para quitar la protección' });
          if (r.success) await setSetting('lockPhotos', v);
        }} />} />
        <Row title="Impedir capturas de pantalla" sub="En las pantallas con fotos" right={<Toggle label="Impedir capturas de pantalla" value={s.hidePhotosInScreenshots} onChange={(v) => setSetting('hidePhotosInScreenshots', v)} />} />
      </Group></Section>
      <Section title="Permisos"><T c={C.muted}>Cámara: solo al hacer una foto. Notificaciones: solo si activas avisos. Pasos: solo si los conectas desde Pasos y gasto, y solo para leerlos. Las fotos de la galería se eligen una a una; TROYA no accede al resto.</T><Button kind="secondary" title="Abrir permisos en Android" onPress={() => Linking.openSettings().catch(() => toast('Ábrelos desde los ajustes de Android.'))} /></Section>
      <Section title="Política de almacenamiento">{POLICY.map(([a, b]) => <T key={a}><T v="strong">{a}. </T><T c={C.muted}>{b}</T></T>)}</Section>
      <Section title="Tus datos son tuyos"><Button kind="secondary" title="Exportar mis datos" onPress={() => router.push('/ajustes/copias')} /><Button kind="danger" icon={IconTrash} title="Borrar todos mis datos" onPress={wipe} /></Section>
    </Screen>
  );
}
