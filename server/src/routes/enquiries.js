import { Router } from 'express'
import { isOnline, openStream, publish } from '../services/live.js'
import Enquiry from '../models/Enquiry.js'
import { sendMail, mailEnabled } from '../services/mailer.js'
import { asyncHandler } from '../utils/helpers.js'

const r = Router()
const rx = (s) => new RegExp(String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')

r.get('/', asyncHandler(async (req, res) => {
  const { status, q } = req.query
  const f = {}
  if (status && status !== 'all') f.status = status
  if (q) f.$or = [{ name: rx(q) }, { email: rx(q) }, { message: rx(q) }, { subject: rx(q) }]
  const [items, counts] = await Promise.all([
    Enquiry.find(f).sort({ lastActivityAt: -1, createdAt: -1 }).limit(300).lean(),
    Enquiry.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
  ])
  res.json({ items, counts: Object.fromEntries(counts.map((c) => [c._id, c.n])), mailEnabled: mailEnabled() })
}))
r.get('/export.csv', asyncHandler(async (req, res) => {
  const rows = await Enquiry.find().sort({ createdAt: -1 }).lean()
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const csv = ['date,name,email,subject,budget,status,message,replies', ...rows.map((e) => [e.createdAt.toISOString(), e.name, e.email, e.subject, e.budget, e.status, e.message, (e.responses || []).map((x) => x.message).join(' | ')].map(q).join(','))].join('\n')
  res.setHeader('Content-Type', 'text/csv'); res.setHeader('Content-Disposition', 'attachment; filename=enquiries.csv')
  res.send(csv)
}))
r.get('/notifications', asyncHandler(async (req, res) => {
  const [unread, items] = await Promise.all([
    Enquiry.countDocuments({ status: 'new' }),
    Enquiry.find({ status: 'new' }).sort({ lastActivityAt: -1, createdAt: -1 }).limit(12).lean(),
  ])
  res.json({
    unread,
    items: items.map((e) => {
      const follow = Boolean(e.clientMessages?.length)
      const last = e.clientMessages?.length ? e.clientMessages[e.clientMessages.length - 1].message : e.message
      return { _id: e._id, name: e.name, subject: e.subject, kind: follow ? 'follow-up' : 'new', snippet: String(last).slice(0, 120), at: e.lastActivityAt || e.createdAt }
    }),
  })
}))
// Live admin stream: new enquiries, visitor follow-ups, visitor typing and online presence.
r.get('/events', (req, res) => {
  openStream(req, res, {
    accept: async (evt) => {
      if (evt.type === 'message' && evt.from === 'client') return { event: 'message', data: evt }
      if (evt.type === 'typing' && evt.from === 'client') return { event: 'typing', data: { id: evt.id, on: evt.on } }
      if (evt.type === 'presence') return { event: 'presence', data: { id: evt.id, online: evt.online } }
      return null
    },
  })
})
r.get('/:id', asyncHandler(async (req, res) => {
  const e = await Enquiry.findById(req.params.id).lean()
  if (!e) return res.status(404).json({ error: 'Not found' })
  res.json({ ...e, online: isOnline(e._id) })
}))
r.patch('/:id', asyncHandler(async (req, res) => {
  const { status } = req.body || {}
  const e = await Enquiry.findByIdAndUpdate(req.params.id, { status }, { new: true, runValidators: true }).lean()
  if (!e) return res.status(404).json({ error: 'Not found' })
  publish({ type: 'status', id: String(e._id) }) // lets the sender see "Seen"
  res.json({ ...e, online: isOnline(e._id) })
}))
r.post('/:id/typing', (req, res) => {
  publish({ type: 'typing', id: String(req.params.id), from: 'studio', on: req.body?.on !== false })
  res.status(204).end()
})
r.post('/:id/reply', asyncHandler(async (req, res) => {
  const { message = '', sendEmail = false } = req.body || {}
  if (!message.trim()) return res.status(400).json({ error: 'Write a reply first' })
  const e = await Enquiry.findById(req.params.id)
  if (!e) return res.status(404).json({ error: 'Not found' })
  const willEmail = Boolean(sendEmail && mailEnabled())
  e.responses.push({ message: String(message).slice(0, 5000), via: willEmail ? 'email' : 'note' })
  e.status = 'replied'
  e.lastActivityAt = new Date()
  await e.save()
  publish({ type: 'typing', id: String(e._id), from: 'studio', on: false })
  publish({ type: 'message', id: String(e._id), from: 'studio' })
  // the chat message is delivered instantly; the optional email copy goes out in the background
  if (willEmail) sendMail({ to: e.email, subject: `Re: ${e.subject || 'your enquiry'}`, text: `${message}\n\n—\nYou can also read and answer this on the website: open “Messages” in the menu, on the device you wrote from.` })
  res.json({ enquiry: { ...e.toObject(), online: isOnline(e._id) }, emailed: willEmail })
}))
r.delete('/:id', asyncHandler(async (req, res) => {
  await Enquiry.findByIdAndDelete(req.params.id)
  publish({ type: 'status', id: String(req.params.id) })
  res.json({ ok: true })
}))
export default r
