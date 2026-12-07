// Colour helpers: parse #hex / rgb() / hsl() (what an admin might paste), normalise, and resolve CSS variables.
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n))
const h2 = (n) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, '0')

function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360 / 360; s = clamp(s, 0, 1); l = clamp(l, 0, 1)
  if (!s) return [l * 255, l * 255, l * 255]
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q
  const f = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p }
  return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255]
}

/** "#4c7272", "#4c7", "#4c727280", "rgb(76 114 114)", "rgba(76,114,114,.5)", "hsl(180 20% 38%)" → {r,g,b,a} or null */
export function parseColor(input) {
  if (typeof input !== 'string') return null
  const str = input.trim().toLowerCase()
  if (!str) return null
  let m = str.match(/^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/)
  if (m) {
    let x = m[1]
    if (x.length <= 4) x = [...x].map((c) => c + c).join('')
    return { r: parseInt(x.slice(0, 2), 16), g: parseInt(x.slice(2, 4), 16), b: parseInt(x.slice(4, 6), 16), a: x.length === 8 ? +(parseInt(x.slice(6, 8), 16) / 255).toFixed(3) : 1 }
  }
  m = str.match(/^(rgba?|hsla?)\(\s*([^)]+)\)$/)
  if (m) {
    const parts = m[2].split(/[\s,/]+/).filter(Boolean)
    if (parts.length < 3 || parts.length > 4) return null
    const num = (v, pct = 1) => { const n = parseFloat(v); return Number.isFinite(n) ? (v.endsWith('%') ? (n / 100) * pct : n) : NaN }
    let a = parts[3] !== undefined ? num(parts[3], 1) : 1
    if (!Number.isFinite(a)) return null
    a = clamp(a, 0, 1)
    if (m[1].startsWith('rgb')) {
      const [r, g, b] = parts.slice(0, 3).map((v) => num(v, 255))
      if ([r, g, b].some((n) => !Number.isFinite(n))) return null
      return { r: Math.round(clamp(r, 0, 255)), g: Math.round(clamp(g, 0, 255)), b: Math.round(clamp(b, 0, 255)), a }
    }
    const hue = parseFloat(parts[0]); const s = num(parts[1], 1), l = num(parts[2], 1)
    if (![hue, s, l].every(Number.isFinite)) return null
    const [r, g, b] = hslToRgb(hue, s > 1 ? s / 100 : s, l > 1 ? l / 100 : l)
    return { r: Math.round(r), g: Math.round(g), b: Math.round(b), a }
  }
  return null
}

export const toHex = (c) => (c ? `#${h2(c.r)}${h2(c.g)}${h2(c.b)}${c.a < 1 ? h2(c.a * 255) : ''}` : '')
export const toRgbString = (c) => (c ? (c.a < 1 ? `rgba(${c.r}, ${c.g}, ${c.b}, ${+c.a.toFixed(2)})` : `rgb(${c.r}, ${c.g}, ${c.b})`) : '')
/** Safe to drop into a stylesheet: always rebuilt from parsed numbers, never the raw input. */
export const toCss = (value) => { const c = parseColor(value); return c ? (c.a < 1 ? toRgbString(c) : toHex(c)) : '' }
export const luminance = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b) }
/** readable text colour (dark or light) for a given background */
export const onColor = (value) => { const c = parseColor(value); return c && luminance(c) > 0.42 ? '#051521' : '#ffffff' }

let ctx
/** Resolve any CSS colour (including var(--x) and color-mix()) to {r,g,b} as painted right now. */
export function resolveCssColor(css, fallback = '#000000', scope = document.body) {
  try {
    if (!ctx) { const c = document.createElement('canvas'); c.width = c.height = 1; ctx = c.getContext('2d', { willReadFrequently: true }) }
    const probe = document.createElement('span'); probe.style.color = css; (scope || document.body).appendChild(probe)
    const painted = getComputedStyle(probe).color; probe.remove()
    ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#000'; ctx.fillStyle = painted; ctx.fillRect(0, 0, 1, 1)
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
    return toHex({ r, g, b, a: 1 })
  } catch { return fallback }
}
