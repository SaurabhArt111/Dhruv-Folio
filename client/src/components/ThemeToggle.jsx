import { Monitor, Moon, Sun } from 'lucide-react'
import { useSite } from '../context/SiteContext'

const ORDER = ['system', 'light', 'dark']
const ICON = { system: Monitor, light: Sun, dark: Moon }
export function ThemeToggle({ className = '' }) {
  const { mode, setMode } = useSite()
  const next = ORDER[(ORDER.indexOf(mode) + 1) % 3]
  const Ico = ICON[mode]
  return (
    <button type="button" className={`icon-btn ${className}`} onClick={() => setMode(next)} aria-label={`Theme: ${mode}. Switch to ${next}`} title={`Theme: ${mode}`}>
      <Ico size={18} aria-hidden="true" />
    </button>
  )
}
export function ThemeSegment() {
  const { mode, setMode } = useSite()
  return (
    <div className="seg" role="radiogroup" aria-label="Theme">
      {ORDER.map((m) => {
        const Ico = ICON[m]
        return (
          <button key={m} type="button" role="radio" aria-checked={mode === m} className={mode === m ? 'is-on' : ''} onClick={() => setMode(m)}>
            <Ico size={16} aria-hidden="true" /> <span>{m}</span>
          </button>
        )
      })}
    </div>
  )
}
