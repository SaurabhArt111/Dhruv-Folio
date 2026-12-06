import { Fragment } from 'react'
import { LIcon } from '../../lib/icons'
import Doodle from '../Doodle'
import { LinkButton, Reveal, Socials } from '../Bits'
import { useSite } from '../../context/SiteContext'
import { Head, Shell } from './Shell'

export function AboutSection({ s }) {
  const { settings } = useSite()
  const st = s.settings || {}
  const img = settings.designerImage
  const skills = (s.items || []).filter((i) => i.title)
  return (
    <Shell s={s}>
      <div className="wrap about">
        {st.showImage !== false && (
          <Reveal className="about__photo">
            <div className="about__frame">
              {img?.url ? <img src={img.url} alt={img.alt || settings.designerName} loading="lazy" /> : <div className="about__ph">Add your portrait in Admin → Site</div>}
              <Doodle name="circle" className="about__d1" /><Doodle name="star" className="about__d2" /><Doodle name="squiggle" className="about__d3" />
            </div>
          </Reveal>
        )}
        <div className="about__text">
          <Head s={{ ...s, description: '', buttonLink: '' }} />
          <p className="about__name">{settings.designerName} <span>{settings.designerRole}</span></p>
          <p className="about__bio">{s.description || settings.aboutBio}</p>
          {skills.length > 0 && <ul className="tags">{skills.map((k, i) => <li key={i}>{k.title}</li>)}</ul>}
          <div className="about__cta">
            {s.buttonLink && <LinkButton to={s.buttonLink}>{s.buttonLabel || 'Visit'}</LinkButton>}
            {st.showContact !== false && <Socials socials={settings.socials} />}
          </div>
        </div>
      </div>
    </Shell>
  )
}

export function ServicesSection({ s }) {
  const st = s.settings || {}
  return (
    <Shell s={s}>
      <div className="wrap">
        <Head s={s} />
        <ul className="cards" style={{ '--cols': st.columns || 4 }}>
          {(s.items || []).map((it, i) => (
            <li key={i}><Reveal className="card" style={{ '--d': `${i * 70}ms` }}>
              <span className="card__icon"><LIcon name={it.icon} size={26} /></span>
              <h3>{it.title}</h3><p>{it.text}</p>
            </Reveal></li>
          ))}
        </ul>
      </div>
    </Shell>
  )
}

export function StatsSection({ s }) {
  return (
    <Shell s={s}>
      <div className="wrap">
        <Head s={s} />
        <dl className="stats">
          {(s.items || []).map((it, i) => <Reveal className="stats__i" key={i} style={{ '--d': `${i * 80}ms` }}><dt>{it.value}</dt><dd>{it.label}</dd></Reveal>)}
        </dl>
      </div>
    </Shell>
  )
}

export function TestimonialsSection({ s }) {
  return (
    <Shell s={s}>
      <div className="wrap">
        <Head s={s} />
        <ul className="quotes">
          {(s.items || []).map((q, i) => (
            <li key={i}><Reveal as="figure" className="quote" style={{ '--d': `${i * 90}ms` }}>
              <Doodle name="sparkle" className="quote__d" />
              <blockquote>{q.text}</blockquote>
              <figcaption><b>{q.author}</b><span>{q.role}</span></figcaption>
            </Reveal></li>
          ))}
        </ul>
      </div>
    </Shell>
  )
}

export function MarqueeSection({ s }) {
  const words = (s.items || []).map((i) => i.text).filter(Boolean)
  if (!words.length) return null
  const dur = `${Math.max(8, 60 - (s.settings?.speed ?? 4) * 5)}s`
  const row = (k) => (
    <ul className="marquee__row" aria-hidden={k > 0 ? 'true' : undefined} key={k}>
      {words.map((w, i) => <Fragment key={i}><li>{w}</li><li className="marquee__dot"><Doodle name="asterisk" /></li></Fragment>)}
    </ul>
  )
  return (
    <section className="marquee" aria-label={words.join(', ')} style={{ '--dur': dur }}>
      <div className="marquee__track">{[0, 1, 2].map(row)}</div>
    </section>
  )
}

export function TextSection({ s }) {
  return (
    <Shell s={s}>
      <div className="wrap wrap--narrow">
        <Head s={{ ...s, description: '', buttonLink: '' }} />
        {s.description && <div className="prose">{s.description.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}</div>}
        {s.buttonLink && <LinkButton to={s.buttonLink}>{s.buttonLabel || 'Visit'}</LinkButton>}
      </div>
    </Shell>
  )
}

export function CtaSection({ s }) {
  return (
    <Shell s={s}>
      <div className="wrap">
        <Reveal className="cta">
          <Doodle name="burst" className="cta__d1" /><Doodle name="loop" className="cta__d2" />
          {s.subtitle && <p className="t-sub">{s.subtitle}</p>}
          <h2>{s.title}</h2>
          {s.description && <p>{s.description}</p>}
          {s.buttonLink && <LinkButton to={s.buttonLink}>{s.buttonLabel || 'Visit'}</LinkButton>}
        </Reveal>
      </div>
    </Shell>
  )
}
