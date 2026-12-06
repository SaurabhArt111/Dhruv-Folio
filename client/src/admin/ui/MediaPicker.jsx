import { useCallback, useEffect, useState } from 'react'
import { Check, Search } from 'lucide-react'
import { adm } from '../../lib/api'
import DropZone, { MEDIA_EXTS } from './DropZone'
import { Modal, Thumb } from './Bits'
import { useUpload } from './useUpload'

/** Pick from the library (or upload right here). onPick receives the chosen media docs in click order. */
export default function MediaPicker({ onClose, onPick, multiple = true, kind = '', title = 'Choose media' }) {
  const [items, setItems] = useState([])
  const [q, setQ] = useState('')
  const [sel, setSel] = useState([])
  const { upload, busy, progress } = useUpload()
  const load = useCallback(() => adm(`/media?limit=200&q=${encodeURIComponent(q)}&kind=${kind}`).then((r) => setItems(r.items)), [q, kind])
  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t) }, [load])
  const toggle = (m) => setSel((s) => (s.find((x) => x._id === m._id) ? s.filter((x) => x._id !== m._id) : multiple ? [...s, m] : [m]))
  const onFiles = async (files) => {
    const r = await upload(files)
    if (r?.media.length) { setSel((s) => (multiple ? [...s, ...r.media] : [r.media[0]])); load() }
  }
  return (
    <Modal title={title} onClose={onClose} wide>
      <DropZone compact onItems={onFiles} exts={MEDIA_EXTS} busy={busy} progress={progress} label="Drop images, videos, a folder or a .zip to add them" />
      <div className="searchbar"><Search size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by title…" /></div>
      <ul className="mgrid">
        {items.map((m) => {
          const i = sel.findIndex((x) => x._id === m._id)
          return (
            <li key={m._id}>
              <button type="button" className={`mtile ${i >= 0 ? 'is-sel' : ''}`} onClick={() => toggle(m)} aria-pressed={i >= 0}>
                <Thumb media={m} />
                {i >= 0 && <b className="mtile__n">{multiple ? i + 1 : <Check size={14} />}</b>}
                <span>{m.title}</span>
              </button>
            </li>
          )
        })}
      </ul>
      {!items.length && <p className="muted">Nothing here yet. Drop some files above.</p>}
      <footer className="modal__foot">
        <span>{sel.length} selected</span>
        <button className="abtn abtn--primary" disabled={!sel.length} onClick={() => { onPick(sel); onClose() }}>Use selected</button>
      </footer>
    </Modal>
  )
}
