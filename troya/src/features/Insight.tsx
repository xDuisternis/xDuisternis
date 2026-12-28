import { View } from 'react-native';
import type { Tone } from '../domain/coach';
import { IconAlert, IconInfo, IconSpark } from '../ui/icons';
import { IconTile, T, Tile } from '../ui/kit';
import { C, S } from '../ui/theme';

const LOOK = { good: [IconSpark, C.mint, C.mintDim], warn: [IconAlert, C.rose, C.roseDim], info: [IconInfo, C.emberText, C.emberDim] } as const;
/** Una lectura de El Entrenador, con su icono según sea buena noticia, aviso o dato. */
export function InsightCard({ tone, title, body, evidence, onPress }: { tone: Tone; title?: string; body: string; evidence?: string; onPress?: () => void }) {
  const [I, color, bg] = LOOK[tone];
  return (
    <Tile onPress={onPress} style={{ flexDirection: 'row', gap: S.md, alignItems: title ? 'flex-start' : 'center' }}>
      <IconTile icon={I} color={color} bg={bg} />
      <View style={{ flex: 1, gap: 3 }}>{title ? <T v="strong">{title}</T> : null}<T v="label" c={title ? C.muted : C.text} style={{ lineHeight: 20.5 }}>{body}</T>{evidence ? <T v="small" c={C.faint}>{evidence}</T> : null}</View>
    </Tile>
  );
}
