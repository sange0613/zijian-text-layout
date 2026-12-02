export type RectBounds = Pick<DOMRect, 'top' | 'right' | 'bottom' | 'left' | 'width' | 'height'>

export type LabeledRect = {
  label: string
  rect: RectBounds
}

export function isOutsideBounds(canvas: RectBounds, rect: RectBounds, tolerance = 1) {
  return Boolean(rect.width || rect.height) && (
    rect.left < canvas.left - tolerance || rect.top < canvas.top - tolerance ||
    rect.right > canvas.right + tolerance || rect.bottom > canvas.bottom + tolerance
  )
}

export function getTextBounds(element: HTMLElement): RectBounds {
  const box = element.getBoundingClientRect()
  const range = element.ownerDocument.createRange()
  range.selectNodeContents(element)
  const text = range.getBoundingClientRect?.()
  if (!text || (!text.width && !text.height)) return box
  const left = Math.min(box.left, text.left)
  const right = Math.max(box.right, text.right)
  const top = Math.min(box.top, text.top)
  const bottom = Math.max(box.bottom, text.bottom)
  return { left, right, top, bottom, width: right - left, height: bottom - top }
}

export function getOverflowLabels(
  canvas: RectBounds,
  elements: LabeledRect[],
  tolerance = 1,
) {
  const labels = new Set<string>()
  for (const element of elements) {
    if (isOutsideBounds(canvas, element.rect, tolerance)) labels.add(element.label)
  }
  return [...labels]
}
