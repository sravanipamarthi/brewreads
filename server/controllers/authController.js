import User from '../models/User.js'
import bcrypt from 'bcryptjs'
import { signSession, publicUser } from '../lib/session.js'
import { emailAddress, validEmail, validNewPassword, validLoginPassword, isText } from '../lib/validation.js'

const passwordHint = 'Use at least 12 characters (maximum 72 UTF-8 bytes).'
const dummyHash = bcrypt.hashSync('not-a-real-user-password', 12)
const response = user => ({ token: signSession(user), user: publicUser(user) })
const existingEmail = async (email, raw) => {
  // Older accounts may have been stored with their original capitalization.
  const exact = await User.findOne({ email })
  if (exact) return exact
  const original = typeof raw === 'string' ? raw.trim() : ''
  if (original && original !== email) {
    const existing = await User.findOne({ email: original })
    if (existing) return existing
  }
  const escaped = email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return User.findOne({ email: { $regex: '^' + escaped + '$', $options: 'i' } })
}

export const signup = async (req, res) => {
  const { name, email: raw, password } = req.body || {}
  const email = emailAddress(raw)
  if (!isText(name, 1, 80) || !validEmail(email)) return res.status(400).json({ message: 'Enter a valid name and email address.' })
  if (!validNewPassword(password)) return res.status(400).json({ message: passwordHint })
  try {
    if (await existingEmail(email, raw)) return res.status(409).json({ message: 'Unable to create account with these details.' })
    const user = await User.create({ name: name.trim(), email, password: await bcrypt.hash(password, 12) })
    res.status(201).json(response(user))
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'Unable to create account with these details.' })
    res.status(503).json({ message: 'Account service unavailable. Please try again.' })
  }
}

export const login = async (req, res) => {
  const { email: raw, password } = req.body || {}
  const email = emailAddress(raw)
  if (!validEmail(email) || !validLoginPassword(password)) return res.status(400).json({ message: 'Invalid email or password.' })
  try {
    const user = await existingEmail(email, raw)
    const valid = await bcrypt.compare(password, user?.password || dummyHash)
    if (!user || !valid) return res.status(401).json({ message: 'Invalid email or password.' })
    res.json(response(user))
  } catch { res.status(503).json({ message: 'Account service unavailable. Please try again.' }) }
}

export const me = (req, res) => res.json({ user: publicUser(req.account) })

export const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body || {}
  if (!validLoginPassword(currentPassword) || !validNewPassword(newPassword)) return res.status(400).json({ message: passwordHint })
  try {
    const user = await User.findById(req.user.id)
    if (!user || (user.tokenVersion || 0) !== req.user.version) return res.status(401).json({ message: 'Please sign in again.' })
    if (!await bcrypt.compare(currentPassword, user.password)) return res.status(400).json({ message: 'Current password is incorrect.' })
    const updated = await User.findOneAndUpdate({ _id: user._id, password: user.password }, {
      $set: { password: await bcrypt.hash(newPassword, 12) }, $inc: { tokenVersion: 1 }
    }, { new: true })
    if (!updated) return res.status(409).json({ message: 'Password was changed elsewhere. Please sign in again.' })
    res.json({ message: 'Password changed successfully.', ...response(updated) })
  } catch { res.status(503).json({ message: 'Account service unavailable. Please try again.' }) }
}
