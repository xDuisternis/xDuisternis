import Constants from 'expo-constants';
import { Image, Linking, View } from 'react-native';
import { Group, Row, Screen, Section, T } from '../../ui/kit';
import { C, S } from '../../ui/theme';

const SOURCES: [string, string, string?][] = [
  ['Tabla de alimentos', 'Food nutrition data from TempoLife (tempolife.app), CC-BY-4.0. Selección traducida y adaptada; valores de USDA SR Legacy (dominio público).', 'https://tempolife.app'],
  ['Open Food Facts', 'Productos que buscas en internet. Base de datos bajo licencia ODbL.', 'https://world.openfoodfacts.org'],
  ['Mapa muscular', 'Trazados de react-native-body-highlighter, de Hicham ELABBASSI (MIT).', 'https://github.com/HichamELBSI/react-native-body-highlighter'],
  ['Tipografía e iconos', 'Funnel Display y Geist (SIL OFL), y Lucide (ISC).'],
  ['Ilustraciones de ejercicios', 'Dibujos propios de TROYA.'],
];
export default function About() {
  return (
    <Screen title="Acerca de TROYA">
      <View style={{ alignItems: 'center', gap: S.sm, paddingVertical: S.lg }}>
        <Image source={require('../../../assets/icon.png')} accessibilityIgnoresInvertColors style={{ width: 104, height: 104, borderRadius: 28, marginBottom: S.sm }} />
        <T v="title" center>Forja tu mejor versión.</T><T v="label">Versión {Constants.expoConfig?.version}</T>
      </View>
      <Section title="Salud"><T c={C.muted}>TROYA registra y compara tus datos. No diagnostica ni sustituye a un médico, fisioterapeuta o dietista. Si tienes dolor persistente, mareos o una enfermedad, consulta a un profesional antes de seguir.</T></Section>
      <Section title="Fuentes y licencias"><Group>{SOURCES.map(([a, b, l], i) => <Row key={a} first={!i} title={a} sub={b} lines={5} chevron={!!l} onPress={l ? () => void Linking.openURL(l) : undefined} />)}</Group></Section>
      <Section title="Marcas"><T c={C.muted}>Hevy, Open Food Facts y USDA son marcas de sus propietarios. TROYA es un proyecto personal sin relación con ellos.</T></Section>
    </Screen>
  );
}
