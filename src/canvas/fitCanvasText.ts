import type { EditorState, TextBlockPosition, TextStyle } from '../types'
import { getTextBounds, isOutsideBounds, type RectBounds } from './getOverflowLabels'

type FitStyle = Pick<TextStyle, 'fontSize' | 'lineHeight' | 'widthPercent'>
type FitResult = { style: FitStyle; position?: TextBlockPosition }

function insetBounds(canvas: RectBounds): RectBounds {
  const inset = Math.min(canvas.width, canvas.height) * 0.02
  return {
    left: canvas.left + inset, top: canvas.top + inset,
    right: canvas.right - inset, bottom: canvas.bottom - inset,
    width: canvas.width - inset * 2, height: canvas.height - inset * 2,
  }
}

function moveInside(position: TextBlockPosition, box: RectBounds, safe: RectBounds, canvas: RectBounds) {
  const offset = (start: number, end: number, min: number, max: number) => {
    if (end - start > max - min) return (min + max - start - end) / 2
    return Math.max(min - start, Math.min(0, max - end))
  }
  const percent = (value: number) => Math.round(Math.max(0, Math.min(100, value)) * 100) / 100
  return {
    x: percent(position.x + offset(box.left, box.right, safe.left, safe.right) * 100 / canvas.width),
    y: percent(position.y + offset(box.top, box.bottom, safe.top, safe.bottom) * 100 / canvas.height),
  }
}

function fitElement(element: HTMLElement, canvas: RectBounds, current: FitStyle, minimum: number, origin?: TextBlockPosition, safe = insetBounds(canvas)): FitResult | null {
  const originalStyle = element.getAttribute('style')

  // Measure the same wrapped layout and loaded font used by preview and PNG export.
  // All probes are synchronous and the original DOM style is restored before paint.
  const probe = (style: FitStyle): FitResult | null => {
    element.style.fontSize = `${style.fontSize}px`
    if (style.widthPercent !== undefined) element.style.width = `${style.widthPercent}%`
    if (style.lineHeight !== undefined) element.style.lineHeight = String(style.lineHeight)
    if (!origin) {
      return isOutsideBounds(safe, getTextBounds(element), 0.25) ? null : { style }
    }

    const at = (position: TextBlockPosition) => {
      element.style.left = `${position.x}%`
      element.style.top = `${position.y}%`
      return getTextBounds(element)
    }
    let position = origin
    for (let attempt = 0; attempt < 3; attempt++) {
      const box = at(position)
      if (!isOutsideBounds(safe, box, 0.25)) return { style, position }
      position = moveInside(position, box, safe, canvas)
    }
    const center = { x: 50, y: position.y }
    const box = at(center)
    const fallback = moveInside(center, box, safe, canvas)
    return isOutsideBounds(safe, at(fallback), 0.25) ? null : { style, position: fallback }
  }

  try {
    const withoutResizing = probe(current)
    if (withoutResizing) return withoutResizing

    const compact = {
      ...current,
      ...(current.widthPercent !== undefined && origin ? { widthPercent: Math.max(86, Math.min(94, current.widthPercent)) } : {}),
      ...(current.lineHeight !== undefined ? { lineHeight: Math.min(1.45, current.lineHeight) } : {}),
    }
    const sameSize = probe(compact)
    if (sameSize) return sameSize

    let best = probe({ ...compact, fontSize: minimum })
    if (!best) return null
    let low = minimum + 1
    let high = Math.floor(current.fontSize) - 1
    while (low <= high) {
      const fontSize = Math.floor((low + high) / 2)
      const attempt = probe({ ...compact, fontSize })
      if (attempt) {
        best = attempt
        low = fontSize + 1
      } else {
        high = fontSize - 1
      }
    }
    return best
  } finally {
    if (originalStyle === null) element.removeAttribute('style')
    else element.setAttribute('style', originalStyle)
  }
}

function spaceBesideText(canvas: RectBounds, box: RectBounds, neighbor: RectBounds | undefined, above: boolean) {
  if (!neighbor || !neighbor.height || isOutsideBounds(canvas, neighbor) ||
    box.left >= neighbor.right || box.right <= neighbor.left) return
  const safe = insetBounds(canvas)
  const gap = Math.min(canvas.width, canvas.height) * 0.02
  const top = above ? safe.top : Math.max(safe.top, neighbor.bottom + gap)
  const bottom = above ? Math.min(safe.bottom, neighbor.top - gap) : safe.bottom
  const height = bottom - top
  if (height > canvas.height * 0.12) return { ...safe, top, bottom, height }
}

export function fitCanvasText(canvas: HTMLElement, state: EditorState): Partial<EditorState> {
  const bounds = canvas.getBoundingClientRect()
  const patch: Partial<EditorState> = {}
  if (!bounds.width || !bounds.height) return patch
  const elements = Array.from(canvas.querySelectorAll<HTMLElement>('[data-fit-key]'), (element) => ({ element, box: getTextBounds(element) }))
  for (const { element, box } of elements) {
    if (!isOutsideBounds(bounds, box)) continue
    const key = element.dataset.fitKey
    if (key === 'title' || key === 'body') {
      const styleKey = key === 'title' ? 'titleStyle' : 'bodyStyle'
      const positionKey = key === 'title' ? 'titlePosition' : 'bodyPosition'
      const { fontSize, widthPercent, lineHeight } = state[styleKey]
      const position = state[positionKey]
      const neighborKey = key === 'title' ? 'body' : 'title'
      const neighbor = elements.find(({ element: other }) => other.dataset.fitKey === neighborKey)?.box
      const above = position.y < state[key === 'title' ? 'bodyPosition' : 'titlePosition'].y
      const room = spaceBesideText(bounds, box, neighbor, above)
      const style = { fontSize, widthPercent, lineHeight }
      const minimum = key === 'title' ? 24 : 12
      const result = (room && fitElement(element, bounds, style, minimum, position, room)) || fitElement(element, bounds, style, minimum, position)
      if (!result) continue
      patch[styleKey] = { ...state[styleKey], ...result.style }
      patch[positionKey] = result.position
    } else if (key === 'signature') {
      const result = fitElement(element, bounds, { fontSize: state.signatureFontSize }, 12, state.signatureOffset ?? undefined)
      if (!result) continue
      patch.signatureFontSize = result.style.fontSize
      patch.signatureOffset = result.position ?? state.signatureOffset
    } else {
      const block = state.customTextBlocks.find(({ id }) => key === `custom:${id}`)
      if (!block) continue
      const result = fitElement(element, bounds, { fontSize: block.fontSize }, 12, block.position)
      if (!result) continue
      patch.customTextBlocks = (patch.customTextBlocks ?? state.customTextBlocks).map((item) => item.id === block.id
        ? { ...item, fontSize: result.style.fontSize, position: result.position ?? item.position }
        : item)
    }
  }
  return patch
}
