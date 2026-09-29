import axios from 'axios'
import { loadImpersonation, clearImpersonation } from '@/lib/impersonation'

// Em dev usa /api (proxy Vite → sem CORS). Em produção usa a URL real da variável de ambiente.
const baseURL = import.meta.env.DEV ? '/api' : import.meta.env.VITE_API_URL

const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Injeta o token JWT e sessão de impersonate em todo request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  const impersonation = loadImpersonation()
  if (impersonation?.sessionId) {
    config.headers['X-Impersonation-Session'] = impersonation.sessionId
  }

  return config
})

// Redireciona para /login se o token expirar (401)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      clearImpersonation()
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export default api
