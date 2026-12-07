import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ExternalLink, ImagePlus, Library, Plus, Save, Star, Trash2, X } from 'lucide-react'
import { adm } from '../lib/api'
import { Field, PageHead, Thumb, Toggle } from './ui/Bits'
import DropZone, { MEDIA_EXTS } from './ui/DropZone'
import MediaPicker from './ui/MediaPicker'
import Sortable from './ui/Sortable'
import { useToast } from './ui/Toast'
import { useUpload } from './ui/useUpload'
import { ap } from '../lib/adminPath'
import ColorField from './ui/ColorField'
import { ORIENT_LABEL, orientationOfSize } from '../lib/media'

const SWATCHES = ['#89b9b2', '#4c7272', '#e5694a', '#f2b84b', '#7a6cf0', '#3fa7d6', '#d9577f', '#5fbf7a', '#ced6d6']
const blank = { title: '', slug: '', subtitle: '', description: '', link: '', linkLabel: '', accent: '#89b9b2', year: String(new Date().getFullYear()), category: '', tags: [], stats: [], details: [], visible: true, cover: null, media: [] }

// what "Auto" means for this file: the admin's library choice, else the detected shape, else "measured in the browser"
const detectedLabel = (m) => {
  const own = m.orientation && m.orientation !== 'auto' ? m.orientation : ''
  const o = own || orientationOfSize(m.width, m.height)
  return o ? `Auto · ${o}` : 'Auto'
}

export default function ProjectEditor() {
  const { id } = useParams()
  const isNew = id === 'new'
  const nav = useNavigate()
  const { toast, confirm } = useToast()
  const { upload, busy, progress } = useUpload()
  const [p, setP] = useState(isNew ? blank : null)
  const [cats, setCats] = useState([])
  const [pick, setPick] = useState(false)
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [upOrient, setUpOrient] = useState('auto') // orientation applied to the files being uploaded

  useEffect(() => {
    if (!isNew) adm(`/projects/${id}`).then(setP).catch((e) => toast(e.message, 'err'))
    adm('/projects').then((l) => setCats([...new Set(l.map((x) => x.category).filter(Boolean))]))
  }, [id, isNew]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const f = (e) => { if (dirty) { e.preventDefault(); e.returnValue = '' } }
    window.addEventListener('beforeunload', f); return () => window.removeEventListener('beforeunload', f)
  }, [dirty])

  const set = (patch) => { setP((x) => ({ ...x, ...patch })); setDirty(true) }
  const coverId = useMemo(() => p?.cover?._id || p?.cover, [p])
  if (!p) return <p className="muted">Loading…</p>

  const addMedia = (docs) => set({ media: [...p.media, ...docs.map((m) => ({ media: m, caption: '', orientation: '' }))], cover: p.cover || docs[0] })
  const onFiles = async (items) => { const r = await upload(items, 'library', upOrient); if (r?.media.length) addMedia(r.media) }
  const removeMedia = (i) => {
    const gone = p.media[i].media
    const media = p.media.filter((_, k) => k !== i)
    set({ media, cover: (p.cover?._id || p.cover) === gone._id ? media[0]?.media || null : p.cover })
  }
  const save = async () => {
    if (!p.title.trim()) return toast('Give the project a title first', 'err')
    setSaving(true)
    try {
      const body = { ...p, tags: p.tags, cover: p.cover?._id || p.cover || null, media: p.media.map((m) => ({ media: m.media._id || m.media, caption: m.caption, orientation: m.orientation || '' })) }
      const r = isNew ? await adm('/projects', { method: 'POST', body }) : await adm(`/projects/${id}`, { method: 'PUT', body })
      setDirty(false); toast('Saved')
      if (isNew) nav(ap(`/projects/${r._id}`), { replace: true }); else setP(r)
    } catch (e) { toast(e.message, 'err') } finally { setSaving(false) }
  }
  const del = async () => { if (await confirm(`Delete “${p.title}”?`)) { await adm(`/projects/${id}`, { method: 'DELETE' }); setDirty(false); nav(ap('/projects')) } }

  return (
    <>
      <Link to={ap('/projects')} className="back"><ArrowLeft size={16} /> All projects</Link>
      <PageHead title={isNew ? 'New project' : p.title || 'Untitled'} sub={dirty ? 'Unsaved changes' : 'All changes saved'}>
        {!isNew && p.visible && <a className="abtn" href={`/work/${p.slug}`} target="_blank" rel="noreferrer"><ExternalLink size={16} /> View</a>}
        {!isNew && <button className="abtn abtn--danger" onClick={del}><Trash2 size={16} /> Delete</button>}
        <button className="abtn abtn--primary" onClick={save} disabled={saving}><Save size={16} /> {saving ? 'Saving…' : 'Save'}</button>
      </PageHead>

      <div className="grid2">
        <section className="panel">
          <h2>Details</h2>
          <div className="fields">
            <Field label="Title" full><input value={p.title} onChange={(e) => set({ title: e.target.value })} /></Field>
            <Field label="Sub-title" full><input value={p.subtitle} onChange={(e) => set({ subtitle: e.target.value })} placeholder="One line that sells it" /></Field>
            <Field label="Description" full><textarea rows={6} value={p.description} onChange={(e) => set({ description: e.target.value })} /></Field>
            <Field label="Year"><input value={p.year} onChange={(e) => set({ year: e.target.value })} /></Field>
            <Field label="Category"><input list="cats" value={p.category} onChange={(e) => set({ category: e.target.value })} /><datalist id="cats">{cats.map((c) => <option key={c} value={c} />)}</datalist></Field>
            <Field label="Tags" hint="Comma separated" full><input value={(p.tags || []).join(', ')} onChange={(e) => set({ tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean) })} /></Field>
            {!isNew && <Field label="URL slug" hint={`/work/${p.slug}`} full><input value={p.slug} onChange={(e) => set({ slug: e.target.value })} /></Field>}
          </div>
        </section>

        <section className="panel">
          <h2>Link button</h2>
          <div className="fields">
            <Field label="Link (URL)" full hint="Leave empty and the button is hidden on the site."><input type="url" value={p.link} onChange={(e) => set({ link: e.target.value })} placeholder="https://…" /></Field>
            <Field label="Button name" full hint="Empty = “Visit”"><input value={p.linkLabel} onChange={(e) => set({ linkLabel: e.target.value })} placeholder="Visit" disabled={!p.link} /></Field>
          </div>
          {p.link && <a className="btn-preview" href={p.link} target="_blank" rel="noreferrer">{p.linkLabel || 'Visit'} ↗</a>}
          <h2 style={{ marginTop: 22 }}>Appearance</h2>
          <Field label="Accent colour" hint="Used for the card border, dot and detail frame. Type a HEX code (#e5694a) or RGB (rgb(229, 105, 74)), or use the picker.">
            <ColorField value={p.accent} onChange={(accent) => set({ accent })} swatches={SWATCHES} label="Accent colour" />
          </Field>
          <Toggle checked={p.visible} onChange={(v) => set({ visible: v })} label="Visible on the site" />
        </section>
      </div>

      <section className="panel">
        <h2>Media <small className="muted">({p.media.length}) · first is the default cover, ★ picks another</small></h2>
        <DropZone onItems={onFiles} exts={MEDIA_EXTS} busy={busy} progress={progress} label="Drop images, videos, a folder or a .zip" hint="They are added to this project and to your media library." compact />
        <div className="orient">
          <span>Shape of new uploads</span>
          <select value={upOrient} onChange={(e) => setUpOrient(e.target.value)} aria-label="Shape of new uploads">
            {Object.entries(ORIENT_LABEL).map(([v, l]) => <option key={v} value={v}>{l === 'Auto-detect' ? 'Auto-detect (recommended)' : l}</option>)}
          </select>
          <small className="muted">Auto reads the picture's size, so tall and wide ones are laid out differently on the site. You can still change each file below.</small>
        </div>
        <div className="row" style={{ margin: '10px 0 16px' }}><button className="abtn" onClick={() => setPick(true)}><Library size={16} /> Choose from library</button></div>
        <Sortable items={p.media} onChange={(media) => set({ media })} getKey={(m, i) => (m.media._id || i)} className="media-rows" empty={<p className="muted"><ImagePlus size={16} /> No media yet.</p>}
          render={(m, i, c) => (
            <div className="mrow">
              {c.grip}{c.arrows}
              <div className="mrow__thumb"><Thumb media={m.media} />{(coverId === m.media._id) && <b title="Cover"><Star size={12} fill="currentColor" /></b>}</div>
              <div className="mrow__f"><span className="small muted">{m.media.title}</span><input placeholder="Caption (optional)" value={m.caption} onChange={(e) => set({ media: p.media.map((x, k) => (k === i ? { ...x, caption: e.target.value } : x)) })} /></div>
              <select className="mrow__o" value={m.orientation || ''} onChange={(e) => set({ media: p.media.map((x, k) => (k === i ? { ...x, orientation: e.target.value } : x)) })} aria-label="Shape on the site" title="Shape on the site">
                <option value="">{detectedLabel(m.media)}</option><option value="landscape">Landscape</option><option value="portrait">Portrait</option><option value="square">Square</option>
              </select>
              <button className="abtn abtn--icon" onClick={() => set({ cover: m.media })} aria-label="Use as cover" title="Use as cover"><Star size={17} fill={coverId === m.media._id ? 'currentColor' : 'none'} /></button>
              <button className="abtn abtn--icon abtn--dangerx" onClick={() => removeMedia(i)} aria-label="Remove from project"><X size={17} /></button>
            </div>
          )} />
      </section>

      <div className="grid2">
        <section className="panel">
          <h2>Numbers</h2><p className="muted small">Big figures shown in the case-study overlay and page.</p>
          <Sortable items={p.stats} onChange={(stats) => set({ stats })} getKey={(_, i) => i} className="kv" render={(s, i, c) => (
            <div className="kvrow">{c.grip}<input placeholder="18M" value={s.value} onChange={(e) => set({ stats: p.stats.map((x, k) => (k === i ? { ...x, value: e.target.value } : x)) })} /><input placeholder="film views" value={s.label} onChange={(e) => set({ stats: p.stats.map((x, k) => (k === i ? { ...x, label: e.target.value } : x)) })} />
              <button className="abtn abtn--icon" onClick={() => set({ stats: p.stats.filter((_, k) => k !== i) })} aria-label="Remove"><X size={16} /></button></div>
          )} />
          <button className="abtn abtn--sm" onClick={() => set({ stats: [...p.stats, { value: '', label: '' }] })}><Plus size={15} /> Add number</button>
        </section>
        <section className="panel">
          <h2>Details</h2><p className="muted small">Rows like Role, Client, Deliverables.</p>
          <Sortable items={p.details} onChange={(details) => set({ details })} getKey={(_, i) => i} className="kv" render={(s, i, c) => (
            <div className="kvrow">{c.grip}<input placeholder="Role" value={s.label} onChange={(e) => set({ details: p.details.map((x, k) => (k === i ? { ...x, label: e.target.value } : x)) })} /><input placeholder="Art direction, identity" value={s.value} onChange={(e) => set({ details: p.details.map((x, k) => (k === i ? { ...x, value: e.target.value } : x)) })} />
              <button className="abtn abtn--icon" onClick={() => set({ details: p.details.filter((_, k) => k !== i) })} aria-label="Remove"><X size={16} /></button></div>
          )} />
          <button className="abtn abtn--sm" onClick={() => set({ details: [...p.details, { label: '', value: '' }] })}><Plus size={15} /> Add row</button>
        </section>
      </div>
      {pick && <MediaPicker onClose={() => setPick(false)} onPick={addMedia} />}
    </>
  )
}
