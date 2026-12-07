import { useState } from 'react'
import { adm, uploadFiles } from '../../lib/api'
import { probeMedia } from '../../lib/media'
import { useToast } from './Toast'

export function useUpload() {
  const { toast } = useToast()
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(null)
  const upload = async (items, mode = 'library', orientation = 'auto') => {
    setBusy(true); setProgress(0)
    try {
      const r = await uploadFiles(items, { mode, orientation, onProgress: setProgress })
      // formats the server cannot measure (e.g. WebM): let the browser read the size once and save it
      r.media = await Promise.all(r.media.map(async (m) => {
        if (m.width && m.height) return m
        const d = await probeMedia(m)
        if (!d) return m
        adm(`/media/${m._id}`, { method: 'PATCH', body: d }).catch(() => {})
        return { ...m, ...d }
      }))
      const bits = [`${r.media.length} file${r.media.length === 1 ? '' : 's'} uploaded`]
      if (r.projects.length) bits.push(`${r.projects.length} project${r.projects.length === 1 ? '' : 's'} created`)
      if (r.skipped.length) bits.push(`${r.skipped.length} skipped (unsupported type)`)
      toast(bits.join(' · '), r.media.length ? 'ok' : 'err')
      return r
    } catch (e) { toast(e.message, 'err'); return null }
    finally { setBusy(false); setProgress(null) }
  }
  return { upload, busy, progress }
}
