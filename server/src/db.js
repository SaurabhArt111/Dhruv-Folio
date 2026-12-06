import mongoose from 'mongoose'
import { config } from './config.js'
mongoose.set('strictQuery', true)
export async function connectDB() {
  for (let i = 1; i <= 10; i++) {
    try {
      await mongoose.connect(config.mongo, { serverSelectionTimeoutMS: 5000 })
      console.log('[db] connected')
      return
    } catch (e) {
      console.error(`[db] connection failed (${i}/10): ${e.message}`)
      await new Promise((r) => setTimeout(r, 3000))
    }
  }
  throw new Error('Could not connect to MongoDB. Check MONGO_URI.')
}
