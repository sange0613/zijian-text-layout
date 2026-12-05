import { useState } from 'react'
import { FONT_BY_ID, FONT_PRESETS } from '../data/presets'

const groups = [
  { label: '常用字体', fonts: ['source-sans', 'source-serif', 'smiley'].map((id) => FONT_BY_ID.get(id)!) },
  { label: '宋体与仿宋', fonts: FONT_PRESETS.slice(3).filter(({ id }) => id !== 'jyunsai-kaai') },
  { label: '楷体', fonts: [FONT_BY_ID.get('jyunsai-kaai')!] },
]

export function FontPicker({ label, value, text, onChange }: {
  label: string; value: string; text: string; onChange: (value: string) => void
}) {
  const [open, setOpen] = useState(false)
  const sample = Array.from(text.trim().replace(/\s+/g, ' ') || '字间 · 留一点空白').slice(0, 36).join('')
  return (
    <div className="font-picker">
      <label className="field-control">
        <span>{label}</span>
        <select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
          {groups.map(({ label: group, fonts }) => <optgroup key={group} label={group}>
            {fonts.map((font) => <option key={font.id} value={font.id}>{font.label} · {font.usage}</option>)}
          </optgroup>)}
        </select>
      </label>
      <details className="font-samples" open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
        <summary aria-label={`${label}试样`}>试字体</summary>
        {open ? <div className="font-sample-list" aria-label={`${label}样张`}>
          {groups.map(({ label: group, fonts }) => <div key={group}>
            <p>{group}</p>
            {fonts.map((font) => <button key={font.id} type="button" aria-pressed={value === font.id}
              onClick={() => onChange(font.id)}>
              <small>{font.label}</small>
              <span style={{ fontFamily: `'${font.family}', ${font.fallback}` }}>{sample}</span>
            </button>)}
          </div>)}
        </div> : null}
      </details>
    </div>
  )
}
