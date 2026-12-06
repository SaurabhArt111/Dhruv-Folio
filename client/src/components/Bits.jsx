import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { isExternal } from '../lib/hooks'
import { isVideo } from '../lib/api'
import { SOCIALS, SocialIcon } from '../lib/icons'
import { useInView } from '../lib/hooks'

export function LinkButton({ to, children, variant = 'primary', icon = true, className = '', ...rest }) {
  const cls = `btn btn--${variant} ${className}`
  const inner = <><span>{children}</span>{icon && <ArrowUpRight size={18} aria-hidden="true" />}</>
  if (!to) return <button className={cls} {...rest}>{inner}</button>
  return isExternal(to)
    ? <a className={cls} href={to} target="_blank" rel="noopener noreferrer" {...rest}>{inner}</a>
    : <Link className={cls} to={to} {...rest}>{inner}</Link>
}

export function MediaView({ media, alt = '', className = '', play = false, eager = false }) {
  if (!media?.url) return <div className={`media media--empty ${className}`} />
  if (isVideo(media)) return <video className={`media ${className}`} src={media.url} muted loop playsInline preload="metadata" autoPlay={play} aria-label={alt || media.title} />
  return <img className={`media ${className}`} src={media.url} alt={alt || media.alt || media.title || ''} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable="false" />
}

export function Socials({ socials = [], className = '', labels = false }) {
  const list = socials.filter((s) => s.visible !== false && s.url)
  if (!list.length) return null
  return (
    <ul className={`socials ${labels ? 'socials--labels' : ''} ${className}`}>
      {list.map((s) => (
        <li key={s.platform}>
          <a href={s.url} target="_blank" rel="noopener noreferrer" aria-label={SOCIALS[s.platform]?.[0] || s.platform}>
            <SocialIcon platform={s.platform} />
            {labels && <span>{SOCIALS[s.platform]?.[0]}</span>}
          </a>
        </li>
      ))}
    </ul>
  )
}

export function Reveal({ as: Tag = 'div', className = '', children, ...rest }) {
  const [ref, seen] = useInView()
  return <Tag ref={ref} className={`reveal ${seen ? 'is-in' : ''} ${className}`} {...rest}>{children}</Tag>
}
