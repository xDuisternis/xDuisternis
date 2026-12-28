import { createContext, useCallback, useContext, useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View, type PressableProps, type StyleProp, type TextProps, type TextStyle, type ViewStyle, type TextInputProps } from 'react-native';
import { router } from 'expo-router';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { num, parseNum } from '../domain/format';
import { IconBack, IconCheck, IconMinus, IconNext, IconPlus, IconX } from './icons';
import { tap } from './haptics';
import { useTabsExtra } from './tabsRoom';
import { C, F, G, glow, R, S, type Mood } from './theme';

export type Icon = ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

// ───────── Texto ─────────
// Android recorta los trazos si la altura de línea baja de 1,2 × el cuerpo.
const V = StyleSheet.create({
  hero: { fontFamily: F.display, fontSize: 36, lineHeight: 44, letterSpacing: -0.9, color: C.text },
  title: { fontFamily: F.display, fontSize: 28, lineHeight: 35, letterSpacing: -0.6, color: C.text },
  heading: { fontFamily: F.heading, fontSize: 19, lineHeight: 25, letterSpacing: -0.2, color: C.text },
  // Jerarquía de sala: la carga en curso manda, las series hechas se leen a un metro y el reloj desde el banco.
  load: { fontFamily: F.display, fontSize: 54, lineHeight: 66, letterSpacing: -1.8, color: C.text, fontVariant: ['tabular-nums'] },
  clock: { fontFamily: F.display, fontSize: 40, lineHeight: 49, letterSpacing: -1.2, color: C.text, fontVariant: ['tabular-nums'] },
  mark: { fontFamily: F.display, fontSize: 22, lineHeight: 28, letterSpacing: -0.5, color: C.text, fontVariant: ['tabular-nums'] },
  figure: { fontFamily: F.display, fontSize: 27, lineHeight: 34, letterSpacing: -0.7, color: C.text, fontVariant: ['tabular-nums'] },
  strong: { fontFamily: F.semi, fontSize: 15.5, lineHeight: 21, color: C.text },
  body: { fontFamily: F.body, fontSize: 15.5, lineHeight: 23, color: C.text },
  label: { fontFamily: F.medium, fontSize: 14, lineHeight: 19, color: C.muted },
  small: { fontFamily: F.body, fontSize: 13, lineHeight: 18, color: C.muted },
});
export function T({ v = 'body', c, center, style, ...p }: TextProps & { v?: keyof typeof V; c?: string; center?: boolean }) {
  return <Text maxFontSizeMultiplier={1.35} {...p} style={[V[v], c ? { color: c } : null, center ? { textAlign: 'center' } : null, style]} />;
}

// ───────── Movimiento ─────────
const APressable = Animated.createAnimatedComponent(Pressable);
/** Superficie que cede un poco al tocarla. */
export function Touch({ children, style, press = 0.97, onPressIn, onPressOut, ...p }: Omit<PressableProps, 'style' | 'children'> & { children: ReactNode; style?: StyleProp<ViewStyle>; press?: number }) {
  const s = useSharedValue(1), move = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return <APressable {...p} onPressIn={(e) => { s.value = withTiming(press, { duration: 90 }); onPressIn?.(e); }} onPressOut={(e) => { s.value = withSpring(1, { damping: 16, stiffness: 320 }); onPressOut?.(e); }} style={[style, move]}>{children}</APressable>;
}
/** Entrada suave de una pieza al aparecer. */
export function Rise({ children, i = 0, style }: { children: ReactNode; i?: number; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion(), v = useSharedValue(still ? 1 : 0);
  useEffect(() => { v.value = still ? 1 : withDelay(i * 55, withTiming(1, { duration: 380, easing: Easing.out(Easing.cubic) })); }, [i, still, v]);
  const a = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ translateY: (1 - v.value) * 14 }] }));
  return <Animated.View style={[style, a]}>{children}</Animated.View>;
}
/** Cifra que cuenta hasta su valor. Con menos movimiento activado aparece directamente. */
export function useCount(value: number, ms = 650): number {
  const still = useReducedMotion(), [n, setN] = useState(still ? value : 0), from = useRef(still ? value : 0);
  useEffect(() => {
    if (still || from.current === value) { from.current = value; setN(value); return; }
    const a = from.current, t0 = Date.now(); let id = 0;
    const step = () => { const t = Math.min(1, (Date.now() - t0) / ms), v = a + (value - a) * (1 - (1 - t) ** 3); from.current = t < 1 ? v : value; setN(from.current); if (t < 1) id = requestAnimationFrame(step); };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [value, ms, still]);
  return n;
}

// ───────── Estructura ─────────
/** Hueco que la barra flotante deja libre bajo el contenido de las pestañas. */
export const TABS_ROOM = 104;
export function Screen({ title, eyebrow, back = true, right, children, scroll = true, footer, pad = true, mood = 'ember' as Mood | null }: { title?: string; eyebrow?: string; back?: boolean; right?: ReactNode; children: ReactNode; scroll?: boolean; footer?: ReactNode; pad?: boolean; mood?: Mood | null }) {
  const i = useSafeAreaInsets(), [under, setUnder] = useState(false), extra = useTabsExtra();
  const inner = pad ? { paddingHorizontal: S.lg } : null;
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior="padding" enabled={Platform.OS !== 'web'}>
      {mood && <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 380, backgroundImage: glow(mood) }} />}
      <View style={{ paddingTop: i.top, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: under ? C.line : 'transparent' }}>
        {title != null && (
          <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: back ? 58 : 68, paddingLeft: back ? S.md : S.lg, paddingRight: S.md, gap: back ? S.md : S.sm }}>
            {back && <IconBtn icon={IconBack} label="Volver" bg={C.raised} size={21} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}
            <View style={{ flex: 1 }}>
              {eyebrow ? <T v="small" numberOfLines={1}>{eyebrow}</T> : null}
              <T v={back ? 'heading' : 'title'} numberOfLines={1} accessibilityRole="header">{title}</T>
            </View>
            {right}
          </View>
        )}
      </View>
      {scroll ? (
        <ScrollView style={{ flex: 1 }} scrollEventThrottle={32} onScroll={(e) => { const u = e.nativeEvent.contentOffset.y > 6; if (u !== under) setUnder(u); }} contentContainerStyle={[inner, { paddingBottom: S.xxl + (footer ? 0 : i.bottom) + (back ? 0 : TABS_ROOM + extra), paddingTop: S.sm, gap: S.xxl }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{children}</ScrollView>
      ) : <View style={[{ flex: 1 }, inner]}>{children}</View>}
      {footer && <View style={{ paddingHorizontal: S.lg, paddingTop: S.md, paddingBottom: Math.max(i.bottom, S.md), backgroundColor: C.bg }}><View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: -28, height: 28, backgroundImage: 'linear-gradient(180deg, rgba(9,9,14,0) 0%, #09090E 100%)' }} />{footer}</View>}
    </KeyboardAvoidingView>
  );
}
export const Section = ({ title, right, children, gap = S.md }: { title?: string; right?: ReactNode; children: ReactNode; gap?: number }) => (
  <View style={{ gap }}>
    {title != null && <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 32, gap: S.sm }}><T v="heading" accessibilityRole="header" style={{ flexShrink: 1 }}>{title}</T>{right}</View>}
    {children}
  </View>
);
export const box: ViewStyle = { backgroundColor: C.surface, backgroundImage: G.card, borderRadius: R.lg, borderWidth: 1, borderColor: C.edge };
const TONES = { gold: { borderColor: 'rgba(255,207,92,0.28)', backgroundImage: 'radial-gradient(ellipse 90% 120% at 0% 0%, rgba(255,190,70,0.20) 0%, rgba(255,190,70,0) 100%), linear-gradient(180deg, #1B1813 0%, #12121A 100%)' }, ice: { borderColor: 'rgba(130,211,255,0.24)', backgroundImage: 'radial-gradient(ellipse 90% 120% at 0% 0%, rgba(96,186,250,0.20) 0%, rgba(96,186,250,0) 100%), linear-gradient(180deg, #121B25 0%, #11121A 100%)' }, warn: { borderColor: 'rgba(255,141,161,0.26)', backgroundImage: 'radial-gradient(ellipse 90% 120% at 0% 0%, rgba(255,110,140,0.18) 0%, rgba(255,110,140,0) 100%), linear-gradient(180deg, #1F151C 0%, #12121A 100%)' }, ember: { borderColor: 'rgba(255,122,80,0.26)', backgroundImage: 'radial-gradient(ellipse 90% 120% at 0% 0%, rgba(255,92,56,0.20) 0%, rgba(255,92,56,0) 100%), linear-gradient(180deg, #1E1518 0%, #12121A 100%)' } } as const;
export type Tone = keyof typeof TONES;
export const Card = ({ children, style, tone }: { children: ReactNode; style?: StyleProp<ViewStyle>; tone?: Tone }) => <View style={[box, { padding: S.lg }, tone && TONES[tone], style]}>{children}</View>;
/** Pieza pulsable del mosaico de portada. */
export const Tile = ({ children, onPress, label, tone, style }: { children: ReactNode; onPress?: () => void; label?: string; tone?: Tone; style?: StyleProp<ViewStyle> }) => <Touch onPress={onPress} disabled={!onPress} accessibilityRole="button" accessibilityLabel={label} style={[box, { padding: S.lg }, tone && TONES[tone], style]}>{children}</Touch>;
/** Icono dentro de su propio azulejo. */
export const IconTile = ({ icon: I, color = C.emberText, bg = C.emberDim, size = 38 }: { icon: Icon; color?: string; bg?: string; size?: number }) => <View style={{ width: size, height: size, borderRadius: size * 0.32, alignItems: 'center', justifyContent: 'center', backgroundColor: bg }}><I size={size * 0.5} color={color} strokeWidth={2} /></View>;
/** Dato corto con icono, sin acción. */
export const Tag = ({ icon: I, label, color = C.muted, bg = 'rgba(255,255,255,0.07)' }: { icon?: Icon; label: string; color?: string; bg?: string }) => <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', minHeight: 26, paddingHorizontal: 9, borderRadius: 13, backgroundColor: bg }}>{I && <I size={13} color={color} strokeWidth={2.3} />}<Text maxFontSizeMultiplier={1.2} style={{ fontFamily: F.medium, fontSize: 12.5, lineHeight: 16, color }}>{label}</Text></View>;
/** Lista agrupada: filas separadas por una línea fina, sin una tarjeta por elemento. */
export const Group = ({ children }: { children: ReactNode }) => <View style={[box, { overflow: 'hidden' }]}>{children}</View>;
export function Row({ title, sub, icon: I, left, right, onPress, onLongPress, first, danger, chevron = !!onPress, lines = 2 }: { title: string; sub?: string; icon?: Icon; left?: ReactNode; right?: ReactNode; onPress?: () => void; onLongPress?: () => void; first?: boolean; danger?: boolean; chevron?: boolean; lines?: number }) {
  const line = (pressed: boolean): ViewStyle => ({ flexDirection: 'row', alignItems: 'center', gap: S.md, paddingLeft: I || left ? S.md : S.lg, paddingRight: S.md, paddingVertical: S.md, minHeight: 60, borderTopWidth: first ? 0 : StyleSheet.hairlineWidth, borderColor: C.line, backgroundColor: pressed ? 'rgba(255,255,255,0.05)' : 'transparent' });
  const inner = (
    <>
      {I && <IconTile icon={I} size={36} color={danger ? C.rose : C.emberText} bg={danger ? C.roseDim : 'rgba(255,255,255,0.055)'} />}
      {left}
      <View style={{ flex: 1, gap: 1 }}><T v="strong" c={danger ? C.rose : undefined} numberOfLines={2}>{title}</T>{sub ? <T v="small" numberOfLines={lines}>{sub}</T> : null}</View>
      {right}{chevron && <IconNext size={17} color={C.faint} />}
    </>
  );
  // Sin acción es una fila normal: un botón «desactivado» haría que los lectores de pantalla dieran por desactivado el interruptor que lleva dentro.
  if (!onPress && !onLongPress) return <View style={line(false)}>{inner}</View>;
  return <Pressable onPress={onPress} onLongPress={onLongPress} accessibilityRole={onPress ? 'button' : undefined} style={({ pressed }) => line(pressed)}>{inner}</Pressable>;
}

// ───────── Botones ─────────
const KIND = {
  primary: { fg: C.onEmber, box: { backgroundColor: C.ember, backgroundImage: G.ember, boxShadow: '0 8px 22px rgba(255,82,52,0.30)' } }, done: { fg: C.onMint, box: { backgroundColor: C.mint, backgroundImage: G.mint, boxShadow: '0 8px 22px rgba(70,215,155,0.22)' } },
  secondary: { fg: C.text, box: { backgroundColor: C.raised, borderWidth: 1, borderColor: C.edge } }, danger: { fg: C.rose, box: { backgroundColor: C.roseDim } }, ghost: { fg: C.emberText, box: { backgroundColor: 'transparent' } },
} satisfies Record<string, { fg: string; box: ViewStyle }>;
export function Button({ title, onPress, kind = 'primary', icon: I, disabled, loading, small, style }: { title: string; onPress: () => void; kind?: keyof typeof KIND; icon?: Icon; disabled?: boolean; loading?: boolean; small?: boolean; style?: StyleProp<ViewStyle> }) {
  const { fg, box: b } = KIND[kind], narrow = useWindowDimensions().width < 350;
  return (
    <Touch onPress={() => { tap(); onPress(); }} disabled={disabled || loading} accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} hitSlop={small ? 6 : 0}
      style={[{ minHeight: small ? 40 : 56, borderRadius: small ? 13 : 19, paddingHorizontal: small ? (kind === 'ghost' || narrow ? S.sm : S.md) : narrow ? S.sm : S.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: small ? 6 : S.sm, opacity: disabled ? 0.4 : 1 }, b, disabled ? { boxShadow: undefined } : null, style]}>
      {loading ? <ActivityIndicator color={fg} /> : <>{I && <I size={small ? 16 : 19} color={fg} strokeWidth={2.4} />}<Text maxFontSizeMultiplier={1.25} numberOfLines={1} style={{ fontFamily: small ? F.semi : F.display, fontSize: small ? (narrow ? 13 : 14) : narrow ? 15.5 : 17, lineHeight: small ? 19 : 23, letterSpacing: small ? 0 : -0.2, color: fg, flexShrink: 1 }}>{title}</Text></>}
    </Touch>
  );
}
export const IconBtn = ({ icon: I, label, onPress, color = C.text, size = 21, bg }: { icon: Icon; label: string; onPress: () => void; color?: string; size?: number; bg?: string }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={2} style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? C.line : bg ?? 'transparent' })}><I size={size} color={color} strokeWidth={2} /></Pressable>
);
export const Chip = ({ label, on, onPress, icon: I }: { label: string; on?: boolean; onPress?: () => void; icon?: Icon }) => (
  <Touch press={0.95} onPress={onPress && (() => { tap(); onPress(); })} disabled={!onPress} accessibilityRole="button" accessibilityState={{ selected: !!on }} hitSlop={4}
    style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 38, maxWidth: '100%', paddingVertical: 4, paddingHorizontal: 14, borderRadius: 19, backgroundColor: on ? C.emberDim : 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: on ? C.ember : 'transparent' }}>
    {I && <I size={15} color={on ? C.emberText : C.muted} strokeWidth={2.1} />}<T v="label" c={on ? C.emberText : C.text} style={{ flexShrink: 1 }}>{label}</T>
  </Touch>
);
/** Selector con un fondo que se desliza hasta la opción elegida. */
export function Segmented<X extends string>({ options, value, onChange }: { options: { id: X; label: string }[]; value: X; onChange: (v: X) => void }) {
  // Con muchas opciones cada una ocupa lo que pide su texto: así «Desayuno» cabe entero en pantallas estrechas.
  const many = options.length > 3 || options.reduce((n, o) => n + o.label.length, 0) > 26, [cells, setCells] = useState<Record<string, { x: number; w: number }>>({}), at = cells[value], ready = useRef(false), x = useSharedValue(0), cw = useSharedValue(0), still = useReducedMotion();
  useEffect(() => {
    if (!at) return;
    const spring = { damping: 22, stiffness: 260, mass: 0.7 }, jump = still || !ready.current;
    x.value = jump ? at.x : withSpring(at.x, spring); cw.value = jump ? at.w : withSpring(at.w, spring); ready.current = true;
  }, [at?.x, at?.w, still, x, cw]);
  const thumb = useAnimatedStyle(() => ({ width: cw.value, transform: [{ translateX: x.value }] }));
  return (
    <View style={{ backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: R.md, padding: 3 }}>
      <View accessibilityRole="tablist" style={{ flexDirection: 'row' }}>
        {at && <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, borderRadius: R.md - 3, backgroundColor: '#2E2E3E', boxShadow: '0 2px 8px rgba(0,0,0,0.35)' }, thumb]} />}
        {options.map((o) => { const on = o.id === value; return (
          <Pressable key={o.id} onPress={() => { if (!on) tap(); onChange(o.id); }} accessibilityRole="tab" accessibilityState={{ selected: on }} onLayout={(e) => { const l = e.nativeEvent.layout; setCells((c) => (c[o.id]?.x === l.x && c[o.id]?.w === l.width ? c : { ...c, [o.id]: { x: l.x, w: l.width } })); }} style={{ ...(many ? { flexGrow: 1, flexShrink: 1, flexBasis: 'auto' as const } : { flex: 1 }), minHeight: 38, alignItems: 'center', justifyContent: 'center', paddingHorizontal: many ? 5 : 2 }}>
            <T v="label" c={on ? C.text : C.muted} numberOfLines={1} style={{ fontSize: many ? 13 : 14 }}>{o.label}</T>
          </Pressable>); })}
      </View>
    </View>
  );
}
export const Wrap = ({ children, gap = S.sm }: { children: ReactNode; gap?: number }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>{children}</View>;
const FILL: Record<string, string> = { [C.ember]: G.ember, [C.mint]: G.mint, [C.ice]: G.ice, [C.gold]: G.gold };
export function Bar({ ratio, color = C.ember, height = 7 }: { ratio: number; color?: string; height?: number }) {
  const r = Math.min(1, Math.max(0, ratio || 0)), still = useReducedMotion(), v = useSharedValue(still ? r : 0);
  useEffect(() => { v.value = still ? r : withTiming(r, { duration: 700, easing: Easing.out(Easing.cubic) }); }, [r, still, v]);
  const a = useAnimatedStyle(() => ({ width: `${v.value * 100}%` }));
  return (
    <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(r * 100) }} style={{ height, borderRadius: height, backgroundColor: 'rgba(255,255,255,0.09)', overflow: 'hidden' }}><Animated.View style={[{ height, borderRadius: height, backgroundColor: color, backgroundImage: FILL[color] }, a]} /></View>
  );
}
export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  const x = useSharedValue(value ? 1 : 0), a = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * 20 }] }));
  useEffect(() => { x.value = withSpring(value ? 1 : 0, { damping: 20, stiffness: 300 }); }, [value, x]);
  return <Pressable onPress={() => { tap(); onChange(!value); }} accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: value }} hitSlop={10} style={{ width: 52, height: 32, borderRadius: 16, padding: 4, backgroundColor: value ? C.ember : C.line, backgroundImage: value ? G.ember : undefined }}><Animated.View style={[{ width: 24, height: 24, borderRadius: 12, backgroundColor: value ? '#FFFFFF' : C.muted }, a]} /></Pressable>;
}
export const Empty = ({ text, action, onPress, icon }: { text: string; action?: string; onPress?: () => void; icon?: Icon }) => (
  <View style={{ paddingVertical: icon ? S.xxl : S.md, paddingHorizontal: icon ? S.lg : 0, gap: S.md, alignItems: icon ? 'center' : 'flex-start' }}>{icon && <IconTile icon={icon} size={60} />}<T c={C.muted} center={!!icon}>{text}</T>{action && onPress && <Button small kind="secondary" title={action} onPress={onPress} />}</View>
);
const NOTE = { info: ['rgba(255,255,255,0.045)', C.faint], warn: [C.roseDim, C.rose], good: [C.mintDim, C.mint], ice: [C.iceDim, C.ice] } as const;
export const Note = ({ children, tone = 'info' }: { children: ReactNode; tone?: keyof typeof NOTE }) => (
  <View style={{ flexDirection: 'row', borderRadius: R.md, overflow: 'hidden', backgroundColor: NOTE[tone][0] }}><View style={{ width: 3, backgroundColor: NOTE[tone][1] }} /><T v="small" c={tone === 'info' ? C.muted : C.text} style={{ flex: 1, padding: S.md }}>{children}</T></View>
);

// ───────── Entradas ─────────
export function Field({ label, error, style, suffix, onFocus, onBlur, ...p }: TextInputProps & { label: string; error?: string | null; suffix?: string }) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={[{ gap: 6 }, style]}>
      <T v="label">{label}</T>
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.055)', borderRadius: R.md, borderWidth: 1, borderColor: error ? C.rose : focus ? C.ember : C.edge, paddingHorizontal: 14 }}>
        <TextInput accessibilityLabel={label} placeholderTextColor={C.faint} selectionColor="rgba(255,106,61,0.4)" cursorColor={C.ember} maxFontSizeMultiplier={1.3} {...p} onFocus={(e) => { setFocus(true); onFocus?.(e); }} onBlur={(e) => { setFocus(false); onBlur?.(e); }} style={{ flex: 1, minWidth: 0, minHeight: 50, color: C.text, fontFamily: F.medium, fontSize: 17, textAlignVertical: p.multiline ? 'top' : 'center', paddingVertical: p.multiline ? S.md : 0 }} />
        {suffix ? <T v="label">{suffix}</T> : null}
      </View>
      {error ? <T v="small" c={C.rose}>{error}</T> : null}
    </View>
  );
}
/** Campo numérico que acepta coma decimal y solo avisa del valor cuando es válido. */
export function NumField({ value, onChange, decimals = 2, ...p }: Omit<TextInputProps, 'value' | 'onChange'> & { label: string; value: number | null; onChange: (n: number | null) => void; decimals?: number; suffix?: string; error?: string | null }) {
  const [t, setT] = useState(value == null ? '' : num(value, decimals).replace(/\./g, ''));
  const last = useRef(value);
  useEffect(() => { if (value !== last.current) { last.current = value; setT(value == null ? '' : num(value, decimals).replace(/\./g, '')); } }, [value, decimals]);
  return <Field {...p} keyboardType="decimal-pad" value={t} onChangeText={(s) => { const clean = s.replace(/[^\d.,]/g, ''); setT(clean); const n = parseNum(clean); last.current = n; onChange(n); }} />;
}
export function Stepper({ label, value, onChange, step, min = 0, max = 999, format = (n: number) => num(n, 2) }: { label: string; value: number; onChange: (n: number) => void; step: number; min?: number; max?: number; format?: (n: number) => string }) {
  // Toques seguidos: cada uno parte del número en pantalla, aunque el anterior aún se esté guardando.
  const [v, setV] = useState(value), cur = useRef(value), at = useRef(0);
  useEffect(() => {
    const sync = () => { cur.current = value; setV(value); }, wait = 700 - (Date.now() - at.current);
    if (wait <= 0) { sync(); return; }
    const t = setTimeout(sync, wait); return () => clearTimeout(t);
  }, [value]);
  const set = (d: number) => { tap(); at.current = Date.now(); cur.current = Math.min(max, Math.max(min, Math.round((cur.current + d) * 100) / 100)); setV(cur.current); onChange(cur.current); };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48 }}>
      <T style={{ flex: 1 }}>{label}</T>
      <IconBtn icon={IconMinus} label={`Reducir ${label}`} onPress={() => set(-step)} bg={C.raised} size={18} />
      <T v="strong" center style={{ minWidth: 74, fontVariant: ['tabular-nums'] }}>{format(v)}</T>
      <IconBtn icon={IconPlus} label={`Aumentar ${label}`} onPress={() => set(step)} bg={C.raised} size={18} />
    </View>
  );
}

// ───────── Hojas y diálogos ─────────
/** Panel que sube desde abajo y se cierra arrastrándolo, tocando fuera o con el botón. */
export function Sheet({ open, onClose, title, children, scroll = true }: { open: boolean; onClose: () => void; title: string; children: ReactNode; scroll?: boolean }) {
  const i = useSafeAreaInsets(), { height } = useWindowDimensions(), still = useReducedMotion(), [shown, setShown] = useState(open), y = useSharedValue(open ? 1 : 0), drag = useSharedValue(0);
  // Mientras se cierra se sigue viendo lo último que tenía dentro.
  const kept = useRef({ title, children }); if (open) kept.current = { title, children };
  if (open && !shown) setShown(true);
  useEffect(() => {
    if (open) { drag.value = 0; y.value = 0; y.value = still ? 1 : withSpring(1, { damping: 26, stiffness: 260, mass: 0.9, overshootClamping: true }); return; }
    y.value = withTiming(0, { duration: still ? 0 : 190, easing: Easing.in(Easing.quad) }); const t = setTimeout(() => setShown(false), still ? 0 : 200); return () => clearTimeout(t);
  }, [open, still, y, drag]);
  const panel = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - y.value) * height * 0.9 + drag.value }] })), shade = useAnimatedStyle(() => ({ opacity: y.value * (1 - Math.min(0.8, drag.value / height)) }));
  if (!shown) return null;
  const pan = Gesture.Pan().onUpdate((e) => { drag.value = Math.max(0, e.translationY); }).onEnd((e) => { if (e.translationY > 90 || e.velocityY > 900) scheduleOnRN(onClose); else drag.value = withSpring(0, { damping: 22, stiffness: 260 }); });
  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <KeyboardAvoidingView behavior="padding" enabled={Platform.OS !== 'web'} pointerEvents={open ? 'auto' : 'none'} style={{ flex: 1, justifyContent: 'flex-end' }}>
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(4,4,8,0.74)' }, shade]}><Pressable accessibilityLabel="Cerrar" onPress={onClose} style={{ flex: 1 }} /></Animated.View>
          <Animated.View accessibilityViewIsModal style={[{ backgroundColor: '#15151E', borderTopLeftRadius: 28, borderTopRightRadius: 28, borderTopWidth: 1, borderColor: 'rgba(255,255,255,0.10)', maxHeight: '90%', paddingBottom: Math.max(i.bottom, S.lg) }, panel]}>
            <GestureDetector gesture={pan}>
              <View collapsable={false} style={{ paddingTop: 10 }}>
                <View style={{ alignSelf: 'center', width: 38, height: 4.5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.22)' }} />
                <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: S.lg + 2, paddingRight: S.md, paddingTop: 6 }}><T v="heading" style={{ flex: 1, fontSize: 21, lineHeight: 27 }}>{kept.current.title}</T><IconBtn icon={IconX} label="Cerrar" size={19} onPress={onClose} /></View>
              </View>
            </GestureDetector>
            {scroll ? <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ padding: S.lg, paddingTop: S.sm, gap: S.lg }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{kept.current.children}</ScrollView> : <View style={{ padding: S.lg, paddingTop: S.sm, gap: S.lg, flexShrink: 1 }}>{kept.current.children}</View>}
          </Animated.View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}
export interface ToastOpts { action?: string; onPress?: () => void; /** Arriba cuando la acción principal está abajo */ top?: boolean }
interface Ask { title: string; body?: string; ok: string; danger?: boolean; cancel?: string | null }
const DialogCtx = createContext<{ confirm: (a: Ask) => Promise<boolean>; toast: (s: string, o?: ToastOpts) => void }>({ confirm: async () => false, toast: () => undefined });
export const useDialog = () => useContext(DialogCtx);
export function DialogProvider({ children }: { children: ReactNode }) {
  const [ask, setAsk] = useState<(Ask & { done: (v: boolean) => void }) | null>(null);
  const [msg, setMsg] = useState<(ToastOpts & { text: string }) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const i = useSafeAreaInsets();
  const confirm = useCallback((a: Ask) => new Promise<boolean>((done) => setAsk({ ...a, done })), []);
  const toast = useCallback((text: string, o: ToastOpts = {}) => { setMsg({ ...o, text }); if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => setMsg(null), o.action ? 6000 : 3200); }, []);
  const [ctx] = useState({ confirm, toast });
  const close = (v: boolean) => { ask?.done(v); setAsk(null); };
  return (
    <DialogCtx.Provider value={ctx}>
      {children}
      {msg && (
        <View pointerEvents="box-none" accessibilityLiveRegion="polite" style={{ position: 'absolute', left: S.lg, right: S.lg, ...(msg.top ? { top: i.top + 60 } : { bottom: i.bottom + 92 }), alignItems: 'center' }}>
          <Rise key={msg.text} style={{ maxWidth: '100%' }}>
            <View pointerEvents={msg.action ? 'auto' : 'none'} style={{ backgroundColor: '#2A2A38', borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', boxShadow: '0 10px 30px rgba(0,0,0,0.5)', paddingLeft: S.lg, paddingRight: msg.action ? S.xs : S.lg, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: S.sm }}>
              <T v="label" c={C.text} style={{ flexShrink: 1, paddingVertical: S.sm }}>{msg.text}</T>
              {msg.action && <Pressable onPress={() => { tap(); setMsg(null); msg.onPress?.(); }} accessibilityRole="button" accessibilityLabel={msg.action} style={{ minHeight: 48, paddingHorizontal: S.md, justifyContent: 'center' }}><T v="strong" c={C.emberText}>{msg.action}</T></Pressable>}
            </View>
          </Rise>
        </View>
      )}
      {ask && (
        <Modal transparent visible animationType="fade" onRequestClose={() => close(false)} statusBarTranslucent navigationBarTranslucent>
          <View style={{ flex: 1, backgroundColor: 'rgba(4,4,8,0.78)', justifyContent: 'center', padding: S.xl }}>
            <View accessibilityViewIsModal style={{ backgroundColor: '#181822', borderRadius: 28, borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)', padding: S.xl, gap: S.md, width: '100%', maxWidth: 420, alignSelf: 'center' }}>
              <T v="heading">{ask.title}</T>{ask.body && <T c={C.muted}>{ask.body}</T>}
              <View style={{ gap: S.sm, marginTop: S.sm }}><Button title={ask.ok} kind={ask.danger ? 'danger' : 'primary'} onPress={() => close(true)} />{ask.cancel !== null && <Button title={ask.cancel ?? 'Cancelar'} kind="ghost" onPress={() => close(false)} />}</View>
            </View>
          </View>
        </Modal>
      )}
    </DialogCtx.Provider>
  );
}
export const CheckMark = ({ on }: { on: boolean }) => <View style={{ width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.mint : 'transparent', borderWidth: on ? 0 : 1.5, borderColor: C.faint }}>{on && <IconCheck size={15} color={C.bg} strokeWidth={3} />}</View>;
export const Loading = () => <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg, padding: S.xl }}><ActivityIndicator color={C.ember} /></View>;
