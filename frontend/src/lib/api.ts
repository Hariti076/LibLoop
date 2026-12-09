import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('libloop_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('libloop_token')
      localStorage.removeItem('libloop_user')
      if (!window.location.pathname.startsWith('/login') && !window.location.pathname.startsWith('/register')) {
        // leave navigation to auth guard
      }
    }
    return Promise.reject(err)
  },
)

export default api

export type User = {
  id: number
  email: string
  full_name: string
  role: 'librarian' | 'student'
  roll_number?: string | null
  department?: string | null
  phone?: string | null
  is_active: boolean
  library_id: string
  created_at: string
}

export type Book = {
  id: number
  title: string
  author: string
  isbn?: string | null
  category: string
  department: string
  publisher?: string | null
  description?: string | null
  cover_color: string
  is_archived: boolean
  available_copies: number
  total_copies: number
  created_at: string
}

export type BookCopy = {
  id: number
  book_id: number
  copy_uid: string
  accession_number: string
  floor: string
  rack: string
  shelf: string
  status: string
  condition: string
  book_title?: string | null
  book_author?: string | null
  qr_payload?: string | null
  created_at: string
}

export function errMsg(e: unknown, fallback = 'Something went wrong') {
  const ax = e as { response?: { data?: { detail?: string | { msg: string }[] } }; message?: string }
  const detail = ax.response?.data?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) return detail.map((d) => d.msg).join(', ')
  return ax.message || fallback
}

export async function downloadAuthenticated(path: string, filename: string) {
  const { data } = await api.get(path, { responseType: 'blob' })
  const url = URL.createObjectURL(data)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
