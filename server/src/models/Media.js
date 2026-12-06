import mongoose from 'mongoose'
const s = new mongoose.Schema({
  title: { type: String, default: '' },
  alt: { type: String, default: '' },
  filename: String,
  originalName: String,
  url: { type: String, required: true },
  mime: String,
  kind: { type: String, enum: ['image', 'video'], default: 'image' },
  size: Number,
  folder: { type: String, default: '' },
}, { timestamps: true })
s.index({ createdAt: -1 })
export default mongoose.model('Media', s)
