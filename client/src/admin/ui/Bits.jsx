import { useEffect } from 'react'
import { X } from 'lucide-react'
import { isVideo } from '../../lib/api'

export function PageHead({ title, sub, children }) {
  return (
    <header className="phead">
      <div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>
      {children && <div className="row">{children}</div>}
    </header>
  )
}
export const Field = ({ label, hint, children, full }) => (
  <label className={`afield ${full ? 'afield--full' : ''}`}>
    <span className="afield__l">{label}</span>
    {children}
    {hint && <small>{hint}</small>}
  </label>
)
export const Toggle = ({ checked, onChange, label }) => (
  <label className="toggle">
    <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
    <i aria-hidden="true" />
    {label && <span>{label}</span>}
  </label>
)
export function Modal({ title, onClose, children, wide }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k); document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = '' }
  }, [onClose])
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
      <button className="modal__scrim" onClick={onClose} tabIndex={-1} aria-label="Close" />
      <div className={`modal__box ${wide ? 'modal__box--wide' : ''}`}>
        <header><h2>{title}</h2><button className="abtn abtn--icon" onClick={onClose} aria-label="Close"><X size={18} /></button></header>
        <div className="modal__body">{children}</div>
      </div>
    </div>
  )
}
export const Thumb = ({ media, className = '' }) => (media?.url
  ? (isVideo(media) ? <video className={className} src={media.url} muted preload="metadata" /> : <img className={className} src={media.url} alt="" loading="lazy" />)
  : <span className={`thumb-empty ${className}`} />)

export const fmtDate = (d) => new Date(d).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
export const fmtBytes = (n = 0) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)
