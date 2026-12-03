import type { CSSProperties } from 'react'
import { DEFAULT_BACKGROUND_ZOOM, MAX_BACKGROUND_ZOOM, MIN_BACKGROUND_ZOOM } from '../background/backgroundGeometry'

type BackgroundPositionControlsProps = {
  positionX: number
  positionY: number
  onChange: (positionX: number, positionY: number) => void
  zoom?: number
  onZoomChange?: (zoom: number) => void
}

type PositionSliderProps = {
  axisLabel: string
  label: string
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
}

function PositionSlider({ axisLabel, label, value, onChange, min = 0, max = 100 }: PositionSliderProps) {
  return (
    <label className="background-position-slider">
      <span>{axisLabel}</span>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        value={value}
        aria-valuetext={`${value}%`}
        style={{ '--range-progress': `${(value - min) / (max - min) * 100}%` } as CSSProperties}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <output>{value}%</output>
    </label>
  )
}

export function BackgroundPositionControls({
  positionX,
  positionY,
  onChange,
  zoom = DEFAULT_BACKGROUND_ZOOM,
  onZoomChange,
}: BackgroundPositionControlsProps) {
  return (
    <div className="background-position-controls" role="group" aria-label="图片位置">
      {onZoomChange ? (
        <div className="background-zoom-control">
          <PositionSlider axisLabel="缩放" label="背景图缩放" value={zoom}
            min={MIN_BACKGROUND_ZOOM} max={MAX_BACKGROUND_ZOOM} onChange={onZoomChange} />
          <button type="button" aria-label="重置背景图缩放" disabled={zoom === DEFAULT_BACKGROUND_ZOOM}
            onClick={() => onZoomChange(DEFAULT_BACKGROUND_ZOOM)}>重置</button>
        </div>
      ) : null}
      <PositionSlider
        axisLabel="左右"
        label="背景图左右位置"
        value={positionX}
        onChange={(value) => onChange(value, positionY)}
      />
      <PositionSlider
        axisLabel="上下"
        label="背景图上下位置"
        value={positionY}
        onChange={(value) => onChange(positionX, value)}
      />
    </div>
  )
}
