import { useEffect, useState } from 'react'
import { Link, NavLink, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { DatabaseBackup, ExternalLink, FolderKanban, Images, Inbox, LayoutDashboard, Layers, LogOut, Menu, Palette, SlidersHorizontal, UserCog, X } from 'lucide-react'
import { AuthProvider, useAuth } from '../context/AuthContext'
import { ToastProvider } from './ui/Toast'
import { useSite } from '../context/SiteContext'
import { ThemeToggle } from '../components/ThemeToggle'
import { ADMIN, ap } from '../lib/adminPath'
import { NotificationsProvider, NotificationBell, useAdminNotifications } from './ui/Notifications'
import { HelpCallout } from './ui/Help'
import './admin.css'
import Login from './Login'
import Dashboard from './Dashboard'
import Projects from './Projects'
import ProjectEditor from './ProjectEditor'
import MediaLibrary from './MediaLibrary'
import Pages from './Pages'
import Site from './Site'
import Appearance from './Appearance'
import Enquiries from './Enquiries'
import Backups from './Backups'
import Account from './Account'

const NAV = [
  ['', 'Dashboard', LayoutDashboard, true],
  ['/projects', 'Folio projects', FolderKanban],
  ['/media', 'Media library', Images],
  ['/pages', 'Pages & sections', Layers],
  ['/site', 'Site & hero', SlidersHorizontal],
  ['/appearance', 'Theme & fonts', Palette],
  ['/enquiries', 'Enquiries', Inbox],
  ['/backups', 'Backups', DatabaseBackup],
  ['/account', 'Account', UserCog],
]

/** The admin uses its own neutral palette and system fonts, independent of the portfolio's look. */
function useAdminChrome() {
  useEffect(() => {
    const html = document.documentElement
    html.classList.add('is-admin')
    const robots = document.createElement('meta')
    robots.name = 'robots'; robots.content = 'noindex, nofollow'
    document.head.appendChild(robots)
    return () => { html.classList.remove('is-admin'); robots.remove() }
  }, [])
}

function Shell() {
  const { admin, ready, logout } = useAuth()
  const { settings } = useSite()
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const { unread } = useAdminNotifications()
  useEffect(() => { setOpen(false); window.scrollTo(0, 0) }, [pathname])
  useEffect(() => { document.title = `${unread ? `(${unread}) ` : ''}Admin — ${settings.siteName}` }, [unread, settings.siteName, pathname])
  if (!ready) return <div className="boot"><span className="boot__dot" /></div>
  if (!admin) return <Navigate to={ap('/login')} replace state={{ from: pathname }} />
  const section = pathname.slice(ADMIN.length).split('/')[1] || 'dashboard'
  const current = NAV.find(([to]) => (to || '/dashboard') === `/${section}`)
  return (
    <div className="adm">
      <header className="adm__top">
        <button className="abtn abtn--icon" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={20} /></button>
        <strong>{settings.siteName} · Admin</strong>
        <NotificationBell />
      </header>
      <aside className={`adm__side ${open ? 'is-open' : ''}`}>
        <div className="adm__brand">
          <span>{settings.brand?.logoMark || '✺'}</span><strong>{settings.siteName}</strong>
          <button className="abtn abtn--icon adm__x" onClick={() => setOpen(false)} aria-label="Close menu"><X size={18} /></button>
        </div>
        <nav>
          {NAV.map(([to, label, Ico, end]) => (
            <NavLink key={to} to={ap(to)} end={end} className={({ isActive }) => (isActive ? 'is-active' : '')}>
              <Ico size={18} /> <span>{label}</span>{to === '/enquiries' && unread > 0 && <b className="badge">{unread}</b>}
            </NavLink>
          ))}
        </nav>
        <div className="adm__foot">
          <Link to="/" target="_blank"><ExternalLink size={16} /> View site</Link>
          <button onClick={logout}><LogOut size={16} /> Sign out ({admin.name})</button>
        </div>
      </aside>
      {open && <button className="adm__scrim" onClick={() => setOpen(false)} aria-label="Close menu" />}
      <main className="adm__main">
        <div className="adm__bar">
          <span className="adm__crumb">Admin <i>/</i> <b>{current?.[1] || 'Dashboard'}</b></span>
          <div className="row">
            <ThemeToggle />
            <NotificationBell />
            <Link to="/" target="_blank" className="abtn abtn--sm"><ExternalLink size={15} /> View site</Link>
          </div>
        </div>
        <HelpCallout section={section} />
        <Outlet />
      </main>
    </div>
  )
}

export default function AdminApp() {
  useAdminChrome()
  return (
    <AuthProvider>
      <ToastProvider>
        <NotificationsProvider>
          <Routes>
            <Route path="login" element={<Login />} />
            <Route element={<Shell />}>
              <Route index element={<Dashboard />} />
              <Route path="projects" element={<Projects />} />
              <Route path="projects/:id" element={<ProjectEditor />} />
              <Route path="media" element={<MediaLibrary />} />
              <Route path="pages" element={<Pages />} />
              <Route path="site" element={<Site />} />
              <Route path="appearance" element={<Appearance />} />
              <Route path="enquiries" element={<Enquiries />} />
              <Route path="backups" element={<Backups />} />
              <Route path="account" element={<Account />} />
              <Route path="*" element={<Navigate to={ap()} replace />} />
            </Route>
          </Routes>
        </NotificationsProvider>
      </ToastProvider>
    </AuthProvider>
  )
}
