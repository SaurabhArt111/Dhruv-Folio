import fs from 'fs'
import path from 'path'
import crypto from 'crypto'
import Backup from '../models/Backup.js'
import Project from '../models/Project.js'
import Media from '../models/Media.js'
import { config } from '../config.js'

fs.mkdirSync(config.backupDir, { recursive: true })
const MAX_AUTO = 30

/** Snapshot of the whole folio collection (projects + the media records they use). */
export async function snapshot() {
  const projects = await Project.find().sort({ order: 1 }).lean()
  const ids = new Set()
  projects.forEach((p) => { if (p.cover) ids.add(String(p.cover)); (p.media || []).forEach((x) => x.media && ids.add(String(x.media))) })
  const media = ids.size ? await Media.find({ _id: { $in: [...ids] } }).lean() : []
  return { version: 1, createdAt: new Date().toISOString(), projects, media }
}
const hashOf = (s) => crypto.createHash('sha1').update(JSON.stringify({ p: s.projects, m: s.media.map((x) => x._id) })).digest('hex')

function writeFiles(name, data) {
  try {
    const json = JSON.stringify(data, null, 2)
    fs.writeFileSync(path.join(config.backupDir, `${name}.json`), json)
    fs.writeFileSync(path.join(config.backupDir, 'folio-latest.json'), json) // always-current mirror
  } catch (e) { console.error('[backup] file write failed', e.message) }
}

export async function createBackup({ kind = 'manual', note = '' } = {}) {
  const data = await snapshot()
  const hash = hashOf(data)
  if (kind === 'auto') {
    const last = await Backup.findOne().sort({ createdAt: -1 }).select('hash')
    if (last?.hash === hash) { writeFiles('folio-latest', data); return null }
  }
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const name = `folio-${kind}-${stamp}`
  const doc = await Backup.create({ name, kind, note, count: data.projects.length, hash, data })
  writeFiles(name, data)
  if (kind === 'auto') {
    const autos = await Backup.find({ kind: 'auto' }).sort({ createdAt: -1 }).select('_id name')
    for (const old of autos.slice(MAX_AUTO)) {
      await Backup.deleteOne({ _id: old._id })
      fs.rmSync(path.join(config.backupDir, `${old.name}.json`), { force: true })
    }
  }
  return doc
}

let timer
/** Call after any folio change; coalesces bursts into one backup. */
export function scheduleAutoBackup(delay = 15000) {
  clearTimeout(timer)
  timer = setTimeout(() => createBackup({ kind: 'auto', note: 'Automatic backup after changes' }).catch((e) => console.error('[backup]', e.message)), delay)
}

export async function restoreSnapshot(data) {
  if (!data || !Array.isArray(data.projects)) throw Object.assign(new Error('Invalid backup file'), { status: 400 })
  await createBackup({ kind: 'auto', note: 'Safety copy before restore' })
  for (const md of data.media || []) await Media.updateOne({ _id: md._id }, { $set: md }, { upsert: true })
  await Project.deleteMany({})
  if (data.projects.length) await Project.insertMany(data.projects, { ordered: false })
  return data.projects.length
}
