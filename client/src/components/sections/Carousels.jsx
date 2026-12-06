import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import GlitchCarousel from '../gl/GlitchCarousel'
import StackedCarousel from '../gl/StackedCarousel'
import { useMedia, toCards } from '../../lib/hooks'
import { Head, Shell } from './Shell'

export function GlitchSection({ s }) {
  const st = s.settings || {}
  const small = useMedia('(max-width: 700px)')
  const images = useMemo(() => toCards(s).filter((c) => c.kind !== 'video').map((c) => c.image), [s])
  return (
    <Shell s={{ ...s, settings: { ...st, bg: st.bg || 'none' } }}>
      <div className="wrap"><Head s={s} /></div>
      <div className={`stage stage--glitch stage--${st.height || 'medium'}`} data-theme="dark">
        <GlitchCarousel
          images={images} background="#051521"
          band={{ curl: st.curl ?? 5, spacing: 3, spread: 5 }}
          cardWidth={small ? 330 : 207} cardHeight={small ? 480 : 311} radius={small ? 22 : 14}
          look={{ glow: 5, drift: 4, aberration: 3, grain: 1 }}
          glitch={{ columns: st.columns ?? 5.5, hover: true, reveal: true, coverage: 28 }}
          autoplay={{ play: st.autoplay !== false, interval: st.interval ?? 2.6, direction: 'left' }}
          interaction={{ drag: true, wheel: 'horizontal', sensitivity: 5 }}
        />
      </div>
    </Shell>
  )
}

export function StackedSection({ s }) {
  const st = s.settings || {}
  const nav = useNavigate()
  const small = useMedia('(max-width: 700px)')
  const cards = useMemo(() => toCards(s).filter((c) => c.kind !== 'video'), [s])
  const images = useMemo(() => cards.map((c) => c.image), [cards])
  return (
    <Shell s={s}>
      <div className="wrap"><Head s={s} /></div>
      <div className={`stage stage--stacked stage--${st.height || 'tall'}`}>
        <StackedCarousel
          images={images} cardWidth={small ? 300 : 420} cardHeight={small ? 210 : 300} gap={st.gap ?? 100}
          speed={st.speed ?? 50} direction={st.direction || 'forward'} camera={{ tilt: st.tilt ?? 50, angle: 0 }}
          onSelect={(i) => { const c = cards[i]; if (c?.slug) nav(`/work/${c.slug}`) }}
        />
      </div>
    </Shell>
  )
}
