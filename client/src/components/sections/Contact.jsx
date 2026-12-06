import { useState } from 'react'
import { CheckCircle2, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react'
import { useMessages } from '../../context/MessagesContext'
import { api } from '../../lib/api'
import { useSite } from '../../context/SiteContext'
import Doodle from '../Doodle'
import { Socials } from '../Bits'
import { Head, Shell } from './Shell'

const TYPES = ['Brand identity', 'Packaging', 'Poster / print', 'Editorial', 'Other']
const BUDGETS = ['Under 1k', '1k – 5k', '5k – 15k', '15k +', 'Not sure yet']

export default function ContactSection({ s }) {
  const { settings } = useSite()
  const c = settings.contact || {}
  const st = s.settings || {}
  const msgs = useMessages()
  // prefill name + email from the last enquiry sent on this device
  const [f, setF] = useState({ name: msgs?.last?.name || '', email: msgs?.last?.email || '', subject: '', budget: '', message: '', website: '' })
  const [state, setState] = useState('idle')
  const [err, setErr] = useState('')
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setState('sending'); setErr('')
    try { const r = await api('/api/enquiries', { method: 'POST', body: f }); msgs?.add(r, f); setState('sent') }
    catch (x) { setErr(x.message); setState('idle') }
  }
  return (
    <Shell s={s}>
      <div className="wrap contact">
        <div className="contact__side">
          <Head s={s} />
          {st.showInfo !== false && (
            <ul className="contact__info">
              {c.email && <li><Mail size={18} aria-hidden="true" /><a href={`mailto:${c.email}`}>{c.email}</a></li>}
              {c.phone && <li><Phone size={18} aria-hidden="true" /><a href={`tel:${c.phone}`}>{c.phone}</a></li>}
              {c.location && <li><MapPin size={18} aria-hidden="true" />{c.location}</li>}
            </ul>
          )}
          {c.availability && <p className="contact__avail t-sub"><Doodle name="star" />{c.availability}</p>}
          {st.showSocials !== false && <Socials socials={settings.socials} labels />}
        </div>

        {state === 'sent' ? (
          <div className="contact__done" role="status">
            <CheckCircle2 size={44} aria-hidden="true" />
            <h3>Message sent</h3>
            <p>Thank you, {f.name.split(' ')[0] || 'friend'}. I will reply within two working days.</p>
            <p className="contact__saved">Your message is saved in this browser. When I reply, a notification will pop up here on the site, and you can open the conversation any time from <b>Messages</b> in the menu.</p>
            <div className="contact__doneacts">
              <button type="button" className="btn btn--ghost" onClick={() => msgs?.openPanel(msgs.list[0]?.id)}><span>Open Messages</span><MessageCircle size={17} aria-hidden="true" /></button>
              <button type="button" className="btn btn--ghost" onClick={() => { setF((x) => ({ ...x, subject: '', budget: '', message: '' })); setState('idle') }}><span>Send another</span></button>
            </div>
            <Doodle name="heart" className="contact__heart" />
          </div>
        ) : (
          <form className="form" onSubmit={submit} noValidate>
            {msgs?.list.length > 0 && (
              <button type="button" className="contact__prev field--full" onClick={() => msgs.openPanel(msgs.unread[0]?.id || null)}>
                <MessageCircle size={17} aria-hidden="true" />
                <span>You have {msgs.list.length} conversation{msgs.list.length === 1 ? '' : 's'} with me{msgs.unreadCount ? ` · ${msgs.unreadCount} new repl${msgs.unreadCount === 1 ? 'y' : 'ies'}` : ''}</span>
                <b>Open</b>
              </button>
            )}
            <label className="field"><span>Your name</span><input required value={f.name} onChange={set('name')} autoComplete="name" /></label>
            <label className="field"><span>Email</span><input required type="email" value={f.email} onChange={set('email')} autoComplete="email" /></label>
            <label className="field"><span>What do you need?</span>
              <select value={f.subject} onChange={set('subject')}><option value="">Choose…</option>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
            <label className="field"><span>Budget</span>
              <select value={f.budget} onChange={set('budget')}><option value="">Choose…</option>{BUDGETS.map((t) => <option key={t}>{t}</option>)}</select></label>
            <label className="field field--full"><span>Tell me about it</span><textarea required rows={6} value={f.message} onChange={set('message')} /></label>
            <input className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.website} onChange={set('website')} name="website" />
            {err && <p className="form__err" role="alert">{err}</p>}
            <button className="btn btn--primary" disabled={state === 'sending'}><span>{state === 'sending' ? 'Sending…' : 'Send message'}</span><Send size={17} aria-hidden="true" /></button>
          </form>
        )}
      </div>
    </Shell>
  )
}
