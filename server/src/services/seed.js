import fs from 'fs'
import path from 'path'
import Admin from '../models/Admin.js'
import Media from '../models/Media.js'
import Project from '../models/Project.js'
import Page from '../models/Page.js'
import Settings from '../models/Settings.js'
import { config } from '../config.js'
import { uid, uniqueSlug } from '../utils/helpers.js'
import { saveSettings } from './defaults.js'
import { createBackup } from './backup.js'

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
const FONT = "font-family=\"'Arial Black','Helvetica Neue',Impact,sans-serif\" font-weight=\"900\""

/** Generated poster art so a fresh install looks alive without any stock photos. */
function poster(i, word, c) {
  const { bg, fg, ac } = c
  const W = 1200, H = 800
  const layouts = [
    () => `<circle cx="820" cy="400" r="260" fill="${ac}"/><text x="90" y="710" ${FONT} font-size="230" fill="${fg}" letter-spacing="-8">${esc(word)}</text>`,
    () => `<path d="M0 800 L1200 0 V800Z" fill="${ac}"/><text x="70" y="250" ${FONT} font-size="210" fill="${fg}">${esc(word)}</text>`,
    () => Array.from({ length: 12 }, (_, k) => `<rect x="${k * 100}" y="0" width="50" height="800" fill="${k % 2 ? ac : 'none'}" opacity=".9"/>`).join('') + `<rect x="150" y="270" width="900" height="260" fill="${bg}"/><text x="600" y="470" text-anchor="middle" ${FONT} font-size="190" fill="${fg}">${esc(word)}</text>`,
    () => Array.from({ length: 40 }, (_, k) => `<rect x="${(k % 8) * 150 + 10}" y="${Math.floor(k / 8) * 160 + 10}" width="130" height="140" fill="${(k * 7) % 3 ? 'none' : ac}" stroke="${fg}" stroke-width="3"/>`).join('') + `<text x="60" y="740" ${FONT} font-size="200" fill="${fg}" stroke="${bg}" stroke-width="14" paint-order="stroke">${esc(word)}</text>`,
    () => `<circle cx="600" cy="520" r="340" fill="${ac}"/>` + Array.from({ length: 7 }, (_, k) => `<path d="M0 ${560 + k * 32} Q300 ${510 + k * 32} 600 ${560 + k * 32} T1200 ${560 + k * 32}" fill="none" stroke="${bg}" stroke-width="12"/>`).join('') + `<text x="600" y="210" text-anchor="middle" ${FONT} font-size="190" fill="${fg}">${esc(word)}</text>`,
    () => Array.from({ length: 6 }, (_, k) => `<circle cx="600" cy="400" r="${360 - k * 60}" fill="${k % 2 ? bg : ac}"/>`).join('') + `<text x="600" y="425" text-anchor="middle" ${FONT} font-size="120" fill="${fg}">${esc(word)}</text>`,
    () => `<path d="M100 800 V400 A250 250 0 0 1 600 400 V800Z" fill="${ac}"/><path d="M600 800 V500 A200 200 0 0 1 1000 500 V800Z" fill="${fg}"/><text x="70" y="130" ${FONT} font-size="130" fill="${fg}">${esc(word)}</text>`,
    () => Array.from({ length: 9 }, (_, k) => `<path d="M0 ${k * 100 + 30} H1200" stroke="${fg}" stroke-width="${k % 3 ? 3 : 14}"/>`).join('') + `<rect x="700" y="120" width="380" height="560" fill="${ac}"/><text x="90" y="460" ${FONT} font-size="210" fill="${fg}" stroke="${bg}" stroke-width="16" paint-order="stroke">${esc(word)}</text>`,
  ]
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${bg}"/>${layouts[i % layouts.length]()}</svg>`
}

const portrait = () => `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000" viewBox="0 0 800 1000"><rect width="800" height="1000" fill="#4c7272"/><circle cx="400" cy="420" r="190" fill="#ced6d6"/><path d="M80 1000 C80 700 230 640 400 640 S720 700 720 1000Z" fill="#052630"/><circle cx="400" cy="400" r="320" fill="none" stroke="#89b9b2" stroke-width="10" stroke-dasharray="4 26" stroke-linecap="round"/><path d="M250 330 Q400 140 550 330 Q480 250 400 250 Q320 250 250 330Z" fill="#051521"/></svg>`

const PROJECTS = [
  ['Halden Coffee', 'Roasters, rebranded', 'Packaging', '2026', '#e5694a', { bg: '#1c0f0a', fg: '#fff1e6', ac: '#e5694a' }, 'HALDEN'],
  ['Tidewater Swim', 'Summer campaign poster series', 'Poster', '2026', '#3fa7d6', { bg: '#0b3a52', fg: '#e8f6ff', ac: '#3fa7d6' }, 'TIDE'],
  ['Pulp Records', 'Label identity and sleeves', 'Identity', '2025', '#f2b84b', { bg: '#1a1a1a', fg: '#fdf3d0', ac: '#f2b84b' }, 'PULP'],
  ['Orbit Skateworks', 'Deck graphics and logotype', 'Branding', '2025', '#d9577f', { bg: '#2a0f1d', fg: '#ffe9f1', ac: '#d9577f' }, 'ORBIT'],
  ['Mono Studio', 'Architecture studio identity', 'Identity', '2025', '#89b9b2', { bg: '#051521', fg: '#ced6d6', ac: '#89b9b2' }, 'MONO'],
  ['Fable Tea', 'Tin packaging system', 'Packaging', '2024', '#5fbf7a', { bg: '#0f2a1a', fg: '#eaffef', ac: '#5fbf7a' }, 'FABLE'],
  ['Lumen Festival', 'Light festival wayfinding', 'Editorial', '2024', '#7a6cf0', { bg: '#17123d', fg: '#efecff', ac: '#7a6cf0' }, 'LUMEN'],
  ['Basalt Press', 'Book series covers', 'Editorial', '2024', '#ced6d6', { bg: '#052630', fg: '#ced6d6', ac: '#4c7272' }, 'BASALT'],
]

function sec(type, over = {}) {
  return { id: uid(), type, visible: true, title: '', subtitle: '', description: '', buttonLabel: '', buttonLink: '', source: 'all', projectIds: [], mediaIds: [], category: '', limit: 0, items: [], settings: {}, ...over }
}

export async function ensureAdmin() {
  if (await Admin.countDocuments()) return
  await Admin.create({ email: config.adminEmail, password: config.adminPassword, name: 'Admin' })
  console.log(`[seed] admin created: ${config.adminEmail}`)
}

export async function seedSample({ reset = false } = {}) {
  if (reset) await Promise.all([Project.deleteMany({}), Page.deleteMany({}), Media.deleteMany({}), Settings.deleteMany({})])
  if ((await Project.countDocuments()) || (await Page.countDocuments())) return false
  fs.mkdirSync(config.uploadDir, { recursive: true })
  const mk = async (name, svg, title) => {
    fs.writeFileSync(path.join(config.uploadDir, name), svg)
    return Media.create({ title, filename: name, originalName: name, url: `/uploads/${name}`, mime: 'image/svg+xml', kind: 'image', size: svg.length })
  }
  const ids = []
  for (let i = 0; i < PROJECTS.length; i++) {
    const [title, subtitle, category, year, accent, colors, word] = PROJECTS[i]
    const a = await mk(`seed-${i}-a.svg`, poster(i, word, colors), `${title} — cover`)
    const b = await mk(`seed-${i}-b.svg`, poster(i + 3, word, { ...colors, bg: colors.ac, ac: colors.bg }), `${title} — alt`)
    const p = await Project.create({
      title, subtitle, category, year, accent, slug: await uniqueSlug(Project, title), order: i, cover: a._id,
      description: `${subtitle}. A sample case study: replace this text, the artwork and the numbers from the admin panel. Describe the brief, the idea, and what changed for the client.`,
      media: [{ media: a._id, caption: 'Primary artwork' }, { media: b._id, caption: 'Colour variation' }],
      stats: [{ value: `${12 + i * 3}`, label: 'deliverables' }, { value: `${2 + (i % 5)} wks`, label: 'turnaround' }],
      details: [{ label: 'Role', value: 'Art direction, identity' }, { label: 'Deliverables', value: 'Logo, type system, posters' }],
      link: i % 3 === 0 ? 'https://behance.net/' : '', linkLabel: i === 0 ? 'View on Behance' : '',
    })
    ids.push(String(p._id))
  }
  const face = await mk('seed-portrait.svg', portrait(), 'Designer portrait')
  await saveSettings({ designerImage: { url: face.url, alt: 'Portrait of the designer' } })

  const testimonials = [
    { text: 'Dhruv turned a vague brief into an identity we are proud to put on every box.', author: 'Anders H.', role: 'Founder, Halden Coffee' },
    { text: 'Sharp eye, fast turnarounds and zero ego. The posters sold out the festival.', author: 'Priya N.', role: 'Director, Lumen Festival' },
  ]
  const pages = [
    ['home', 'Home', 'Graphic designer portfolio', [
      sec('hero'),
      sec('ring', { title: 'Selected work', subtitle: 'scroll, drag, click a card', limit: 8, buttonLabel: 'All projects', buttonLink: '/work', settings: { height: 'tall', captureWheel: false } }),
      sec('marquee', { items: ['Identity', 'Packaging', 'Posters', 'Editorial', 'Type design', 'Art direction'].map((text) => ({ text })) }),
      sec('about', { title: 'Hello, I am Dhruv', subtitle: 'designer, tea drinker', buttonLabel: 'More about me', buttonLink: '/about' }),
      sec('glitch', { title: 'Fresh off the desk', subtitle: 'drag me sideways', source: 'all' }),
      sec('services', { title: 'What I do', items: [
        { title: 'Brand identity', text: 'Logos, colour, type and the rules that hold them together.', icon: 'Shapes' },
        { title: 'Packaging', text: 'Labels, boxes and tins that win the shelf.', icon: 'Package' },
        { title: 'Poster & print', text: 'Loud, considered pieces for streets and stages.', icon: 'Printer' },
        { title: 'Editorial', text: 'Books, zines and magazines with a clear voice.', icon: 'BookOpen' },
      ] }),
      sec('stacked', { title: 'The deep stack', subtitle: 'hover a card to pull it out', source: 'all', limit: 8 }),
      sec('testimonials', { title: 'Kind words', items: testimonials }),
      sec('cta', { title: 'Let us make something loud.', description: 'Booking new projects now.', buttonLabel: 'Start a project', buttonLink: '/contact' }),
    ]],
    ['work', 'Work', 'All projects', [
      sec('ring', { title: 'Work', limit: 0, settings: { height: 'screen', captureWheel: true } }),
      sec('grid', { title: 'Index', subtitle: 'everything, in order', settings: { columns: 3, layout: 'uniform', showFilters: true } }),
    ]],
    ['about', 'About', 'About the designer', [
      sec('about', { title: 'About me', subtitle: 'the short version' }),
      sec('stats', { title: 'In numbers', items: [{ value: '9', label: 'years designing' }, { value: '120+', label: 'projects shipped' }, { value: '34', label: 'happy clients' }, { value: '3', label: 'design awards' }] }),
      sec('services', { title: 'How I can help', items: [
        { title: 'Identity', text: 'From naming to a full guidelines book.', icon: 'Fingerprint' },
        { title: 'Art direction', text: 'A point of view across every touchpoint.', icon: 'Compass' },
        { title: 'Typography', text: 'Custom lettering and type systems.', icon: 'Type' },
        { title: 'Motion', text: 'Simple animated identities and social loops.', icon: 'Clapperboard' },
      ] }),
      sec('stacked', { title: 'Things I have made', source: 'all', limit: 8 }),
      sec('cta', { title: 'Like what you see?', buttonLabel: 'Get in touch', buttonLink: '/contact' }),
    ]],
    ['contact', 'Contact', 'Get in touch', [
      sec('contact', { title: 'Say hello', subtitle: 'projects, collabs, coffee', description: 'Tell me about your idea, timeline and budget. I read every message.' }),
    ]],
  ]
  for (let i = 0; i < pages.length; i++) {
    const [slug, title, description, sections] = pages[i]
    await Page.create({ slug, title, description, order: i, sections })
  }
  await createBackup({ kind: 'auto', note: 'Initial sample content' })
  console.log('[seed] sample content created')
  return true
}
