import { useState } from 'react'
import { uploadFiles } from '../../lib/api'
import { useToast } from './Toast'

export function useUpload() {
  const { toast } = useToast()
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(null)
  const upload = async (items, mode = 'library') => {
    setBusy(true); setProgress(0)
    try {
      const r = await uploadFiles(items, { mode, onProgress: setProgress })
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
