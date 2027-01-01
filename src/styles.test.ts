import { describe, expect, it } from 'vitest'

const vars: Record<string, string> = {
  bg: '#f7f3ea', surface: '#fffdf7', text: '#1b1633', muted: '#4a4266',
  primary: '#17103f', accent: '#b34700', gold: '#ffd166', border: '#8d84ad',
  'ok-bg': '#dcfce7', ok: '#14532d', 'wait-bg': '#fef3c7', wait: '#713f12',
  'no-bg': '#fee2e2', no: '#7f1d1d', 'open-bg': '#ffedd5', open: '#7c2d12',
}
// Valores espelham as variáveis de styles.css; divergência deve ser corrigida nos dois.

function luminance(hex: string) {
  const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]
}
function ratio(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

describe('paleta Escala AD Vera Cruz', () => {
  it('texto comum passa de 4,5:1 (WCAG AA)', () => {
    expect(ratio(vars.text, vars.bg)).toBeGreaterThanOrEqual(4.5)
    expect(ratio(vars.text, vars.surface)).toBeGreaterThanOrEqual(4.5)
    expect(ratio(vars.muted, vars.bg)).toBeGreaterThanOrEqual(4.5)
    expect(ratio('#ffffff', vars.primary)).toBeGreaterThanOrEqual(4.5)
    expect(ratio(vars.gold, vars.primary)).toBeGreaterThanOrEqual(4.5)
  })
  it('status passa de 4,5:1 e foco/borda de 3:1', () => {
    expect(ratio(vars.ok, vars['ok-bg'])).toBeGreaterThanOrEqual(4.5)
    expect(ratio(vars.wait, vars['wait-bg'])).toBeGreaterThanOrEqual(4.5)
    expect(ratio(vars.no, vars['no-bg'])).toBeGreaterThanOrEqual(4.5)
    expect(ratio(vars.open, vars['open-bg'])).toBeGreaterThanOrEqual(4.5)
    expect(ratio(vars.accent, vars.bg)).toBeGreaterThanOrEqual(3)
    expect(ratio(vars.border, vars.surface)).toBeGreaterThanOrEqual(3)
  })
})
