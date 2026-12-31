import mongoose from 'mongoose'
import User from '../models/User.js'
import { verifySession } from '../lib/session.js'

export const protect = async (req, res, next) => {
  let decoded
  try {
    const match = /^Bearer ([^\s]+)$/.exec(req.headers.authorization || '')
    if (!match) throw new Error('Missing token')
    decoded = verifySession(match[1])
    if (typeof decoded.id !== 'string' || !mongoose.isValidObjectId(decoded.id) || !Number.isInteger(decoded.version)) throw new Error('Invalid session')
  } catch { return res.status(401).json({ message: 'Please sign in again.' }) }
  try {
    const user = await User.findById(decoded.id).select('-password')
    if (!user || decoded.version !== (user.tokenVersion || 0)) return res.status(401).json({ message: 'Please sign in again.' })
    req.user = { id: decoded.id, version: decoded.version }
    req.account = user
    next()
  } catch { return res.status(503).json({ message: 'Account service unavailable. Please try again.' }) }
}
