import { useState } from 'react'
import { useMedia } from '../../lib/hooks'
import GlyphWall from '../gl/GlyphWall'
import Doodle from '../Doodle'
import { LinkButton } from '../Bits'
import { useSite } from '../../context/SiteContext'

/** Full-screen carved wall. The designer's name is written into it, letter by letter, as the cursor travels. */
export default function Hero({ s }) {
  const { settings } = useSite()
  const h = settings.hero || {}
  const f = settings.fonts?.title || {}
  const touch = useMedia('(hover: none)')
  const [prog, setProg] = useState({ n: 0, total: 0 })
  const done = prog.total > 0 && prog.n >= prog.total
  const tall = s.settings?.height === 'tall'
  return (
    <section className={`hero ${tall ? 'hero--tall' : ''}`} data-theme="dark">
      <div className="hero__frame">
        <GlyphWall
          background="#06222c" glyphColor="#ced6d6" accent="#89b9b2"
          size={h.size ?? 34} speed={h.speed ?? 33} reach={h.reach ?? 90} trail={h.trail ?? 900} hover={107}
          text={settings.heroName || settings.siteName} fontFamily={`"${f.family || 'Bricolage Grotesque'}", sans-serif`} fontWeight={Number(f.weight) || 800}
          autoReveal={h.autoReveal !== false} onProgress={(n, total) => setProg({ n, total })}
        />
        <h1 className="sr-only">{settings.heroName || settings.siteName} — {settings.designerRole}</h1>

        <div className="hero__top">
          <p className="t-sub hero__tag">{settings.tagline}</p>
        </div>

        <div className={`hero__hint ${done ? 'is-done' : ''}`} aria-hidden="true">
          <Doodle name="arrow" className="hero__arrow" />
          <span className="t-sub">{done ? 'That’s me. Nice to meet you.' : (touch ? h.hintTouch || h.hint : h.hint)}</span>
          {!done && prog.total > 0 && <span className="hero__dots">{Array.from({ length: prog.total }, (_, i) => <i key={i} className={i < prog.n ? 'on' : ''} />)}</span>}
        </div>

        <div className="hero__bottom">
          <div className="hero__who">
            {settings.designerImage?.url && <img src={settings.designerImage.url} alt="" className="hero__face" />}
            <div>
              <strong>{settings.designerName}</strong>
              <span>{settings.designerRole}</span>
            </div>
          </div>
          <p className="hero__intro">{settings.heroIntro}</p>
          <div className="hero__cta">
            {h.primaryLabel && h.primaryLink && <LinkButton to={h.primaryLink}>{h.primaryLabel}</LinkButton>}
            {h.secondaryLabel && h.secondaryLink && <LinkButton to={h.secondaryLink} variant="ghost">{h.secondaryLabel}</LinkButton>}
          </div>
        </div>
      </div>
    </section>
  )
}
