import mongoose from 'mongoose'
const { ObjectId } = mongoose.Schema.Types
const s = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  subtitle: { type: String, default: '' },
  description: { type: String, default: '' },
  slug: { type: String, required: true, unique: true },
  cover: { type: ObjectId, ref: 'Media', default: null },
  media: [{ media: { type: ObjectId, ref: 'Media' }, caption: { type: String, default: '' }, orientation: { type: String, default: '' }, _id: false }],
  link: { type: String, default: '' },
  linkLabel: { type: String, default: '' }, // blank => "Visit"
  accent: { type: String, default: '#89b9b2' },
  year: { type: String, default: '' },
  category: { type: String, default: '' },
  tags: [String],
  stats: [{ value: String, label: String, _id: false }],
  details: [{ label: String, value: String, _id: false }],
  visible: { type: Boolean, default: true },
  featured: { type: Boolean, default: false },
  order: { type: Number, default: 0 },
}, { timestamps: true })
s.index({ order: 1 })
export default mongoose.model('Project', s)
