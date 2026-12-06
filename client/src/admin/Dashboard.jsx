import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, DatabaseBackup, FolderKanban, Images, Inbox, Layers } from 'lucide-react'
import { adm } from '../lib/api'
import { PageHead, fmtDate } from './ui/Bits'
import { ap } from '../lib/adminPath'

export default function Dashboard() {
  const [s, setS] = useState(null)
  useEffect(() => { adm('/stats').then(setS) }, [])
  if (!s) return <p className="muted">Loading…</p>
  const cards = [
    ['Projects', s.projects, ap('/projects'), FolderKanban], ['Media files', s.media, ap('/media'), Images],
    ['Pages', s.pages, ap('/pages'), Layers], ['New enquiries', s.newEnquiries, ap('/enquiries'), Inbox],
  ]
  return (
    <>
      <PageHead title="Dashboard" sub="Everything on your portfolio, in one place." />
      <ul className="stat-cards">
        {cards.map(([l, n, to, Ico]) => <li key={l}><Link to={to}><Ico size={20} /><b>{n}</b><span>{l}</span></Link></li>)}
      </ul>
      <div className="two">
        <section className="panel">
          <h2>Recent enquiries</h2>
          {s.recent.length === 0 && <p className="muted">No messages yet.</p>}
          <ul className="list">
            {s.recent.map((e) => (
              <li key={e._id}><Link to={`${ap('/enquiries')}?open=${e._id}`} className="list__row">
                <span><b>{e.name}</b> <em className={`pill pill--${e.status}`}>{e.status}</em><small>{e.message.slice(0, 80)}</small></span><time>{fmtDate(e.createdAt)}</time>
              </Link></li>
            ))}
          </ul>
        </section>
        <section className="panel">
          <h2>Quick start</h2>
          <ul className="list">
            {[['Add projects: drop files, a folder or a zip', ap('/projects')], ['Write your name into the hero wall', ap('/site')], ['Choose fonts & a font pairing', ap('/appearance')], ['Arrange pages and sections', ap('/pages')]].map(([t, to]) => (
              <li key={to}><Link to={to} className="list__row"><span>{t}</span><ArrowRight size={16} /></Link></li>
            ))}
          </ul>
          <p className="muted small"><DatabaseBackup size={14} /> Last folio backup: {s.lastBackup ? `${fmtDate(s.lastBackup.createdAt)} (${s.lastBackup.count} projects)` : 'none yet'} · <Link to={ap('/backups')}>manage</Link></p>
        </section>
      </div>
    </>
  )
}
