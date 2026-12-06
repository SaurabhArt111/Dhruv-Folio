import mongoose from 'mongoose'
const s = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  subject: { type: String, default: '' },
  budget: { type: String, default: '' },
  message: { type: String, required: true },
  status: { type: String, enum: ['new', 'read', 'replied', 'archived'], default: 'new' },
  // replies written by the designer in the admin (shown to the sender in "Messages" on their device)
  responses: [{ message: String, via: { type: String, default: 'note' }, sentAt: { type: Date, default: Date.now }, _id: false }],
  // follow-up messages the sender adds later from their device
  clientMessages: [{ message: String, sentAt: { type: Date, default: Date.now }, _id: false }],
  // sha256 of the private token kept in the sender's browser; never returned by the API
  tokenHash: { type: String, select: false, index: true },
  lastActivityAt: { type: Date, default: Date.now },
  lastClientAt: { type: Date },
  ip: String, userAgent: String,
}, { timestamps: true })
s.index({ createdAt: -1 })
s.index({ lastActivityAt: -1 })
export default mongoose.model('Enquiry', s)
