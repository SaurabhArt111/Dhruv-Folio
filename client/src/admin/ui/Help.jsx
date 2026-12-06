import { useState } from 'react'
import { ChevronDown, HelpCircle, Lightbulb, X } from 'lucide-react'

/** Plain-language notes shown at the top of each admin page. Hide one and it collapses to a link. */
export const HELP = {
  dashboard: {
    title: 'Your control room',
    points: [
      'The four cards link straight to each area. “New enquiries” counts messages you have not opened yet.',
      'The bell at the top right checks for new enquiries and visitor replies every 30 seconds while this tab is open. Open it and choose “Turn on desktop alerts” to be told even when the tab is in the background.',
      'Changes you save go live on the public site straight away. There is no separate publish step.',
    ],
  },
  projects: {
    title: 'Folio projects: one project is one card',
    points: [
      'Drop images, a whole folder or a .zip on the upload box. Each loose file becomes a project, and each folder becomes one project holding all its images.',
      'Drag rows (or use the arrows) to reorder. This order is the order visitors see in the galleries.',
      'A hidden project is kept here but never shown on the site. Duplicates start hidden so you can edit them first.',
    ],
  },
  media: {
    title: 'Every uploaded file lives here',
    points: [
      'Alt text is read aloud by screen readers and used by search engines, so describe what is in the picture.',
      'Deleting a file that a project or section uses removes it from there too.',
    ],
  },
  pages: {
    title: 'Pages and their sections',
    points: [
      'Pages appear in the menu dock in this order. Hidden pages stay reachable only if you link to them.',
      'Open a page to add, reorder, hide or duplicate sections. In each section, choose what it shows: all projects, hand-picked ones, a category or chosen media.',
      'Press Save on the page when you are done.',
    ],
  },
  site: {
    title: 'Name, hero wall and contact details',
    points: [
      '“Name on the wall” is spelled out by the wall’s own glyphs. As a visitor moves the cursor (or drags a finger), the glyphs inside the next letter light up and stay lit.',
      'Short names read best (about 14 letters or fewer). A smaller glyph size gives crisper letters, and a larger one gives a chunkier, more abstract look.',
      'The designer name, portrait and role appear in the hero card, the footer and the visitor Messages panel.',
    ],
  },
  appearance: {
    title: 'Theme and fonts',
    points: [
      'The default theme is what first-time visitors see. It is Light (white) unless you change it. Visitors can still switch with the theme button unless you turn that button off.',
      'A font pairing changes headings, notes, body text, buttons and the menu in one go. Fine-tune each role below it.',
      'This admin panel always keeps its own neutral look, so your portfolio styling never makes the controls hard to read.',
    ],
  },
  enquiries: {
    title: 'How enquiries and replies work',
    points: [
      'When someone sends the contact form, their browser keeps a private key to that enquiry. Nothing else is stored on their device, and no account is needed.',
      'Replies work like a chat. If the sender has the site open, your message appears for them instantly with a “typing…” indicator, and you see “On the site now” here. Otherwise they get a pop-up and a dot on Messages the next time they visit. Press Enter to send. Tick “Also email a copy” (needs SMTP) for important replies.',
      'Senders write back from the same Messages panel. Their messages appear in an open conversation straight away, and they see “Seen” once you have read them. A follow-up moves the enquiry back to New and rings the bell.',
      'If they clear their browser data or switch devices, they can no longer see the thread on the site, but you still have everything here and can reach them by email.',
    ],
  },
  backups: {
    title: 'Backups',
    points: [
      'A snapshot of your projects (and the media records they use) is taken automatically after changes, and the last 30 are kept. You can also make one by hand before big edits.',
      'Restore replaces your current projects with the snapshot.',
      'Image files themselves live in server/uploads. Copy that folder too if you want a complete off-site backup.',
    ],
  },
  account: {
    title: 'Sign-in and the private admin address',
    points: [
      'Change your sign-in email and password here.',
      'The admin address is set by VITE_ADMIN_PATH in client/.env (rebuild after changing it). /admin itself now shows a normal “not found” page.',
      'A hidden address keeps casual visitors and bots away, but it is not a lock. A strong password is what actually protects the panel.',
    ],
  },
}

const KEY = 'adm_help_hidden'
const hiddenSet = () => { try { return new Set(JSON.parse(localStorage.getItem(KEY) || '[]')) } catch { return new Set() } }

export function HelpCallout({ section }) {
  const help = HELP[section]
  const [hidden, setHidden] = useState(hiddenSet)
  if (!help) return null
  const toggle = (v) => {
    const next = new Set(hidden)
    v ? next.add(section) : next.delete(section)
    setHidden(next)
    try { localStorage.setItem(KEY, JSON.stringify([...next])) } catch { /* private mode */ }
  }
  if (hidden.has(section)) {
    return <button type="button" className="help-link" onClick={() => toggle(false)}><HelpCircle size={15} /> How this page works <ChevronDown size={14} /></button>
  }
  return (
    <aside className="callout" aria-label="How this page works">
      <Lightbulb size={20} className="callout__i" aria-hidden="true" />
      <div>
        <strong>{help.title}</strong>
        <ul>{help.points.map((p, i) => <li key={i}>{p}</li>)}</ul>
      </div>
      <button type="button" className="abtn abtn--icon abtn--sm callout__x" onClick={() => toggle(true)} aria-label="Hide these tips"><X size={16} /></button>
    </aside>
  )
}

/** Small inline callout for use inside a page. */
export const Callout = ({ title, children, tone = 'info' }) => (
  <div className={`callout callout--inline callout--${tone}`}>
    <Lightbulb size={18} className="callout__i" aria-hidden="true" />
    <div>{title && <strong>{title}</strong>}<div className="callout__body">{children}</div></div>
  </div>
)
