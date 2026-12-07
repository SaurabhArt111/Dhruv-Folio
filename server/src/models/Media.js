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
  width: { type: Number, default: 0 },
  height: { type: Number, default: 0 },
  orientation: { type: String, enum: ['auto', 'landscape', 'portrait', 'square'], default: 'auto' }, // auto = detect from width/height
}, { timestamps: true })
s.index({ createdAt: -1 })
export default mongoose.model('Media', s)
