import Hero from './Hero'
import RingGallery from './RingGallery'
import { GlitchSection, StackedSection } from './Carousels'
import { GridSection, GallerySection } from './Grid'
import { AboutSection, ServicesSection, StatsSection, TestimonialsSection, MarqueeSection, TextSection, CtaSection } from './Content'
import ContactSection from './Contact'

const MAP = {
  hero: Hero, ring: RingGallery, glitch: GlitchSection, stacked: StackedSection, grid: GridSection, gallery: GallerySection,
  about: AboutSection, services: ServicesSection, stats: StatsSection, testimonials: TestimonialsSection, marquee: MarqueeSection,
  text: TextSection, cta: CtaSection, contact: ContactSection,
}
export function renderSection(s) {
  const C = MAP[s.type]
  return C ? <C key={s.id} s={s} /> : null
}
