import { createContext, useCallback, useContext, useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle, type TextInputProps } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { num, parseNum } from '../domain/format';
import { IconBack, IconCheck, IconMinus, IconNext, IconPlus, IconX } from './icons';
import { tap } from './haptics';
import { C, F, R, S } from './theme';

type Icon = ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

// ───────── Texto ─────────
// Android recorta los trazos si la altura de línea baja de 1,2 × el cuerpo.
const V = StyleSheet.create({
  hero: { fontFamily: F.display, fontSize: 38, lineHeight: 46, color: C.text },
  title: { fontFamily: F.display, fontSize: 28, lineHeight: 34, color: C.text },
  heading: { fontFamily: F.heading, fontSize: 21, lineHeight: 26, color: C.text },
  // Jerarquía de sala: la carga en curso manda, las series hechas se leen a un metro y el reloj desde el banco.
  load: { fontFamily: F.display, fontSize: 52, lineHeight: 62, color: C.text, fontVariant: ['tabular-nums'] },
  clock: { fontFamily: F.display, fontSize: 48, lineHeight: 57, color: C.text, fontVariant: ['tabular-nums'] },
  mark: { fontFamily: F.display, fontSize: 27, lineHeight: 33, color: C.text, fontVariant: ['tabular-nums'] },
  figure: { fontFamily: F.heading, fontSize: 30, lineHeight: 36, color: C.text, fontVariant: ['tabular-nums'] },
  strong: { fontFamily: F.semi, fontSize: 16, lineHeight: 22, color: C.text },
  body: { fontFamily: F.body, fontSize: 16, lineHeight: 23, color: C.text },
  label: { fontFamily: F.medium, fontSize: 14, lineHeight: 19, color: C.muted },
  small: { fontFamily: F.body, fontSize: 13.5, lineHeight: 18, color: C.muted },
});
export function T({ v = 'body', c, center, style, ...p }: TextProps & { v?: keyof typeof V; c?: string; center?: boolean }) {
  return <Text maxFontSizeMultiplier={1.35} {...p} style={[V[v], c ? { color: c } : null, center ? { textAlign: 'center' } : null, style]} />;
}

// ───────── Estructura ─────────
export function Screen({ title, back = true, right, children, scroll = true, footer, pad = true }: { title?: string; back?: boolean; right?: ReactNode; children: ReactNode; scroll?: boolean; footer?: ReactNode; pad?: boolean }) {
  const i = useSafeAreaInsets();
  const inner = pad ? { paddingHorizontal: S.lg } : null;
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior="padding" enabled={Platform.OS !== 'web'}>
      <View style={{ paddingTop: i.top }}>
        {title != null && (
          <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingLeft: back ? S.xs : S.lg, paddingRight: S.sm, gap: S.xs }}>
            {back && <IconBtn icon={IconBack} label="Volver" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}
            <T v={back ? 'heading' : 'title'} style={{ flex: 1 }} numberOfLines={1} accessibilityRole="header">{title}</T>
            {right}
          </View>
        )}
      </View>
      {scroll ? (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={[inner, { paddingBottom: S.xxl + (footer ? 0 : i.bottom), paddingTop: S.sm, gap: S.xl }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{children}</ScrollView>
      ) : <View style={[{ flex: 1 }, inner]}>{children}</View>}
      {footer && <View style={{ paddingHorizontal: S.lg, paddingTop: S.md, paddingBottom: Math.max(i.bottom, S.md), borderTopWidth: 1, borderColor: C.lineSoft, backgroundColor: C.bg }}>{footer}</View>}
    </KeyboardAvoidingView>
  );
}
export const Section = ({ title, right, children, gap = S.md }: { title?: string; right?: ReactNode; children: ReactNode; gap?: number }) => (
  <View style={{ gap }}>
    {title != null && <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 28, gap: S.sm }}><T v="heading" accessibilityRole="header" style={{ flexShrink: 1 }}>{title}</T>{right}</View>}
    {children}
  </View>
);
export const Card = ({ children, style, tone }: { children: ReactNode; style?: StyleProp<ViewStyle>; tone?: 'bronze' | 'steel' | 'warn' }) => (
  <View style={[{ backgroundColor: C.surface, borderRadius: R.lg, padding: S.lg }, tone === 'bronze' && { borderWidth: 1, borderColor: C.bronzeDim }, tone === 'steel' && { backgroundColor: C.steelDim }, tone === 'warn' && { backgroundColor: C.terracottaDim }, style]}>{children}</View>
);
/** Lista agrupada: filas separadas por una línea fina, sin una tarjeta por elemento. */
export const Group = ({ children }: { children: ReactNode }) => <View style={{ backgroundColor: C.surface, borderRadius: R.lg, overflow: 'hidden' }}>{children}</View>;
export function Row({ title, sub, icon: I, right, onPress, onLongPress, first, danger, chevron = !!onPress, lines = 2 }: { title: string; sub?: string; icon?: Icon; right?: ReactNode; onPress?: () => void; onLongPress?: () => void; first?: boolean; danger?: boolean; chevron?: boolean; lines?: number }) {
  const box = (pressed: boolean): ViewStyle => ({ flexDirection: 'row', alignItems: 'center', gap: S.md, paddingHorizontal: S.lg, paddingVertical: S.md, minHeight: 56, borderTopWidth: first ? 0 : 1, borderColor: C.lineSoft, backgroundColor: pressed ? C.raised : 'transparent' });
  const inner = (
    <>
      {I && <I size={20} color={danger ? C.terracotta : C.bronze} strokeWidth={1.8} />}
      <View style={{ flex: 1, gap: 1 }}><T v="strong" c={danger ? C.terracotta : undefined} numberOfLines={2}>{title}</T>{sub ? <T v="small" numberOfLines={lines}>{sub}</T> : null}</View>
      {right}{chevron && <IconNext size={18} color={C.faint} />}
    </>
  );
  // Sin acción es una fila normal: un botón «desactivado» haría que los lectores de pantalla dieran por desactivado el interruptor que lleva dentro.
  if (!onPress && !onLongPress) return <View style={box(false)}>{inner}</View>;
  return <Pressable onPress={onPress} onLongPress={onLongPress} accessibilityRole={onPress ? 'button' : undefined} style={({ pressed }) => box(pressed)}>{inner}</Pressable>;
}

// ───────── Botones ─────────
export function Button({ title, onPress, kind = 'primary', icon: I, disabled, loading, small, style }: { title: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'done'; icon?: Icon; disabled?: boolean; loading?: boolean; small?: boolean; style?: StyleProp<ViewStyle> }) {
  const color = kind === 'primary' ? C.onBronze : kind === 'done' ? '#0B1F16' : kind === 'danger' ? C.terracotta : kind === 'ghost' ? C.gold : C.text;
  return (
    <Pressable onPress={() => { tap(); onPress(); }} disabled={disabled || loading} accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} hitSlop={small ? 6 : 0}
      style={({ pressed }) => [{ minHeight: small ? 40 : 52, borderRadius: R.md, paddingHorizontal: small ? S.md : S.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: S.sm, opacity: disabled ? 0.4 : 1,
        backgroundColor: kind === 'primary' ? (pressed ? C.gold : C.bronze) : kind === 'done' ? (pressed ? C.text : C.patina) : kind === 'secondary' ? (pressed ? C.line : C.raised) : kind === 'danger' ? C.terracottaDim : pressed ? C.raised : 'transparent' }, style]}>
      {loading ? <ActivityIndicator color={color} /> : <>{I && <I size={small ? 16 : 19} color={color} strokeWidth={2.2} />}<Text maxFontSizeMultiplier={1.25} numberOfLines={1} style={{ fontFamily: small ? F.semi : F.heading, fontSize: small ? 15 : 20, color, flexShrink: 1 }}>{title}</Text></>}
    </Pressable>
  );
}
export const IconBtn = ({ icon: I, label, onPress, color = C.text, size = 22, bg }: { icon: Icon; label: string; onPress: () => void; color?: string; size?: number; bg?: string }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? C.raised : bg ?? 'transparent' })}><I size={size} color={color} strokeWidth={1.9} /></Pressable>
);
export const Chip = ({ label, on, onPress, icon: I }: { label: string; on?: boolean; onPress?: () => void; icon?: Icon }) => (
  <Pressable onPress={onPress} disabled={!onPress} accessibilityRole="button" accessibilityState={{ selected: !!on }} hitSlop={4}
    style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 38, maxWidth: '100%', paddingVertical: 4, paddingHorizontal: S.md, borderRadius: 20, backgroundColor: on ? C.bronzeDim : C.raised, borderWidth: 1, borderColor: on ? C.bronze : C.raised }}>
    {I && <I size={15} color={on ? C.gold : C.muted} />}<T v="label" c={on ? C.gold : C.text} style={{ flexShrink: 1 }}>{label}</T>
  </Pressable>
);
export function Segmented<X extends string>({ options, value, onChange }: { options: { id: X; label: string }[]; value: X; onChange: (v: X) => void }) {
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', backgroundColor: C.surface, borderRadius: R.md, padding: 3 }}>
      {options.map((o) => { const on = o.id === value; return (
        <Pressable key={o.id} onPress={() => onChange(o.id)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={{ flex: 1, minHeight: 38, alignItems: 'center', justifyContent: 'center', borderRadius: R.md - 3, backgroundColor: on ? C.raised : 'transparent', paddingHorizontal: 2 }}>
          <T v="label" c={on ? C.text : C.muted} numberOfLines={1}>{o.label}</T>
        </Pressable>); })}
    </View>
  );
}
export const Wrap = ({ children, gap = S.sm }: { children: ReactNode; gap?: number }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>{children}</View>;
export const Bar = ({ ratio, color = C.bronze, height = 6 }: { ratio: number; color?: string; height?: number }) => (
  <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(Math.min(1, Math.max(0, ratio)) * 100) }} style={{ height, borderRadius: height, backgroundColor: C.line, overflow: 'hidden' }}><View style={{ width: `${Math.min(1, Math.max(0, ratio)) * 100}%`, height, borderRadius: height, backgroundColor: color }} /></View>
);
export const Toggle = ({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) => (
  <Pressable onPress={() => onChange(!value)} accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: value }} hitSlop={10} style={{ width: 50, height: 30, borderRadius: 15, padding: 3, backgroundColor: value ? C.bronze : C.line, alignItems: value ? 'flex-end' : 'flex-start' }}><View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: value ? C.onBronze : C.muted }} /></Pressable>
);
export const Empty = ({ text, action, onPress }: { text: string; action?: string; onPress?: () => void }) => (
  <View style={{ paddingVertical: S.lg, gap: S.md, alignItems: 'flex-start' }}><T c={C.muted}>{text}</T>{action && onPress && <Button small kind="secondary" title={action} onPress={onPress} />}</View>
);
export const Note = ({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warn' | 'good' | 'steel' }) => (
  <View style={{ borderRadius: R.md, padding: S.md, backgroundColor: tone === 'warn' ? C.terracottaDim : tone === 'good' ? C.patinaDim : tone === 'steel' ? C.steelDim : C.surface }}><T v="small" c={tone === 'info' ? C.muted : C.text}>{children}</T></View>
);

// ───────── Entradas ─────────
export function Field({ label, error, style, suffix, ...p }: TextInputProps & { label: string; error?: string | null; suffix?: string }) {
  return (
    <View style={[{ gap: 6 }, style]}>
      <T v="label">{label}</T>
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.raised, borderRadius: R.md, borderWidth: 1, borderColor: error ? C.terracotta : C.raised, paddingHorizontal: S.md }}>
        <TextInput accessibilityLabel={label} placeholderTextColor={C.faint} selectionColor={C.bronze} maxFontSizeMultiplier={1.3} {...p} style={{ flex: 1, minWidth: 0, minHeight: 48, color: C.text, fontFamily: F.medium, fontSize: 17, textAlignVertical: p.multiline ? 'top' : 'center', paddingVertical: p.multiline ? S.md : 0 }} />
        {suffix ? <T v="label">{suffix}</T> : null}
      </View>
      {error ? <T v="small" c={C.terracotta}>{error}</T> : null}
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
export function Sheet({ open, onClose, title, children, scroll = true }: { open: boolean; onClose: () => void; title: string; children: ReactNode; scroll?: boolean }) {
  const i = useSafeAreaInsets();
  if (!open) return null;
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior="padding" enabled={Platform.OS !== 'web'} style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable accessibilityLabel="Cerrar" onPress={onClose} style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.65)' }]} />
        <View accessibilityViewIsModal style={{ backgroundColor: C.surface, borderTopLeftRadius: 22, borderTopRightRadius: 22, maxHeight: '88%', paddingBottom: Math.max(i.bottom, S.lg) }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: S.lg, paddingRight: S.sm, paddingTop: S.sm }}><T v="heading" style={{ flex: 1 }}>{title}</T><IconBtn icon={IconX} label="Cerrar" onPress={onClose} /></View>
          {scroll ? <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ padding: S.lg, paddingTop: S.sm, gap: S.lg }} keyboardShouldPersistTaps="handled">{children}</ScrollView> : <View style={{ padding: S.lg, paddingTop: S.sm, gap: S.lg, flexShrink: 1 }}>{children}</View>}
        </View>
      </KeyboardAvoidingView>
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
        <View pointerEvents="box-none" accessibilityLiveRegion="polite" style={{ position: 'absolute', left: S.lg, right: S.lg, ...(msg.top ? { top: i.top + 60 } : { bottom: i.bottom + 84 }), alignItems: 'center' }}>
          <View pointerEvents={msg.action ? 'auto' : 'none'} style={{ backgroundColor: C.text, borderRadius: R.md, paddingLeft: S.lg, paddingRight: msg.action ? S.xs : S.lg, minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: S.sm }}>
            <T v="label" c={C.bg} style={{ flexShrink: 1, paddingVertical: S.sm }}>{msg.text}</T>
            {msg.action && <Pressable onPress={() => { tap(); setMsg(null); msg.onPress?.(); }} accessibilityRole="button" accessibilityLabel={msg.action} style={{ minHeight: 46, paddingHorizontal: S.md, justifyContent: 'center' }}><T v="strong" c="#7A4A12">{msg.action}</T></Pressable>}
          </View>
        </View>
      )}
      {ask && (
        <Modal transparent visible animationType="fade" onRequestClose={() => close(false)} statusBarTranslucent navigationBarTranslucent>
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: S.xl }}>
            <View accessibilityViewIsModal style={{ backgroundColor: C.surface, borderRadius: R.lg, padding: S.xl, gap: S.md, width: '100%', maxWidth: 420, alignSelf: 'center' }}>
              <T v="heading">{ask.title}</T>{ask.body && <T c={C.muted}>{ask.body}</T>}
              <View style={{ gap: S.sm, marginTop: S.sm }}><Button title={ask.ok} kind={ask.danger ? 'danger' : 'primary'} onPress={() => close(true)} />{ask.cancel !== null && <Button title={ask.cancel ?? 'Cancelar'} kind="ghost" onPress={() => close(false)} />}</View>
            </View>
          </View>
        </Modal>
      )}
    </DialogCtx.Provider>
  );
}
export const CheckMark = ({ on }: { on: boolean }) => <View style={{ width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.patina : 'transparent', borderWidth: on ? 0 : 1.5, borderColor: C.faint }}>{on && <IconCheck size={15} color={C.bg} strokeWidth={3} />}</View>;
export const Loading = () => <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg, padding: S.xl }}><ActivityIndicator color={C.bronze} /></View>;
