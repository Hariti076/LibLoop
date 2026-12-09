import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import api, { type User, errMsg } from '@/lib/api'

type AuthState = {
  user: User | null
  token: string | null
  loading: boolean
  online: boolean
  login: (email: string, password: string) => Promise<User>
  register: (data: Record<string, string>) => Promise<void>
  logout: () => void
  refresh: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const raw = localStorage.getItem('libloop_user')
    return raw ? JSON.parse(raw) : null
  })
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('libloop_token'))
  const [loading, setLoading] = useState(!!localStorage.getItem('libloop_token'))
  const [online, setOnline] = useState(navigator.onLine)

  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])

  const refresh = async () => {
    if (!localStorage.getItem('libloop_token')) {
      setLoading(false)
      return
    }
    try {
      const { data } = await api.get<User>('/auth/me')
      setUser(data)
      localStorage.setItem('libloop_user', JSON.stringify(data))
    } catch {
      setUser(null)
      setToken(null)
      localStorage.removeItem('libloop_token')
      localStorage.removeItem('libloop_user')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refresh()
  }, [])

  const value = useMemo<AuthState>(
    () => ({
      user,
      token,
      loading,
      online,
      async login(email, password) {
        const { data } = await api.post<{ access_token: string }>('/auth/login', { email, password })
        localStorage.setItem('libloop_token', data.access_token)
        setToken(data.access_token)
        const me = await api.get<User>('/auth/me')
        setUser(me.data)
        localStorage.setItem('libloop_user', JSON.stringify(me.data))
        return me.data
      },
      async register(payload) {
        await api.post('/auth/register', payload)
      },
      logout() {
        setUser(null)
        setToken(null)
        localStorage.removeItem('libloop_token')
        localStorage.removeItem('libloop_user')
      },
      refresh,
    }),
    [user, token, loading, online],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth outside provider')
  return ctx
}

export { errMsg }
