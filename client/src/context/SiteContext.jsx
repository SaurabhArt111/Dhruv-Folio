import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../lib/api'
import { fontVars, googleFontsHref } from '../lib/fontCatalog'
import { onColor, toCss } from '../lib/color'

const Ctx = createContext(null)
export const useSite = () => useContext(Ctx)
const THEME_KEY = 'folio_theme'

/** Admin colour overrides (Theme & fonts → Theme colours) → a stylesheet. Colours are rebuilt from parsed numbers, never pasted raw. */
function themeCss(colors = {}) {
  return ['light', 'dark'].map((mode) => {
    const c = colors?.[mode] || {}
    const g = (k) => toCss(c[k])
    const v = []
    if (g('bg')) v.push(`--bg:${g('bg')}`, `--bg-2:color-mix(in srgb, ${g('bg')} 92%, var(--ink))`)
    if (g('surface')) v.push(`--surface:${g('surface')}`, `--surface-2:${g('surface')}`)
    if (g('ink')) v.push(`--ink:${g('ink')}`, `--ink-strong:${g('ink')}`, `--mute:color-mix(in srgb, ${g('ink')} 66%, transparent)`, `--line:color-mix(in srgb, ${g('ink')} 14%, transparent)`, `--line-2:color-mix(in srgb, ${g('ink')} 28%, transparent)`)
    if (g('accent')) v.push(`--accent:${g('accent')}`)
    if (g('accent2')) v.push(`--accent-2:${g('accent2')}`)
    if (g('fill')) v.push(`--fill:${g('fill')}`, `--on-fill:${onColor(c.fill)}`)
    return v.length ? `${mode === 'light' ? ':root[data-theme="light"], [data-theme="light"]' : '[data-theme="dark"]'}{${v.join(';')}}` : ''
  }).join('\n')
}

export function SiteProvider({ children }) {
  const [site, setSite] = useState(null)
  const [error, setError] = useState('')
  const [mode, setModeState] = useState(() => localStorage.getItem(THEME_KEY) || '')
  const [sysDark, setSysDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches)

  const load = useCallback(() => api('/api/site').then(setSite).catch((e) => setError(e.message)), [])
  useEffect(() => { load() }, [load])
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)')
    const f = () => setSysDark(mq.matches)
    mq.addEventListener('change', f)
    return () => mq.removeEventListener('change', f)
  }, [])

  const settings = site?.settings
  const effectiveMode = mode || settings?.theme?.mode || 'light'
  const resolved = effectiveMode === 'system' ? (sysDark ? 'dark' : 'light') : effectiveMode
  const setMode = useCallback((m) => { localStorage.setItem(THEME_KEY, m); setModeState(m) }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = resolved
    const own = toCss(settings?.theme?.colors?.[resolved]?.bg)
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', own || (resolved === 'dark' ? '#051521' : '#f7f9f9'))
  }, [resolved, settings])

  useEffect(() => {
    let st = document.getElementById('theme-colors')
    if (!st) { st = document.createElement('style'); st.id = 'theme-colors'; document.head.appendChild(st) }
    st.textContent = themeCss(settings?.theme?.colors)
  }, [settings?.theme?.colors]) // eslint-disable-line react-hooks/exhaustive-deps

  // fonts + doodles
  useEffect(() => {
    if (!settings) return
    const root = document.documentElement
    Object.entries(fontVars(settings.fonts)).forEach(([k, v]) => root.style.setProperty(k, v))
    root.dataset.doodles = settings.doodles === false ? 'off' : 'on'
    const href = googleFontsHref(settings.fonts)
    let link = document.getElementById('gf-link')
    if (href) {
      if (!link) { link = document.createElement('link'); link.id = 'gf-link'; link.rel = 'stylesheet'; document.head.appendChild(link) }
      if (link.href !== href) link.href = href
    }
    let st = document.getElementById('custom-fonts')
    if (!st) { st = document.createElement('style'); st.id = 'custom-fonts'; document.head.appendChild(st) }
    st.textContent = (site.fonts || []).map((f) => `@font-face{font-family:"${f.family}";src:url("${f.url}") format("${f.format}");font-weight:100 900;font-display:swap}`).join('\n')
  }, [settings, site?.fonts])

  const value = useMemo(() => ({ site, settings, nav: site?.nav || [], fonts: site?.fonts || [], mode: effectiveMode, setMode, resolved, reload: load, error }), [site, settings, effectiveMode, setMode, resolved, load, error])
  if (!site) return <div className="boot">{error ? <p>Could not reach the server. {error}</p> : <span className="boot__dot" />}</div>
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
