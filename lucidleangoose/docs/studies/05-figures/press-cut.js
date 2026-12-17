// The browser player and the print use exactly these solver samples.
export const chapters = ['reach', 'release', 'hold', 'reserve']
export const frames = 144
export const fps = 24
export const pauseFrame = row => Math.round((row.focus - row.start) * (frames - fps - 1) / 720)
export function offset(row, frame) {
  if (!Number.isInteger(frame) || frame < 0 || frame >= frames) throw RangeError('Unknown film frame')
  const hold = pauseFrame(row), at = row.focus - row.start
  if (frame < hold) return Math.round(at * frame / hold)
  if (frame <= hold + fps) return at
  return at + Math.round((720 - at) * (frame - hold - fps) / (frames - hold - fps - 1))
}
