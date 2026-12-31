import jwt from 'jsonwebtoken'
const options = { algorithm: 'HS256', issuer: 'brewreads', audience: 'brewreads-client' }
const secret = () => {
  const key = process.env.JWT_SECRET
  if (!key || key.length < 32) throw new Error('JWT_SECRET must be at least 32 characters')
  return key
}
export const signSession = user => jwt.sign({ id: String(user._id), version: user.tokenVersion || 0 }, secret(), { ...options, expiresIn: '12h' })
export const verifySession = token => jwt.verify(token, secret(), { algorithms: ['HS256'], issuer: options.issuer, audience: options.audience })
export const publicUser = user => ({ id: user._id, name: user.name, email: user.email, createdAt: user.createdAt })
