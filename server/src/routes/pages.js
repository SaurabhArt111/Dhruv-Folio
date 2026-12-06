import { Router } from 'express'
import Page from '../models/Page.js'
import { asyncHandler, uid, uniqueSlug } from '../utils/helpers.js'

const r = Router()
const RESERVED = ['admin', 'api', 'uploads', 'privacy-admin']
const cleanSections = (arr = []) => arr.map((s) => ({ ...s, id: s.id || uid() }))

r.get('/', asyncHandler(async (req, res) => {
  const pages = await Page.find().sort({ order: 1 }).lean()
  res.json(pages.map((p) => ({ ...p, sectionCount: p.sections.length, sections: undefined })))
}))
r.get('/:id', asyncHandler(async (req, res) => {
  const p = await Page.findById(req.params.id).lean()
  p ? res.json(p) : res.status(404).json({ error: 'Not found' })
}))
r.post('/', asyncHandler(async (req, res) => {
  const { title = 'New page', description = '', showInNav = true, navLabel = '' } = req.body || {}
  let base = req.body.slug || title
  if (RESERVED.includes(base)) base += '-page'
  const last = await Page.findOne().sort({ order: -1 }).select('order')
  const p = await Page.create({ title, description, showInNav, navLabel, slug: await uniqueSlug(Page, base), order: (last?.order ?? -1) + 1, sections: cleanSections(req.body.sections) })
  res.status(201).json(p)
}))
r.put('/reorder', asyncHandler(async (req, res) => {
  await Page.bulkWrite((req.body.ids || []).map((id, i) => ({ updateOne: { filter: { _id: id }, update: { order: i } } })))
  res.json({ ok: true })
}))
r.put('/:id', asyncHandler(async (req, res) => {
  const { title, description, visible, showInNav, navLabel, sections, slug } = req.body || {}
  const cur = await Page.findById(req.params.id)
  if (!cur) return res.status(404).json({ error: 'Not found' })
  if (title !== undefined) cur.title = title
  if (description !== undefined) cur.description = description
  if (visible !== undefined) cur.visible = visible
  if (showInNav !== undefined) cur.showInNav = showInNav
  if (navLabel !== undefined) cur.navLabel = navLabel
  if (slug && cur.slug !== 'home' && slug !== cur.slug) cur.slug = RESERVED.includes(slug) ? cur.slug : await uniqueSlug(Page, slug, cur._id)
  if (Array.isArray(sections)) { cur.sections = cleanSections(sections); cur.markModified('sections') }
  await cur.save()
  res.json(cur)
}))
r.delete('/:id', asyncHandler(async (req, res) => {
  const p = await Page.findById(req.params.id)
  if (p?.slug === 'home') return res.status(400).json({ error: 'The home page cannot be deleted' })
  await p?.deleteOne()
  res.json({ ok: true })
}))
export default r
