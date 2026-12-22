import { useEffect, useState } from 'react';
import { loadCoachData } from '../../db/coachData';
import { useData } from '../../hooks/data';
import { aiContext } from '../../services/coachAi';
import { getSecret, setSecret } from '../../services/secrets';
import { Button, Field, Group, Row, Screen, Section, Sheet, T, Toggle, useDialog } from '../../ui/kit';
import { C } from '../../ui/theme';

export default function AiSettings() {
  const { db, today, settings: s, setSetting } = useData(), { confirm, toast } = useDialog(), [url, setUrl] = useState(s.ai.url), [tok, setTok] = useState(''), [has, setHas] = useState(false), [prev, setPrev] = useState<string | null>(null);
  useEffect(() => { void getSecret('coach_token').then((t) => setHas(!!t)); }, []);
  const ok = /^https:\/\/[^\s/]+/.test(url.trim());
  const save = async () => { if (tok.trim()) { await setSecret('coach_token', tok.trim()); setTok(''); setHas(true); } await setSetting('ai', { ...s.ai, url: url.trim() }); };
  return (
    <Screen title="IA de El Entrenador">
      <T c={C.muted}>El Entrenador ya funciona sin IA ni conexión: compara tus registros con reglas claras. Si quieres respuestas más elaboradas, puedes conectar un servidor tuyo. La carpeta «backend» del proyecto explica cómo ponerlo en marcha.</T>
      <Section title="Tu servidor">
        <Field label="Dirección" value={url} onChangeText={setUrl} autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder="https://…" error={url && !ok ? 'Debe empezar por https://' : null} />
        <Field label={has ? 'Código guardado. Escribe otro para cambiarlo' : 'Código de acceso'} value={tok} onChangeText={setTok} secureTextEntry autoCapitalize="none" autoCorrect={false} />
        <Button kind="secondary" title="Guardar" disabled={!ok || (!tok.trim() && !has)} onPress={async () => { await save(); toast('Servidor guardado'); }} />
        <Group><Row first title="Usar IA" sub="Se envía un resumen con cada pregunta" right={<Toggle label="Usar IA" value={s.ai.enabled} onChange={async (v) => {
          if (!v) return setSetting('ai', { ...s.ai, enabled: false });
          if (!ok || (!has && !tok.trim())) return toast('Guarda antes la dirección y el código.');
          if (!(await confirm({ title: 'Enviar datos a tu servidor', body: 'Con cada pregunta se enviará tu peso, cintura, marcas, calorías y próxima sesión a la dirección que has indicado, y de ahí al proveedor de IA. Nunca se envían fotos, notas ni molestias.', ok: 'Aceptar y activar' }))) return;
          await save(); await setSetting('ai', { enabled: true, url: url.trim() });
        }} />} /></Group>
        <Button small kind="ghost" title="Ver exactamente qué se enviaría" onPress={async () => setPrev(aiContext(await loadCoachData(db, today)))} />
      </Section>
      <Sheet open={prev != null} onClose={() => setPrev(null)} title="Resumen que se envía"><T v="small" selectable>{prev}</T></Sheet>
    </Screen>
  );
}
