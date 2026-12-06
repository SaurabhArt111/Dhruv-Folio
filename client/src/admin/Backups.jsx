import { useCallback, useEffect, useState } from 'react'
import { DatabaseBackup, Download, RotateCcw, ShieldCheck, Trash2 } from 'lucide-react'
import { adm, auth } from '../lib/api'
import { PageHead, fmtDate } from './ui/Bits'
import DropZone from './ui/DropZone'
import { useToast } from './ui/Toast'
import { downloadAuthed } from './Enquiries'

export default function Backups() {
  const { toast, confirm } = useToast()
  const [list, setList] = useState(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => adm('/backups').then(setList), [])
  useEffect(() => { load() }, [load])

  const create = async () => { setBusy(true); try { await adm('/backups', { method: 'POST', body: { note } }); setNote(''); toast('Backup created'); load() } finally { setBusy(false) } }
  const restore = async (b) => {
    if (!(await confirm(`Restore the folio to ${fmtDate(b.createdAt)} (${b.count} projects)? Current projects are replaced. A safety backup is taken first.`, { confirmLabel: 'Restore', danger: false }))) return
    setBusy(true)
    try { const r = await adm(`/backups/${b._id}/restore`, { method: 'POST' }); toast(`Restored ${r.restored} projects`); load() } catch (e) { toast(e.message, 'err') } finally { setBusy(false) }
  }
  const del = async (b) => { if (await confirm('Delete this backup?')) { await adm(`/backups/${b._id}`, { method: 'DELETE' }); load() } }
  const importFile = async ([{ file }]) => {
    if (!(await confirm(`Import “${file.name}”? This replaces every current project with the file’s contents (a safety backup is taken first).`, { confirmLabel: 'Import', danger: false }))) return
    setBusy(true)
    try {
      const fd = new FormData(); fd.append('file', file)
      const r = await fetch('/api/admin/backups/import', { method: 'POST', headers: { Authorization: `Bearer ${auth.get()}` }, body: fd })
      const j = await r.json(); if (!r.ok) throw new Error(j.error)
      toast(`Imported ${j.restored} projects`); load()
    } catch (e) { toast(e.message, 'err') } finally { setBusy(false) }
  }

  return (
    <>
      <PageHead title="Folio backups" sub="Snapshots of your whole project collection (and the media they use).">
        <button className="abtn abtn--primary" onClick={create} disabled={busy}><DatabaseBackup size={16} /> Back up now</button>
      </PageHead>
      <section className="panel note-panel">
        <ShieldCheck size={22} />
        <div>
          <b>Backups happen automatically.</b>
          <p className="muted">Every change to a project schedules a snapshot (the last 30 automatic ones are kept). The newest copy is always mirrored to <code>server/backups/folio-latest.json</code>, and each snapshot is also saved as a JSON file in <code>server/backups/</code>. Uploaded images and videos live in <code>server/uploads/</code>: copy that folder too for a complete off-site backup.</p>
        </div>
      </section>
      <section className="panel">
        <label className="afield"><span className="afield__l">Note for the next manual backup</span><input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Before the autumn rebrand" /></label>
      </section>
      <section className="panel">
        <h2>Restore from a file</h2>
        <DropZone compact multiple={false} folder={false} exts={['.json']} onItems={importFile} busy={busy} label="Drop a folio backup (.json) to restore it" />
      </section>
      <section className="panel">
        <h2>History</h2>
        {!list ? <p className="muted">Loading…</p> : !list.length ? <p className="muted">No backups yet.</p> : (
          <ul className="list">
            {list.map((b) => (
              <li key={b._id} className="brow">
                <span><b>{fmtDate(b.createdAt)}</b> <em className={`pill pill--${b.kind}`}>{b.kind}</em><small>{b.count} projects{b.note ? ` · ${b.note}` : ''}</small></span>
                <span className="row">
                  <button className="abtn abtn--sm" onClick={() => downloadAuthed(`/api/admin/backups/${b._id}/download`, `${b.name}.json`).catch((e) => toast(e.message, 'err'))}><Download size={14} /> Download</button>
                  <button className="abtn abtn--sm" onClick={() => restore(b)} disabled={busy}><RotateCcw size={14} /> Restore</button>
                  <button className="abtn abtn--icon abtn--dangerx" onClick={() => del(b)} aria-label="Delete backup"><Trash2 size={16} /></button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
