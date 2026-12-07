import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Pause, Play, Volume2, VolumeX } from 'lucide-react'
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

/**
 * Picture or video.
 *  fit="contain"  show the whole picture (letterboxed) instead of cropping it to the frame
 *  play           videos start by themselves while on screen and pause when scrolled away (always muted, as browsers require)
 *  controls       adds play/pause + sound buttons over a video (used on project pages)
 *  onSize         (media, width, height) when the browser learns the real size (for files the server could not measure)
 */
export function MediaView({ media, alt = '', className = '', play = false, eager = false, fit = 'cover', controls = false, onSize }) {
  const cls = `media ${fit === 'contain' ? 'media--contain' : ''} ${className}`
  if (!media?.url) return <div className={`media media--empty ${className}`} />
  if (isVideo(media)) return <VideoView media={media} alt={alt} cls={cls} play={play} controls={controls} onSize={onSize} />
  return <img className={cls} src={media.url} alt={alt || media.alt || media.title || ''} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable="false"
    onLoad={onSize ? (e) => onSize(media, e.currentTarget.naturalWidth, e.currentTarget.naturalHeight) : undefined} />
}

function VideoView({ media, alt, cls, play, controls, onSize }) {
  const ref = useRef(null)
  const userPaused = useRef(false)
  const [near, setNear] = useState(false)
  const [paused, setPaused] = useState(!play)
  const [muted, setMuted] = useState(true)
  const [failed, setFailed] = useState(false)

  // `muted` has to be a DOM property (React does not reliably write the attribute) or autoplay is blocked
  useEffect(() => { if (ref.current) ref.current.muted = muted }, [muted])

  useEffect(() => {
    const v = ref.current
    if (!v || !('IntersectionObserver' in window)) return
    const warm = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: '600px 0px' })
    const live = new IntersectionObserver(([e]) => {
      // isIntersecting is true for any overlap, so judge by how much of the video is actually on screen
      if (e.intersectionRatio >= 0.35) { if (play && !userPaused.current) v.play().catch(() => setPaused(true)) }
      else v.pause()
    }, { threshold: [0, 0.35] })
    warm.observe(v); live.observe(v)
    return () => { warm.disconnect(); live.disconnect() }
  }, [play])

  const toggle = () => {
    const v = ref.current; if (!v) return
    if (v.paused) { userPaused.current = false; v.play().catch(() => {}) } else { userPaused.current = true; v.pause() }
  }
  if (failed) {
    return (
      <div className={`${cls} vid__fail`} role="img" aria-label={alt || media.title || 'Video'}>
        <p>This video can’t be played in your browser.</p>
        <a href={media.url} target="_blank" rel="noopener noreferrer">Open the file</a>
      </div>
    )
  }
  const video = (
    <video
      ref={ref} className={cls} src={`${media.url}#t=0.001`} muted loop playsInline disablePictureInPicture
      preload={near || play ? 'auto' : 'metadata'} aria-label={alt || media.title}
      onPlay={() => setPaused(false)} onPause={() => setPaused(true)} onError={() => setFailed(true)}
      onLoadedMetadata={onSize ? (e) => onSize(media, e.currentTarget.videoWidth, e.currentTarget.videoHeight) : undefined}
    />
  )
  if (!controls) return video
  return (
    <span className="vid">
      {video}
      <button type="button" className="vid__tap" onClick={toggle} aria-label={paused ? 'Play video' : 'Pause video'} />
      <span className="vid__bar">
        <button type="button" onClick={toggle} aria-label={paused ? 'Play video' : 'Pause video'}>{paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}</button>
        <button type="button" onClick={() => setMuted((m) => !m)} aria-label={muted ? 'Turn sound on' : 'Turn sound off'}>{muted ? <VolumeX size={16} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}</button>
      </span>
    </span>
  )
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
