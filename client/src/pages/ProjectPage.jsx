import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { api } from '../lib/api'
import { useSite } from '../context/SiteContext'
import { useDocTitle } from '../lib/hooks'
import { LinkButton, MediaView, Reveal } from '../components/Bits'
import StackedCarousel from '../components/gl/StackedCarousel'
import Doodle from '../components/Doodle'
import NotFound from './NotFound'

export default function ProjectPage() {
  const { slug } = useParams()
  const { settings } = useSite()
  const [data, setData] = useState(null)
  const [missing, setMissing] = useState(false)
  useEffect(() => {
    let live = true
    setData(null); setMissing(false)
    api(`/api/projects/${slug}`).then((d) => live && setData(d)).catch(() => live && setMissing(true))
    return () => { live = false }
  }, [slug])
  const p = data?.project
  useDocTitle(p ? `${p.title} — ${settings.siteName}` : undefined, p?.subtitle)
  const images = useMemo(() => (p?.media || []).filter((m) => m.kind !== 'video').map((m) => m.url), [p])

  if (missing) return <NotFound message="That project is not in the folio." />
  if (!p) return <div className="page-loading"><span className="boot__dot" /></div>
  const rest = p.media.slice(1)
  return (
    <article className="proj" style={{ '--pa': p.accent }}>
      <div className="wrap">
        <Link to="/work" className="proj__back"><ArrowLeft size={16} aria-hidden="true" /> All work</Link>
        <header className="proj__head">
          <p className="proj__chips">{[p.category, p.year].filter(Boolean).map((c) => <span key={c}>{c}</span>)}</p>
          <h1 className="proj__title"><i />{p.title}</h1>
          {p.subtitle && <p className="proj__sub t-sub">{p.subtitle}<Doodle name="squiggle" /></p>}
        </header>

        <div className="proj__grid">
          <div className="proj__lead">
            {p.description && <p className="proj__desc">{p.description}</p>}
            {p.link && <LinkButton to={p.link}>{p.linkLabel || 'Visit'}</LinkButton>}
          </div>
          <aside className="proj__facts">
            {p.stats.length > 0 && <dl className="proj__stats">{p.stats.map((x, i) => <div key={i}><dt>{x.value}</dt><dd>{x.label}</dd></div>)}</dl>}
            {p.details.length > 0 && <dl className="proj__rows">{p.details.map((x, i) => <div key={i}><dt>{x.label}</dt><dd>{x.value}</dd></div>)}</dl>}
            {p.tags.length > 0 && <ul className="tags">{p.tags.map((t) => <li key={t}>{t}</li>)}</ul>}
          </aside>
        </div>

        {p.media[0] && <Reveal className="proj__hero"><MediaView media={p.media[0]} alt={p.title} play eager />{p.media[0].caption && <p className="proj__cap">{p.media[0].caption}</p>}</Reveal>}
      </div>

      {images.length > 2 && (
        <div className="stage stage--stacked stage--tall proj__stack" aria-label="Interactive stack of project images">
          <StackedCarousel images={images} cardWidth={420} cardHeight={300} speed={35} />
        </div>
      )}

      {rest.length > 0 && (
        <div className="wrap">
          <ul className="proj__gallery">
            {rest.map((m, i) => <li key={m._id || i}><Reveal><figure><MediaView media={m} alt={m.caption || p.title} play />{m.caption && <figcaption>{m.caption}</figcaption>}</figure></Reveal></li>)}
          </ul>
        </div>
      )}

      <div className="wrap">
        <Link to={`/work/${data.next.slug}`} className="proj__next">
          <span className="t-sub">Next project</span>
          <strong>{data.next.title}<ArrowRight size={36} aria-hidden="true" /></strong>
          {data.next.cover && <MediaView media={data.next.cover} alt="" />}
        </Link>
      </div>
    </article>
  )
}
