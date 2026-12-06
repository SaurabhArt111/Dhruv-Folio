import { Router } from 'express'
import Backup from '../models/Backup.js'
import { createBackup, restoreSnapshot } from '../services/backup.js'
import { memoryUpload } from '../middleware/upload.js'
import { asyncHandler } from '../utils/helpers.js'
import fs from 'fs'
import path from 'path'
import { config } from '../config.js'

const r = Router()
r.get('/', asyncHandler(async (req, res) => res.json(await Backup.find().select('-data').sort({ createdAt: -1 }).lean())))
r.post('/', asyncHandler(async (req, res) => res.status(201).json(await createBackup({ kind: 'manual', note: req.body?.note || '' }))))
r.get('/:id/download', asyncHandler(async (req, res) => {
  const b = await Backup.findById(req.params.id)
  if (!b) return res.status(404).json({ error: 'Not found' })
  res.setHeader('Content-Type', 'application/json'); res.setHeader('Content-Disposition', `attachment; filename=${b.name}.json`)
  res.send(JSON.stringify(b.data, null, 2))
}))
r.post('/:id/restore', asyncHandler(async (req, res) => {
  const b = await Backup.findById(req.params.id)
  if (!b) return res.status(404).json({ error: 'Not found' })
  res.json({ restored: await restoreSnapshot(b.data) })
}))
r.post('/import', memoryUpload.single('file'), asyncHandler(async (req, res) => {
  let data
  try { data = JSON.parse(req.file.buffer.toString('utf8')) } catch { return res.status(400).json({ error: 'That is not a valid backup JSON file' }) }
  const restored = await restoreSnapshot(data)
  await createBackup({ kind: 'import', note: `Imported ${req.file.originalname}` })
  res.json({ restored })
}))
r.delete('/:id', asyncHandler(async (req, res) => {
  const b = await Backup.findByIdAndDelete(req.params.id)
  if (b) fs.rmSync(path.join(config.backupDir, `${b.name}.json`), { force: true })
  res.json({ ok: true })
}))
export default r
