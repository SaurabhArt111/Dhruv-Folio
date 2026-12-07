import { useEffect, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { parseColor, toHex, toRgbString } from '../../lib/color'

/**
 * Colour input: swatch + native picker + a text box that takes a HEX code (#4c7272, #4c7, #4c727280)
 * or an RGB / RGBA / HSL value (rgb(76, 114, 114)). A HEX | RGB switch changes how the value is shown.
 * The value is stored as hex (with alpha only when it is not fully opaque).
 *
 *  allowEmpty   an empty box means "use the default" (shown through `placeholder`)
 *  swatches     optional quick picks
 */
export default function ColorField({ value = '', onChange, swatches = [], allowEmpty = false, placeholder = '#89b9b2', label = 'Colour' }) {
  const parsed = parseColor(value)
  const [fmt, setFmt] = useState('hex')
  const shown = parsed ? (fmt === 'hex' ? toHex(parsed) : toRgbString(parsed)) : ''
  const [text, setText] = useState(shown)
  const [focus, setFocus] = useState(false)
  useEffect(() => { if (!focus) setText(shown) }, [shown, focus])

  const typed = parseColor(text)
  const bad = text.trim() !== '' && !typed
  const solid = parsed ? toHex({ ...parsed, a: 1 }) : (parseColor(placeholder) ? toHex({ ...parseColor(placeholder), a: 1 }) : '#000000')

  const type = (t) => {
    setText(t)
    const c = parseColor(t)
    if (c) onChange(toHex(c))
    else if (allowEmpty && !t.trim()) onChange('')
  }
  const leave = () => { setFocus(false); if (!parseColor(text) && !(allowEmpty && !text.trim())) setText(shown) }

  return (
    <div className="cfield">
      {swatches.length > 0 && (
        <div className="cfield__sw">
          {swatches.map((c) => <button key={c} type="button" style={{ background: c }} className={parsed && toHex(parsed).toLowerCase() === c.toLowerCase() ? 'is-on' : ''} onClick={() => onChange(c)} aria-label={`Use ${c}`} />)}
        </div>
      )}
      <div className="cfield__row">
        <input type="color" className="cfield__pick" value={solid} onChange={(e) => onChange(e.target.value)} aria-label={`${label}: colour picker`} />
        <input
          className={`cfield__txt ${bad ? 'is-bad' : ''}`} value={text} placeholder={placeholder} spellCheck={false} autoCapitalize="off" autoComplete="off"
          onFocus={() => setFocus(true)} onBlur={leave} onChange={(e) => type(e.target.value)} aria-label={`${label}: type a HEX or RGB code`} aria-invalid={bad}
        />
        <span className="seg-a cfield__fmt" role="group" aria-label="Show as">
          <button type="button" className={fmt === 'hex' ? 'is-on' : ''} onClick={() => setFmt('hex')}>HEX</button>
          <button type="button" className={fmt === 'rgb' ? 'is-on' : ''} onClick={() => setFmt('rgb')}>RGB</button>
        </span>
        {allowEmpty && value && <button type="button" className="abtn abtn--icon" onClick={() => onChange('')} aria-label="Reset to default" title="Reset to default"><RotateCcw size={15} /></button>}
      </div>
      {bad && <small className="cfield__err">Not a colour yet. Try #4c7272 or rgb(76, 114, 114).</small>}
    </div>
  )
}
