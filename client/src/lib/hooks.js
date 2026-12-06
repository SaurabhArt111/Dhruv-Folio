import { useEffect, useRef, useState } from 'react'

export function useInView(opts = { rootMargin: '0px 0px -12% 0px' }) {
  const ref = useRef(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || seen) return
    if (!('IntersectionObserver' in window)) { setSeen(true); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect() } }, opts)
    io.observe(el)
    return () => io.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seen])
  return [ref, seen]
}
export function useMedia(q) {
  const [m, setM] = useState(() => typeof matchMedia !== 'undefined' && matchMedia(q).matches)
  useEffect(() => {
    const mq = matchMedia(q); const f = () => setM(mq.matches)
    mq.addEventListener('change', f); f()
    return () => mq.removeEventListener('change', f)
  }, [q])
  return m
}
export function useDocTitle(title, desc) {
  useEffect(() => {
    if (title) document.title = title
    if (desc !== undefined) {
      let m = document.querySelector('meta[name=description]')
      if (!m) { m = document.createElement('meta'); m.name = 'description'; document.head.appendChild(m) }
      m.content = desc
    }
  }, [title, desc])
}
export const pad = (n) => String(n).padStart(2, '0')
export const isExternal = (u = '') => /^(https?:)?\/\//i.test(u) || u.startsWith('mailto:') || u.startsWith('tel:')
/** Section → flat list of cards (used by ring / glitch / stacked) */
export function toCards(s) {
  if (s.source === 'media') return (s.media || []).map((m) => ({ id: m._id, title: m.title, subtitle: '', accent: '', image: m.url, kind: m.kind }))
  return (s.projects || []).filter((p) => p.cover).map((p) => ({ id: p._id, slug: p.slug, title: p.title, subtitle: p.subtitle, accent: p.accent, image: p.cover.url, kind: p.cover.kind, project: p }))
}
