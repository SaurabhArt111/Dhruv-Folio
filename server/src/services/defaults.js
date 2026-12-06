import Settings from '../models/Settings.js'
import { deepMerge } from '../utils/helpers.js'

export const DEFAULT_SETTINGS = {
  siteName: 'Dhruv Indori',
  brand: { logoText: 'Dhruv Indori', logoMark: '✺' },
  tagline: 'Graphic designer — identity, type & poster work',
  designerName: 'Dhruv Indori',
  designerRole: 'Independent graphic designer',
  designerImage: { url: '', alt: 'Portrait of the designer' },
  heroName: 'Dhruv Indori',
  heroIntro: 'I build brand identities, posters and type systems that look like someone cared.',
  hero: { hint: 'Move your cursor to write my name', hintTouch: 'Drag a finger across the wall to write my name', autoReveal: true, size: 34, speed: 33, reach: 90, trail: 900, primaryLabel: 'See the work', primaryLink: '/work', secondaryLabel: 'Say hello', secondaryLink: '/contact' },
  aboutBio: 'I am a graphic designer working across identity, packaging, editorial and poster design. I like strong grids, loud type and quiet details.',
  contact: { email: 'hello@example.com', phone: '', location: 'Remote — worldwide', availability: 'Booking projects for next month' },
  socials: [
    { platform: 'instagram', url: 'https://instagram.com/', visible: true },
    { platform: 'behance', url: 'https://behance.net/', visible: true },
    { platform: 'pinterest', url: 'https://pinterest.com/', visible: true },
    { platform: 'facebook', url: 'https://facebook.com/', visible: true },
    { platform: 'dribbble', url: 'https://dribbble.com/', visible: false },
    { platform: 'linkedin', url: 'https://linkedin.com/', visible: false },
  ],
  seo: { title: 'Mira Vale — Graphic Designer', description: 'Portfolio of a graphic designer: identity, packaging, editorial and poster design.' },
  theme: { mode: 'light', allowToggle: true },
  doodles: true,
  fonts: {
    title: { family: 'Bricolage Grotesque', weight: 800, style: 'normal', transform: 'none', tracking: -0.02 },
    subtitle: { family: 'Caveat', weight: 600, style: 'normal', transform: 'none', tracking: 0 },
    body: { family: 'Figtree', weight: 400, style: 'normal', transform: 'none', tracking: 0 },
    button: { family: 'Bricolage Grotesque', weight: 700, style: 'normal', transform: 'none', tracking: 0 },
    nav: { family: 'Figtree', weight: 600, style: 'normal', transform: 'none', tracking: 0 },
  },
  nav: { extra: [], cta: { label: 'Say hello', to: '/contact', visible: true } },
  footer: {
    headline: 'Have a project in mind?',
    subline: 'Tell me what you are making. I reply within two working days.',
    copyright: 'All rights reserved.',
    showArc: true,
    legal: [{ label: 'Privacy', to: '/privacy' }],
    credit: 'Designed & built with care.',
  },
}

export async function getSettings() {
  const doc = await Settings.findOne({ key: 'site' }).lean()
  return deepMerge(DEFAULT_SETTINGS, doc?.data || {})
}
export async function saveSettings(patch) {
  const current = await getSettings()
  const next = deepMerge(current, patch)
  await Settings.findOneAndUpdate({ key: 'site' }, { data: next }, { upsert: true, new: true })
  return next
}
