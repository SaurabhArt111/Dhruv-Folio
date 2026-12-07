import Project from '../models/Project.js'
import Media from '../models/Media.js'
import { orientationOf } from '../utils/mediaProbe.js'

// orientation: the admin's choice wins (per project item, then per media file); otherwise it is detected from the pixel size.
// '' means unknown yet: the browser measures it and the page lays itself out once it knows.
const m = (x, override = '') => {
  if (!x || !x.url) return null
  const own = x.orientation && x.orientation !== 'auto' ? x.orientation : ''
  return {
    _id: x._id, url: x.url, kind: x.kind, title: x.title || '', alt: x.alt || '',
    width: x.width || 0, height: x.height || 0,
    orientation: override || own || orientationOf(x.width, x.height),
  }
}

export function serializeProject(p) {
  const media = (p.media || []).map((it) => (it.media && it.media.url ? { ...m(it.media, it.orientation), caption: it.caption || '' } : null)).filter(Boolean)
  const cover = m(p.cover) || media[0] || null
  return {
    _id: p._id, slug: p.slug, title: p.title, subtitle: p.subtitle, description: p.description,
    accent: p.accent, year: p.year, category: p.category, tags: p.tags || [],
    link: p.link, linkLabel: p.linkLabel, stats: p.stats || [], details: p.details || [],
    cover, media,
  }
}
const populate = [{ path: 'cover' }, { path: 'media.media' }]
export const projectQuery = (filter = {}) => Project.find(filter).sort({ order: 1, createdAt: -1 }).populate(populate)

export async function resolveSections(sections = []) {
  const visible = await projectQuery({ visible: true }).lean()
  const byId = new Map(visible.map((p) => [String(p._id), p]))
  const mediaIds = [...new Set(sections.flatMap((s) => s.mediaIds || []))]
  const mediaDocs = mediaIds.length ? await Media.find({ _id: { $in: mediaIds } }).lean() : []
  const mById = new Map(mediaDocs.map((d) => [String(d._id), d]))
  return sections.filter((s) => s.visible !== false).map((s) => {
    let projects = []
    if (s.source === 'selected') projects = (s.projectIds || []).map((id) => byId.get(String(id))).filter(Boolean)
    else if (s.source === 'category') projects = visible.filter((p) => (p.category || '').toLowerCase() === (s.category || '').toLowerCase())
    else if (s.source === 'all' || s.source === undefined) projects = visible
    if (s.limit > 0) projects = projects.slice(0, s.limit)
    const media = (s.mediaIds || []).map((id) => mById.get(String(id))).filter(Boolean).map((d) => m(d))
    return { ...s, projects: s.source === 'media' || s.source === 'none' ? [] : projects.map(serializeProject), media }
  })
}
