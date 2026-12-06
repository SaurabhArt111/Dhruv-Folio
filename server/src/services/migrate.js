import Settings from '../models/Settings.js'
import Page from '../models/Page.js'
import Enquiry from '../models/Enquiry.js'

/** One-off content fixes for databases created by earlier versions. Each step runs once. */
const swapName = (v) => {
  if (typeof v === 'string') return v.replace(/Mira Vale/g, 'Dhruv Indori').replace(/\bMira\b/g, 'Dhruv')
  if (Array.isArray(v)) return v.map(swapName)
  if (v && typeof v === 'object' && !(v instanceof Date) && !v._bsontype) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, swapName(x)]))
  return v
}

export async function runMigrations() {
  const doc = await Settings.findOne({ key: 'site' })
  const data = doc?.data || {}
  const done = new Set(data._migrations || [])
  let changed = false

  if (!done.has('rename-dhruv')) {
    if (doc) { Object.assign(data, swapName(data)); changed = true }
    for (const page of await Page.find()) {
      const next = swapName(page.toObject().sections)
      if (JSON.stringify(next) !== JSON.stringify(page.toObject().sections)) { page.sections = next; await page.save() }
    }
    done.add('rename-dhruv'); changed = true
    console.log('[migrate] renamed sample designer to Dhruv Indori')
  }
  if (!done.has('light-default')) {
    if (data.theme?.mode === 'system') data.theme.mode = 'light'
    done.add('light-default'); changed = true
  }
  if (!done.has('enquiry-activity')) {
    await Enquiry.updateMany({ lastActivityAt: { $exists: false } }, [{ $set: { lastActivityAt: '$createdAt' } }])
    done.add('enquiry-activity'); changed = true
  }
  if (changed) {
    data._migrations = [...done]
    await Settings.findOneAndUpdate({ key: 'site' }, { data }, { upsert: true })
  }
}
