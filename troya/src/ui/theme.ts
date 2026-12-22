/** Carbón, mármol y bronce. La pátina (bronce oxidado) marca lo conseguido; la terracota, lo que pide atención. */
export const C = {
  bg: '#0B0B0C', surface: '#151516', raised: '#1E1E20', line: '#2B2A2C', lineSoft: '#1F1F21',
  text: '#F1ECE2', muted: '#A39D92', faint: '#7C776E',
  bronze: '#C28D50', gold: '#E3BC7E', bronzeDim: '#3A2C1C', onBronze: '#17100A',
  patina: '#74B49C', patinaDim: '#1C2D27', terracotta: '#DE7B5B', terracottaDim: '#351E17',
  /** Colores de gráfica validados sobre `surface` (contraste y daltonismo). */
  chartA: '#B9803F', chartB: '#3FA287',
} as const;
export const F = {
  display: 'BarlowCondensed_700Bold', heading: 'BarlowCondensed_600SemiBold', body: 'Barlow_400Regular', medium: 'Barlow_500Medium', semi: 'Barlow_600SemiBold',
} as const;
export const S = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const R = { sm: 8, md: 12, lg: 18, full: 999 } as const;
