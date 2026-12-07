import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import compression from 'compression'
import morgan from 'morgan'
import path from 'path'
import fs from 'fs'
import { config } from './config.js'
import { connectDB } from './db.js'
import { requireAuth } from './middleware/auth.js'
import { errorHandler, notFound } from './middleware/errors.js'
import publicRoutes from './routes/public.js'
import authRoutes from './routes/auth.js'
import mediaRoutes from './routes/media.js'
import projectRoutes from './routes/projects.js'
import pageRoutes from './routes/pages.js'
import settingsRoutes from './routes/settings.js'
import enquiryRoutes from './routes/enquiries.js'
import backupRoutes from './routes/backups.js'
import Project from './models/Project.js'
import Media from './models/Media.js'
import Enquiry from './models/Enquiry.js'
import Page from './models/Page.js'
import Backup from './models/Backup.js'
import { ensureAdmin, seedSample } from './services/seed.js'
import { backfillMediaDims, runMigrations } from './services/migrate.js'
import { asyncHandler } from './utils/helpers.js'

const app = express()
app.set('trust proxy', 1)
app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: { policy: 'cross-origin' } }))
app.use(cors({ origin: [config.clientOrigin, /localhost:\d+$/], credentials: true }))
// never compress live event streams (compression buffers them)
app.use(compression({ filter: (req, res) => !String(res.getHeader('Content-Type') || '').includes('event-stream') && compression.filter(req, res) }))
app.use(express.json({ limit: '4mb' }))
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'))

// Uploaded media. SVGs are sandboxed so scripts inside can never run when opened directly.
app.use('/uploads', express.static(config.uploadDir, {
  maxAge: '30d', immutable: true,
  setHeaders: (res, file) => {
    res.setHeader('Access-Control-Allow-Origin', '*')
    if (file.endsWith('.svg')) res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox")
  },
}))

app.get('/api/health', (req, res) => res.json({ ok: true }))
app.use('/api', publicRoutes)
app.use('/api/auth', authRoutes)

const admin = express.Router()
admin.use(requireAuth)
admin.get('/stats', asyncHandler(async (req, res) => {
  const [projects, media, pages, newEnquiries, enquiries, lastBackup] = await Promise.all([
    Project.countDocuments(), Media.countDocuments(), Page.countDocuments(), Enquiry.countDocuments({ status: 'new' }), Enquiry.countDocuments(),
    Backup.findOne().sort({ createdAt: -1 }).select('createdAt kind count'),
  ])
  res.json({ projects, media, pages, newEnquiries, enquiries, lastBackup, recent: await Enquiry.find().sort({ createdAt: -1 }).limit(5).lean() })
}))
admin.use('/media', mediaRoutes)
admin.use('/projects', projectRoutes)
admin.use('/pages', pageRoutes)
admin.use('/settings', settingsRoutes)
admin.use('/enquiries', enquiryRoutes)
admin.use('/backups', backupRoutes)
app.use('/api/admin', admin)
app.use('/api', notFound)

// Production: serve the built React app
if (fs.existsSync(config.clientDist)) {
  app.use(express.static(config.clientDist, { maxAge: '1h', index: false }))
  app.get('*', (req, res) => res.sendFile(path.join(config.clientDist, 'index.html')))
}
app.use(errorHandler)

async function start() {
  await connectDB()
  await ensureAdmin()
  if (config.seedSample) await seedSample()
  await runMigrations()
  await backfillMediaDims().catch((e) => console.warn('[migrate] media sizes skipped:', e.message))
  app.listen(config.port, () => console.log(`[api] http://localhost:${config.port}`))
}
start().catch((e) => { console.error(e); process.exit(1) })
