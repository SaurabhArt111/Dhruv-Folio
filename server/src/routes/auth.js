import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import Admin from '../models/Admin.js'
import { requireAuth, signToken } from '../middleware/auth.js'
import { asyncHandler } from '../utils/helpers.js'

const r = Router()
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 12, message: { error: 'Too many attempts. Try again in a few minutes.' } })

r.post('/login', limiter, asyncHandler(async (req, res) => {
  const { email = '', password = '' } = req.body || {}
  const admin = await Admin.findOne({ email: String(email).toLowerCase().trim() }).select('+password')
  if (!admin || !(await admin.check(password))) return res.status(401).json({ error: 'Wrong email or password' })
  res.json({ token: signToken(admin), admin: { id: admin._id, email: admin.email, name: admin.name } })
}))
r.get('/me', requireAuth, (req, res) => res.json({ admin: { id: req.admin._id, email: req.admin.email, name: req.admin.name } }))
r.put('/profile', requireAuth, asyncHandler(async (req, res) => {
  const { name, email } = req.body || {}
  if (name) req.admin.name = name
  if (email) req.admin.email = email
  await req.admin.save()
  res.json({ admin: { id: req.admin._id, email: req.admin.email, name: req.admin.name } })
}))
r.put('/password', requireAuth, asyncHandler(async (req, res) => {
  const { current = '', next = '' } = req.body || {}
  const admin = await Admin.findById(req.admin._id).select('+password')
  if (!(await admin.check(current))) return res.status(400).json({ error: 'Current password is wrong' })
  if (next.length < 8) return res.status(400).json({ error: 'New password needs at least 8 characters' })
  admin.password = next
  await admin.save()
  res.json({ ok: true })
}))
export default r
