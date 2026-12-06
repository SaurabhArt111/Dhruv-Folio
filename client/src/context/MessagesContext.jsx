import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../lib/api'
import { liveStream, throttle } from '../lib/stream'

/**
 * Visitor-side enquiries, kept only in this browser (localStorage).
 * Each saved enquiry holds its id + a private token from the server, plus a cached copy of the
 * conversation so it can be read even when offline. We poll the server for replies while the
 * site is open; a new reply shows a pop-up and a dot on the Messages button.
 */
const KEY = 'folio_enquiries'
const POLL_LIVE = 60000   // safety net while the live stream is connected
const POLL_OPEN = 5000    // stream down and a chat is open: feel live anyway
const POLL_IDLE = 30000
const Ctx = createContext(null)
export const useMessages = () => useContext(Ctx)

const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : [] } catch { return [] } }
const write = (list) => { try { localStorage.setItem(KEY, JSON.stringify(list)) } catch { /* storage full or private mode */ } }

export function MessagesProvider({ children }) {
  const [list, setList] = useState(read)
  const [panel, setPanel] = useState({ open: false, id: null })
  const listRef = useRef(list)
  listRef.current = list

  const commit = useCallback((fn) => {
    setList((prev) => { const next = fn(prev); write(next); return next })
  }, [])

  // merge server state into the cached entries
  const merge = useCallback((items) => commit((prev) => prev.map((e) => {
    const s = items.find((x) => x.id === e.id)
    if (!s) return e
    if (s.missing) return { ...e, missing: true }
    return { ...e, ...s, missing: false, syncedAt: Date.now() }
  })), [commit])

  const sync = useCallback(async () => {
    const cur = listRef.current.filter((e) => e.token && !e.missing)
    if (!cur.length) return
    try {
      const r = await api('/api/enquiries/threads', { method: 'POST', body: { items: cur.map(({ id, token }) => ({ id, token })) } })
      merge(r.items || [])
    } catch { /* offline: keep showing the cached copy */ }
  }, [merge])

  // ---- live stream: replies, "Seen" and "typing…" arrive instantly while the site is open ----
  const [live, setLive] = useState(false)
  const [typing, setTyping] = useState({}) // id -> expiry time
  const followKey = list.filter((e) => e.token && !e.missing).map((e) => e.id).join(',')
  useEffect(() => {
    const cur = listRef.current.filter((e) => e.token && !e.missing)
    if (!cur.length) { setLive(false); return undefined }
    return liveStream('/api/enquiries/stream', { method: 'POST', body: { items: cur.map(({ id, token }) => ({ id, token })) } }, {
      onState: (up) => { setLive(up); if (up) sync() },
      onEvent: (name, data) => {
        if (name === 'update') {
          merge([data])
          if (data.replies) setTyping((t) => ({ ...t, [data.id]: 0 }))
        } else if (name === 'typing') setTyping((t) => ({ ...t, [data.id]: data.on ? Date.now() + 6000 : 0 }))
      },
    })
  }, [followKey, merge, sync])
  // expire stale "typing…" flags
  useEffect(() => {
    if (!Object.values(typing).some(Boolean)) return undefined
    const t = setInterval(() => setTyping((m) => {
      const now = Date.now(); let changed = false; const n = { ...m }
      for (const k in n) if (n[k] && n[k] < now) { n[k] = 0; changed = true }
      return changed ? n : m
    }), 1000)
    return () => clearInterval(t)
  }, [typing])

  // polling fallback (and safety net)
  useEffect(() => {
    sync()
    const every = live ? POLL_LIVE : panel.open ? POLL_OPEN : POLL_IDLE
    const t = setInterval(() => document.visibilityState === 'visible' && sync(), every)
    const vis = () => document.visibilityState === 'visible' && sync()
    const storage = (e) => { if (e.key === KEY) setList(read()) } // other tabs
    document.addEventListener('visibilitychange', vis)
    window.addEventListener('storage', storage)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', vis); window.removeEventListener('storage', storage) }
  }, [sync, list.length, live, panel.open])

  /** called by the contact form after a successful send */
  const add = useCallback((res, form) => {
    if (!res?.id || !res?.token) return
    const entry = {
      ...(res.enquiry || {}), id: res.id, token: res.token, name: form.name, email: form.email,
      subject: form.subject, createdAt: res.enquiry?.createdAt || new Date().toISOString(),
      thread: res.enquiry?.thread || [{ from: 'you', text: form.message, at: new Date().toISOString() }],
      replies: 0, seenReplies: 0, dismissedReplies: 0,
    }
    commit((prev) => [entry, ...prev.filter((e) => e.id !== res.id)])
  }, [commit])

  const markSeen = useCallback((id) => commit((prev) => prev.map((e) => (e.id === id ? { ...e, seenReplies: e.replies || 0, dismissedReplies: e.replies || 0 } : e))), [commit])
  const dismiss = useCallback((id) => commit((prev) => prev.map((e) => (e.id === id ? { ...e, dismissedReplies: e.replies || 0 } : e))), [commit])
  const remove = useCallback((id) => commit((prev) => prev.filter((e) => e.id !== id)), [commit])

  const followUp = useCallback(async (id, message) => {
    const e = listRef.current.find((x) => x.id === id)
    if (!e) throw new Error('Not found')
    const temp = { from: 'you', text: message, at: new Date().toISOString(), pending: true }
    commit((prev) => prev.map((x) => (x.id === id ? { ...x, thread: [...(x.thread || []), temp], seen: false } : x)))
    try {
      const r = await api(`/api/enquiries/${id}/messages`, { method: 'POST', body: { token: e.token, message } })
      merge([r.enquiry])
      return r
    } catch (err) {
      commit((prev) => prev.map((x) => (x.id === id ? { ...x, thread: (x.thread || []).map((m) => (m === temp || (m.pending && m.text === message) ? { ...m, pending: false, failed: true } : m)) } : x)))
      throw err
    }
  }, [commit, merge])

  // tell the studio "typing…" (throttled; never blocks the UI)
  const typingPing = useRef(throttle((id, token) => { api(`/api/enquiries/${id}/typing`, { method: 'POST', body: { token } }).catch(() => {}) }, 2500))
  const sendTyping = useCallback((id) => { const e = listRef.current.find((x) => x.id === id); if (e?.token) typingPing.current(id, e.token) }, [])

  const openPanel = useCallback((id = null) => {
    setPanel({ open: true, id })
    if (id) markSeen(id)
    sync()
  }, [markSeen, sync])
  const closePanel = useCallback(() => setPanel((p) => ({ ...p, open: false })), [])
  const selectThread = useCallback((id) => { setPanel({ open: true, id }); if (id) markSeen(id) }, [markSeen])

  const unread = list.filter((e) => (e.replies || 0) > (e.seenReplies || 0))
  // a pop-up appears for the newest unread reply that hasn't been dismissed
  const popup = unread.filter((e) => (e.replies || 0) > (e.dismissedReplies || 0))
    .sort((a, b) => new Date(b.lastReplyAt || 0) - new Date(a.lastReplyAt || 0))[0] || null
  const last = list[0]

  const value = useMemo(() => ({
    list, unread, unreadCount: unread.length, popup, panel, last,
    live, typing, sendTyping,
    add, sync, followUp, markSeen, dismiss, remove, openPanel, closePanel, selectThread,
  }), [list, unread, popup, panel, last, live, typing, sendTyping, add, sync, followUp, markSeen, dismiss, remove, openPanel, closePanel, selectThread])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
