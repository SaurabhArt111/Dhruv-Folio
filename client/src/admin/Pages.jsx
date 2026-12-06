import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlignLeft, ChevronDown, Copy, ExternalLink, Eye, EyeOff, Hash, Images, Layers, LayoutGrid, Library, Mail, Megaphone, MoveHorizontal, Orbit, Plus, Quote, Rows3, Save, Sparkles, Trash2, UserRound, Wand2, X } from 'lucide-react'
import { adm } from '../lib/api'
import { BG_OPTIONS, SECTION_ORDER, SECTION_TYPES, makeSection } from '../lib/sectionTypes'
import { ICON_NAMES, LIcon } from '../lib/icons'
import { Field, Modal, PageHead, Thumb, Toggle } from './ui/Bits'
import MediaPicker from './ui/MediaPicker'
import Sortable from './ui/Sortable'
import { useToast } from './ui/Toast'
import { ap } from '../lib/adminPath'

const ICONS = { hero: Sparkles, ring: Orbit, glitch: Rows3, stacked: Layers, grid: LayoutGrid, gallery: Images, about: UserRound, services: Wand2, stats: Hash, testimonials: Quote, marquee: MoveHorizontal, text: AlignLeft, cta: Megaphone, contact: Mail }

export default function Pages() {
  const { toast, confirm } = useToast()
  const [pages, setPages] = useState([])
  const [pid, setPid] = useState(null)
  const [page, setPage] = useState(null)
  const [dirty, setDirty] = useState(false)
  const [projects, setProjects] = useState([])
  const [mediaMap, setMediaMap] = useState({})
  const [adding, setAdding] = useState(false)
  const [newPage, setNewPage] = useState(false)
  const [open, setOpen] = useState(null)
  const [saving, setSaving] = useState(false)

  const loadList = useCallback(() => adm('/pages').then((l) => { setPages(l); return l }), [])
  useEffect(() => {
    loadList().then((l) => l[0] && setPid(l[0]._id))
    adm('/projects').then(setProjects)
    adm('/media?limit=500').then((r) => setMediaMap(Object.fromEntries(r.items.map((m) => [m._id, m]))))
  }, [loadList])
  useEffect(() => { if (pid) { setDirty(false); setOpen(null); adm(`/pages/${pid}`).then(setPage) } }, [pid])
  useEffect(() => {
    const f = (e) => { if (dirty) { e.preventDefault(); e.returnValue = '' } }
    window.addEventListener('beforeunload', f); return () => window.removeEventListener('beforeunload', f)
  }, [dirty])

  const edit = (patch) => { setPage((p) => ({ ...p, ...patch })); setDirty(true) }
  const editSection = (id, patch) => edit({ sections: page.sections.map((s) => (s.id === id ? { ...s, ...patch } : s)) })
  const switchPage = async (id) => { if (dirty && !(await confirm('Discard unsaved changes on this page?', { confirmLabel: 'Discard' }))) return; setPid(id) }

  const save = async () => {
    setSaving(true)
    try { const r = await adm(`/pages/${pid}`, { method: 'PUT', body: page }); setPage(r); setDirty(false); toast('Page saved'); loadList() }
    catch (e) { toast(e.message, 'err') } finally { setSaving(false) }
  }
  const addPage = async (title) => { const r = await adm('/pages', { method: 'POST', body: { title } }); await loadList(); setPid(r._id); setNewPage(false); toast('Page created') }
  const delPage = async () => { if (await confirm(`Delete the page “${page.title}” and all its sections?`)) { await adm(`/pages/${pid}`, { method: 'DELETE' }); const l = await loadList(); setPid(l[0]?._id); toast('Page deleted') } }
  const reorderPages = async (next) => { setPages(next); await adm('/pages/reorder', { method: 'PUT', body: { ids: next.map((p) => p._id) } }) }
  const addSection = (type) => { const s = makeSection(type); edit({ sections: [...page.sections, s] }); setOpen(s.id); setAdding(false) }
  const dupSection = (s) => { const c = { ...JSON.parse(JSON.stringify(s)), id: crypto.randomUUID() }; const i = page.sections.findIndex((x) => x.id === s.id); const next = page.sections.slice(); next.splice(i + 1, 0, c); edit({ sections: next }) }
  const delSection = async (s) => { if (await confirm(`Remove this ${SECTION_TYPES[s.type].label} section?`)) edit({ sections: page.sections.filter((x) => x.id !== s.id) }) }
  const cats = useMemo(() => [...new Set(projects.map((p) => p.category).filter(Boolean))], [projects])

  return (
    <>
      <PageHead title="Pages & sections" sub="Choose which pages exist, which sections each shows, and which projects or media fill them.">
        {page && <a className="abtn" href={page.slug === 'home' ? '/' : `/${page.slug}`} target="_blank" rel="noreferrer"><ExternalLink size={16} /> View</a>}
        <button className="abtn abtn--primary" onClick={save} disabled={!dirty || saving}><Save size={16} /> {saving ? 'Saving…' : dirty ? 'Save page' : 'Saved'}</button>
      </PageHead>

      <div className="pages-layout">
        <aside className="panel pages-list">
          <h2>Pages</h2>
          <Sortable items={pages} onChange={reorderPages} getKey={(p) => p._id} className="plist" render={(p, i, c) => (
            <div className={`plist__row ${p._id === pid ? 'is-on' : ''} ${p.visible ? '' : 'is-hidden'}`}>
              {c.grip}
              <button className="plist__t" onClick={() => switchPage(p._id)}><b>{p.title}</b><small>/{p.slug === 'home' ? '' : p.slug} · {p.sectionCount} sections{p.showInNav ? '' : ' · not in menu'}</small></button>
            </div>
          )} />
          <button className="abtn abtn--sm" onClick={() => setNewPage(true)}><Plus size={15} /> New page</button>
        </aside>

        {page && (
          <div className="pages-edit">
            <section className="panel">
              <h2>Page settings</h2>
              <div className="fields">
                <Field label="Title"><input value={page.title} onChange={(e) => edit({ title: e.target.value })} /></Field>
                <Field label="URL" hint={page.slug === 'home' ? 'The home page always lives at /' : undefined}><input value={page.slug} disabled={page.slug === 'home'} onChange={(e) => edit({ slug: e.target.value })} /></Field>
                <Field label="Menu label" hint="Empty = page title"><input value={page.navLabel || ''} onChange={(e) => edit({ navLabel: e.target.value })} /></Field>
                <Field label="Description (SEO)"><input value={page.description || ''} onChange={(e) => edit({ description: e.target.value })} /></Field>
              </div>
              <div className="row row--wrap">
                <Toggle checked={page.showInNav} onChange={(v) => edit({ showInNav: v })} label="Show in navigation" />
                <Toggle checked={page.visible} onChange={(v) => edit({ visible: v })} label="Page is live" />
                {page.slug !== 'home' && <button className="abtn abtn--danger abtn--sm" onClick={delPage}><Trash2 size={15} /> Delete page</button>}
              </div>
            </section>

            <section className="panel">
              <div className="row row--between"><h2>Sections <small className="muted">({page.sections.length}) · drag to reorder</small></h2><button className="abtn abtn--primary abtn--sm" onClick={() => setAdding(true)}><Plus size={15} /> Add section</button></div>
              <Sortable items={page.sections} onChange={(sections) => edit({ sections })} getKey={(s) => s.id} className="secs" empty={<p className="muted">This page has no sections yet.</p>}
                render={(s, i, c) => {
                  const T = SECTION_TYPES[s.type]; const Ico = ICONS[s.type] || Layers; const isOpen = open === s.id
                  return (
                    <div className={`secrow ${s.visible === false ? 'is-hidden' : ''} ${isOpen ? 'is-open' : ''}`}>
                      <div className="secrow__bar">
                        {c.grip}{c.arrows}
                        <button className="secrow__t" onClick={() => setOpen(isOpen ? null : s.id)} aria-expanded={isOpen}>
                          <span className="secrow__i"><Ico size={18} /></span>
                          <span><b>{T.label}</b><small>{s.title || T.desc}</small></span>
                          <ChevronDown size={18} className="secrow__chev" />
                        </button>
                        <button className="abtn abtn--icon" onClick={() => editSection(s.id, { visible: s.visible === false })} aria-label={s.visible === false ? 'Show section' : 'Hide section'} title={s.visible === false ? 'Hidden' : 'Visible'}>{s.visible === false ? <EyeOff size={17} /> : <Eye size={17} />}</button>
                        <button className="abtn abtn--icon" onClick={() => dupSection(s)} aria-label="Duplicate section"><Copy size={17} /></button>
                        <button className="abtn abtn--icon abtn--dangerx" onClick={() => delSection(s)} aria-label="Remove section"><Trash2 size={17} /></button>
                      </div>
                      {isOpen && <SectionEditor s={s} set={(patch) => editSection(s.id, patch)} projects={projects} cats={cats} mediaMap={mediaMap} addMedia={(docs) => setMediaMap((m) => ({ ...m, ...Object.fromEntries(docs.map((d) => [d._id, d])) }))} />}
                    </div>
                  )
                }} />
            </section>
          </div>
        )}
      </div>

      {adding && (
        <Modal title="Add a section" onClose={() => setAdding(false)} wide>
          <ul className="typegrid">
            {SECTION_ORDER.map((t) => { const Ico = ICONS[t]; return (
              <li key={t}><button onClick={() => addSection(t)}><Ico size={22} /><b>{SECTION_TYPES[t].label}</b><small>{SECTION_TYPES[t].desc}</small></button></li>
            ) })}
          </ul>
        </Modal>
      )}
      {newPage && <NewPage onClose={() => setNewPage(false)} onCreate={addPage} />}
    </>
  )
}

function NewPage({ onClose, onCreate }) {
  const [t, setT] = useState('')
  return (
    <Modal title="New page" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); t.trim() && onCreate(t.trim()) }}>
        <Field label="Page title" hint="You can add sections right after creating it."><input autoFocus value={t} onChange={(e) => setT(e.target.value)} placeholder="Services" /></Field>
        <div className="row row--end" style={{ marginTop: 16 }}><button className="abtn abtn--primary" disabled={!t.trim()}>Create page</button></div>
      </form>
    </Modal>
  )
}

function SectionEditor({ s, set, projects, cats, mediaMap, addMedia }) {
  const T = SECTION_TYPES[s.type]
  const st = s.settings || {}
  const setSt = (k, v) => set({ settings: { ...st, [k]: v } })
  const [pickMedia, setPickMedia] = useState(false)
  const sources = T.source === 'projects' ? [['all', 'All visible projects'], ['selected', 'Projects I choose'], ['category', 'A category']]
    : T.source === 'any' ? [['all', 'All visible projects'], ['selected', 'Projects I choose'], ['category', 'A category'], ['media', 'Media I choose']] : []
  const chosen = (s.projectIds || []).map((id) => projects.find((p) => p._id === id)).filter(Boolean)
  const free = projects.filter((p) => !(s.projectIds || []).includes(p._id))

  return (
    <div className="seced">
      {s.type === 'hero' && <p className="note">The hero’s name, intro, buttons and glyph settings live in <Link to={ap('/site')}>Site & hero</Link>. Here you only choose its height.</p>}

      {T.heading && (
        <div className="fields">
          <Field label="Sub-title"><input value={s.subtitle} onChange={(e) => set({ subtitle: e.target.value })} /></Field>
          <Field label="Title"><input value={s.title} onChange={(e) => set({ title: e.target.value })} /></Field>
          <Field label={s.type === 'text' || s.type === 'about' ? 'Text' : 'Description'} full><textarea rows={s.type === 'text' ? 7 : 3} value={s.description} onChange={(e) => set({ description: e.target.value })} placeholder={s.type === 'about' ? 'Empty = the bio from Site & hero' : ''} /></Field>
        </div>
      )}
      {T.button && (
        <div className="fields">
          <Field label="Button link" hint="Empty link = no button"><input value={s.buttonLink} onChange={(e) => set({ buttonLink: e.target.value })} placeholder="/work or https://…" /></Field>
          <Field label="Button name" hint="Empty = “Visit”"><input value={s.buttonLabel} onChange={(e) => set({ buttonLabel: e.target.value })} placeholder="Visit" disabled={!s.buttonLink} /></Field>
        </div>
      )}

      {(sources.length > 0 || T.source === 'media') && (
        <div className="seced__box">
          <h3>What this section shows</h3>
          {sources.length > 0 && (
            <div className="seg-a">{sources.map(([v, l]) => <button key={v} className={(s.source || 'all') === v ? 'is-on' : ''} onClick={() => set({ source: v })}>{l}</button>)}</div>
          )}
          {['all', 'category', undefined].includes(s.source) && T.source !== 'media' && (
            <div className="fields">
              {s.source === 'category' && <Field label="Category"><input list={`cat-${s.id}`} value={s.category || ''} onChange={(e) => set({ category: e.target.value })} /><datalist id={`cat-${s.id}`}>{cats.map((c) => <option key={c} value={c} />)}</datalist></Field>}
              <Field label="Maximum items" hint="0 = show all"><input type="number" min="0" value={s.limit || 0} onChange={(e) => set({ limit: Number(e.target.value) })} /></Field>
            </div>
          )}
          {s.source === 'selected' && (
            <>
              <Sortable items={chosen} onChange={(l) => set({ projectIds: l.map((p) => p._id) })} getKey={(p) => p._id} className="kv" empty={<p className="muted small">No projects chosen. Pick some below.</p>} render={(p, i, c) => (
                <div className="pickrow">{c.grip}{c.arrows}<Thumb media={p.cover || p.media?.[0]?.media} className="pickrow__t" /><span>{p.title}{!p.visible && <em className="pill pill--archived">hidden</em>}</span>
                  <button className="abtn abtn--icon" onClick={() => set({ projectIds: s.projectIds.filter((x) => x !== p._id) })} aria-label={`Remove ${p.title}`}><X size={16} /></button></div>
              )} />
              {free.length > 0 && <div className="addchips">{free.map((p) => <button key={p._id} onClick={() => set({ projectIds: [...(s.projectIds || []), p._id] })}><Plus size={13} /> {p.title}</button>)}</div>}
            </>
          )}
          {(s.source === 'media' || T.source === 'media') && (
            <>
              <Sortable items={(s.mediaIds || []).map((id) => mediaMap[id]).filter(Boolean)} onChange={(l) => set({ mediaIds: l.map((m) => m._id) })} getKey={(m) => m._id} className="kv" empty={<p className="muted small">No media chosen yet.</p>} render={(m, i, c) => (
                <div className="pickrow">{c.grip}{c.arrows}<Thumb media={m} className="pickrow__t" /><span>{m.title}</span>
                  <button className="abtn abtn--icon" onClick={() => set({ mediaIds: s.mediaIds.filter((x) => x !== m._id) })} aria-label={`Remove ${m.title}`}><X size={16} /></button></div>
              )} />
              <button className="abtn abtn--sm" onClick={() => setPickMedia(true)}><Library size={15} /> Choose or upload media</button>
              {pickMedia && <MediaPicker onClose={() => setPickMedia(false)} onPick={(docs) => { addMedia(docs); set({ mediaIds: [...(s.mediaIds || []), ...docs.map((d) => d._id).filter((id) => !(s.mediaIds || []).includes(id))] }) }} />}
            </>
          )}
        </div>
      )}

      {T.items && (
        <div className="seced__box">
          <h3>{T.items.label}s</h3>
          <Sortable items={s.items || []} onChange={(items) => set({ items })} getKey={(_, i) => i} className="kv" render={(it, i, c) => (
            <div className="itemrow">
              <div className="itemrow__h">{c.grip}{c.arrows}<span className="muted small">{T.items.label} {i + 1}</span><button className="abtn abtn--icon" onClick={() => set({ items: s.items.filter((_, k) => k !== i) })} aria-label="Remove"><X size={16} /></button></div>
              <div className="fields">
                {T.items.fields.map((f) => (
                  <Field key={f.key} label={f.label} full={f.type === 'textarea'}>
                    {f.type === 'textarea' ? <textarea rows={2} value={it[f.key] || ''} onChange={(e) => set({ items: s.items.map((x, k) => (k === i ? { ...x, [f.key]: e.target.value } : x)) })} />
                      : f.type === 'icon' ? (
                        <div className="iconpick"><LIcon name={it[f.key]} size={20} />
                          <select value={it[f.key] || ''} onChange={(e) => set({ items: s.items.map((x, k) => (k === i ? { ...x, [f.key]: e.target.value } : x)) })}><option value="">Default</option>{ICON_NAMES.map((n) => <option key={n}>{n}</option>)}</select></div>
                      ) : <input value={it[f.key] || ''} onChange={(e) => set({ items: s.items.map((x, k) => (k === i ? { ...x, [f.key]: e.target.value } : x)) })} />}
                  </Field>
                ))}
              </div>
            </div>
          )} />
          <button className="abtn abtn--sm" onClick={() => set({ items: [...(s.items || []), {}] })}><Plus size={15} /> Add {T.items.label.toLowerCase()}</button>
        </div>
      )}

      {(T.fields.length > 0 || true) && (
        <div className="seced__box">
          <h3>Options & layout</h3>
          <div className="fields fields--3">
            {T.fields.map((f) => (
              <Field key={f.key} label={f.label} hint={f.hint}>
                {f.type === 'select' ? <select value={st[f.key] ?? f.def} onChange={(e) => setSt(f.key, e.target.value)}>{f.options.map((o) => <option key={o}>{o}</option>)}</select>
                  : f.type === 'number' ? <input type="number" min={f.min} max={f.max} step={f.step} value={st[f.key] ?? f.def} onChange={(e) => setSt(f.key, Number(e.target.value))} />
                  : <Toggle checked={st[f.key] ?? f.def} onChange={(v) => setSt(f.key, v)} />}
              </Field>
            ))}
            {s.type !== 'hero' && s.type !== 'marquee' && (
              <>
                <Field label="Background"><select value={st.bg || 'none'} onChange={(e) => setSt('bg', e.target.value)}>{BG_OPTIONS.map((o) => <option key={o}>{o}</option>)}</select></Field>
                <Field label="Spacing"><select value={st.spacing || 'normal'} onChange={(e) => setSt('spacing', e.target.value)}>{['compact', 'normal', 'roomy'].map((o) => <option key={o}>{o}</option>)}</select></Field>
                <Field label="Heading align"><select value={st.align || 'left'} onChange={(e) => setSt('align', e.target.value)}>{['left', 'center'].map((o) => <option key={o}>{o}</option>)}</select></Field>
                <Field label="Anchor id" hint="Link to it with #id"><input value={st.anchor || ''} onChange={(e) => setSt('anchor', e.target.value.replace(/[^a-z0-9-]/gi, ''))} /></Field>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
