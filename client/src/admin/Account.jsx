import { useState } from 'react'
import { api } from '../lib/api'
import { ADMIN } from '../lib/adminPath'
import { useAuth } from '../context/AuthContext'
import { Field, PageHead } from './ui/Bits'
import { useToast } from './ui/Toast'

export default function Account() {
  const { admin, setAdmin } = useAuth()
  const { toast } = useToast()
  const [p, setP] = useState({ name: admin.name, email: admin.email })
  const [pw, setPw] = useState({ current: '', next: '', again: '' })
  const saveProfile = async (e) => { e.preventDefault(); try { const r = await api('/api/auth/profile', { method: 'PUT', body: p, admin: true }); setAdmin(r.admin); toast('Profile saved') } catch (x) { toast(x.message, 'err') } }
  const savePw = async (e) => {
    e.preventDefault()
    if (pw.next !== pw.again) return toast('The new passwords do not match', 'err')
    try { await api('/api/auth/password', { method: 'PUT', body: { current: pw.current, next: pw.next }, admin: true }); setPw({ current: '', next: '', again: '' }); toast('Password changed') } catch (x) { toast(x.message, 'err') }
  }
  return (
    <>
      <PageHead title="Account" sub="Your admin sign-in." />
      <div className="panel note-panel"><div><strong>Your private admin address</strong><p className="muted small">Bookmark <code>{window.location.origin}{ADMIN}</code>. To change it, set <code>VITE_ADMIN_PATH</code> in <code>client/.env</code> and rebuild.</p></div></div>
      <div className="grid2">
        <form className="panel" onSubmit={saveProfile}>
          <h2>Profile</h2>
          <div className="fields"><Field label="Name"><input value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} /></Field><Field label="Email"><input type="email" value={p.email} onChange={(e) => setP({ ...p, email: e.target.value })} /></Field></div>
          <button className="abtn abtn--primary">Save profile</button>
        </form>
        <form className="panel" onSubmit={savePw}>
          <h2>Change password</h2>
          <div className="fields">
            <Field label="Current password" full><input type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} required /></Field>
            <Field label="New password" hint="8+ characters"><input type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} required minLength={8} /></Field>
            <Field label="Repeat new password"><input type="password" autoComplete="new-password" value={pw.again} onChange={(e) => setPw({ ...pw, again: e.target.value })} required /></Field>
          </div>
          <button className="abtn abtn--primary">Change password</button>
        </form>
      </div>
    </>
  )
}
