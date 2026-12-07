import { useEffect, useMemo, useState } from 'react'
import { Check, Save, Trash2, Type } from 'lucide-react'
import { adm } from '../lib/api'
import { FONTS, FONT_MAP, PAIRINGS, ROLES, applyPairing, googleFontsHref, snapWeight } from '../lib/fontCatalog'
import { useSite } from '../context/SiteContext'
import { Field, PageHead, Toggle } from './ui/Bits'
import DropZone from './ui/DropZone'
import { useToast } from './ui/Toast'
import ColorField from './ui/ColorField'
import { toCss, onColor } from '../lib/color'

const GROUPS = ['Display', 'Serif', 'Sans', 'Handwritten', 'Cursive', 'Mono']
const stackOf = (f) => `"${f.family}", ${FONT_MAP[f.family] ? 'sans-serif' : 'sans-serif'}`
const THEME_DEFAULTS = {
  light: { bg: '#f7f9f9', surface: '#ffffff', ink: '#051521', accent: '#4c7272', accent2: '#89b9b2', fill: '#052630' },
  dark: { bg: '#051521', surface: '#0a2431', ink: '#ced6d6', accent: '#89b9b2', accent2: '#4c7272', fill: '#89b9b2' },
}
const COLOR_FIELDS = [['bg', 'Background'], ['surface', 'Cards & panels'], ['ink', 'Text'], ['accent', 'Accent'], ['accent2', 'Accent 2'], ['fill', 'Buttons & filled areas']]
const sample = { title: 'Loud little posters', subtitle: 'drawn on the train', body: 'I make identities, packaging and print that look like someone cared.', button: 'See the work', nav: 'Home  Work  About' }

export default function Appearance() {
  const { toast, confirm } = useToast()
  const { reload, fonts: uploaded } = useSite()
  const [s, setS] = useState(null)
  const [dirty, setDirty] = useState(false)
  const [fam, setFam] = useState('')
  const [fonts, setFonts] = useState(uploaded)
  const [busy, setBusy] = useState(false)

  useEffect(() => { adm('/settings').then(setS); adm('/settings/fonts').then(setFonts) }, [])
  // load every font used by pairings and the current selection so previews render in their own face
  useEffect(() => {
    if (!s) return
    const all = {}
    PAIRINGS.forEach((p) => ['t', 's', 'b', 'n'].forEach((k) => { all[`${p.name}${k}`] = p[k] }))
    Object.entries(s.fonts).forEach(([k, v]) => { all[`cur${k}`] = v })
    const href = googleFontsHref(all)
    let l = document.getElementById('gf-preview')
    if (!l) { l = document.createElement('link'); l.id = 'gf-preview'; l.rel = 'stylesheet'; document.head.appendChild(l) }
    if (l.href !== href) l.href = href
    return () => {}
  }, [s?.fonts]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const st = document.getElementById('custom-fonts-adm') || Object.assign(document.createElement('style'), { id: 'custom-fonts-adm' })
    st.textContent = fonts.map((f) => `@font-face{font-family:"${f.family}";src:url("${f.url}") format("${f.format}");font-weight:100 900}`).join('\n')
    document.head.appendChild(st)
  }, [fonts])

  const names = useMemo(() => new Set(fonts.map((f) => f.family)), [fonts])
  if (!s) return <p className="muted">Loading…</p>
  const upd = (fn) => { setS((p) => { const n = structuredClone(p); fn(n); return n }); setDirty(true) }
  const setRole = (role, patch) => upd((n) => { const r = { ...n.fonts[role], ...patch }; if (patch.family && FONT_MAP[patch.family]) r.weight = snapWeight(patch.family, Number(r.weight) || 400); n.fonts[role] = r })
  const same = (p) => { const a = applyPairing(p); return ROLES.every(([r]) => s.fonts[r]?.family === a[r].family && Number(s.fonts[r]?.weight) === a[r].weight) }
  const save = async () => { try { await adm('/settings', { method: 'PUT', body: { fonts: s.fonts, theme: s.theme, doodles: s.doodles } }); setDirty(false); toast('Appearance saved'); reload() } catch (e) { toast(e.message, 'err') } }
  const uploadFont = async (items) => {
    setBusy(true)
    try {
      for (const { file } of items) {
        const fd = new FormData(); fd.append('font', file); if (fam.trim()) fd.append('family', fam.trim())
        await fetch('/api/admin/settings/fonts', { method: 'POST', headers: { Authorization: `Bearer ${localStorage.getItem('folio_token')}` }, body: fd }).then(async (r) => { if (!r.ok) throw new Error((await r.json()).error) })
      }
      setFonts(await adm('/settings/fonts')); setFam(''); toast('Font uploaded. Pick it from any role below.'); reload()
    } catch (e) { toast(e.message, 'err') } finally { setBusy(false) }
  }
  const setColor = (mode, key, v) => upd((n) => { n.theme.colors = n.theme.colors || {}; n.theme.colors[mode] = { ...(n.theme.colors[mode] || {}), [key]: v } })
  const resetColors = (mode) => upd((n) => { n.theme.colors = n.theme.colors || {}; n.theme.colors[mode] = Object.fromEntries(COLOR_FIELDS.map(([k]) => [k, ''])) })
  const delFont = async (f) => { if (await confirm(`Remove the font “${f.family}”?`)) { await adm(`/settings/fonts/${f._id}`, { method: 'DELETE' }); setFonts(await adm('/settings/fonts')); reload() } }

  return (
    <>
      <PageHead title="Theme & fonts" sub={dirty ? 'Unsaved changes' : 'Colour mode, typography and font pairings.'}>
        <button className="abtn abtn--primary" onClick={save} disabled={!dirty}><Save size={16} /> Save appearance</button>
      </PageHead>

      <section className="panel">
        <h2>Theme</h2>
        <div className="fields">
          <Field label="Default theme" hint="Visitors can still switch if the switcher is on (Site & hero → Navigation)">
            <select value={s.theme?.mode || 'light'} onChange={(e) => upd((n) => { n.theme.mode = e.target.value })}><option value="light">Light (white)</option><option value="dark">Dark</option><option value="system">System default (follows device)</option></select>
          </Field>
        </div>
        <Toggle checked={s.doodles !== false} onChange={(v) => upd((n) => { n.doodles = v })} label="Hand-drawn doodles" />
      </section>


      <section className="panel">
        <h2>Theme colours <small className="muted">· HEX (#4c7272) or RGB (rgb(76, 114, 114)). Empty = the built-in colour. The footer follows these too.</small></h2>
        <div className="tcols">
          {['light', 'dark'].map((mode) => {
            const cur = s.theme?.colors?.[mode] || {}
            const val = (k) => toCss(cur[k]) || THEME_DEFAULTS[mode][k]
            return (
              <div key={mode} className="tcol">
                <h3>{mode === 'light' ? 'Light theme' : 'Dark theme'}<button type="button" className="abtn abtn--sm" onClick={() => resetColors(mode)}>Reset</button></h3>
                <div className="tprev" style={{ background: val('bg'), color: val('ink'), borderColor: `color-mix(in srgb, ${val('ink')} 25%, transparent)` }}>
                  <b>Loud little posters</b><span>Quiet body text on this background.</span>
                  <i style={{ background: val('fill'), color: onColor(val('fill')) }}>See the work</i>
                  <span style={{ color: val('accent'), opacity: 1, fontWeight: 700 }}>An accent-coloured line</span>
                </div>
                {COLOR_FIELDS.map(([k, label]) => (
                  <Field key={k} label={label}><ColorField value={cur[k] || ''} onChange={(v) => setColor(mode, k, v)} allowEmpty placeholder={THEME_DEFAULTS[mode][k]} label={`${mode} ${label}`} /></Field>
                ))}
              </div>
            )
          })}
        </div>
      </section>

      <section className="panel">
        <h2>Font pairings <small className="muted">· one click sets titles, sub-titles, description, buttons and menu</small></h2>
        <ul className="pairs">
          {PAIRINGS.map((p) => (
            <li key={p.name}>
              <button className={same(p) ? 'is-on' : ''} onClick={() => { const a = applyPairing(p); upd((n) => { n.fonts = a }) }}>
                <span className="pairs__t" style={{ fontFamily: stackOf(p.t), fontWeight: p.t.weight, textTransform: p.t.transform, fontStyle: p.t.style }}>Aa Poster</span>
                <span className="pairs__s" style={{ fontFamily: stackOf(p.s), fontWeight: p.s.weight, fontStyle: p.s.style }}>sketchbook note</span>
                <span className="pairs__b" style={{ fontFamily: stackOf(p.b) }}>Quiet body text for reading.</span>
                <b>{p.name} {same(p) && <Check size={14} />}</b>
                <small>{p.t.family} + {p.b.family}</small>
                <small className="muted">{p.note}</small>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel">
        <h2>Typography by role</h2>
        <div className="roles">
          {ROLES.map(([role, label, desc]) => {
            const f = s.fonts[role] || {}
            const entry = FONT_MAP[f.family]
            const weights = entry ? entry.w : [100, 200, 300, 400, 500, 600, 700, 800, 900]
            return (
              <div key={role} className="role">
                <div className="role__h"><Type size={16} /><b>{label}</b><small>{desc}</small></div>
                <p className="role__preview" style={{ fontFamily: stackOf(f), fontWeight: f.weight, fontStyle: f.style, textTransform: f.transform, letterSpacing: `${f.tracking || 0}em` }}>{sample[role]}</p>
                <div className="fields fields--3">
                  <Field label="Font family">
                    <select value={f.family} onChange={(e) => setRole(role, { family: e.target.value })}>
                      {fonts.length > 0 && <optgroup label="Uploaded">{[...names].map((n) => <option key={n}>{n}</option>)}</optgroup>}
                      {GROUPS.map((g) => <optgroup key={g} label={g}>{FONTS.filter((x) => x.cat === g).map((x) => <option key={x.name}>{x.name}</option>)}</optgroup>)}
                    </select>
                  </Field>
                  <Field label="Weight"><select value={f.weight} onChange={(e) => setRole(role, { weight: Number(e.target.value) })}>{weights.map((w) => <option key={w} value={w}>{w}</option>)}</select></Field>
                  <Field label="Style"><select value={f.style} onChange={(e) => setRole(role, { style: e.target.value })}><option>normal</option><option>italic</option></select></Field>
                  <Field label="Case"><select value={f.transform} onChange={(e) => setRole(role, { transform: e.target.value })}><option value="none">As typed</option><option value="uppercase">UPPERCASE</option><option value="lowercase">lowercase</option><option value="capitalize">Capitalize</option></select></Field>
                  <Field label={`Letter spacing · ${(f.tracking || 0).toFixed(2)}em`}><input type="range" min="-0.08" max="0.3" step="0.01" value={f.tracking || 0} onChange={(e) => setRole(role, { tracking: Number(e.target.value) })} /></Field>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <section className="panel">
        <h2>Upload your own font family</h2>
        <p className="muted small">.woff2, .woff, .ttf or .otf. After uploading it appears under “Uploaded” in every role above.</p>
        <Field label="Family name" hint="Leave empty to use the file name"><input value={fam} onChange={(e) => setFam(e.target.value)} placeholder="My Custom Grotesk" /></Field>
        <DropZone compact multiple folder={false} exts={['.woff2', '.woff', '.ttf', '.otf']} onItems={uploadFont} busy={busy} label="Drop font files here" />
        {fonts.length > 0 && <ul className="kv" style={{ marginTop: 14 }}>{fonts.map((f) => <li key={f._id} className="pickrow"><span style={{ fontFamily: `"${f.family}"`, fontSize: '1.3rem' }}>{f.family} <small className="muted">{f.filename}</small></span><button className="abtn abtn--icon abtn--dangerx" onClick={() => delFont(f)} aria-label={`Delete ${f.family}`}><Trash2 size={16} /></button></li>)}</ul>}
      </section>
    </>
  )
}
