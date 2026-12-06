import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { ArrowLeft, Bell, MessageCircle, Send, Smartphone, Trash2, X } from 'lucide-react'
import { useMessages } from '../context/MessagesContext'
import { useSite } from '../context/SiteContext'

const dayOf = (d) => new Date(d).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
const timeOf = (d) => new Date(d).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
const when = (d) => (d ? new Date(d).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '')
const first = (n = '') => n.split(' ')[0]

function Avatar({ size = 36 }) {
  const { settings } = useSite()
  const url = settings.designerImage?.url
  return url
    ? <img className="msg-av" src={url} alt="" style={{ width: size, height: size }} />
    : <span className="msg-av msg-av--ph" style={{ width: size, height: size }}>{(settings.designerName || 'D')[0]}</span>
}

/** Dock button: only shown once this visitor has sent an enquiry from this device. */
export function MessagesButton({ className = '' }) {
  const { list, unreadCount, openPanel, unread } = useMessages()
  if (!list.length) return null
  return (
    <button type="button" className={`icon-btn msg-btn ${unreadCount ? 'has-new' : ''} ${className}`} onClick={() => openPanel(unread[0]?.id || null)}
      aria-label={unreadCount ? `Messages: ${unreadCount} new repl${unreadCount === 1 ? 'y' : 'ies'}` : 'Messages'} title="Messages">
      <MessageCircle size={18} aria-hidden="true" />{unreadCount > 0 && <b className="msg-btn__dot">{unreadCount}</b>}
    </button>
  )
}

/** Pop-up shown when the designer has replied. "Later" hides it; the nav button keeps a dot until read. */
export function ReplyPopup() {
  const { popup, openPanel, dismiss, panel } = useMessages()
  const { settings } = useSite()
  if (!popup || panel.open) return null
  const last = [...(popup.thread || [])].reverse().find((m) => m.from === 'studio')
  return createPortal(
    <div className="reply-pop" role="status" aria-live="polite">
      <Avatar size={42} />
      <div className="reply-pop__t">
        <p className="reply-pop__h"><Bell size={14} aria-hidden="true" /> {first(settings.designerName) || 'The studio'} replied to your enquiry</p>
        {last && <p className="reply-pop__s">{last.text.slice(0, 140)}{last.text.length > 140 ? '…' : ''}</p>}
        <div className="reply-pop__a">
          <button type="button" className="btn btn--primary btn--sm" onClick={() => openPanel(popup.id)}><span>Read reply</span></button>
          <button type="button" className="reply-pop__later" onClick={() => dismiss(popup.id)}>Later</button>
        </div>
      </div>
      <button type="button" className="reply-pop__x" onClick={() => dismiss(popup.id)} aria-label="Hide notification"><X size={16} /></button>
    </div>,
    document.body,
  )
}

/** Side panel with every enquiry sent from this device and its conversation. */
export function MessagesPanel() {
  const { list, panel, closePanel, selectThread, markSeen, followUp, remove, live, typing, sendTyping } = useMessages()
  const { settings } = useSite()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const endRef = useRef(null)
  const closeRef = useRef(null)
  const active = panel.id ? list.find((e) => e.id === panel.id) : list.length === 1 ? list[0] : null

  useEffect(() => {
    if (!panel.open) return
    const prev = document.activeElement
    closeRef.current?.focus()
    document.body.style.overflow = 'hidden'
    const esc = (e) => e.key === 'Escape' && closePanel()
    window.addEventListener('keydown', esc)
    return () => { window.removeEventListener('keydown', esc); document.body.style.overflow = ''; prev?.focus?.() }
  }, [panel.open, closePanel])
  // a reply arriving while the thread is open counts as read
  useEffect(() => { if (panel.open && active && (active.replies || 0) > (active.seenReplies || 0)) markSeen(active.id) }, [panel.open, active, markSeen])
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }) }, [active?.thread?.length, active?.id, panel.open, typing[active?.id] > 0]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setText(''); setErr('') }, [active?.id])

  if (!panel.open) return null
  const send = async (e, again) => {
    e?.preventDefault?.()
    const msg = (again ?? text).trim()
    if (!msg || !active) return
    if (again === undefined) setText('')
    setErr(''); setBusy(true)
    try { await followUp(active.id, msg) } catch (x) { setErr(`${x.message} Your message was not sent.`) } finally { setBusy(false) }
  }
  const isTyping = active && typing[active.id] > Date.now()
  const studio = first(settings.designerName) || 'Studio'

  return createPortal(
    <div className="msgs" role="dialog" aria-modal="true" aria-label="Your messages">
      <button type="button" className="msgs__scrim" tabIndex={-1} onClick={closePanel} aria-label="Close" />
      <aside className="msgs__panel">
        <header className="msgs__head">
          {active && list.length > 1
            ? <button type="button" className="icon-btn" onClick={() => selectThread(null)} aria-label="All conversations"><ArrowLeft size={18} /></button>
            : <Avatar size={40} />}
          <div className="msgs__ttl">
            <strong>{active ? (active.subject || 'Your enquiry') : 'Messages'}</strong>
            <small>{active ? <><i className={`msgs__live ${live ? 'is-on' : ''}`} aria-hidden="true" />{isTyping ? `${first(settings.designerName) || 'Studio'} is typing…` : live ? `Live chat with ${settings.designerName || 'the studio'}` : `with ${settings.designerName || 'the studio'} · reconnecting…`}</> : `Your conversations with ${settings.designerName || 'the studio'}`}</small>
          </div>
          <button type="button" ref={closeRef} className="icon-btn" onClick={closePanel} aria-label="Close messages"><X size={18} /></button>
        </header>

        {!active && (
          <div className="msgs__body">
            {!list.length && <p className="msgs__empty">No messages yet. Send one from the <Link to="/contact" onClick={closePanel}>contact page</Link> and the conversation will appear here.</p>}
            <ul className="msgs__list">
              {list.map((e) => {
                const isNew = (e.replies || 0) > (e.seenReplies || 0)
                const lastMsg = e.thread?.[e.thread.length - 1]
                return (
                  <li key={e.id}><button type="button" className={isNew ? 'is-new' : ''} onClick={() => selectThread(e.id)}>
                    <span className="msgs__row">
                      <b>{e.subject || 'Enquiry'}</b>
                      <em className={`msgs__st msgs__st--${e.missing ? 'gone' : e.status || 'open'}`}>{e.missing ? 'removed' : isNew ? 'new reply' : e.status === 'replied' ? 'replied' : e.status === 'closed' ? 'closed' : 'waiting'}</em>
                    </span>
                    <small>{lastMsg ? `${lastMsg.from === 'studio' ? `${studio}: ` : 'You: '}${lastMsg.text.slice(0, 80)}` : ''}</small>
                    <time>{when(lastMsg?.at || e.createdAt)}</time>
                  </button></li>
                )
              })}
            </ul>
          </div>
        )}

        {active && (
          <>
            <ol className="msgs__body msgs__thread">
              {(active.thread || []).map((m, i, arr) => {
                const prev = arr[i - 1]
                const newDay = !prev || dayOf(prev.at) !== dayOf(m.at)
                const grouped = prev && !newDay && prev.from === m.from && new Date(m.at) - new Date(prev.at) < 5 * 60000
                const lastMine = m.from === 'you' && !arr.slice(i + 1).some((x) => x.from === 'you')
                return (
                  <li key={i} className="mb-wrap">
                    {newDay && <p className="msgs__day">{dayOf(m.at)}</p>}
                    <div className={`mb mb--${m.from} ${grouped ? 'is-grouped' : ''} ${m.pending ? 'is-pending' : ''} ${m.failed ? 'is-failed' : ''}`}>
                      {m.from === 'studio' && (grouped ? <span className="mb__gap" /> : <Avatar size={28} />)}
                      <div>
                        <p>{m.text}</p>
                        <small>
                          {m.failed ? <button type="button" className="mb__retry" onClick={() => send(null, m.text)}>Not sent · tap to retry</button>
                            : m.pending ? 'Sending…'
                            : <>{m.from === 'studio' ? `${studio} · ` : ''}{timeOf(m.at)}{lastMine && active.seen ? ' · Seen' : lastMine ? ' · Delivered' : ''}</>}
                        </small>
                      </div>
                    </div>
                  </li>
                )
              })}
              {isTyping && (
                <li className="mb-wrap"><div className="mb mb--studio"><Avatar size={28} /><div><p className="mb__dots" aria-label={`${studio} is typing`}><i /><i /><i /></p></div></div></li>
              )}
              {!isTyping && !active.missing && (active.thread || []).every((m) => m.from === 'you') && (
                <li className="msgs__wait">{studio} usually replies within two working days. Keep this open to chat live, or close it and you will get a notification here when they reply.</li>
              )}
              <li ref={endRef} aria-hidden="true" />
            </ol>
            {active.missing ? (
              <div className="msgs__foot"><p className="msgs__note">This enquiry was closed by the studio and is no longer available online.</p>
                <button type="button" className="msgs__rm" onClick={() => { remove(active.id); selectThread(null) }}><Trash2 size={14} /> Remove from this device</button></div>
            ) : (
              <form className="msgs__foot" onSubmit={send}>
                <label className="sr-only" htmlFor="msg-follow">Write a reply</label>
                <textarea id="msg-follow" rows={1} value={text} placeholder={`Message ${studio}…`} enterKeyHint="send"
                  onChange={(e) => { setText(e.target.value); if (e.target.value.trim()) sendTyping(active.id); e.target.style.height = 'auto'; e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px` }}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) send(e) }} />
                {err && <p className="form__err" role="alert">{err}</p>}
                <div className="msgs__acts">
                  <span className="msgs__hint">Enter to send · Shift+Enter for a new line</span>
                  <button className="btn btn--primary btn--sm" disabled={!text.trim()} aria-busy={busy}><span>Send</span><Send size={15} aria-hidden="true" /></button>
                </div>
              </form>
            )}
          </>
        )}
        <div className="msgs__privacy">
          <p><Smartphone size={13} aria-hidden="true" /> Saved only in this browser. Clearing site data or switching devices hides these here.</p>
          {active && !active.missing && <button type="button" className="msgs__rm" onClick={() => { remove(active.id); selectThread(null) }}><Trash2 size={13} /> Remove from this device</button>}
        </div>
      </aside>
    </div>,
    document.body,
  )
}
