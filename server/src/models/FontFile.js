import mongoose from 'mongoose'
export default mongoose.model('FontFile', new mongoose.Schema({
  family: { type: String, required: true },
  url: { type: String, required: true },
  format: String,
  filename: String,
}, { timestamps: true }))
