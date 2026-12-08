import type { GlassOptics } from '@/components/liquid-glass/glass-layer'

export const controlOptics: GlassOptics = {
  tintColor: '#122b45',
  borderColor: '#e7f5ff',
  borderAlpha: 0.42,
  borderWidth: 0.85,
  refraction: 0.9,
  clearBlur: 0.65,
  clearBlurEdge: 1.6,
  dispersion: 0.12,
}

export const panelOptics: GlassOptics = {
  ...controlOptics,
  borderAlpha: 0.55,
  refraction: 1.05,
  frostMix: 0.45,
  saturation: 1.18,
}
