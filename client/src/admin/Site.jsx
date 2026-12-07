import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Save, Trash2, X } from 'lucide-react'
import { adm } from '../lib/api'
import { SOCIALS, SocialIcon } from '../lib/icons'
import { useSite } from '../context/SiteContext'
import { Field, PageHead, Toggle } from './ui/Bits'
import DropZone from './ui/DropZone'
import Sortable from './ui/Sortable'
import { useToast } from './ui/Toast'
import { useUpload } from './ui/useUpload'
import { ap } from '../lib/adminPath'

const TABS = [['hero', 'Brand & hero'], ['designer', 'Designer'], ['contact', 'Contact & social'], ['nav', 'Navigation'], ['footer', 'Footer'], ['seo', 'SEO']]
const IMG = ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif', '.svg']

export default function Site() {
  const { toast } = useToast()
  const { reload } = useSite()
  const [s, setS] = useState(null)
  const [tab, setTab] = useState('hero')
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const { upload, busy, progress } = useUpload()
  useEffect(() => { adm('/settings').then(setS) }, [])
  useEffect(() => {
    const f = (e) => { if (dirty) { e.preventDefault(); e.returnValue = '' } }
    window.addEventListener('beforeunload', f); return () => window.removeEventListener('beforeunload', f)
  }, [dirty])
  if (!s) return <p className="muted">Loading…</p>

  const upd = (fn) => { setS((p) => { const n = structuredClone(p); fn(n); return n }); setDirty(true) }
  const bind = (path) => {
    const keys = path.split('.')
    const val = keys.reduce((o, k) => o?.[k], s)
    return { value: val ?? '', onChange: (e) => upd((n) => { let o = n; keys.slice(0, -1).forEach((k) => (o = o[k] ||= {})); o[keys.at(-1)] = e.target.type === 'number' ? Number(e.target.value) : e.target.value }) }
  }
  const setPath = (path, v) => upd((n) => { const k = path.split('.'); let o = n; k.slice(0, -1).forEach((x) => (o = o[x] ||= {})); o[k.at(-1)] = v })
  const save = async () => {
    setSaving(true)
    try { setS(await adm('/settings', { method: 'PUT', body: s })); setDirty(false); toast('Site settings saved'); reload() } catch (e) { toast(e.message, 'err') } finally { setSaving(false) }
  }
  const onPortrait = async (items) => { const r = await upload(items); if (r?.media[0]) setPath('designerImage.url', r.media[0].url) }

  return (
    <>
      <PageHead title="Site & hero" sub={dirty ? 'Unsaved changes' : 'Identity, hero, contact, navigation and footer.'}>
        <button className="abtn abtn--primary" onClick={save} disabled={saving || !dirty}><Save size={16} /> {saving ? 'Saving…' : 'Save changes'}</button>
      </PageHead>
      <div className="tabs" role="tablist">{TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'is-on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>

      {tab === 'hero' && (
        <div className="grid2">
          <section className="panel">
            <h2>Brand</h2>
            <div className="fields">
              <Field label="Site name"><input {...bind('siteName')} /></Field>
              <Field label="Logo text" hint="Top-left wordmark"><input {...bind('brand.logoText')} /></Field>
              <Field label="Logo mark" hint="A character or emoji"><input {...bind('brand.logoMark')} maxLength={3} /></Field>
              <Field label="Tagline" full><input {...bind('tagline')} /></Field>
            </div>
          </section>
          <section className="panel">
            <h2>Hero: Glyph Wall</h2>
            <div className="fields">
              <Field label="Name written on the wall" full hint="Spelled out by the wall’s own glyphs: as visitors move the cursor (or drag on touch), the glyphs inside each letter light up in the hover colour and stay lit until reload. Up to 24 letters; about 14 or fewer reads best."><input {...bind('heroName')} maxLength={40} /></Field>
              <Field label="Hint text (mouse)"><input {...bind('hero.hint')} /></Field>
              <Field label="Hint text (touch screens)"><input {...bind('hero.hintTouch')} /></Field>
              <Field label="Intro line" full><textarea rows={2} {...bind('heroIntro')} /></Field>
              <Field label="Primary button label"><input {...bind('hero.primaryLabel')} /></Field>
              <Field label="Primary button link"><input {...bind('hero.primaryLink')} placeholder="/work" /></Field>
              <Field label="Second button label"><input {...bind('hero.secondaryLabel')} /></Field>
              <Field label="Second button link"><input {...bind('hero.secondaryLink')} placeholder="/contact" /></Field>
            </div>
            <Toggle checked={s.hero?.autoReveal !== false} onChange={(v) => setPath('hero.autoReveal', v)} label="Finish the name by itself if the visitor goes idle (helps on phones)" />
            <div className="fields fields--3" style={{ marginTop: 14 }}>
              <Field label={`Glyph size · ${s.hero?.size ?? 34}`} hint="Smaller = crisper name, bigger = chunkier."><input type="range" min="20" max="90" {...bind('hero.size')} /></Field>
              <Field label={`Light reach · ${s.hero?.reach ?? 90}`}><input type="range" min="40" max="260" {...bind('hero.reach')} /></Field>
              <Field label={`Trail fade · ${s.hero?.trail ?? 900}ms`}><input type="range" min="0" max="2500" step="50" {...bind('hero.trail')} /></Field>
            </div>
          </section>
        </div>
      )}

      {tab === 'designer' && (
        <div className="grid2">
          <section className="panel">
            <h2>Designer portrait</h2>
            <div className="portrait">
              {s.designerImage?.url ? <img src={s.designerImage.url} alt={s.designerImage.alt || ''} /> : <div className="portrait__ph">No portrait yet</div>}
              <div>
                <DropZone compact multiple={false} folder={false} exts={IMG} onItems={onPortrait} busy={busy} progress={progress} label={s.designerImage?.url ? 'Drop a new portrait to replace it' : 'Drop your portrait here'} />
                {s.designerImage?.url && <button className="abtn abtn--sm abtn--danger" style={{ marginTop: 10 }} onClick={() => setPath('designerImage.url', '')}><Trash2 size={14} /> Remove portrait</button>}
              </div>
            </div>
            <Field label="Alt text" full><input {...bind('designerImage.alt')} /></Field>
          </section>
          <section className="panel">
            <h2>About</h2>
            <div className="fields">
              <Field label="Your name"><input {...bind('designerName')} /></Field>
              <Field label="Role"><input {...bind('designerRole')} /></Field>
              <Field label="Bio" full hint="Used by About sections that have no text of their own."><textarea rows={7} {...bind('aboutBio')} /></Field>
            </div>
          </section>
        </div>
      )}

      {tab === 'contact' && (
        <div className="grid2">
          <section className="panel">
            <h2>Contact details</h2>
            <div className="fields">
              <Field label="Email"><input type="email" {...bind('contact.email')} /></Field>
              <Field label="Phone"><input {...bind('contact.phone')} /></Field>
              <Field label="Location"><input {...bind('contact.location')} /></Field>
              <Field label="Availability note"><input {...bind('contact.availability')} /></Field>
            </div>
          </section>
          <section className="panel">
            <h2>Social links</h2><p className="muted small">Shown in the menu, footer, about and contact sections. Toggle off to hide, drag to reorder.</p>
            <Sortable items={s.socials} onChange={(socials) => upd((n) => { n.socials = socials })} getKey={(x, i) => `${x.platform}${i}`} className="kv" render={(x, i, c) => (
              <div className="social-row">
                {c.grip}<span className="social-row__i"><SocialIcon platform={x.platform} /></span>
                <select value={x.platform} onChange={(e) => upd((n) => { n.socials[i].platform = e.target.value })}>{Object.entries(SOCIALS).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}</select>
                <input placeholder="https://…" value={x.url} onChange={(e) => upd((n) => { n.socials[i].url = e.target.value })} />
                <Toggle checked={x.visible !== false} onChange={(v) => upd((n) => { n.socials[i].visible = v })} />
                <button className="abtn abtn--icon" onClick={() => upd((n) => { n.socials.splice(i, 1) })} aria-label="Remove"><X size={16} /></button>
              </div>
            )} />
            <button className="abtn abtn--sm" onClick={() => upd((n) => { n.socials.push({ platform: 'instagram', url: '', visible: true }) })}><Plus size={15} /> Add platform</button>
          </section>
        </div>
      )}

      {tab === 'nav' && (
        <div className="grid2">
          <section className="panel">
            <h2>Navigation</h2>
            <p className="muted small">Main menu items come from your pages: set order, labels and visibility under <Link to={ap('/pages')}>Pages & sections</Link>. Add extra links here.</p>
            <Sortable items={s.nav?.extra || []} onChange={(l) => upd((n) => { (n.nav ||= {}).extra = l })} getKey={(_, i) => i} className="kv" render={(x, i, c) => (
              <div className="kvrow">{c.grip}<input placeholder="Label" value={x.label} onChange={(e) => upd((n) => { n.nav.extra[i].label = e.target.value })} /><input placeholder="/path or https://…" value={x.to} onChange={(e) => upd((n) => { n.nav.extra[i].to = e.target.value })} />
                <button className="abtn abtn--icon" onClick={() => upd((n) => { n.nav.extra.splice(i, 1) })} aria-label="Remove"><X size={16} /></button></div>
            )} />
            <button className="abtn abtn--sm" onClick={() => upd((n) => { ((n.nav ||= {}).extra ||= []).push({ label: '', to: '' }) })}><Plus size={15} /> Add link</button>
          </section>
          <section className="panel">
            <h2>Menu button</h2>
            <div className="fields">
              <Field label="Button label"><input {...bind('nav.cta.label')} /></Field>
              <Field label="Button link"><input {...bind('nav.cta.to')} /></Field>
            </div>
            <Toggle checked={s.nav?.cta?.visible !== false} onChange={(v) => setPath('nav.cta.visible', v)} label="Show the button in the dock" />
            <h2 style={{ marginTop: 22 }}>Theme switcher</h2>
            <Toggle checked={s.theme?.allowToggle !== false} onChange={(v) => setPath('theme.allowToggle', v)} label="Let visitors switch theme (system / light / dark)" />
          </section>
        </div>
      )}

      {tab === 'footer' && (
        <div className="grid2">
          <section className="panel">
            <h2>Footer content</h2>
            <div className="fields">
              <Field label="Headline" full><input {...bind('footer.headline')} /></Field>
              <Field label="Sub-line" full><input {...bind('footer.subline')} /></Field>
              <Field label="Copyright note"><input {...bind('footer.copyright')} /></Field>
              <Field label="Credit line"><input {...bind('footer.credit')} /></Field>
            </div>
            <div className="fields" style={{ marginBottom: 12 }}>
              <Field label="Footer colours" hint="Follow the theme: light footer in the light theme, dark footer in the dark theme. Colours come from Theme & fonts → Theme colours.">
                <select value={s.footer?.style || 'theme'} onChange={(e) => setPath('footer.style', e.target.value)}>
                  <option value="theme">Follow the theme (recommended)</option>
                  <option value="dark">Always dark</option>
                </select>
              </Field>
            </div>
            <Toggle checked={s.footer?.showArc !== false} onChange={(v) => setPath('footer.showArc', v)} label="Show the Predictive Arc animation behind the footer" />
          </section>
          <section className="panel">
            <h2>Legal links</h2>
            <Sortable items={s.footer?.legal || []} onChange={(l) => upd((n) => { n.footer.legal = l })} getKey={(_, i) => i} className="kv" render={(x, i, c) => (
              <div className="kvrow">{c.grip}<input placeholder="Label" value={x.label} onChange={(e) => upd((n) => { n.footer.legal[i].label = e.target.value })} /><input placeholder="/privacy" value={x.to} onChange={(e) => upd((n) => { n.footer.legal[i].to = e.target.value })} />
                <button className="abtn abtn--icon" onClick={() => upd((n) => { n.footer.legal.splice(i, 1) })} aria-label="Remove"><X size={16} /></button></div>
            )} />
            <button className="abtn abtn--sm" onClick={() => upd((n) => { ((n.footer ||= {}).legal ||= []).push({ label: '', to: '' }) })}><Plus size={15} /> Add link</button>
            <p className="muted small">Link to a page you create under Pages & sections, e.g. /privacy.</p>
          </section>
        </div>
      )}

      {tab === 'seo' && (
        <section className="panel">
          <h2>Search & sharing</h2>
          <div className="fields">
            <Field label="Home page title" full><input {...bind('seo.title')} /></Field>
            <Field label="Default description" full><textarea rows={3} {...bind('seo.description')} /></Field>
          </div>
        </section>
      )}
    </>
  )
}
