import { isVideo } from './api'

export const orientationOfSize = (w, h) => {
  if (!w || !h) return ''
  const r = w / h
  return r > 1.08 ? 'landscape' : r < 0.92 ? 'portrait' : 'square'
}
// frame shape used when the picture's own size is not known yet, or the admin forced a different orientation
export const CANON = { landscape: 3 / 2, portrait: 4 / 5, square: 1 }
export const ORIENT_LABEL = { auto: 'Auto-detect', landscape: 'Landscape (wide)', portrait: 'Portrait (tall)', square: 'Square' }

/** key used to remember sizes the browser measured */
export const mkey = (m) => m?._id || m?.url

/** Effective orientation: admin's choice, else the stored size, else what the browser measured, else ''. */
export function orientationOf(m, dims = {}) {
  if (!m) return ''
  if (m.orientation) return m.orientation
  const d = dims[mkey(m)]
  return orientationOfSize(m.width || d?.w, m.height || d?.h)
}
/** width / height of the picture when known */
export function naturalRatio(m, dims = {}) {
  const d = dims[mkey(m)]
  const w = m?.width || d?.w, h = m?.height || d?.h
  return w && h ? w / h : 0
}
/** Ratio of the frame the layout reserves. Real ratio when it agrees with the orientation, a standard shape when it doesn't. */
export function frameRatio(m, dims = {}) {
  const o = orientationOf(m, dims) || 'landscape'
  const nat = naturalRatio(m, dims)
  if (nat && orientationOfSize(nat, 1) === o) return Math.min(3.2, Math.max(0.3, nat))
  return CANON[o]
}

/** Measure a picture or video in the browser (for formats the server cannot read). → {width,height} | null */
export function probeMedia(m) {
  return new Promise((resolve) => {
    if (!m?.url) return resolve(null)
    const done = (w, h) => resolve(w && h ? { width: w, height: h } : null)
    const timer = setTimeout(() => done(0, 0), 15000)
    if (isVideo(m)) {
      const v = document.createElement('video')
      v.preload = 'metadata'; v.muted = true
      v.onloadedmetadata = () => { clearTimeout(timer); done(v.videoWidth, v.videoHeight); v.removeAttribute('src'); v.load() }
      v.onerror = () => { clearTimeout(timer); done(0, 0) }
      v.src = m.url
    } else {
      const i = new Image()
      i.onload = () => { clearTimeout(timer); done(i.naturalWidth, i.naturalHeight) }
      i.onerror = () => { clearTimeout(timer); done(0, 0) }
      i.src = m.url
    }
  })
}

/** Split a run of tall/square items into rows of 2–3 so no row ends with a lonely leftover unless the run is a single item. */
export function chunkRun(n, max) {
  const out = []
  let k = n
  while (k > 0) {
    let take
    if (max >= 3) take = k === 4 ? 2 : k >= 3 ? 3 : k
    else take = k >= 2 ? 2 : 1
    out.push(take); k -= take
  }
  return out
}
