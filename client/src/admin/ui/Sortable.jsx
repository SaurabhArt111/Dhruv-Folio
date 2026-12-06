import { useState } from 'react'
import { ChevronDown, ChevronUp, GripVertical } from 'lucide-react'

/** Reorderable list: drag by the grip (mouse) or use the arrow buttons (touch / keyboard). */
export default function Sortable({ items, onChange, getKey, render, className = '', empty = null }) {
  const [armed, setArmed] = useState(-1)
  const [from, setFrom] = useState(-1)
  const [over, setOver] = useState(-1)
  const move = (a, b) => {
    if (a === b || b < 0 || b >= items.length) return
    const next = items.slice(); const [x] = next.splice(a, 1); next.splice(b, 0, x); onChange(next)
  }
  if (!items.length) return empty
  return (
    <ul className={`sortable ${className}`}>
      {items.map((it, i) => (
        <li key={getKey(it, i)} draggable={armed === i}
          className={`${from === i ? 'is-drag' : ''} ${over === i && from !== i ? 'is-over' : ''}`}
          onDragStart={(e) => { setFrom(i); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(i)) }}
          onDragOver={(e) => { if (from < 0) return; e.preventDefault(); setOver(i) }}
          onDrop={(e) => { e.preventDefault(); move(from, i); setFrom(-1); setOver(-1); setArmed(-1) }}
          onDragEnd={() => { setFrom(-1); setOver(-1); setArmed(-1) }}>
          {render(it, i, {
            grip: (
              <span className="grip" title="Drag to reorder" onPointerDown={() => setArmed(i)} onPointerUp={() => setArmed(-1)}><GripVertical size={18} /></span>
            ),
            arrows: (
              <span className="arrows">
                <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label="Move up"><ChevronUp size={16} /></button>
                <button type="button" onClick={() => move(i, i + 1)} disabled={i === items.length - 1} aria-label="Move down"><ChevronDown size={16} /></button>
              </span>
            ),
          })}
        </li>
      ))}
    </ul>
  )
}
