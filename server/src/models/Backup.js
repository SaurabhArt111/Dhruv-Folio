import mongoose from 'mongoose'
export default mongoose.model('Backup', new mongoose.Schema({
  name: String,
  kind: { type: String, enum: ['manual', 'auto', 'import'], default: 'manual' },
  note: { type: String, default: '' },
  count: Number,
  hash: String,
  data: mongoose.Schema.Types.Mixed, // { projects:[], media:[] }
}, { timestamps: true, minimize: false }))
