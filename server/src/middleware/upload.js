import multer from 'multer'
import path from 'path'
import fs from 'fs'
import { config } from '../config.js'
import { uid } from '../utils/helpers.js'

fs.mkdirSync(path.join(config.uploadDir, 'fonts'), { recursive: true })
const disk = (dir) => multer.diskStorage({
  destination: (req, file, cb) => cb(null, dir),
  filename: (req, file, cb) => cb(null, uid() + path.extname(file.originalname).toLowerCase()),
})
// media: up to 500 files, 400 MB each (zips can be large)
export const mediaUpload = multer({ storage: disk(config.uploadDir), limits: { fileSize: 400 * 1024 * 1024, files: 500 } })
export const fontUpload = multer({ storage: disk(path.join(config.uploadDir, 'fonts')), limits: { fileSize: 15 * 1024 * 1024, files: 1 } })
export const memoryUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 60 * 1024 * 1024, files: 1 } })
