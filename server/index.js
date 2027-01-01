import express from 'express'
import mongoose from 'mongoose'
import cors from 'cors'
import dotenv from 'dotenv'
import authRoutes from './routes/authRoutes.js'
import bookRoutes from './routes/bookRoutes.js'
import experienceRoutes from './routes/experience.js'
import personalRoutes from './routes/personal.js'
import cafeRoutes from './routes/cafes.js'
import { pathToFileURL } from 'node:url'

dotenv.config()

export const app = express()
app.disable('x-powered-by')
if (process.env.TRUST_PROXY === '1') app.set('trust proxy', 1)
const origins = new Set(['https://brewreads.vercel.app', 'http://localhost:5173', 'http://127.0.0.1:5173', ...(process.env.CLIENT_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean)])
app.use(cors({ origin: (origin, callback) => callback(null, !origin || origins.has(origin)) }))
app.use(express.json({ limit: '32kb' }))
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff')
  if (req.path.startsWith('/api/')) res.set('Cache-Control', 'no-store')
  next()
})
app.get('/', (req, res) => res.json({ message: 'BrewReads API is running!' }))
app.get('/health', (req, res) => {
  const ready = mongoose.connection.readyState === 1
  res.status(ready ? 200 : 503).json({ status: ready ? 'ok' : 'database unavailable' })
})
app.use('/api/auth', authRoutes)
app.use('/api/books', bookRoutes)
app.use('/api/experience', experienceRoutes)
app.use('/api/cafes', cafeRoutes)
app.use('/api/personal', personalRoutes)
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error)
  res.status(error.status === 413 ? 413 : error.status === 400 ? 400 : 500).json({ message: 'Request could not be processed.' })
})
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.env.MONGO_URI || !process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    console.error('MONGO_URI and a JWT_SECRET of at least 32 characters are required.')
    process.exit(1)
  }
  mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 })
    .then(() => console.log('MongoDB connected'))
    .catch(() => console.error('MongoDB connection failed'))
  app.listen(process.env.PORT || 8000, () => console.log('BrewReads API started'))
}
