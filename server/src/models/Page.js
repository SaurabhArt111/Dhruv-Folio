import mongoose from 'mongoose'
const s = new mongoose.Schema({
  slug: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  visible: { type: Boolean, default: true },
  showInNav: { type: Boolean, default: true },
  navLabel: { type: String, default: '' },
  order: { type: Number, default: 0 },
  sections: { type: [mongoose.Schema.Types.Mixed], default: [] },
}, { timestamps: true, minimize: false })
export default mongoose.model('Page', s)
