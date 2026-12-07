import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { ArrowDown, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { LinkButton, MediaView } from '../Bits'
import { frameRatio } from '../../lib/media'
import Doodle from '../Doodle'
import { pad, toCards, useMedia } from '../../lib/hooks'
import { Shell } from './Shell'

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

export default function RingGallery({ s }) {
  const cards = useMemo(() => toCards(s), [s])
  const st = s.settings || {}
  const N = cards.length
  const stageRef = useRef(null)
  const lightRef = useRef(null)
  const ringRef = useRef(null)
  const cardEls = useRef([])
  const tickEls = useRef([])
  const S = useRef({ travel: 0, target: 0, drag: null, hover: false, act: 0, paused: false, px: 0, py: 0, tx: 0, ty: 0, justDragged: false, snap: 0 })
  const [active, setActive] = useState(0)
  const [open, setOpen] = useState(-1)
  const [origin, setOrigin] = useState({ x: 50, y: 50 })
  const touch = useMedia('(hover: none)')
  const captureWheel = !!st.captureWheel

  useEffect(() => { S.current.paused = open >= 0 }, [open])

  useEffect(() => {
    const stage = stageRef.current
    if (!stage || !N) return
    const M = S.current
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0, last = performance.now(), vis = true, shown = -1, W = 1, H = 1, cw = 240, ch = 160
    const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting }); io.observe(stage)
    const measure = () => {
      W = stage.clientWidth; H = stage.clientHeight
      cw = W < 640 ? W * 0.46 : clamp(W * 0.2, 220, 340)
      ch = cw * 0.68
      stage.style.setProperty('--cw', `${cw}px`); stage.style.setProperty('--ch', `${ch}px`)
    }
    measure()
    const ro = new ResizeObserver(measure); ro.observe(stage)

    // how many cards are on screen at once — kept low so the section breathes
    const D = Math.min(Math.max(N, 3), 5)
    const frame = (now) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      if (!vis) return
      if (!M.drag && !M.hover && !M.paused && st.autoDrift !== false && !reduce && now - M.act > 2400) M.target += dt * 0.13
      M.travel += (M.target - M.travel) * (1 - Math.exp(-dt * (M.drag ? 16 : 5.5)))
      M.px += (M.tx - M.px) * (1 - Math.exp(-dt * 4)); M.py += (M.ty - M.py) * (1 - Math.exp(-dt * 4))

      const R = W < 640 ? Math.min(W * 0.28, H * 0.26) : Math.min(W * 0.2, H * 0.3)
      const ax = W < 640 ? 1.0 : 1.2, ay = 0.9
      const base = (196 * Math.PI) / 180
      for (let i = 0; i < N; i++) {
        const el = cardEls.current[i]; if (!el) continue
        let p = (((i - M.travel) % N) + N) % N
        if (p > N - 0.8) p -= N
        const d = p / D
        if (d > 1.02) { if (el.dataset.v !== '0') { el.style.visibility = 'hidden'; el.dataset.v = '0' } continue }
        if (el.dataset.v !== '1') { el.style.visibility = 'visible'; el.dataset.v = '1' }
        const dd = clamp(d, -0.4, 1)
        const near = Math.max(dd, 0)
        const r = R * Math.pow(1 - near, 1.45) + (dd < 0 ? -dd * R * 0.85 : 0)
        const ang = base + dd * 2.15 * Math.PI
        const x = Math.cos(ang) * r * ax + M.px * 26 * (1 - near * 0.6)
        const y = Math.sin(ang) * r * ay + M.py * 18 * (1 - near * 0.6)
        const sc = (0.3 + 0.7 * Math.pow(1 - near, 0.8)) * (dd < 0 ? 1 - dd * 0.5 : 1)
        const op = dd < 0 ? 1 - (-dd / 0.4) * 0.95 : near > 0.6 ? Math.max(0, (1 - near) / 0.4) : 1
        const ry = clamp(-x / R, -1.2, 1.2) * 16, rx = clamp(y / R, -1.2, 1.2) * -12
        el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${sc.toFixed(3)}) rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg) rotateZ(${(Math.sin(ang) * 4).toFixed(1)}deg)`
        el.style.opacity = op.toFixed(3)
        el.style.zIndex = String(Math.round(200 - dd * 190))
        el.tabIndex = Math.abs(dd) < 0.12 ? 0 : -1
      }
      if (lightRef.current) lightRef.current.style.transform = `translate3d(${M.px * 38}px,${M.py * 28}px,0)`
      const a = ((Math.round(M.travel) % N) + N) % N
      if (a !== shown) { shown = a; setActive(a) }
      tickEls.current.forEach((t, i) => {
        if (!t) return
        let dist = Math.abs(i - (((M.travel % N) + N) % N)); dist = Math.min(dist, N - dist)
        t.style.setProperty('--k', Math.exp(-dist * dist * 0.9).toFixed(3))
      })
    }
    raf = requestAnimationFrame(frame)

    const rect = () => stage.getBoundingClientRect()
    // Drag: decide the axis after a few pixels. Sideways travels the ring; up/down scrolls the page
    // (touch scrolls natively thanks to `touch-action: pan-y`; a mouse drag scrolls it here).
    const onDown = (e) => { if (e.button > 0) return; M.act = performance.now(); M.drag = { x: e.clientX, y: e.clientY, ly: e.clientY, t: M.target, moved: 0, axis: null, id: e.pointerId, type: e.pointerType } }
    const onMove = (e) => {
      const r = rect()
      M.tx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1); M.ty = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1)
      const D0 = M.drag
      if (!D0 || D0.id !== e.pointerId) return
      const dx = e.clientX - D0.x, dy = e.clientY - D0.y
      if (!D0.axis && Math.hypot(dx, dy) > 7) D0.axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y'
      if (D0.axis === 'x') {
        D0.moved = Math.max(D0.moved, Math.abs(dx))
        M.target = D0.t - dx * 0.0062; M.act = performance.now()
      } else if (D0.axis === 'y') {
        D0.moved = Math.max(D0.moved, Math.abs(dy))
        if (D0.type === 'mouse') window.scrollBy(0, D0.ly - e.clientY)
        D0.ly = e.clientY
      }
    }
    const onUp = () => {
      const D0 = M.drag
      if (!D0) return
      if (D0.moved > 6) M.justDragged = true
      M.drag = null
      if (D0.axis === 'x') M.target = Math.round(M.target)
      M.act = performance.now()
    }
    const onLeave = () => { M.tx = 0; M.ty = 0 }
    // Wheel / trackpad. Sideways always travels the ring. Up/down only travels it when "Mouse wheel
    // travels the ring" is on AND the gallery fills the screen, and it lets go at the first / last
    // card so the page keeps scrolling. Otherwise the page scrolls as normal.
    let wheelLock = 0 // after hitting an end, let the page have the wheel for a moment
    const onWheel = (e) => {
      if (e.ctrlKey) return // pinch-zoom
      const horiz = Math.abs(e.deltaX) > Math.abs(e.deltaY)
      let d = 0
      if (horiz) d = e.deltaX
      else if (e.shiftKey) d = e.deltaY
      else if (captureWheel) {
        const r = rect()
        const fills = Math.abs(r.top) < Math.max(60, r.height * 0.12) && r.bottom >= innerHeight - Math.max(60, r.height * 0.12)
        if (!fills || performance.now() < wheelLock) return
        if (M.target < -0.5 || M.target > N - 0.5) { const w = ((Math.round(M.target) % N) + N) % N; M.travel += w - Math.round(M.target); M.target = w }
        const idx = Math.round(M.target)
        const atStart = idx <= 0 && e.deltaY < 0
        const atEnd = idx >= N - 1 && e.deltaY > 0
        if (atStart || atEnd) { wheelLock = performance.now() + 450; return }
        d = e.deltaY
      }
      if (!d) return
      e.preventDefault()
      const clampV = !horiz && captureWheel && !e.shiftKey
      const now = performance.now()
      M.act = now
      // a mouse-wheel notch (big delta / line mode) = exactly one card; trackpads glide and snap
      if (e.deltaMode === 1 || Math.abs(d) >= 50) {
        if (now - (M.lastStep || 0) > 140) {
          M.lastStep = now
          M.target = Math.round(M.target) + Math.sign(d)
          if (clampV) M.target = clamp(M.target, 0, N - 1)
        }
        return
      }
      M.target += d * 0.0045
      if (clampV) M.target = clamp(M.target, 0, N - 1)
      clearTimeout(M.snap)
      M.snap = setTimeout(() => { M.target = d > 0 ? Math.ceil(M.target - 0.3) : Math.floor(M.target + 0.3); if (clampV) M.target = clamp(M.target, 0, N - 1) }, 140)
    }
    const onKey = (e) => {
      if (e.target !== stage) return
      const k = e.key
      if (k === 'ArrowRight' || k === 'ArrowDown') { e.preventDefault(); M.target = Math.round(M.target) + 1 }
      else if (k === 'ArrowLeft' || k === 'ArrowUp') { e.preventDefault(); M.target = Math.round(M.target) - 1 }
      else if (k === 'Enter') setOpen(((Math.round(M.travel) % N) + N) % N)
      M.act = performance.now()
    }
    stage.addEventListener('pointerdown', onDown); stage.addEventListener('pointermove', onMove); stage.addEventListener('pointerleave', onLeave)
    stage.addEventListener('wheel', onWheel, { passive: false }); stage.addEventListener('keydown', onKey)
    window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp)
    return () => {
      cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); clearTimeout(M.snap)
      stage.removeEventListener('pointerdown', onDown); stage.removeEventListener('pointermove', onMove); stage.removeEventListener('pointerleave', onLeave)
      stage.removeEventListener('wheel', onWheel); stage.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp)
    }
  }, [N, captureWheel, st.autoDrift])

  const go = (delta) => { const M = S.current; M.target = Math.round(M.target) + delta; M.act = performance.now() }
  const goTo = (i) => {
    const M = S.current
    let diff = i - (((Math.round(M.target) % N) + N) % N)
    if (diff > N / 2) diff -= N; if (diff < -N / 2) diff += N
    M.target = Math.round(M.target) + diff; M.act = performance.now()
  }
  const openCard = (i, e) => {
    const M = S.current
    if (M.justDragged) { M.justDragged = false; return }
    const r = e.currentTarget.getBoundingClientRect()
    setOrigin({ x: ((r.left + r.width / 2) / innerWidth) * 100, y: ((r.top + r.height / 2) / innerHeight) * 100 })
    setOpen(i)
  }
  const cur = cards[active]

  if (!N) return <Shell s={s}><div className="wrap"><p className="empty">Add projects or media to this section from the admin panel.</p></div></Shell>
  return (
    <section className={`ring ring--${st.height || 'tall'}`} data-theme={undefined}>
      <div className="ring__stage" ref={stageRef} tabIndex={0} role="group" aria-roledescription="carousel" aria-label={`${s.title || 'Projects'}. Use arrow keys to travel, Enter to open.`}>
        <div className="ring__light" ref={lightRef} aria-hidden="true"><i className="ring__rays" /><i className="ring__core" /></div>

        <header className="ring__head">
          {s.subtitle && <p className="t-sub">{s.subtitle}<Doodle name="underline" /></p>}
          {s.title && <h2>{s.title}</h2>}
          {s.buttonLink && <LinkButton variant="ghost" to={s.buttonLink}>{s.buttonLabel || 'Visit'}</LinkButton>}
        </header>

        <div className="ring__cards" ref={ringRef}>
          {cards.map((c, i) => (
            <button key={c.id || i} type="button" className="ringcard" ref={(el) => (cardEls.current[i] = el)} onClick={(e) => openCard(i, e)}
              style={{ '--pa': c.accent || 'var(--accent)' }} aria-label={`Open ${c.title}`}>
              <MediaView media={{ url: c.image, kind: c.kind }} alt="" className="ringcard__img" />
              <span className="ringcard__chip"><i />{c.title}</span>
            </button>
          ))}
        </div>

        <div className="ring__hud">
          <p className="ring__count" aria-live="polite"><b>{pad(active + 1)}</b> / {pad(N)}</p>
          <h3 className="ring__title" key={active}><i style={{ background: cur?.accent || 'var(--accent)' }} />{cur?.title}</h3>
          <p className="ring__meta" key={`m${active}`}>{[cur?.subtitle, cur?.project?.category, cur?.project?.year].filter(Boolean).join(' · ')}</p>
          <p className="ring__hint"><span />{touch ? 'Swipe sideways to travel · tap a card to open' : captureWheel ? 'Scroll or drag sideways to travel · keep scrolling to continue' : 'Drag sideways (or Shift + scroll) to travel · click a card to open'}</p>
        </div>

        <div className="ring__nav">
          <button type="button" className="icon-btn" onClick={() => go(-1)} aria-label="Previous project"><ChevronLeft size={20} /></button>
          <button type="button" className="icon-btn" onClick={() => go(1)} aria-label="Next project"><ChevronRight size={20} /></button>
        </div>
        <div className="ring__ruler" role="group" aria-label="Jump to project">
          {cards.slice(0, 48).map((c, i) => <button key={i} type="button" ref={(el) => (tickEls.current[i] = el)} onClick={() => goTo(i)} aria-label={`Go to ${c.title}`} className={i === active ? 'is-on' : ''} />)}
        </div>
        {captureWheel && <button type="button" className="ring__down" onClick={() => stageRef.current?.parentElement?.nextElementSibling?.scrollIntoView({ behavior: 'smooth' })} aria-label="Continue to the next section"><ArrowDown size={18} /></button>}
      </div>

      {open >= 0 && <Detail cards={cards} index={open} origin={origin} onIndex={(i) => { setOpen(i); goTo(i) }} onClose={() => setOpen(-1)} />}
    </section>
  )
}

function Detail({ cards, index, origin, onIndex, onClose }) {
  const c = cards[index]
  const p = c.project
  const closeRef = useRef(null)
  const [mi, setMi] = useState(0)
  const N = cards.length
  const media = p?.media?.length ? p.media : [{ url: c.image, kind: c.kind }]
  useEffect(() => setMi(0), [index])
  useEffect(() => {
    const prev = document.activeElement
    closeRef.current?.focus()
    document.body.style.overflow = 'hidden'
    const key = (e) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowRight') onIndex((index + 1) % N)
      else if (e.key === 'ArrowLeft') onIndex((index - 1 + N) % N)
    }
    window.addEventListener('keydown', key)
    return () => { window.removeEventListener('keydown', key); document.body.style.overflow = ''; prev?.focus?.() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index])
  return createPortal(
    <div className="detail" role="dialog" aria-modal="true" aria-label={c.title} style={{ '--ox': `${origin.x}%`, '--oy': `${origin.y}%`, '--pa': c.accent || 'var(--accent)' }}>
      <button type="button" className="detail__scrim" tabIndex={-1} onClick={onClose} aria-label="Close" />
      <div className="detail__panel">
        <button type="button" ref={closeRef} className="icon-btn detail__close" onClick={onClose} aria-label="Close"><X size={20} /></button>
        <div className="detail__media">
          <div className="detail__frame" style={{ '--r': frameRatio(media[mi]).toFixed(3) }}><MediaView media={media[mi]} alt={c.title} play eager fit="contain" className="detail__img" /></div>
          {media.length > 1 && (
            <div className="detail__thumbs">
              {media.map((m, i) => <button key={i} type="button" className={i === mi ? 'is-on' : ''} onClick={() => setMi(i)} aria-label={`Show image ${i + 1}`}><MediaView media={m} alt="" /></button>)}
            </div>
          )}
        </div>
        <div className="detail__info">
          <p className="detail__case"><i />{p ? `Case ${pad(index + 1)} / ${pad(N)}` : `Image ${pad(index + 1)} / ${pad(N)}`}{p?.year ? ` · ${p.year}` : ''}</p>
          <h3 className="detail__title">{c.title}</h3>
          {c.subtitle && <p className="detail__sub t-sub">{c.subtitle}</p>}
          {p?.description && <p className="detail__desc">{p.description}</p>}
          {p?.stats?.length > 0 && <dl className="detail__stats">{p.stats.map((x, i) => <div key={i}><dt>{x.value}</dt><dd>{x.label}</dd></div>)}</dl>}
          {p?.details?.length > 0 && <dl className="detail__rows">{p.details.map((x, i) => <div key={i}><dt>{x.label}</dt><dd>{x.value}</dd></div>)}</dl>}
          <div className="detail__actions">
            {p?.slug && <Link className="btn btn--primary" to={`/work/${p.slug}`}><span>Full case study</span></Link>}
            {p?.link && <LinkButton variant="ghost" to={p.link}>{p.linkLabel || 'Visit'}</LinkButton>}
            <span className="detail__arrows">
              <button type="button" className="icon-btn" onClick={() => onIndex((index - 1 + N) % N)} aria-label="Previous project"><ChevronLeft size={18} /></button>
              <button type="button" className="icon-btn" onClick={() => onIndex((index + 1) % N)} aria-label="Next project"><ChevronRight size={18} /></button>
            </span>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
