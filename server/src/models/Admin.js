import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
const s = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  name: { type: String, default: 'Admin' },
  password: { type: String, required: true, select: false },
}, { timestamps: true })
s.pre('save', async function (next) {
  if (this.isModified('password')) this.password = await bcrypt.hash(this.password, 12)
  next()
})
s.methods.check = function (plain) { return bcrypt.compare(plain, this.password) }
export default mongoose.model('Admin', s)
