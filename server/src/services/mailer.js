import nodemailer from 'nodemailer'
import { config } from '../config.js'
let tx
const ready = () => !!(config.smtp.host && config.smtp.user)
export async function sendMail({ to, subject, text, replyTo }) {
  if (!ready() || !to) return false
  tx ||= nodemailer.createTransport({ host: config.smtp.host, port: config.smtp.port, secure: config.smtp.port === 465, auth: { user: config.smtp.user, pass: config.smtp.pass } })
  try {
    await tx.sendMail({ from: config.smtp.from || config.smtp.user, to, subject, text, replyTo })
    return true
  } catch (e) { console.error('[mail]', e.message); return false }
}
export const mailEnabled = ready
