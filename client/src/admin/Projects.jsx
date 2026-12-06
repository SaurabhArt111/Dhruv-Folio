import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Copy, Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react'
import { adm } from '../lib/api'
import { PageHead, Thumb, Toggle } from './ui/Bits'
import DropZone, { MEDIA_EXTS } from './ui/DropZone'
import Sortable from './ui/Sortable'
import { useToast } from './ui/Toast'
import { useUpload } from './ui/useUpload'
import { ap } from '../lib/adminPath'

export default function Projects() {
  const [list, setList] = useState(null)
  const [asProjects, setAsProjects] = useState(true)
  const { toast, confirm } = useToast()
  const { upload, busy, progress } = useUpload()
  const nav = useNavigate()
  const load = useCallback(() => adm('/projects').then(setList), [])
  useEffect(() => { load() }, [load])

  const reorder = async (next) => { setList(next); try { await adm('/projects/reorder', { method: 'PUT', body: { ids: next.map((p) => p._id) } }) } catch (e) { toast(e.message, 'err') } }
  const toggle = async (p) => {
    const r = await adm(`/projects/${p._id}`, { method: 'PUT', body: { visible: !p.visible } })
    setList((l) => l.map((x) => (x._id === p._id ? r : x)))
  }
  const del = async (p) => { if (await confirm(`Delete “${p.title}”? Its media files stay in the library.`)) { await adm(`/projects/${p._id}`, { method: 'DELETE' }); toast('Project deleted'); load() } }
  const dup = async (p) => { const r = await adm(`/projects/${p._id}/duplicate`, { method: 'POST' }); toast('Duplicated as a hidden draft'); nav(ap(`/projects/${r._id}`)) }
  const onFiles = async (items) => { await upload(items, asProjects ? 'projects' : 'library'); load() }

  return (
    <>
      <PageHead title="Folio projects" sub="Your work. Drag to reorder: this order is used everywhere.">
        <Link to={ap('/projects/new')} className="abtn abtn--primary"><Plus size={16} /> New project</Link>
      </PageHead>

      <section className="panel">
        <DropZone onItems={onFiles} exts={MEDIA_EXTS} busy={busy} progress={progress} label="Drop files, a folder or a .zip to bulk-create"
          hint="Each loose file becomes a project titled by its file name. Each folder becomes one project (title = folder name) holding all its images and videos. Zips are unpacked the same way. You can edit every title afterwards." />
        <div className="row row--between" style={{ marginTop: 12 }}>
          <Toggle checked={asProjects} onChange={setAsProjects} label="Create projects from uploads (off = only add to the media library)" />
        </div>
      </section>

      {list === null ? <p className="muted">Loading…</p> : list.length === 0 ? <p className="muted">No projects yet. Create one or drop some files above.</p> : (
        <Sortable items={list} onChange={reorder} getKey={(p) => p._id} className="rows" render={(p, i, c) => (
          <div className={`prow ${p.visible ? '' : 'is-hidden'}`}>
            {c.grip}{c.arrows}
            <Link to={ap(`/projects/${p._id}`)} className="prow__thumb"><Thumb media={p.cover || p.media?.[0]?.media} /></Link>
            <Link to={ap(`/projects/${p._id}`)} className="prow__t">
              <b><i style={{ background: p.accent }} />{p.title}</b>
              <small>{[p.subtitle, p.category, p.year].filter(Boolean).join(' · ') || 'No details yet'}</small>
              {p.link && <small className="muted">↗ {p.linkLabel || 'Visit'}</small>}
            </Link>
            <div className="prow__a">
              <button className="abtn abtn--icon" onClick={() => toggle(p)} aria-label={p.visible ? 'Hide project' : 'Show project'} title={p.visible ? 'Visible: click to hide' : 'Hidden: click to show'}>{p.visible ? <Eye size={17} /> : <EyeOff size={17} />}</button>
              <Link to={ap(`/projects/${p._id}`)} className="abtn abtn--icon" aria-label="Edit"><Pencil size={17} /></Link>
              <button className="abtn abtn--icon" onClick={() => dup(p)} aria-label="Duplicate"><Copy size={17} /></button>
              <button className="abtn abtn--icon abtn--dangerx" onClick={() => del(p)} aria-label="Delete"><Trash2 size={17} /></button>
            </div>
          </div>
        )} />
      )}
    </>
  )
}
