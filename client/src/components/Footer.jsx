import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUp, Mail, MapPin, Phone, CalendarCheck } from 'lucide-react'
import PredictiveArc from './gl/PredictiveArc'
import Doodle from './Doodle'
import { LinkButton, Socials } from './Bits'
import { useSite } from '../context/SiteContext'
import { api } from '../lib/api'
import { resolveCssColor } from '../lib/color'

// Arc dots are painted by WebGL, so they need real colours: read what the footer's theme variables resolve to right now.
function useArcColors(ref, deps) {
  const [c, setC] = useState({ bg: '#051521', base: '#0e3943', accent: '#89b9b2', high: '#ced6d6' })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const r = (v, fb) => resolveCssColor(v, fb, el)
    // wait a tick: the theme attribute and colour overrides are applied by SiteProvider's own effects, which run after this component's
    const t = setTimeout(() => setC({ bg: r('var(--fb)', '#051521'), base: r('color-mix(in srgb, var(--fb) 76%, var(--accent-2))', '#0e3943'), accent: r('var(--fa)', '#89b9b2'), high: r('var(--fi)', '#ced6d6') }), 40)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return c
}

export default function Footer() {
  const { settings, nav, resolved } = useSite()
  const f = settings.footer || {}
  const c = settings.contact || {}
  const [recent, setRecent] = useState([])
  const ref = useRef(null)
  const forceDark = f.style === 'dark'
  const arc = useArcColors(ref, [resolved, forceDark, settings.theme])
  useEffect(() => { api('/api/projects').then((l) => setRecent(l.slice(0, 4))).catch(() => {}) }, [])
  const links = nav.map((p) => ({ label: p.label, to: p.slug === 'home' ? '/' : `/${p.slug}` }))

  return (
    <footer ref={ref} className="footer" data-theme={forceDark ? 'dark' : undefined}>
      {f.showArc !== false && (
        <div className="footer__arc" aria-hidden="true">
          <PredictiveArc background={arc.bg} baseColor={arc.base} accentColor={arc.accent} highlight={arc.high} density={90} dotSize={100} speed={40} hover={70} />
        </div>
      )}
      <div className="wrap footer__inner">
        <div className="footer__cta">
          <p className="t-sub footer__note">{f.subline}<Doodle name="arrow2" className="footer__doodle" /></p>
          <h2 className="footer__headline">{f.headline}</h2>
          <div className="footer__actions">
            {c.email && <a className="footer__mail" href={`mailto:${c.email}`}>{c.email}</a>}
            <LinkButton to="/contact">Start a project</LinkButton>
          </div>
        </div>

        <div className="footer__cols">
          <div>
            <h3 className="footer__h">Explore</h3>
            <ul>{links.map((l) => <li key={l.to}><Link to={l.to}>{l.label}</Link></li>)}</ul>
          </div>
          <div>
            <h3 className="footer__h">Recent work</h3>
            <ul>{recent.map((p) => <li key={p.slug}><Link to={`/work/${p.slug}`}><i style={{ background: p.accent }} />{p.title}</Link></li>)}</ul>
          </div>
          <div>
            <h3 className="footer__h">Studio</h3>
            <ul className="footer__info">
              {c.location && <li><MapPin size={16} aria-hidden="true" />{c.location}</li>}
              {c.availability && <li><CalendarCheck size={16} aria-hidden="true" />{c.availability}</li>}
              {c.email && <li><Mail size={16} aria-hidden="true" /><a href={`mailto:${c.email}`}>{c.email}</a></li>}
              {c.phone && <li><Phone size={16} aria-hidden="true" /><a href={`tel:${c.phone}`}>{c.phone}</a></li>}
            </ul>
          </div>
          <div>
            <h3 className="footer__h">Elsewhere</h3>
            <Socials socials={settings.socials} labels className="footer__social" />
          </div>
        </div>

        <div className="footer__bar">
          <p>© {new Date().getFullYear()} {settings.siteName}. {f.copyright}</p>
          <ul className="footer__legal">
            {(f.legal || []).filter((l) => l.label).map((l) => <li key={l.label}><Link to={l.to || '#'}>{l.label}</Link></li>)}
            {f.credit && <li>{f.credit}</li>}
          </ul>
          <button type="button" className="totop" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Back to top">
            <svg viewBox="0 0 100 100" aria-hidden="true"><defs><path id="ring" d="M50 50 m-38 0 a38 38 0 1 1 76 0 a38 38 0 1 1 -76 0" /></defs><text><textPath href="#ring">back to top · back to top · back to top ·</textPath></text></svg>
            <ArrowUp size={20} aria-hidden="true" />
          </button>
        </div>
      </div>
    </footer>
  )
}
