import { Router } from 'express'
import fs from 'fs'
import path from 'path'
import Media from '../models/Media.js'
import Project from '../models/Project.js'
import { mediaUpload } from '../middleware/upload.js'
import { ingest } from '../services/uploadProcessor.js'
import { scheduleAutoBackup } from '../services/backup.js'
import { config } from '../config.js'
import { asyncHandler } from '../utils/helpers.js'
import { ORIENTATIONS } from '../utils/mediaProbe.js'

const r = Router()
const parse = (v, d) => { try { return JSON.parse(v) } catch { return d } }

r.get('/', asyncHandler(async (req, res) => {
  const { q = '', kind = '', page = 1, limit = 80 } = req.query
  const f = {}
  if (kind) f.kind = kind
  if (q) f.title = new RegExp(String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
  const [items, total] = await Promise.all([
    Media.find(f).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(Number(limit)).lean(),
    Media.countDocuments(f),
  ])
  res.json({ items, total })
}))

// Files, folders (paths[]) and .zip archives. mode=projects also creates one project per file/folder.
r.post('/upload', mediaUpload.any(), asyncHandler(async (req, res) => {
  const paths = parse(req.body.paths, [])
  const orientation = ORIENTATIONS.includes(req.body.orientation) ? req.body.orientation : 'auto'
  const out = await ingest(req.files || [], paths, req.body.mode === 'projects' ? 'projects' : 'library', orientation)
  if (out.projects.length) scheduleAutoBackup()
  res.status(201).json(out)
}))

r.patch('/:id', asyncHandler(async (req, res) => {
  const { title, alt, orientation, width, height } = req.body || {}
  const dim = (v) => Number.isFinite(Number(v)) && Number(v) > 0 && Number(v) < 100000
  const m = await Media.findByIdAndUpdate(req.params.id, {
    ...(title !== undefined && { title }), ...(alt !== undefined && { alt }),
    ...((orientation === 'auto' || ORIENTATIONS.includes(orientation)) && { orientation }),
    // the browser reports the size of formats the server cannot read (e.g. WebM)
    ...(dim(width) && dim(height) && { width: Math.round(width), height: Math.round(height) }),
  }, { new: true })
  scheduleAutoBackup()
  res.json(m)
}))

async function removeMedia(ids) {
  const docs = await Media.find({ _id: { $in: ids } })
  for (const d of docs) fs.rmSync(path.join(config.uploadDir, path.basename(d.url)), { force: true })
  await Media.deleteMany({ _id: { $in: ids } })
  await Project.updateMany({ cover: { $in: ids } }, { $set: { cover: null } })
  await Project.updateMany({}, { $pull: { media: { media: { $in: ids } } } })
}
r.delete('/:id', asyncHandler(async (req, res) => { await removeMedia([req.params.id]); scheduleAutoBackup(); res.json({ ok: true }) }))
r.post('/bulk-delete', asyncHandler(async (req, res) => { await removeMedia(req.body.ids || []); scheduleAutoBackup(); res.json({ ok: true }) }))
export default r
