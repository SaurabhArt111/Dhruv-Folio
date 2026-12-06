const sel = (key, label, options, def, hint) => ({ key, label, type: 'select', options, def, hint })
const num = (key, label, min, max, def, step = 1, hint) => ({ key, label, type: 'number', min, max, def, step, hint })
const tog = (key, label, def = true, hint) => ({ key, label, type: 'toggle', def, hint })

export const SECTION_TYPES = {
  hero: { label: 'Hero — Glyph Wall', icon: 'Sparkles', desc: 'Full-screen carved wall. Your name is written letter by letter as the cursor moves.', heading: false, button: false, source: 'none', fields: [sel('height', 'Height', ['screen', 'tall'], 'screen')] },
  ring: { label: 'Ring gallery', icon: 'Orbit', desc: 'Cards travelling through a glowing vortex. Click one for the case-study overlay.', heading: true, button: true, source: 'any', fields: [sel('height', 'Height', ['screen', 'tall', 'medium'], 'tall'), tog('captureWheel', 'Mouse wheel travels the ring', false, 'Turn on when this is the main thing on the page'), tog('autoDrift', 'Drift slowly on its own', true)] },
  glitch: { label: 'Glitch carousel', icon: 'Rows3', desc: 'Curled row of cards that resolve block by block. Drag, scroll or let it play.', heading: true, button: true, source: 'any', fields: [num('curl', 'Curl', 0, 10, 5, 0.5), num('columns', 'Glitch blocks per card', 2, 12, 5.5, 0.5), tog('autoplay', 'Autoplay', true), num('interval', 'Autoplay interval (s)', 0.5, 10, 2.6, 0.1), sel('height', 'Height', ['medium', 'tall'], 'medium')] },
  stacked: { label: 'Stacked carousel', icon: 'Layers', desc: 'A 3D deck scrolled by the wheel. Hover to flatten a card.', heading: true, button: true, source: 'any', fields: [num('tilt', 'Tilt', 0, 80, 50), num('speed', 'Drift speed', 0, 100, 50), sel('direction', 'Direction', ['forward', 'backward'], 'forward'), num('gap', 'Card spacing', 40, 300, 100, 10), sel('height', 'Height', ['medium', 'tall'], 'tall')] },
  grid: { label: 'Project grid', icon: 'LayoutGrid', desc: 'Clean grid of projects. Two columns on phones.', heading: true, button: true, source: 'projects', fields: [num('columns', 'Columns (desktop)', 2, 5, 3), sel('layout', 'Layout', ['uniform', 'masonry', 'list'], 'uniform'), sel('aspect', 'Card shape', ['landscape', 'portrait', 'square'], 'landscape'), tog('showFilters', 'Category filters', true), tog('showMeta', 'Show titles under cards', true)] },
  gallery: { label: 'Media gallery', icon: 'Images', desc: 'A grid of media you pick by hand. Not tied to projects.', heading: true, button: true, source: 'media', fields: [num('columns', 'Columns (desktop)', 2, 5, 3), sel('layout', 'Layout', ['uniform', 'masonry'], 'masonry')] },
  about: { label: 'About me', icon: 'UserRound', desc: 'Your portrait, bio and skill tags. Portrait and bio come from Site settings.', heading: true, button: true, source: 'none', items: { label: 'Skill tag', fields: [{ key: 'title', label: 'Tag', type: 'text' }] }, fields: [tog('showImage', 'Show portrait', true), tog('showContact', 'Show contact links', true)] },
  services: { label: 'Services', icon: 'Wand2', desc: 'What you offer, with icons.', heading: true, button: true, source: 'none', items: { label: 'Service', fields: [{ key: 'title', label: 'Title', type: 'text' }, { key: 'text', label: 'Text', type: 'textarea' }, { key: 'icon', label: 'Icon', type: 'icon' }] }, fields: [num('columns', 'Columns (desktop)', 2, 4, 4)] },
  stats: { label: 'Numbers', icon: 'Hash', desc: 'Big numbers with labels.', heading: true, button: false, source: 'none', items: { label: 'Number', fields: [{ key: 'value', label: 'Value', type: 'text' }, { key: 'label', label: 'Label', type: 'text' }] }, fields: [] },
  testimonials: { label: 'Testimonials', icon: 'Quote', desc: 'Client quotes.', heading: true, button: false, source: 'none', items: { label: 'Quote', fields: [{ key: 'text', label: 'Quote', type: 'textarea' }, { key: 'author', label: 'Name', type: 'text' }, { key: 'role', label: 'Role / company', type: 'text' }] }, fields: [] },
  marquee: { label: 'Marquee strip', icon: 'MoveHorizontal', desc: 'A scrolling strip of words.', heading: false, button: false, source: 'none', items: { label: 'Word', fields: [{ key: 'text', label: 'Text', type: 'text' }] }, fields: [num('speed', 'Speed', 1, 10, 4)] },
  text: { label: 'Text block', icon: 'AlignLeft', desc: 'A heading with a paragraph and optional button.', heading: true, button: true, source: 'none', fields: [] },
  cta: { label: 'Call to action', icon: 'Megaphone', desc: 'Big closing statement with a button.', heading: true, button: true, source: 'none', fields: [] },
  contact: { label: 'Contact form', icon: 'Mail', desc: 'Enquiry form. Messages land in Admin → Enquiries.', heading: true, button: false, source: 'none', fields: [tog('showInfo', 'Show contact details', true), tog('showSocials', 'Show social links', true)] },
}
export const SECTION_ORDER = Object.keys(SECTION_TYPES)
export const BG_OPTIONS = ['none', 'surface', 'dark', 'accent']
export const makeSection = (type) => ({
  id: crypto.randomUUID?.() || String(Math.random()).slice(2), type, visible: true, title: '', subtitle: '', description: '', buttonLabel: '', buttonLink: '',
  source: SECTION_TYPES[type].source === 'media' ? 'media' : SECTION_TYPES[type].source === 'none' ? 'none' : 'all',
  projectIds: [], mediaIds: [], category: '', limit: 0, items: [], settings: {},
})
