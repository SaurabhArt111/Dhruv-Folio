import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { ArrowUpRight, Grip, MessageCircle, X } from 'lucide-react'
import { useSite } from '../context/SiteContext'
import { ThemeSegment, ThemeToggle } from './ThemeToggle'
import { Socials } from './Bits'
import Doodle from './Doodle'
import { MessagesButton } from './Messages'
import { useMessages } from '../context/MessagesContext'
import { isExternal } from '../lib/hooks'

const DOODLES = ['star', 'burst', 'spiral', 'sparkle', 'asterisk', 'loop', 'heart', 'cross']

/** The "dock": a floating capsule anchored to the bottom edge that morphs between a full link bar,
 *  a compact current-page chip (while scrolling down) and a full-screen index sheet. */
export default function Nav() {
  const { settings, nav } = useSite()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const [compact, setCompact] = useState(false)
  const linksRef = useRef(null)
  const [pill, setPill] = useState({ x: 0, w: 0, on: false })

  const items = useMemo(() => [
    ...nav.map((p) => ({ label: p.label, to: p.slug === 'home' ? '/' : `/${p.slug}` })),
    ...(settings.nav?.extra || []).filter((x) => x.label && x.to),
  ], [nav, settings.nav])
  const isActive = (to) => (to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`))
  const current = items.find((i) => isActive(i.to))
  const cta = settings.nav?.cta
  const msgs = useMessages()

  useEffect(() => { setOpen(false) }, [pathname])
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', esc)
    return () => { window.removeEventListener('keydown', esc); document.body.style.overflow = '' }
  }, [open])

  useEffect(() => {
    let last = window.scrollY, ticking = false
    const f = () => {
      if (ticking) return
      ticking = true
      requestAnimationFrame(() => {
        const y = window.scrollY
        if (Math.abs(y - last) > 6) { setCompact(y > 140 && y > last); last = y }
        ticking = false
      })
    }
    window.addEventListener('scroll', f, { passive: true })
    return () => window.removeEventListener('scroll', f)
  }, [])

  // slide the pill behind the active link
  useLayoutEffect(() => {
    const move = () => {
      const el = linksRef.current?.querySelector('a.is-active')
      setPill(el ? { x: el.offsetLeft, w: el.offsetWidth, on: true } : { x: 0, w: 0, on: false })
    }
    move()
    const ro = new ResizeObserver(move)
    if (linksRef.current) ro.observe(linksRef.current)
    document.fonts?.ready.then(move)
    return () => ro.disconnect()
  }, [pathname, items, compact])

  return (
    <>
      <Link to="/" className="wordmark" aria-label={`${settings.brand?.logoText || settings.siteName} — home`}>
        <span className="wordmark__mark" aria-hidden="true">{settings.brand?.logoMark || '✺'}</span>
        <span className="wordmark__text">{settings.brand?.logoText || settings.siteName}</span>
      </Link>

      <header className={`dock ${compact && !open ? 'is-compact' : ''} ${open ? 'is-open' : ''}`}>
        <nav className="dock__bar" aria-label="Primary">
          <span className="dock__now" aria-hidden="true">{current?.label || settings.siteName}</span>
          <div className="dock__links" ref={linksRef}>
            <span className="dock__pill" style={{ transform: `translateX(${pill.x}px)`, width: pill.w, opacity: pill.on ? 1 : 0 }} />
            {items.map((it) => (isExternal(it.to)
              ? <a key={it.to} href={it.to} target="_blank" rel="noopener noreferrer">{it.label}</a>
              : <NavLink key={it.to} to={it.to} end={it.to === '/'} className={isActive(it.to) ? 'is-active' : ''}>{it.label}</NavLink>))}
          </div>
          <span className="dock__sep" aria-hidden="true" />
          <MessagesButton className="dock__theme" />
          {settings.theme?.allowToggle !== false && <ThemeToggle className="dock__theme" />}
          {cta?.visible !== false && cta?.label && (
            <Link to={cta.to || '/contact'} className="dock__cta">{cta.label}<ArrowUpRight size={15} aria-hidden="true" /></Link>
          )}
          <button type="button" className="dock__menu" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="index-sheet" aria-label={open ? 'Close menu' : 'Open menu'}>
            {open ? <X size={20} aria-hidden="true" /> : <Grip size={20} aria-hidden="true" />}
          </button>
        </nav>
      </header>

      <div id="index-sheet" className={`sheet ${open ? 'is-open' : ''}`} aria-hidden={!open} inert={open ? undefined : ''} data-theme="dark">
        <button type="button" className="sheet__scrim" tabIndex={-1} aria-label="Close menu" onClick={() => setOpen(false)} />
        <div className="sheet__panel">
          <p className="sheet__eyebrow t-sub">{settings.tagline}</p>
          <ul className="sheet__grid">
            {items.map((it, i) => (
              <li key={it.to} style={{ '--i': i }}>
                {isExternal(it.to)
                  ? <a href={it.to} target="_blank" rel="noopener noreferrer">{it.label}<Doodle name={DOODLES[i % DOODLES.length]} /></a>
                  : <Link to={it.to} className={isActive(it.to) ? 'is-active' : ''}>{it.label}<Doodle name={DOODLES[i % DOODLES.length]} /></Link>}
              </li>
            ))}
          </ul>
          <div className="sheet__foot">
            {msgs.list.length > 0 && (
              <button type="button" className="sheet__msgs" onClick={() => { setOpen(false); msgs.openPanel(msgs.unread[0]?.id || null) }}>
                <MessageCircle size={16} aria-hidden="true" /> Messages{msgs.unreadCount > 0 && <b>{msgs.unreadCount} new</b>}
              </button>
            )}
            <ThemeSegment />
            <Socials socials={settings.socials} />
            {settings.contact?.email && <a className="sheet__mail" href={`mailto:${settings.contact.email}`}>{settings.contact.email}</a>}
          </div>
        </div>
      </div>
    </>
  )
}
