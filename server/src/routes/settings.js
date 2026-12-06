import { Router } from 'express'
import fs from 'fs'
import path from 'path'
import FontFile from '../models/FontFile.js'
import { fontUpload } from '../middleware/upload.js'
import { getSettings, saveSettings } from '../services/defaults.js'
import { asyncHandler, FONT_EXT } from '../utils/helpers.js'
import { config } from '../config.js'

const r = Router()
r.get('/', asyncHandler(async (req, res) => res.json(await getSettings())))
r.put('/', asyncHandler(async (req, res) => res.json(await saveSettings(req.body || {}))))

// Custom font families
r.get('/fonts', asyncHandler(async (req, res) => res.json(await FontFile.find().sort({ family: 1 }).lean())))
r.post('/fonts', fontUpload.single('font'), asyncHandler(async (req, res) => {
  const f = req.file
  if (!f) return res.status(400).json({ error: 'Choose a font file' })
  const ext = path.extname(f.originalname).toLowerCase()
  if (!FONT_EXT.includes(ext)) { fs.rmSync(f.path, { force: true }); return res.status(400).json({ error: 'Use .woff2, .woff, .ttf or .otf' }) }
  const family = (req.body.family || path.basename(f.originalname, ext)).replace(/[_-]+/g, ' ').trim()
  const format = { '.woff2': 'woff2', '.woff': 'woff', '.ttf': 'truetype', '.otf': 'opentype' }[ext]
  res.status(201).json(await FontFile.create({ family, url: `/uploads/fonts/${f.filename}`, format, filename: f.originalname }))
}))
r.delete('/fonts/:id', asyncHandler(async (req, res) => {
  const f = await FontFile.findByIdAndDelete(req.params.id)
  if (f) fs.rmSync(path.join(config.uploadDir, 'fonts', path.basename(f.url)), { force: true })
  res.json({ ok: true })
}))
export default r
