import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useSite } from '../context/SiteContext'
import Doodle from '../components/Doodle'
import { ap } from '../lib/adminPath'

export default function Login() {
  const { admin, ready, login } = useAuth()
  const { settings } = useSite()
  const nav = useNavigate()
  const loc = useLocation()
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  if (ready && admin) return <Navigate to={loc.state?.from || ap()} replace />
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('')
    try { await login(email, pw); nav(loc.state?.from || ap(), { replace: true }) } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  return (
    <div className="login">
      <form className="login__card" onSubmit={submit}>
        <Doodle name="spiral" className="login__doodle" />
        <p className="t-sub">{settings.siteName}</p>
        <h1>Studio admin</h1>
        <label className="afield"><span className="afield__l">Email</span><input type="email" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" /></label>
        <label className="afield"><span className="afield__l">Password</span><input type="password" required value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" /></label>
        {err && <p className="form__err" role="alert">{err}</p>}
        <button className="abtn abtn--primary abtn--lg" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <a href="/" className="login__back">← Back to the site</a>
      </form>
    </div>
  )
}
