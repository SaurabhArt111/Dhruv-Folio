import path from 'path'
import crypto from 'crypto'

export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)
export const uid = () => crypto.randomBytes(8).toString('hex')

export const slugify = (s = '') =>
  String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'untitled'

export async function uniqueSlug(Model, base, excludeId) {
  const root = slugify(base)
  let slug = root, n = 1
  // eslint-disable-next-line no-await-in-loop
  while (await Model.exists({ slug, ...(excludeId ? { _id: { $ne: excludeId } } : {}) })) slug = `${root}-${++n}`
  return slug
}

const IMG = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.avif', '.svg']
const VID = ['.mp4', '.webm', '.mov', '.m4v']
export const FONT_EXT = ['.woff2', '.woff', '.ttf', '.otf']
export function kindOf(name) {
  const e = path.extname(name).toLowerCase()
  if (IMG.includes(e)) return 'image'
  if (VID.includes(e)) return 'video'
  return null
}
export const mimeOf = (name) => ({
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif', '.webp': 'image/webp',
  '.avif': 'image/avif', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.m4v': 'video/mp4',
}[path.extname(name).toLowerCase()] || 'application/octet-stream')

/** "my_cool-file.final.png" -> "my cool file.final" */
export const titleFromFilename = (name) =>
  path.basename(name, path.extname(name)).replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim() || 'Untitled'

export const deepMerge = (base, extra) => {
  if (extra === undefined) return base
  if (Array.isArray(extra) || extra === null || typeof extra !== 'object') return extra
  const out = { ...(base && typeof base === 'object' && !Array.isArray(base) ? base : {}) }
  for (const k of Object.keys(extra)) out[k] = deepMerge(out[k], extra[k])
  return out
}
