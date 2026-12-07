import fs from 'fs'
import path from 'path'
import AdmZip from 'adm-zip'
import Media from '../models/Media.js'
import Project from '../models/Project.js'
import { config } from '../config.js'
import { probeFile } from '../utils/mediaProbe.js'
import { kindOf, mimeOf, titleFromFilename, uid, uniqueSlug } from '../utils/helpers.js'

fs.mkdirSync(config.uploadDir, { recursive: true })
const ACCENTS = ['#89b9b2', '#e5694a', '#f2b84b', '#7a6cf0', '#3fa7d6', '#d9577f', '#5fbf7a']
const natural = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
const junk = (p) => p.split('/').some((s) => s.startsWith('.') || s === '__MACOSX' || s === 'Thumbs.db')
const cleanRel = (p) => path.posix.normalize(String(p).replace(/\\/g, '/')).replace(/^(\.\.\/|\/)+/, '')
const pretty = (s) => s.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim()

/**
 * files: multer files (disk). paths: relative paths aligned with files (folder uploads).
 * mode: 'library' keeps media only, 'projects' also creates projects
 *   - loose files        -> one project per file, titled by file name
 *   - files in a folder  -> one project per folder, titled by folder name
 */
export async function ingest(files, paths = [], mode = 'library', orientation = 'auto') {
  const staged = [], skipped = []
  for (let i = 0; i < files.length; i++) {
    const f = files[i]
    const rel = cleanRel(paths[i] || f.originalname)
    if (junk(rel)) { fs.rmSync(f.path, { force: true }); continue }
    if (path.extname(f.originalname).toLowerCase() === '.zip') {
      try {
        const zip = new AdmZip(f.path)
        for (const e of zip.getEntries()) {
          const zrel = cleanRel(e.entryName)
          if (e.isDirectory || junk(zrel) || zrel.includes('..')) continue
          const kind = kindOf(zrel)
          if (!kind) { skipped.push(zrel); continue }
          const filename = uid() + path.extname(zrel).toLowerCase()
          fs.writeFileSync(path.join(config.uploadDir, filename), e.getData())
          staged.push({ rel: zrel, filename, kind, size: e.header.size })
        }
      } catch { skipped.push(rel) }
      fs.rmSync(f.path, { force: true })
      continue
    }
    const kind = kindOf(f.originalname)
    if (!kind) { skipped.push(rel); fs.rmSync(f.path, { force: true }); continue }
    staged.push({ rel, filename: f.filename, kind, size: f.size })
  }
  staged.sort((a, b) => natural(a.rel, b.rel))

  // Drop a shared wrapper folder if it only wraps sub-folders
  const segs = staged.map((s) => s.rel.split('/'))
  if (segs.length && segs.every((s) => s.length >= 2 && s[0] === segs[0][0]) && segs.some((s) => s.length >= 3)) {
    staged.forEach((s) => { s.rel = s.rel.split('/').slice(1).join('/') })
  }

  const media = []
  for (const s of staged) {
    const parts = s.rel.split('/')
    const size = probeFile(path.join(config.uploadDir, s.filename)) || {}
    const doc = await Media.create({
      width: size.width || 0, height: size.height || 0, orientation,
      title: titleFromFilename(parts.at(-1)), filename: s.filename, originalName: parts.at(-1),
      url: `/uploads/${s.filename}`, mime: mimeOf(s.filename), kind: s.kind, size: s.size, folder: parts.length > 1 ? parts[0] : '',
    })
    media.push({ doc, parts })
  }

  const projects = []
  if (mode === 'projects') {
    const groups = new Map()
    for (const m of media) {
      const key = m.parts.length > 1 ? `dir:${m.parts[0]}` : `file:${m.doc._id}`
      if (!groups.has(key)) groups.set(key, { title: m.parts.length > 1 ? pretty(m.parts[0]) : m.doc.title, items: [] })
      groups.get(key).items.push(m.doc)
    }
    let order = ((await Project.findOne().sort({ order: -1 }).select('order'))?.order ?? -1) + 1
    for (const g of groups.values()) {
      const p = await Project.create({
        title: g.title, slug: await uniqueSlug(Project, g.title), cover: g.items[0]._id,
        media: g.items.map((d) => ({ media: d._id, caption: '' })), order: order++, accent: ACCENTS[order % ACCENTS.length],
      })
      projects.push(p)
    }
  }
  return { media: media.map((m) => m.doc), projects, skipped }
}
