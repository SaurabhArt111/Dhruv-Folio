import { Router } from 'express'
import Project from '../models/Project.js'
import { scheduleAutoBackup } from '../services/backup.js'
import { asyncHandler, uniqueSlug } from '../utils/helpers.js'

const r = Router()
const pop = [{ path: 'cover' }, { path: 'media.media' }]
// accent colours are used in inline styles: accept hex / rgb() / hsl() only
const COLOR_RE = /^(#[0-9a-f]{3,8}|(rgb|hsl)a?\([\d.,%\s/deg-]+\))$/i
const ORIENT = ['', 'landscape', 'portrait', 'square']
const FIELDS = ['title', 'subtitle', 'description', 'link', 'linkLabel', 'accent', 'year', 'category', 'tags', 'stats', 'details', 'visible', 'featured']

function pick(body) {
  const o = {}
  for (const k of FIELDS) if (body[k] !== undefined) o[k] = body[k]
  if (body.cover !== undefined) o.cover = body.cover?._id || body.cover || null
  if (Array.isArray(body.media)) o.media = body.media.filter((m) => m.media).map((m) => ({ media: m.media._id || m.media, caption: m.caption || '', orientation: ORIENT.includes(m.orientation) ? m.orientation : '' }))
  if (Array.isArray(o.stats)) o.stats = o.stats.filter((s) => s.value || s.label)
  if (Array.isArray(o.details)) o.details = o.details.filter((s) => s.label || s.value)
  if (typeof o.link === 'string') o.link = o.link.trim()
  if (o.accent !== undefined && !COLOR_RE.test(String(o.accent).trim())) delete o.accent
  else if (o.accent !== undefined) o.accent = String(o.accent).trim()
  return o
}

r.get('/', asyncHandler(async (req, res) => res.json(await Project.find().sort({ order: 1, createdAt: -1 }).populate(pop).lean())))
r.get('/:id', asyncHandler(async (req, res) => {
  const p = await Project.findById(req.params.id).populate(pop).lean()
  p ? res.json(p) : res.status(404).json({ error: 'Not found' })
}))
r.post('/', asyncHandler(async (req, res) => {
  const data = pick(req.body)
  if (!data.title?.trim()) return res.status(400).json({ error: 'Title is required' })
  const last = await Project.findOne().sort({ order: -1 }).select('order')
  const p = await Project.create({ ...data, slug: await uniqueSlug(Project, req.body.slug || data.title), order: (last?.order ?? -1) + 1 })
  scheduleAutoBackup()
  res.status(201).json(await Project.findById(p._id).populate(pop).lean())
}))
r.put('/reorder', asyncHandler(async (req, res) => {
  const ids = req.body.ids || []
  await Project.bulkWrite(ids.map((id, i) => ({ updateOne: { filter: { _id: id }, update: { order: i } } })))
  scheduleAutoBackup()
  res.json({ ok: true })
}))
r.put('/:id', asyncHandler(async (req, res) => {
  const data = pick(req.body)
  if (req.body.slug) data.slug = await uniqueSlug(Project, req.body.slug, req.params.id)
  const p = await Project.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true }).populate(pop).lean()
  if (!p) return res.status(404).json({ error: 'Not found' })
  scheduleAutoBackup()
  res.json(p)
}))
r.post('/:id/duplicate', asyncHandler(async (req, res) => {
  const src = await Project.findById(req.params.id).lean()
  if (!src) return res.status(404).json({ error: 'Not found' })
  const { _id, createdAt, updatedAt, ...rest } = src
  const last = await Project.findOne().sort({ order: -1 }).select('order')
  const p = await Project.create({ ...rest, title: `${src.title} copy`, slug: await uniqueSlug(Project, `${src.title} copy`), visible: false, order: (last?.order ?? 0) + 1 })
  scheduleAutoBackup()
  res.status(201).json(p)
}))
r.delete('/:id', asyncHandler(async (req, res) => { await Project.findByIdAndDelete(req.params.id); scheduleAutoBackup(); res.json({ ok: true }) }))
export default r
