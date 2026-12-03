export const MIN_BACKGROUND_ZOOM = 25
export const MAX_BACKGROUND_ZOOM = 300
export const DEFAULT_BACKGROUND_ZOOM = 100

export function getZoomedImageStyle(
  frame: { width: number; height: number },
  aspectRatio: number,
  zoom: number,
  positionX: number,
  positionY: number,
  blur: number,
) {
  const multiplier = zoom / 100
  const width = Math.max(frame.width, frame.height * aspectRatio) * multiplier
  const height = width / aspectRatio
  const bleed = 1 + blur / 300
  const offset = (frameSize: number, imageSize: number, anchor: number) =>
    ((frameSize - imageSize) * anchor / 100 * bleed - frameSize * (bleed - 1) / 2) / frameSize * 100

  return {
    width: `${width * bleed / frame.width * 100}%`,
    height: `${height * bleed / frame.height * 100}%`,
    left: `${offset(frame.width, width, positionX)}%`,
    top: `${offset(frame.height, height, positionY)}%`,
    transform: 'none',
  }
}
