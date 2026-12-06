import { useRef, useState } from 'react'
import { FolderUp, UploadCloud } from 'lucide-react'

const readEntries = (reader) => new Promise((res, rej) => reader.readEntries(res, rej))
async function walk(entry, base, out) {
  if (entry.isFile) {
    const file = await new Promise((res, rej) => entry.file(res, rej))
    out.push({ file, path: base + file.name })
  } else if (entry.isDirectory) {
    const reader = entry.createReader()
    for (;;) {
      // readEntries returns batches; loop until empty
      // eslint-disable-next-line no-await-in-loop
      const batch = await readEntries(reader)
      if (!batch.length) break
      // eslint-disable-next-line no-await-in-loop
      for (const e of batch) await walk(e, `${base}${entry.name}/`, out)
    }
  }
}
/** Files, whole folders (recursive) and zips from a drop event. Returns [{file, path}] */
export async function itemsFromDrop(dt) {
  const out = []
  const entries = [...(dt.items || [])].map((i) => i.webkitGetAsEntry?.()).filter(Boolean)
  if (entries.length) {
    for (const e of entries) await walk(e, '', out)
    return out
  }
  return [...dt.files].map((file) => ({ file, path: file.name }))
}

/**
 * Drag & drop surface. Accepts single files, many files, folders and .zip archives.
 * exts: lowercase extensions to keep (with dot). onItems gets [{file, path}].
 */
export default function DropZone({ onItems, exts, multiple = true, folder = true, label = 'Drop files here', hint, compact = false, busy = false, progress = null, className = '', children }) {
  const [over, setOver] = useState(false)
  const depth = useRef(0)
  const fileRef = useRef(null)
  const dirRef = useRef(null)
  const ok = (name) => !exts || exts.some((e) => name.toLowerCase().endsWith(e))
  const emit = (items) => {
    const keep = items.filter((i) => ok(i.file.name) && !i.file.name.startsWith('.'))
    if (!multiple) keep.splice(1)
    if (keep.length) onItems(keep)
  }
  const prevent = (e) => { e.preventDefault(); e.stopPropagation() }
  return (
    <div
      className={`drop ${over ? 'is-over' : ''} ${compact ? 'drop--compact' : ''} ${busy ? 'is-busy' : ''} ${className}`}
      onDragEnter={(e) => { prevent(e); depth.current++; setOver(true) }}
      onDragOver={prevent}
      onDragLeave={(e) => { prevent(e); if (--depth.current <= 0) { depth.current = 0; setOver(false) } }}
      onDrop={async (e) => { prevent(e); depth.current = 0; setOver(false); if (!busy) emit(await itemsFromDrop(e.dataTransfer)) }}
    >
      {children || (
        <div className="drop__body">
          <UploadCloud size={compact ? 22 : 34} aria-hidden="true" />
          <div>
            <strong>{busy ? 'Uploading…' : label}</strong>
            {hint && !compact && <p>{hint}</p>}
          </div>
        </div>
      )}
      <div className="drop__btns">
        <button type="button" className="abtn abtn--sm" disabled={busy} onClick={() => fileRef.current?.click()}>Choose {multiple ? 'files' : 'file'}</button>
        {folder && multiple && <button type="button" className="abtn abtn--sm" disabled={busy} onClick={() => dirRef.current?.click()}><FolderUp size={15} /> Choose folder</button>}
      </div>
      <input ref={fileRef} type="file" hidden multiple={multiple} onChange={(e) => { emit([...e.target.files].map((file) => ({ file, path: file.name }))); e.target.value = '' }} />
      <input ref={dirRef} type="file" hidden multiple webkitdirectory="" directory="" onChange={(e) => { emit([...e.target.files].map((file) => ({ file, path: file.webkitRelativePath || file.name }))); e.target.value = '' }} />
      {busy && progress !== null && <div className="drop__bar"><i style={{ width: `${Math.round(progress * 100)}%` }} /></div>}
    </div>
  )
}
export const MEDIA_EXTS = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.avif', '.svg', '.mp4', '.webm', '.mov', '.m4v', '.zip']
