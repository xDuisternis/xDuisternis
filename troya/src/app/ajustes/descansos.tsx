import { View } from 'react-native';
import { applyRestDefaults } from '../../db/routines';
import { useData } from '../../hooks/data';
import { askPermission } from '../../services/notifications';
import { Button, Group, Row, Screen, Section, Stepper, T, Toggle, useDialog } from '../../ui/kit';

export default function RestSettings() {
  const { db, bump, settings: s, setSetting } = useData(), { confirm, toast } = useDialog(), t = s.timer;
  const sw = (k: keyof typeof t, title: string, sub?: string, first = false) => <Row first={first} title={title} sub={sub} right={<Toggle label={title} value={t[k]} onChange={(v) => setSetting('timer', { ...t, [k]: v })} />} />;
  return (
    <Screen title="Descansos y temporizador">
      <Section title="Duración habitual">
        <View><Stepper label="Ejercicios básicos" value={s.rest.compound} step={15} min={30} max={600} format={(n) => `${n} s`} onChange={(compound) => setSetting('rest', { ...s.rest, compound })} /><Stepper label="Aislamiento" value={s.rest.isolation} step={15} min={15} max={600} format={(n) => `${n} s`} onChange={(isolation) => setSetting('rest', { ...s.rest, isolation })} /></View>
        <T v="small">Habitual: 120–180 s en básicos y 60–90 s en aislamiento. Cada ejercicio puede tener su propio descanso en la rutina.</T>
        <Button kind="secondary" title="Aplicar a todas mis rutinas" onPress={async () => { if (await confirm({ title: 'Aplicar a todas las rutinas', body: 'Sustituye el descanso de todos los ejercicios por estos dos valores.', ok: 'Aplicar' })) { await applyRestDefaults(db, s.rest.compound, s.rest.isolation); bump(); toast('Descansos actualizados'); } }} />
      </Section>
      <Section title="Temporizador"><Group>{sw('auto', 'Iniciar al completar cada serie', undefined, true)}{sw('vibrate', 'Vibrar al terminar')}{sw('sound', 'Sonido al terminar')}</Group>
        <Button kind="secondary" title="Permitir avisos con la pantalla apagada" onPress={async () => toast((await askPermission()) ? 'Avisos activados' : 'Activa las notificaciones de TROYA en los ajustes de Android.')} /></Section>
    </Screen>
  );
}
