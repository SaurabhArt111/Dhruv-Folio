import Doodle from '../Doodle'
import { LinkButton } from '../Bits'

export function Shell({ s, className = '', children, ...rest }) {
  const st = s.settings || {}
  const bg = st.bg || 'none'
  return (
    <section id={st.anchor || undefined} className={`sec sec--${s.type} bg-${bg} sp-${st.spacing || 'normal'} al-${st.align || 'left'} ${className}`} data-theme={bg === 'dark' ? 'dark' : undefined} {...rest}>
      {children}
    </section>
  )
}

export function Head({ s, className = '' }) {
  const btn = !!s.buttonLink
  if (!s.title && !s.subtitle && !s.description && !btn) return null
  return (
    <header className={`sechead ${className}`}>
      <div className="sechead__text">
        {s.subtitle && <p className="sechead__sub t-sub">{s.subtitle}<Doodle name="underline" /></p>}
        {s.title && <h2 className="sechead__title">{s.title}</h2>}
        {s.description && <p className="sechead__desc">{s.description}</p>}
      </div>
      {btn && <LinkButton variant="ghost" to={s.buttonLink} className="sechead__btn">{s.buttonLabel || 'Visit'}</LinkButton>}
    </header>
  )
}
