import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { MediaView, Reveal } from '../Bits'
import { Head, Shell } from './Shell'

// "auto" card shape: follow the cover's own proportions (kept between 4:5 and 16:10 so a very tall or wide file cannot wreck the grid)
const coverShape = (c) => {
  if (!c) return undefined
  const r = c.width && c.height ? c.width / c.height : { portrait: 0.8, square: 1, landscape: 1.5 }[c.orientation]
  return r ? { '--ar': Math.min(1.6, Math.max(0.8, r)).toFixed(3) } : undefined
}

export function GridSection({ s }) {
  const st = s.settings || {}
  const [cat, setCat] = useState('All')
  const projects = s.projects || []
  const cats = useMemo(() => ['All', ...new Set(projects.map((p) => p.category).filter(Boolean))], [projects])
  const list = cat === 'All' ? projects : projects.filter((p) => p.category === cat)
  const layout = st.layout || 'uniform'
  return (
    <Shell s={s}>
      <div className="wrap">
        <Head s={s} />
        {st.showFilters !== false && cats.length > 2 && (
          <div className="chips" role="group" aria-label="Filter by category">
            {cats.map((c) => <button key={c} type="button" className={c === cat ? 'is-on' : ''} onClick={() => setCat(c)}>{c}</button>)}
          </div>
        )}
        {list.length === 0 && <p className="empty">No projects to show here yet.</p>}
        <ul className={`pgrid pgrid--${layout} aspect-${st.aspect || 'auto'}`} style={{ '--cols': st.columns || 3 }}>
          {list.map((p, i) => (
            <li key={p._id} style={{ '--pa': p.accent }}>
              <Reveal as="div" style={{ '--d': `${(i % 6) * 60}ms` }}>
                <Link to={`/work/${p.slug}`} className="pcard">
                  <span className="pcard__media" style={coverShape(p.cover)}><MediaView media={p.cover} alt={p.title} /><i className="pcard__tag">{p.category}</i></span>
                  {st.showMeta !== false && (
                    <span className="pcard__meta">
                      <b><i style={{ background: p.accent }} />{p.title}</b>
                      <span>{p.subtitle || p.year}</span>
                    </span>
                  )}
                </Link>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </Shell>
  )
}

export function GallerySection({ s }) {
  const st = s.settings || {}
  const media = s.media || []
  return (
    <Shell s={s}>
      <div className="wrap">
        <Head s={s} />
        {media.length === 0 && <p className="empty">Pick media for this gallery in the admin panel.</p>}
        <ul className={`pgrid pgrid--${st.layout || 'masonry'} aspect-landscape`} style={{ '--cols': st.columns || 3 }}>
          {media.map((m) => (
            <li key={m._id}><Reveal><figure className="gal"><MediaView media={m} alt={m.alt || m.title} play />{m.title && <figcaption>{m.title}</figcaption>}</figure></Reveal></li>
          ))}
        </ul>
      </div>
    </Shell>
  )
}
