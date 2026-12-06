// Google Fonts offered in the admin. w = weights that really exist (the CSS API errors on others).
const f = (name, cat, w) => ({ name, cat, w })
const R = [400, 500, 600, 700, 800]
export const FONTS = [
  f('Bricolage Grotesque', 'Display', [300, 400, 500, 600, 700, 800]), f('Syne', 'Display', R), f('Unbounded', 'Display', [300, 400, 500, 600, 700, 800, 900]),
  f('Archivo', 'Display', [300, 400, 500, 600, 700, 800, 900]), f('Anton', 'Display', [400]), f('Bebas Neue', 'Display', [400]),
  f('Big Shoulders Display', 'Display', [300, 400, 500, 600, 700, 800, 900]), f('Rubik', 'Display', [300, 400, 500, 600, 700, 800, 900]),
  f('Space Grotesk', 'Display', [300, 400, 500, 600, 700]), f('Poppins', 'Display', [300, 400, 500, 600, 700, 800, 900]),
  f('Fraunces', 'Serif', [300, 400, 500, 600, 700, 800, 900]), f('Playfair Display', 'Serif', [400, 500, 600, 700, 800, 900]),
  f('DM Serif Display', 'Serif', [400]), f('Instrument Serif', 'Serif', [400]), f('Cormorant Garamond', 'Serif', [300, 400, 500, 600, 700]),
  f('Lora', 'Serif', [400, 500, 600, 700]), f('Source Serif 4', 'Serif', [300, 400, 500, 600, 700, 800, 900]),
  f('Caveat', 'Handwritten', [400, 500, 600, 700]), f('Permanent Marker', 'Handwritten', [400]), f('Reenie Beanie', 'Handwritten', [400]),
  f('Shadows Into Light', 'Handwritten', [400]), f('Gloria Hallelujah', 'Handwritten', [400]), f('Kalam', 'Handwritten', [300, 400, 700]), f('Rock Salt', 'Handwritten', [400]),
  f('Dancing Script', 'Cursive', [400, 500, 600, 700]), f('Pacifico', 'Cursive', [400]), f('Yellowtail', 'Cursive', [400]),
  f('Inter', 'Sans', [300, 400, 500, 600, 700, 800]), f('DM Sans', 'Sans', [300, 400, 500, 600, 700]), f('Manrope', 'Sans', [300, 400, 500, 600, 700, 800]),
  f('Outfit', 'Sans', [300, 400, 500, 600, 700, 800]), f('Plus Jakarta Sans', 'Sans', [300, 400, 500, 600, 700, 800]), f('Work Sans', 'Sans', [300, 400, 500, 600, 700, 800]),
  f('Figtree', 'Sans', [300, 400, 500, 600, 700, 800]), f('Karla', 'Sans', [300, 400, 500, 600, 700, 800]), f('IBM Plex Sans', 'Sans', [300, 400, 500, 600, 700]),
  f('Space Mono', 'Mono', [400, 700]), f('JetBrains Mono', 'Mono', [300, 400, 500, 600, 700, 800]),
]
export const FONT_MAP = Object.fromEntries(FONTS.map((x) => [x.name, x]))
export const ROLES = [
  ['title', 'Titles', 'Headings and big display text'],
  ['subtitle', 'Sub-titles', 'Taglines, eyebrows and notes'],
  ['body', 'Description', 'Paragraphs and long text'],
  ['button', 'Buttons', 'Buttons and calls to action'],
  ['nav', 'Navigation', 'Menu and footer links'],
]
const snap = (fam, w) => {
  const e = FONT_MAP[fam]
  if (!e) return w
  return e.w.reduce((a, b) => (Math.abs(b - w) < Math.abs(a - w) ? b : a))
}
export const snapWeight = snap

/** One Google Fonts stylesheet URL for every role in use. */
export function googleFontsHref(fonts = {}) {
  const want = new Map()
  Object.values(fonts).forEach((r) => {
    if (!r?.family || !FONT_MAP[r.family]) return
    const set = want.get(r.family) || new Set()
    set.add(snap(r.family, Number(r.weight) || 400)); set.add(snap(r.family, 400))
    want.set(r.family, set)
  })
  if (!want.size) return ''
  const fam = [...want].map(([n, ws]) => {
    const e = FONT_MAP[n]
    const list = [...ws].sort((a, b) => a - b)
    return e.w.length > 1 ? `family=${n.replace(/ /g, '+')}:wght@${list.join(';')}` : `family=${n.replace(/ /g, '+')}`
  })
  return `https://fonts.googleapis.com/css2?${fam.join('&')}&display=swap`
}
const stackFor = (fam) => {
  const e = FONT_MAP[fam]
  const fb = !e ? 'sans-serif' : { Serif: 'Georgia, serif', Mono: 'ui-monospace, monospace', Handwritten: 'cursive', Cursive: 'cursive' }[e.cat] || 'system-ui, sans-serif'
  return `"${fam}", ${fb}`
}
export function fontVars(fonts = {}) {
  const v = {}
  for (const [role] of ROLES) {
    const r = fonts[role] || {}
    v[`--f-${role}`] = stackFor(r.family || 'Figtree')
    v[`--w-${role}`] = r.weight || 400
    v[`--s-${role}`] = r.style || 'normal'
    v[`--t-${role}`] = r.transform || 'none'
    v[`--l-${role}`] = `${r.tracking ?? 0}em`
  }
  return v
}

const r = (family, weight, extra = {}) => ({ family, weight, style: 'normal', transform: 'none', tracking: 0, ...extra })
export const PAIRINGS = [
  { name: 'Studio default', note: 'Chunky grotesk with a sketchbook voice', t: r('Bricolage Grotesque', 800, { tracking: -0.02 }), s: r('Caveat', 600), b: r('Figtree', 400), n: r('Bricolage Grotesque', 700) },
  { name: 'Marker + clean', note: 'Handwritten display, quiet sans body', t: r('Permanent Marker', 400), s: r('Kalam', 400), b: r('Outfit', 400), n: r('Permanent Marker', 400) },
  { name: 'Script + sans', note: 'Cursive titles over a neutral sans', t: r('Dancing Script', 700), s: r('Caveat', 500), b: r('Plus Jakarta Sans', 400), n: r('Plus Jakarta Sans', 700) },
  { name: 'Editorial serif', note: 'Magazine contrast, high fashion', t: r('Playfair Display', 700, { tracking: -0.01 }), s: r('Instrument Serif', 400, { style: 'italic' }), b: r('Inter', 400), n: r('Inter', 600) },
  { name: 'Swiss poster', note: 'Dense grotesk, rational body', t: r('Archivo', 800, { tracking: -0.03 }), s: r('Space Grotesk', 500), b: r('Inter', 400), n: r('Space Grotesk', 600) },
  { name: 'Warm Fraunces', note: 'Soft, wonky serif with italic notes', t: r('Fraunces', 800, { tracking: -0.02 }), s: r('Instrument Serif', 400, { style: 'italic' }), b: r('DM Sans', 400), n: r('DM Sans', 700) },
  { name: 'Wide & loud', note: 'Extended display with mono details', t: r('Unbounded', 700, { tracking: -0.02 }), s: r('Space Mono', 400), b: r('Work Sans', 400), n: r('Unbounded', 600) },
  { name: 'Condensed punch', note: 'Tall caps, scribbled asides', t: r('Anton', 400, { transform: 'uppercase', tracking: 0.01 }), s: r('Reenie Beanie', 400), b: r('Lora', 400), n: r('Anton', 400, { transform: 'uppercase' }) },
  { name: 'Soft serif + script', note: 'Friendly display, flowing accents', t: r('DM Serif Display', 400), s: r('Pacifico', 400), b: r('Karla', 400), n: r('Karla', 700) },
  { name: 'Tech mono', note: 'Engineered, studio-notebook feel', t: r('Space Grotesk', 700, { tracking: -0.02 }), s: r('JetBrains Mono', 400), b: r('IBM Plex Sans', 400), n: r('JetBrains Mono', 600) },
]
export const applyPairing = (p) => ({ title: p.t, subtitle: p.s, body: p.b, button: p.n, nav: { ...p.n, family: p.b.family, weight: 600 } })
