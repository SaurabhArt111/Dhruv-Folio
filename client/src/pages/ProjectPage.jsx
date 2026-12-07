import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { api } from '../lib/api'
import { useSite } from '../context/SiteContext'
import { useDocTitle, useMedia } from '../lib/hooks'
import { chunkRun, frameRatio, mkey, naturalRatio, orientationOf, orientationOfSize } from '../lib/media'
import { isVideo } from '../lib/api'
import { LinkButton, MediaView, Reveal } from '../components/Bits'
import StackedCarousel from '../components/gl/StackedCarousel'
import Doodle from '../components/Doodle'
import NotFound from './NotFound'


/** One picture or video in a frame that keeps its real shape, so nothing is cropped. */
function Frame({ m, title, dims, onSize, eager }) {
  const o = orientationOf(m, dims) || 'landscape'
  const nat = naturalRatio(m, dims)
  const forced = nat > 0 && orientationOfSize(nat, 1) !== o // admin picked an orientation that differs from the file: letterbox it
  return (
    <figure className={`pf pf--${o}`} style={{ '--r': frameRatio(m, dims).toFixed(4) }}>
      <div className="pf__frame">
        {(forced || !nat) && !isVideo(m) && <span className="pf__amb" style={{ backgroundImage: `url("${m.url}")` }} aria-hidden="true" />}
        <MediaView media={m} alt={m.caption || m.alt || title} fit="contain" play controls eager={eager} onSize={onSize} />
      </div>
      {m.caption && <figcaption>{m.caption}</figcaption>}
    </figure>
  )
}

/** A row of 1–3 frames. Heights are equal inside a row, and the row never grows taller than the browser window. */
function Row({ items, title, dims, onSize, hero = false, eager = false }) {
  const sum = items.reduce((a, m) => a + frameRatio(m, dims), 0)
  const o = orientationOf(items[0], dims) || 'landscape'
  const solo = items.length === 1 && o !== 'landscape'
  const amb = solo && !isVideo(items[0]) ? { backgroundImage: `url("${items[0].url}")` } : undefined
  return (
    <Reveal className={`pg pg--n${items.length} ${solo ? 'pg--solo' : ''} ${hero ? 'pg--hero' : ''} pg--${o}`}>
      {solo && <span className="pg__amb" style={amb} aria-hidden="true" />}
      <div className="pg__row" style={{ '--sum': sum.toFixed(4), '--n': items.length }}>
        {items.map((m, i) => <Frame key={m._id || i} m={m} title={title} dims={dims} onSize={onSize} eager={eager} />)}
      </div>
    </Reveal>
  )
}

/** Wide pictures get a full-width row. Runs of tall / square ones are paired up side by side. */
function buildRows(list, dims, max) {
  const rows = []
  let run = []
  const flush = () => { let i = 0; for (const n of chunkRun(run.length, max)) { rows.push(run.slice(i, i + n)); i += n } run = [] }
  for (const m of list) {
    if ((orientationOf(m, dims) || 'landscape') === 'landscape') { flush(); rows.push([m]) } else run.push(m)
  }
  flush()
  return rows
}

export default function ProjectPage() {
  const { slug } = useParams()
  const { settings } = useSite()
  const [data, setData] = useState(null)
  const [missing, setMissing] = useState(false)
  const [dims, setDims] = useState({})
  const phone = useMedia('(max-width: 640px)')
  useEffect(() => {
    let live = true
    setData(null); setMissing(false)
    api(`/api/projects/${slug}`).then((d) => live && setData(d)).catch(() => live && setMissing(true))
    return () => { live = false }
  }, [slug])
  const p = data?.project
  useDocTitle(p ? `${p.title} — ${settings.siteName}` : undefined, p?.subtitle)
  // sizes the browser measures itself (formats the server cannot read, or files uploaded before sizes were stored)
  const onSize = useCallback((m, w, h) => { if (w && h) setDims((d) => (d[mkey(m)] ? d : { ...d, [mkey(m)]: { w, h } })) }, [])
  const rows = useMemo(() => buildRows(p?.media?.slice(1) || [], dims, phone ? 2 : 3), [p, dims, phone])
  const images = useMemo(() => (p?.media || []).filter((m) => m.kind !== 'video').map((m) => m.url), [p])

  if (missing) return <NotFound message="That project is not in the folio." />
  if (!p) return <div className="page-loading"><span className="boot__dot" /></div>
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

        {p.media[0] && <Row items={[p.media[0]]} title={p.title} dims={dims} onSize={onSize} hero eager />}
      </div>

      {images.length > 2 && (
        <div className="stage stage--stacked stage--tall proj__stack" aria-label="Interactive stack of project images">
          <StackedCarousel images={images} cardWidth={phone ? 300 : 420} cardHeight={phone ? 210 : 300} speed={35} />
        </div>
      )}

      {rows.length > 0 && (
        <div className="wrap proj__rows-wrap">
          {rows.map((r, i) => <Row key={r.map((m) => m._id || m.url).join('+')} items={r} title={p.title} dims={dims} onSize={onSize} />)}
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
