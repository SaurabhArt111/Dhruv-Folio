import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api, auth } from '../lib/api'

const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    if (!auth.get()) { setReady(true); return }
    api('/api/auth/me', { admin: true }).then((r) => setAdmin(r.admin)).catch(() => auth.clear()).finally(() => setReady(true))
  }, [])
  useEffect(() => {
    const f = () => setAdmin(null)
    window.addEventListener('folio:logout', f)
    return () => window.removeEventListener('folio:logout', f)
  }, [])
  const login = useCallback(async (email, password) => {
    const r = await api('/api/auth/login', { method: 'POST', body: { email, password } })
    auth.set(r.token); setAdmin(r.admin)
  }, [])
  const logout = useCallback(() => { auth.clear(); setAdmin(null) }, [])
  return <Ctx.Provider value={{ admin, setAdmin, ready, login, logout }}>{children}</Ctx.Provider>
}
