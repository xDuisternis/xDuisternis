import { View } from 'react-native';
import { longDate, MONTHS } from '../domain/dates';
import { T } from '../ui/kit';
import { C, F } from '../ui/theme';

/** Hoja de calendario pequeña: el día en grande y el mes debajo. */
export const DateBadge = ({ date, color = C.emberText }: { date: string; color?: string }) => (
  <View accessible accessibilityLabel={longDate(date)} style={{ width: 44, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.055)' }}>
    <T v="strong" maxFontSizeMultiplier={1.1} style={{ fontFamily: F.display, fontSize: 17, lineHeight: 21 }}>{Number(date.slice(8))}</T>
    <T v="small" c={color} maxFontSizeMultiplier={1.1} style={{ fontSize: 11, lineHeight: 14 }}>{MONTHS[Number(date.slice(5, 7)) - 1].slice(0, 3)}</T>
  </View>
);
