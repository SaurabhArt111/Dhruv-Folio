import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'
dotenv.config()
const __dirname = path.dirname(fileURLToPath(import.meta.url))
export const ROOT = path.resolve(__dirname, '..')
export const config = {
  port: Number(process.env.PORT) || 5000,
  mongo: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/graphic_folio',
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-me',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  adminEmail: process.env.ADMIN_EMAIL || 'admin@example.com',
  adminPassword: process.env.ADMIN_PASSWORD || 'ChangeMe123!',
  seedSample: process.env.SEED_SAMPLE !== 'false',
  uploadDir: path.resolve(ROOT, process.env.UPLOAD_DIR || 'uploads'),
  backupDir: path.resolve(ROOT, process.env.BACKUP_DIR || 'backups'),
  clientDist: path.resolve(ROOT, '../client/dist'),
  smtp: {
    host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER, pass: process.env.SMTP_PASS,
    from: process.env.SMTP_FROM, notify: process.env.NOTIFY_EMAIL,
  },
}
