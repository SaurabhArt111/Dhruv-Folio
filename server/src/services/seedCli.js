import mongoose from 'mongoose'
import { connectDB } from '../db.js'
import { ensureAdmin, seedSample } from './seed.js'
const reset = process.argv.includes('--reset')
await connectDB()
await ensureAdmin()
await seedSample({ reset })
await mongoose.disconnect()
console.log('done')
