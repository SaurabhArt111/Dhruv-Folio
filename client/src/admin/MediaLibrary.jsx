import { useCallback, useEffect, useState } from 'react'
import { Copy, Search, Trash2 } from 'lucide-react'
import { adm } from '../lib/api'
import { Field, Modal, PageHead, Thumb, Toggle, fmtBytes } from './ui/Bits'
import DropZone, { MEDIA_EXTS } from './ui/DropZone'
import { useToast } from './ui/Toast'
import { useUpload } from './ui/useUpload'

export default function MediaLibrary() {
  const [items, setItems] = useState([])
  const [total, setTotal] = useState(0)
  const [q, setQ] = useState('')
  const [kind, setKind] = useState('')
  const [sel, setSel] = useState([])
  const [edit, setEdit] = useState(null)
  const [asProjects, setAsProjects] = useState(false)
  const { toast, confirm } = useToast()
  const { upload, busy, progress } = useUpload()
  const load = useCallback(() => adm(`/media?limit=300&q=${encodeURIComponent(q)}&kind=${kind}`).then((r) => { setItems(r.items); setTotal(r.total) }), [q, kind])
  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t) }, [load])

  const onFiles = async (f) => { await upload(f, asProjects ? 'projects' : 'library'); load() }
  const toggle = (id) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const delSel = async () => {
    if (!(await confirm(`Delete ${sel.length} file${sel.length > 1 ? 's' : ''}? They will also be removed from any project using them.`))) return
    await adm('/media/bulk-delete', { method: 'POST', body: { ids: sel } }); setSel([]); toast('Deleted'); load()
  }
  const saveEdit = async () => { await adm(`/media/${edit._id}`, { method: 'PATCH', body: { title: edit.title, alt: edit.alt } }); setEdit(null); toast('Saved'); load() }

  return (
    <>
      <PageHead title="Media library" sub={`${total} file${total === 1 ? '' : 's'}: images and videos used across your site.`}>
        {sel.length > 0 && <button className="abtn abtn--danger" onClick={delSel}><Trash2 size={16} /> Delete {sel.length}</button>}
      </PageHead>
      <section className="panel">
        <DropZone onItems={onFiles} exts={MEDIA_EXTS} busy={busy} progress={progress} label="Drop files, a folder or a .zip"
          hint="Images (jpg, png, webp, avif, gif, svg) and videos (mp4, webm, mov). Titles default to the file name." />
        <div style={{ marginTop: 12 }}><Toggle checked={asProjects} onChange={setAsProjects} label="Also create a project for each file / folder" /></div>
      </section>
      <div className="toolbar">
        <div className="searchbar"><Search size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by title…" /></div>
        <div className="seg-a">{[['', 'All'], ['image', 'Images'], ['video', 'Videos']].map(([v, l]) => <button key={v} className={kind === v ? 'is-on' : ''} onClick={() => setKind(v)}>{l}</button>)}</div>
      </div>
      <ul className="mgrid mgrid--lg">
        {items.map((m) => (
          <li key={m._id}>
            <div className={`mtile ${sel.includes(m._id) ? 'is-sel' : ''}`}>
              <button type="button" className="mtile__open" onClick={() => setEdit({ ...m })} aria-label={`Edit ${m.title}`}><Thumb media={m} /></button>
              <label className="mtile__check"><input type="checkbox" checked={sel.includes(m._id)} onChange={() => toggle(m._id)} aria-label={`Select ${m.title}`} /></label>
              <span>{m.title}</span>
            </div>
          </li>
        ))}
      </ul>
      {!items.length && <p className="muted">No media found.</p>}
      {edit && (
        <Modal title="Media details" onClose={() => setEdit(null)}>
          <div className="mpreview"><Thumb media={edit} /></div>
          <div className="fields">
            <Field label="Title" full><input value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></Field>
            <Field label="Alt text" full hint="Describes the image for screen readers"><input value={edit.alt || ''} onChange={(e) => setEdit({ ...edit, alt: e.target.value })} /></Field>
          </div>
          <p className="muted small">{edit.kind} · {fmtBytes(edit.size)} · {edit.url}</p>
          <div className="row row--end">
            <button className="abtn" onClick={() => { navigator.clipboard?.writeText(location.origin + edit.url); toast('URL copied') }}><Copy size={15} /> Copy URL</button>
            <button className="abtn abtn--primary" onClick={saveEdit}>Save</button>
          </div>
        </Modal>
      )}
    </>
  )
}
