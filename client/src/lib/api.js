import axios from 'axios'

export const api = axios.create({
  baseURL: (import.meta.env.VITE_API_URL || 'https://brewreads-api.onrender.com/api').replace(/\/$/, ''),
  timeout: 60000
})
api.interceptors.request.use(config => {
  const token = sessionStorage.getItem('token')
  if (token && !['/auth/login', '/auth/signup'].includes(config.url)) config.headers.Authorization = 'Bearer ' + token
  return config
})
api.interceptors.response.use(response => response, error => {
  if (error.response?.status === 401 && !['/auth/login', '/auth/signup'].includes(error.config?.url)) {
    const current = sessionStorage.getItem('token')
    if (current && error.config?.headers?.Authorization === 'Bearer ' + current) window.dispatchEvent(new Event('brewreads:session-expired'))
  }
  return Promise.reject(error)
})
