import mongoose from 'mongoose'
const s = new mongoose.Schema({ key: { type: String, default: 'site', unique: true }, data: { type: mongoose.Schema.Types.Mixed, default: {} } }, { timestamps: true, minimize: false })
export default mongoose.model('Settings', s)
