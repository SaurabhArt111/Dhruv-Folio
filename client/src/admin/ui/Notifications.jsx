import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bell, BellRing, CornerDownRight, Mail } from 'lucide-react'
import { adm, auth } from '../../lib/api'
import { liveStream } from '../../lib/stream'
import { ap } from '../../lib/adminPath'
import { useAuth } from '../../context/AuthContext'
import { useToast } from './Toast'
import { fmtDate } from './Bits'

const Ctx = createContext({ unread: 0, items: [], refresh: () => {}, live: false, typing: {}, online: {} })
export const useAdminNotifications = () => useContext(Ctx)
const POLL_MS = 30000
const POLL_LIVE = 120000

/** Polls the server for new enquiries and follow-ups while the admin is open.
 *  New activity → in-app toast, a count in the tab title, and (if allowed) a desktop notification. */
export function NotificationsProvider({ children }) {
  const { admin } = useAuth()
  const { toast } = useToast()
  const [state, setState] = useState({ unread: 0, items: [] })
  const seen = useRef(null) // ids+timestamps already announced
  const [live, setLive] = useState(false)
  const [typing, setTyping] = useState({}) // enquiry id -> expiry
  const [online, setOnline] = useState({}) // enquiry id -> visitor has the site open
  const refresh = useCallback(async () => {
    if (!admin) return
    try {
      const r = await adm('/enquiries/notifications')
      const keys = r.items.map((i) => `${i._id}:${i.at}`)
      if (seen.current) {
        const fresh = r.items.filter((i, n) => !seen.current.has(keys[n]))
        fresh.slice(0, 3).forEach((i) => {
          const msg = i.kind === 'follow-up' ? `${i.name} wrote back` : `New enquiry from ${i.name}`
          toast(msg, 'info')
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && document.visibilityState !== 'visible') {
            try { new Notification(msg, { body: i.snippet, tag: String(i._id) }) } catch { /* some browsers need a service worker */ }
          }
        })
      }
      seen.current = new Set(keys)
      setState(r)
    } catch { /* offline or signed out: try again next tick */ }
  }, [admin, toast])

  // live stream: new enquiries / follow-ups / visitor typing / visitor online
  useEffect(() => {
    if (!admin) { setLive(false); return undefined }
    return liveStream('/api/admin/enquiries/events', { headers: { Authorization: `Bearer ${auth.get()}` } }, {
      onState: setLive,
      onEvent: (name, data) => {
        window.dispatchEvent(new CustomEvent('folio:enquiry-live', { detail: { name, ...data } }))
        if (name === 'message') { setTyping((t) => ({ ...t, [data.id]: 0 })); refresh() }
        else if (name === 'typing') setTyping((t) => ({ ...t, [data.id]: data.on ? Date.now() + 6000 : 0 }))
        else if (name === 'presence') setOnline((o) => ({ ...o, [data.id]: data.online }))
      },
    })
  }, [admin, refresh])
  useEffect(() => {
    if (!Object.values(typing).some(Boolean)) return undefined
    const t = setInterval(() => setTyping((m) => {
      const now = Date.now(); let ch = false; const n = { ...m }
      for (const k in n) if (n[k] && n[k] < now) { n[k] = 0; ch = true }
      return ch ? n : m
    }), 1000)
    return () => clearInterval(t)
  }, [typing])

  useEffect(() => {
    if (!admin) { seen.current = null; setState({ unread: 0, items: [] }); return }
    refresh()
    const t = setInterval(refresh, live ? POLL_LIVE : POLL_MS)
    const vis = () => document.visibilityState === 'visible' && refresh()
    document.addEventListener('visibilitychange', vis)
    window.addEventListener('folio:enquiries-changed', refresh)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', vis); window.removeEventListener('folio:enquiries-changed', refresh) }
  }, [admin, refresh, live])

  return <Ctx.Provider value={{ ...state, refresh, live, typing, online }}>{children}</Ctx.Provider>
}

export function NotificationBell() {
  const { unread, items } = useAdminNotifications()
  const [open, setOpen] = useState(false)
  const [perm, setPerm] = useState(typeof Notification === 'undefined' ? 'unsupported' : Notification.permission)
  const ref = useRef(null)
  const nav = useNavigate()
  useEffect(() => {
    if (!open) return
    const out = (e) => !ref.current?.contains(e.target) && setOpen(false)
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', out); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', out); document.removeEventListener('keydown', esc) }
  }, [open])
  const Ico = unread ? BellRing : Bell
  return (
    <div className="bell" ref={ref}>
      <button type="button" className={`abtn abtn--icon bell__btn ${unread ? 'is-live' : ''}`} onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={unread ? `${unread} new notifications` : 'Notifications'}>
        <Ico size={18} />{unread > 0 && <b className="bell__n">{unread > 99 ? '99+' : unread}</b>}
      </button>
      {open && (
        <div className="bell__pop" role="dialog" aria-label="Notifications">
          <header><strong>Notifications</strong><small className="muted">{unread ? `${unread} waiting` : 'All caught up'}</small></header>
          <ul>
            {items.map((i) => (
              <li key={`${i._id}${i.at}`}>
                <button type="button" onClick={() => { setOpen(false); nav(`${ap('/enquiries')}?open=${i._id}`) }}>
                  <span className={`bell__i bell__i--${i.kind}`}>{i.kind === 'follow-up' ? <CornerDownRight size={15} /> : <Mail size={15} />}</span>
                  <span className="bell__t">
                    <b>{i.kind === 'follow-up' ? `${i.name} wrote back` : `New enquiry · ${i.name}`}</b>
                    <small>{i.subject ? `${i.subject} — ` : ''}{i.snippet}</small>
                    <time>{fmtDate(i.at)}</time>
                  </span>
                </button>
              </li>
            ))}
            {!items.length && <li className="bell__empty muted">Nothing new. New enquiries and replies from visitors show up here.</li>}
          </ul>
          <footer>
            <Link to={ap('/enquiries')} onClick={() => setOpen(false)}>Open inbox</Link>
            {perm === 'default' && <button type="button" onClick={() => Notification.requestPermission().then(setPerm)}>Turn on desktop alerts</button>}
            {perm === 'granted' && <small className="muted">Desktop alerts on</small>}
            {perm === 'denied' && <small className="muted">Desktop alerts blocked in browser settings</small>}
          </footer>
        </div>
      )}
    </div>
  )
}
