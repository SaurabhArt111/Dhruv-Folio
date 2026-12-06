import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../lib/api'
import { fontVars, googleFontsHref } from '../lib/fontCatalog'

const Ctx = createContext(null)
export const useSite = () => useContext(Ctx)
const THEME_KEY = 'folio_theme'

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
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', resolved === 'dark' ? '#051521' : '#f7f9f9')
  }, [resolved])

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
