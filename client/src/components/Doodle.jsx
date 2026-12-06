import { useInView } from '../lib/hooks'

// Hand-drawn SVG doodles. Strokes draw themselves when scrolled into view (pathLength = 1).
const D = {
  squiggle: { vb: '0 0 120 24', d: 'M3 14 C14 2 22 2 30 12 S46 24 58 12 S76 0 88 12 S106 22 117 10' },
  underline: { vb: '0 0 160 16', d: 'M4 9 C30 3 52 13 80 7 S128 4 156 8 M20 14 C50 10 90 13 130 11' },
  arrow: { vb: '0 0 120 80', d: 'M6 12 C40 4 86 14 96 58 M80 48 L97 62 L104 38' },
  arrow2: { vb: '0 0 100 100', d: 'M10 20 C20 70 60 86 88 80 M70 66 L90 80 L72 94' },
  star: { vb: '0 0 60 60', d: 'M30 4 L35 24 L56 30 L35 36 L30 56 L25 36 L4 30 L25 24 Z' },
  burst: { vb: '0 0 80 80', d: 'M40 6 V24 M40 56 V74 M6 40 H24 M56 40 H74 M16 16 L28 28 M52 52 L64 64 M64 16 L52 28 M28 52 L16 64' },
  circle: { vb: '0 0 140 70', d: 'M72 6 C120 4 136 30 120 50 C100 70 34 68 14 48 C-2 30 26 8 80 8 C100 8 118 14 126 22' },
  spiral: { vb: '0 0 80 80', d: 'M40 40 C40 34 48 34 48 42 C48 54 32 56 28 42 C22 24 50 18 58 36 C66 56 40 70 22 58 C4 44 14 14 40 10' },
  sparkle: { vb: '0 0 60 60', d: 'M30 6 C32 22 38 28 54 30 C38 32 32 38 30 54 C28 38 22 32 6 30 C22 28 28 22 30 6 Z' },
  cross: { vb: '0 0 40 40', d: 'M20 4 V36 M4 20 H36' },
  zigzag: { vb: '0 0 120 30', d: 'M4 22 L22 6 L40 22 L58 6 L76 22 L94 6 L112 22' },
  loop: { vb: '0 0 120 60', d: 'M4 40 C24 4 50 4 46 28 C42 50 22 42 36 24 C54 2 90 8 116 30' },
  asterisk: { vb: '0 0 50 50', d: 'M25 4 V46 M7 14 L43 36 M43 14 L7 36' },
  heart: { vb: '0 0 60 56', d: 'M30 52 C6 34 2 18 14 8 C22 2 30 8 30 16 C30 8 40 2 48 8 C58 18 54 34 30 52 Z' },
}

export default function Doodle({ name = 'squiggle', className = '', style, label }) {
  const [ref, seen] = useInView({ rootMargin: '0px 0px -5% 0px' })
  const d = D[name] || D.squiggle
  return (
    <svg ref={ref} className={`doodle doodle--${name} ${seen ? 'is-in' : ''} ${className}`} style={style} viewBox={d.vb} fill="none" stroke="currentColor"
      strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} focusable="false">
      <path d={d.d} pathLength="1" />
    </svg>
  )
}
