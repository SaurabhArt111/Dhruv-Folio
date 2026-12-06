import crypto from 'crypto'
import mongoose from 'mongoose'
import { Router } from 'express'
import { openStream, publish } from '../services/live.js'
import rateLimit from 'express-rate-limit'
import Page from '../models/Page.js'
import Project from '../models/Project.js'
import FontFile from '../models/FontFile.js'
import Enquiry from '../models/Enquiry.js'
import { getSettings } from '../services/defaults.js'
import { projectQuery, resolveSections, serializeProject } from '../services/serialize.js'
import { sendMail } from '../services/mailer.js'
import { config } from '../config.js'
import { asyncHandler } from '../utils/helpers.js'

const r = Router()

r.get('/site', asyncHandler(async (req, res) => {
  const [settings, fonts, pages] = await Promise.all([
    getSettings(),
    FontFile.find().select('family url format').lean(),
    Page.find({ visible: true, showInNav: true }).sort({ order: 1 }).select('slug title navLabel').lean(),
  ])
  res.json({ settings, fonts, nav: pages.map((p) => ({ slug: p.slug, label: p.navLabel || p.title })) })
}))

r.get('/pages/:slug', asyncHandler(async (req, res) => {
  const page = await Page.findOne({ slug: req.params.slug, visible: true }).lean()
  if (!page) return res.status(404).json({ error: 'Page not found' })
  res.json({ ...page, sections: await resolveSections(page.sections) })
}))

r.get('/projects', asyncHandler(async (req, res) => {
  res.json((await projectQuery({ visible: true }).lean()).map(serializeProject))
}))

r.get('/projects/:slug', asyncHandler(async (req, res) => {
  const list = (await projectQuery({ visible: true }).lean()).map(serializeProject)
  const i = list.findIndex((p) => p.slug === req.params.slug)
  if (i < 0) return res.status(404).json({ error: 'Project not found' })
  res.json({ project: list[i], prev: list[(i - 1 + list.length) % list.length] && { slug: list[(i - 1 + list.length) % list.length].slug, title: list[(i - 1 + list.length) % list.length].title }, next: { slug: list[(i + 1) % list.length].slug, title: list[(i + 1) % list.length].title, cover: list[(i + 1) % list.length].cover } })
}))

const limiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 8, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many messages. Try again later.' } })
const readLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 150, standardHeaders: true, legacyHeaders: false, message: { error: 'Slow down a little.' } })

const hash = (t) => crypto.createHash('sha256').update(String(t)).digest('hex')
const sameHash = (a, b) => typeof a === 'string' && typeof b === 'string' && a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b))

/** What the sender is allowed to see of their own enquiry. */
function publicThread(e) {
  const thread = [
    { from: 'you', text: e.message, at: e.createdAt },
    ...(e.clientMessages || []).map((m) => ({ from: 'you', text: m.message, at: m.sentAt })),
    ...(e.responses || []).map((m) => ({ from: 'studio', text: m.message, at: m.sentAt })),
  ].sort((a, b) => new Date(a.at) - new Date(b.at))
  const replies = (e.responses || []).length
  return {
    id: String(e._id), subject: e.subject, budget: e.budget, createdAt: e.createdAt,
    status: e.status === 'archived' ? 'closed' : replies && e.status === 'replied' ? 'replied' : 'open',
    replies, lastReplyAt: replies ? e.responses[replies - 1].sentAt : null, thread,
    // the studio has opened the enquiry since the sender's last message
    seen: e.status !== 'new',
  }
}
async function findOwned(id, token) {
  if (!mongoose.isValidObjectId(id) || !token) return null
  const e = await Enquiry.findById(id).select('+tokenHash')
  return e && sameHash(e.tokenHash, hash(token)) ? e : null
}

r.post('/enquiries', limiter, asyncHandler(async (req, res) => {
  const { name, email, subject = '', budget = '', message, website } = req.body || {}
  if (website) return res.json({ ok: true }) // honeypot
  if (!name?.trim() || !/^\S+@\S+\.\S+$/.test(email || '') || !message?.trim()) return res.status(400).json({ error: 'Name, a valid email and a message are required.' })
  const token = crypto.randomBytes(24).toString('base64url')
  const e = await Enquiry.create({ name: name.trim().slice(0, 120), email, subject: String(subject).slice(0, 160), budget: String(budget).slice(0, 80), message: String(message).slice(0, 5000), tokenHash: hash(token), ip: req.ip, userAgent: req.headers['user-agent'] })
  if (config.smtp.notify) sendMail({ to: config.smtp.notify, replyTo: email, subject: `New enquiry from ${e.name}`, text: `${e.message}\n\n— ${e.name} <${e.email}>${e.budget ? `\nBudget: ${e.budget}` : ''}` })
  publish({ type: 'message', id: String(e._id), from: 'client', kind: 'new', name: e.name })
  res.status(201).json({ ok: true, id: String(e._id), token, enquiry: publicThread(e) })
}))

// The sender's browser asks for the latest state of the enquiries it has saved (id + private token each).
r.post('/enquiries/threads', readLimiter, asyncHandler(async (req, res) => {
  const items = Array.isArray(req.body?.items) ? req.body.items.slice(0, 50) : []
  const out = []
  for (const { id, token } of items) {
    const e = await findOwned(id, token)
    out.push(e ? publicThread(e) : { id, missing: true })
  }
  res.json({ items: out })
}))

// The sender adds a follow-up message to their own enquiry.
r.post('/enquiries/:id/messages', limiter, asyncHandler(async (req, res) => {
  const { token, message = '' } = req.body || {}
  if (!String(message).trim()) return res.status(400).json({ error: 'Write a message first.' })
  const e = await findOwned(req.params.id, token)
  if (!e) return res.status(404).json({ error: 'This enquiry is no longer available.' })
  const now = new Date()
  e.clientMessages.push({ message: String(message).slice(0, 5000), sentAt: now })
  e.status = 'new'; e.lastActivityAt = now; e.lastClientAt = now
  await e.save()
  if (config.smtp.notify) sendMail({ to: config.smtp.notify, replyTo: e.email, subject: `Follow-up from ${e.name}`, text: `${message}\n\n— ${e.name} <${e.email}>` })
  publish({ type: 'message', id: String(e._id), from: 'client', kind: 'follow-up', name: e.name })
  res.json({ enquiry: publicThread(e) })
}))

// Live stream for the sender's own enquiries: new replies, status changes and "typing…".
r.post('/enquiries/stream', readLimiter, asyncHandler(async (req, res) => {
  const items = Array.isArray(req.body?.items) ? req.body.items.slice(0, 50) : []
  const ids = []
  for (const { id, token } of items) if (await findOwned(id, token)) ids.push(String(id))
  if (!ids.length) return res.status(404).json({ error: 'Nothing to follow.' })
  const mine = new Set(ids)
  openStream(req, res, {
    visitorIds: ids,
    accept: async (evt) => {
      if (!mine.has(evt.id)) return null
      if (evt.type === 'typing') return evt.from === 'studio' ? { event: 'typing', data: { id: evt.id, on: evt.on } } : null
      if (evt.type === 'message' || evt.type === 'status') {
        const e = await Enquiry.findById(evt.id)
        return e ? { event: 'update', data: publicThread(e) } : { event: 'update', data: { id: evt.id, missing: true } }
      }
      return null
    },
  })
}))

// The sender is typing (the browser sends this at most every few seconds).
r.post('/enquiries/:id/typing', readLimiter, asyncHandler(async (req, res) => {
  const e = await findOwned(req.params.id, req.body?.token)
  if (!e) return res.status(404).end()
  publish({ type: 'typing', id: String(e._id), from: 'client', on: req.body?.on !== false })
  res.status(204).end()
}))

export default r
