/**
 * Lenguaje visual «temperatura»: lo caliente es esfuerzo y lo frío es descanso.
 * Brasa = entrenar y acción principal · hielo = descanso y descarga · menta = hecho · oro = récord · rosa = atención.
 * Un estado nunca se distingue solo por el color: siempre lleva icono y palabra.
 */
export const C = {
  bg: '#09090E', surface: '#13131B', raised: '#1F1F2B', line: '#2D2D3C', lineSoft: '#1D1D28', edge: 'rgba(255,255,255,0.07)',
  text: '#F5F4FA', muted: '#B0AEC0', faint: '#8B899D',
  ember: '#FF6A3D', emberText: '#FF9A70', emberDim: '#33170F', onEmber: '#1D0704',
  ice: '#82D3FF', iceDim: '#0F2230', onIce: '#04182A', mint: '#5BE3AC', mintDim: '#0E2A20', onMint: '#06251A',
  gold: '#FFCF5C', goldDim: '#33260C', rose: '#FF8DA1', roseDim: '#35141E',
  /** Colores de gráfica validados sobre `surface` (contraste y daltonismo). */
  chartA: '#F0623F', chartB: '#2E9FD8',
} as const;
export const F = {
  display: 'FunnelDisplay_700Bold', heading: 'FunnelDisplay_600SemiBold', body: 'Geist_400Regular', medium: 'Geist_500Medium', semi: 'Geist_600SemiBold',
} as const;
export const S = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const R = { sm: 10, md: 14, lg: 22, full: 999 } as const;

/** Degradados. React Native y el navegador entienden la misma sintaxis. */
export const G = {
  ember: 'linear-gradient(100deg, #FFA04D 0%, #FF6A3D 50%, #FF4458 100%)',
  mint: 'linear-gradient(100deg, #8DF0C6 0%, #4FD9A0 100%)',
  ice: 'linear-gradient(100deg, #A9E2FF 0%, #5DB9F5 100%)',
  gold: 'linear-gradient(100deg, #FFE08A 0%, #FFB938 100%)',
  card: 'linear-gradient(180deg, #181822 0%, #111118 100%)',
  hero: 'radial-gradient(ellipse 95% 85% at 88% 18%, rgba(255,90,55,0.34) 0%, rgba(196,43,60,0.14) 45%, rgba(196,43,60,0) 100%), linear-gradient(180deg, #1B1520 0%, #111118 100%)',
  heroIce: 'radial-gradient(ellipse 95% 85% at 88% 18%, rgba(90,180,245,0.28) 0%, rgba(40,90,160,0.12) 45%, rgba(40,90,160,0) 100%), linear-gradient(180deg, #131A24 0%, #101118 100%)',
} as const;
/** Atmósfera de cada zona de la app: una luz muy tenue en la parte alta de la pantalla. */
export type Mood = 'ember' | 'ice' | 'mint' | 'blue' | 'plum' | 'gold';
const LIGHT: Record<Mood, string> = { ember: '255,92,56', ice: '96,186,250', mint: '66,205,150', blue: '92,120,255', plum: '178,84,214', gold: '255,190,70' };
export const glow = (m: Mood, a = 0.16) => `radial-gradient(ellipse 110% 100% at 50% 0%, rgba(${LIGHT[m]},${a}) 0%, rgba(${LIGHT[m]},${a * 0.38}) 42%, rgba(${LIGHT[m]},0) 100%)`;

const HEAT = [[0, 74, 27, 51], [0.25, 122, 30, 54], [0.5, 200, 48, 58], [0.75, 255, 96, 54], [1, 255, 176, 84]];
/** Escala de calor, de vino a ámbar. La luminosidad siempre crece, así que también se lee sin distinguir los tonos. */
export function heat(v: number): string {
  const x = Math.min(1, Math.max(0, v)), i = Math.max(1, HEAT.findIndex((h) => h[0] >= x)), a = HEAT[i - 1], b = HEAT[i], t = (x - a[0]) / (b[0] - a[0]);
  return `#${[1, 2, 3].map((k) => Math.round(a[k] + (b[k] - a[k]) * t).toString(16).padStart(2, '0')).join('')}`;
}
