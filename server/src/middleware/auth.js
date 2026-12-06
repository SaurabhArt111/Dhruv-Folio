import jwt from 'jsonwebtoken'
import { config } from '../config.js'
import Admin from '../models/Admin.js'

export const signToken = (admin) => jwt.sign({ id: admin._id }, config.jwtSecret, { expiresIn: '7d' })

export async function requireAuth(req, res, next) {
  try {
    const h = req.headers.authorization || ''
    const token = h.startsWith('Bearer ') ? h.slice(7) : null
    if (!token) return res.status(401).json({ error: 'Not signed in' })
    const { id } = jwt.verify(token, config.jwtSecret)
    const admin = await Admin.findById(id)
    if (!admin) return res.status(401).json({ error: 'Account not found' })
    req.admin = admin
    next()
  } catch {
    res.status(401).json({ error: 'Session expired. Sign in again.' })
  }
}
