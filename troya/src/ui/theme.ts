/**
 * Carbón, mármol y bronce, con contraste para leer de un vistazo entre series.
 * Cada estado tiene su color y nunca va solo: siempre lleva icono y palabra.
 * Pátina = hecho · oro = récord · acero = descarga · terracota = atención.
 */
export const C = {
  bg: '#0A0A0B', surface: '#151516', raised: '#222226', line: '#2E2D30', lineSoft: '#1F1F21',
  text: '#F7F3EA', muted: '#BDB6AA', faint: '#8C867C',
  bronze: '#C9944F', gold: '#F0C987', bronzeDim: '#3A2A12', onBronze: '#17100A',
  patina: '#7FCBAC', patinaDim: '#14291F', steel: '#A3BFDA', steelDim: '#182431', terracotta: '#F2997A', terracottaDim: '#351E17',
  /** Colores de gráfica validados sobre `surface` (contraste y daltonismo). */
  chartA: '#B9803F', chartB: '#3FA287',
} as const;
export const F = {
  display: 'BarlowCondensed_700Bold', heading: 'BarlowCondensed_600SemiBold', body: 'Barlow_400Regular', medium: 'Barlow_500Medium', semi: 'Barlow_600SemiBold',
} as const;
export const S = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const R = { sm: 8, md: 12, lg: 18, full: 999 } as const;
