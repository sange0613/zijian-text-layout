import { expect, it } from 'vitest'
import { DEFAULT_EDITOR_STATE } from '../state/editorState'
import { fitCanvasText } from './fitCanvasText'

function createCanvas() {
  const canvas = document.createElement('div')
  canvas.getBoundingClientRect = () => new DOMRect(0, 0, 100, 100)
  function addText(key: string, x: number, y: number, size: number, lines = 1) {
    const element = document.createElement('div')
    element.dataset.fitKey = key
    element.textContent = '不修改原文字'
    Object.assign(element.style, { left: `${x}%`, top: `${y}%`, fontSize: `${size}px` })
    element.getBoundingClientRect = () => {
      const font = parseFloat(element.style.fontSize)
      const width = font * 2
      const height = font * lines
      return new DOMRect(parseFloat(element.style.left) - width / 2, parseFloat(element.style.top) - height / 2, width, height)
    }
    canvas.append(element)
    return element
  }
  return { canvas, addText }
}

it('moves edge text without shrinking and leaves already-in-bounds text unchanged', () => {
  const { canvas, addText } = createCanvas()
  const title = addText('title', 95, 40, 24)
  addText('body', 50, 75, 18)
  const state = { ...DEFAULT_EDITOR_STATE, titlePosition: { x: 95, y: 40 }, titleStyle: { ...DEFAULT_EDITOR_STATE.titleStyle, fontSize: 24 } }
  const original = title.getAttribute('style')
  const patch = fitCanvasText(canvas, state)
  expect(patch.titleStyle?.fontSize).toBe(24)
  expect(patch.titlePosition).toEqual({ x: 74, y: 40 })
  expect(patch.bodyStyle).toBeUndefined()
  expect(patch.title).toBeUndefined()
  expect(title.getAttribute('style')).toEqual(original)
})

it('finds the largest fitting size and skips text too long even at the minimum', () => {
  const { canvas, addText } = createCanvas()
  addText('title', 50, 40, 200, 2)
  addText('body', 50, 60, 20, 100)
  const state = { ...DEFAULT_EDITOR_STATE, titlePosition: { x: 50, y: 40 }, titleStyle: { ...DEFAULT_EDITOR_STATE.titleStyle, fontSize: 200 }, bodyStyle: { ...DEFAULT_EDITOR_STATE.bodyStyle, fontSize: 20 } }
  const patch = fitCanvasText(canvas, state)
  expect(patch.titleStyle?.fontSize).toBe(48)
  expect(patch.bodyStyle).toBeUndefined()
})

it('reserves room for the body while fitting an oversized title', () => {
  const { canvas, addText } = createCanvas()
  addText('title', 50, 30, 200, 2)
  addText('body', 50, 80, 20)
  const state = { ...DEFAULT_EDITOR_STATE, titlePosition: { x: 50, y: 30 }, bodyPosition: { x: 50, y: 80 }, titleStyle: { ...DEFAULT_EDITOR_STATE.titleStyle, fontSize: 200 } }
  const patch = fitCanvasText(canvas, state)
  expect(patch.titleStyle?.fontSize).toBe(33)
  expect(patch.bodyPosition).toBeUndefined()
})
