import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Archive, ArrowLeft, CornerDownRight, Download, Mail, Search, Send, Smartphone, Trash2 } from 'lucide-react'
import { adm, auth } from '../lib/api'
import { throttle } from '../lib/stream'
import { PageHead, Toggle, fmtDate } from './ui/Bits'
import { useToast } from './ui/Toast'
import { useAdminNotifications } from './ui/Notifications'
import { useSite } from '../context/SiteContext'

const FILTERS = [['all', 'All'], ['new', 'New'], ['read', 'Read'], ['replied', 'Replied'], ['archived', 'Archived']]

export async function downloadAuthed(path, filename) {
  const r = await fetch(path, { headers: { Authorization: `Bearer ${auth.get()}` } })
  if (!r.ok) throw new Error('Download failed')
  const url = URL.createObjectURL(await r.blob())
  Object.assign(document.createElement('a'), { href: url, download: filename }).click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

/** Original message, visitor follow-ups and your replies, in time order. */
const threadOf = (e) => [
  { from: 'them', text: e.message, at: e.createdAt, first: true },
  ...(e.clientMessages || []).map((m) => ({ from: 'them', text: m.message, at: m.sentAt })),
  ...(e.responses || []).map((m) => ({ from: 'you', text: m.message, at: m.sentAt, via: m.via })),
].sort((a, b) => new Date(a.at) - new Date(b.at))

export default function Enquiries() {
  const { toast, confirm } = useToast()
  const { settings } = useSite()
  const { refresh: refreshBell, items: fresh, live, typing, online } = useAdminNotifications()
  const [params, setParams] = useSearchParams()
  const [data, setData] = useState({ items: [], counts: {} })
  const [status, setStatus] = useState('all')
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(null)
  const [reply, setReply] = useState('')
  // chat replies are not emailed by default (one email per chat line would be spam)
  const [sendMail, setSendMailRaw] = useState(() => { try { return localStorage.getItem('adm_reply_email') === '1' } catch { return false } })
  const setSendMail = (v) => { setSendMailRaw(v); try { localStorage.setItem('adm_reply_email', v ? '1' : '0') } catch { /* noop */ } }
  const [pending, setPending] = useState([]) // optimistic replies
  const selRef = useRef(null)
  const endRef = useRef(null)
  const load = useCallback(() => adm(`/enquiries?status=${status}&q=${encodeURIComponent(q)}`).then(setData), [status, q])
  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t) }, [load])
  // reload the list when the bell sees new activity
  const freshKey = fresh.map((i) => `${i._id}${i.at}`).join()
  useEffect(() => { if (freshKey) load() }, [freshKey]) // eslint-disable-line react-hooks/exhaustive-deps

  const changed = () => { load(); refreshBell() }
  selRef.current = sel

  // live: a visitor message on the open thread appears straight away (and is marked read, so they see "Seen")
  const reloadSel = useCallback(async () => {
    const cur = selRef.current
    if (!cur) return
    try {
      let e = await adm(`/enquiries/${cur._id}`)
      if (e.status === 'new') e = await adm(`/enquiries/${cur._id}`, { method: 'PATCH', body: { status: 'read' } })
      if (selRef.current?._id === e._id) setSel(e)
      refreshBell()
    } catch { /* deleted */ }
  }, [refreshBell])
  useEffect(() => {
    const on = (ev) => { const d = ev.detail; if (d.name === 'message') { load(); if (d.id === selRef.current?._id) reloadSel() } }
    window.addEventListener('folio:enquiry-live', on)
    return () => window.removeEventListener('folio:enquiry-live', on)
  }, [load, reloadSel])
  // no live connection: keep the open conversation fresh by polling
  useEffect(() => {
    if (live || !sel?._id) return undefined
    const t = setInterval(() => document.visibilityState === 'visible' && reloadSel(), 6000)
    return () => clearInterval(t)
  }, [live, sel?._id, reloadSel])
  const typingPing = useRef(throttle((id) => { adm(`/enquiries/${id}/typing`, { method: 'POST', body: {} }).catch(() => {}) }, 2500))
  const open = useCallback(async (e) => {
    setSel(e); setReply(''); setPending([])
    if (e.status === 'new') { const r = await adm(`/enquiries/${e._id}`, { method: 'PATCH', body: { status: 'read' } }); setSel(r); load(); refreshBell() }
  }, [load, refreshBell])

  // ?open=<id> from the bell or the dashboard
  const want = params.get('open')
  useEffect(() => {
    if (!want) return
    adm(`/enquiries/${want}`).then(open).catch(() => toast('That enquiry no longer exists', 'err')).finally(() => setParams({}, { replace: true }))
  }, [want]) // eslint-disable-line react-hooks/exhaustive-deps

  const setSt = async (st) => { const r = await adm(`/enquiries/${sel._id}`, { method: 'PATCH', body: { status: st } }); setSel(r); changed() }
  const del = async () => { if (await confirm('Delete this enquiry permanently? The sender will no longer see it in their Messages.')) { await adm(`/enquiries/${sel._id}`, { method: 'DELETE' }); setSel(null); toast('Deleted'); changed() } }
  const send = async (text = reply) => {
    const msg = text.trim()
    if (!msg || !sel) return
    const id = sel._id
    const tmp = { k: Date.now() + Math.random(), text: msg, at: new Date().toISOString() }
    setPending((p) => [...p, tmp]); setReply('')
    try {
      const r = await adm(`/enquiries/${id}/reply`, { method: 'POST', body: { message: msg, sendEmail: sendMail } })
      if (selRef.current?._id === id) setSel(r.enquiry)
      setPending((p) => p.filter((x) => x.k !== tmp.k))
      if (r.emailed) toast('Sent, and a copy is on its way by email')
      changed()
    } catch (e) {
      setPending((p) => p.map((x) => (x.k === tmp.k ? { ...x, failed: true } : x)))
      toast(e.message, 'err')
    }
  }
  const total = Object.values(data.counts).reduce((a, b) => a + b, 0)
  const thread = useMemo(() => (sel ? threadOf(sel) : []), [sel])
  const theyType = sel && typing[sel._id] > Date.now()
  const isOnline = sel && (online[sel._id] ?? sel.online)
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [thread.length, pending.length, theyType])
  const me = (settings.designerName || 'You').split(' ')[0]

  return (
    <>
      <PageHead title="Enquiries" sub={`${total} conversation${total === 1 ? '' : 's'} from your contact form.`}>
        <button className="abtn" onClick={() => downloadAuthed('/api/admin/enquiries/export.csv', 'enquiries.csv').catch((e) => toast(e.message, 'err'))}><Download size={16} /> Export CSV</button>
      </PageHead>
      <div className="toolbar">
        <div className="seg-a">{FILTERS.map(([v, l]) => <button key={v} className={status === v ? 'is-on' : ''} onClick={() => setStatus(v)}>{l}{v !== 'all' && data.counts[v] ? <b>{data.counts[v]}</b> : null}</button>)}</div>
        <div className="searchbar"><Search size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, message…" /></div>
      </div>
      <div className={`inbox ${sel ? 'has-sel' : ''}`}>
        <ul className="inbox__list">
          {data.items.map((e) => {
            const follow = e.clientMessages?.length > 0
            const last = follow ? e.clientMessages[e.clientMessages.length - 1].message : e.message
            return (
              <li key={e._id}><button className={`${sel?._id === e._id ? 'is-on' : ''} ${e.status === 'new' ? 'is-new' : ''}`} onClick={() => open(e)}>
                <span><b>{e.name}</b><em className={`pill pill--${e.status}`}>{e.status}</em>{follow && e.status === 'new' && <em className="pill pill--follow">follow-up</em>}</span>
                <small>{e.subject || 'General enquiry'}</small><small className="muted">{follow && <CornerDownRight size={12} />} {last.slice(0, 70)}</small>
                <time>{fmtDate(e.lastActivityAt || e.createdAt)}{(e.responses?.length || follow) ? ` · ${1 + (e.clientMessages?.length || 0) + (e.responses?.length || 0)} messages` : ''}</time>
              </button></li>
            )
          })}
          {!data.items.length && <li className="muted">No messages here.</li>}
        </ul>
        {sel ? (
          <article className="inbox__view panel">
            <button className="back inbox__back" onClick={() => setSel(null)}><ArrowLeft size={16} /> Inbox</button>
            <header>
              <h2>{sel.name} <span className={`presence ${isOnline ? 'is-on' : ''}`}>{isOnline ? 'On the site now' : 'Offline'}</span></h2>
              <a href={`mailto:${sel.email}?subject=${encodeURIComponent(`Re: ${sel.subject || 'your enquiry'}`)}`}><Mail size={15} /> {sel.email}</a>
              <p className="muted small">{fmtDate(sel.createdAt)}{sel.subject ? ` · ${sel.subject}` : ''}{sel.budget ? ` · Budget: ${sel.budget}` : ''}</p>
            </header>
            <ol className="thread">
              {thread.map((m, i) => (
                <li key={i} className={`bubble bubble--${m.from}`}>
                  <small>{m.from === 'you' ? `${me} (you)` : sel.name.split(' ')[0]} · {fmtDate(m.at)}{m.from === 'you' ? ` · ${m.via === 'email' ? 'emailed + on site' : 'on site'}` : m.first ? '' : ' · follow-up'}</small>
                  <p>{m.text}</p>
                </li>
              ))}
              {pending.map((m) => (
                <li key={m.k} className={`bubble bubble--you ${m.failed ? 'is-failed' : 'is-pending'}`}>
                  <small>{m.failed ? <button type="button" className="linkish" onClick={() => { setPending((p) => p.filter((x) => x.k !== m.k)); send(m.text) }}>Not sent · retry</button> : 'Sending…'}</small>
                  <p>{m.text}</p>
                </li>
              ))}
              {theyType && <li className="bubble bubble--them bubble--typing" aria-label={`${sel.name} is typing`}><i /><i /><i /></li>}
              <li ref={endRef} aria-hidden="true" />
            </ol>
            <div className="replybox">
              <textarea rows={3} value={reply} placeholder={`Message ${sel.name.split(' ')[0]}…`}
                onChange={(e) => { setReply(e.target.value); if (e.target.value.trim()) typingPing.current(sel._id) }}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send() } }} />
              <p className="muted small replybox__note"><Smartphone size={14} /> {isOnline ? <>{sel.name.split(' ')[0]} has the site open, so your message appears for them instantly.</> : <>{sel.name.split(' ')[0]} will see this under <b>Messages</b> on the site (with a notification) next time they visit.</>} <span className="replybox__keys">Enter to send · Shift+Enter for a new line</span></p>
              <div className="row row--between row--wrap">
                <Toggle checked={sendMail} onChange={setSendMail} label="Also email a copy (needs SMTP in server/.env)" />
                <div className="row">
                  <a className="abtn" href={`mailto:${sel.email}?subject=${encodeURIComponent(`Re: ${sel.subject || 'your enquiry'}`)}&body=${encodeURIComponent(reply)}`}>Open in mail app</a>
                  <button className="abtn abtn--primary" disabled={!reply.trim()} onClick={() => send()}><Send size={15} /> Send</button>
                </div>
              </div>
            </div>
            <div className="row row--wrap inbox__act">
              {['new', 'read', 'replied'].map((st) => <button key={st} className={`abtn abtn--sm ${sel.status === st ? 'is-on' : ''}`} onClick={() => setSt(st)}>Mark {st}</button>)}
              <button className="abtn abtn--sm" onClick={() => setSt(sel.status === 'archived' ? 'read' : 'archived')}><Archive size={14} /> {sel.status === 'archived' ? 'Unarchive' : 'Archive'}</button>
              <button className="abtn abtn--sm abtn--danger" onClick={del}><Trash2 size={14} /> Delete</button>
            </div>
          </article>
        ) : <div className="inbox__empty muted">Select a message to read it.</div>}
      </div>
    </>
  )
}
