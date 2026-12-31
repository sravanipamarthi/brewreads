import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { api } from '../lib/api'
const AuthContext = createContext()

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const logoutUser = useCallback(() => {
    setUser(null)
    for (const key of ['brewreads_user', 'token', 'spotify_token']) localStorage.removeItem(key)
    for (const key of ['token','brewreads_books','brewreads_reading','brewreads_description','brewreads_pending_mood']) sessionStorage.removeItem(key)
  }, [])
  useEffect(() => {
    let active = true
    window.addEventListener('brewreads:session-expired', logoutUser)
    localStorage.removeItem('token')
    localStorage.removeItem('brewreads_user')
    async function restore() {
      try {
        if (sessionStorage.getItem('token')) {
          const { data } = await api.get('/auth/me')
          if (active) setUser(data.user)
        }
      } catch { if (active) logoutUser() }
      finally { if (active) setLoading(false) }
    }
    restore()
    return () => { active = false; window.removeEventListener('brewreads:session-expired', logoutUser) }
  }, [logoutUser])
  const loginUser = (userData, token) => {
    sessionStorage.setItem('token', token)
    setUser(userData)
  }
  return <AuthContext.Provider value={{ user, loading, loginUser, logoutUser }}>{children}</AuthContext.Provider>
}
export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
