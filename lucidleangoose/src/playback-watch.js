// A wall-clock watchdog. The GPU may have stopped returning submitted frames,
// so the prompt cannot depend on afterFrame, the FPS meter, or adaptive scaling.
const stallMs = 2600

export class PlaybackWatch {
  constructor() {
    this.reset()
  }
  reset() {
    this.start = this.last = null
    this.count = this.slow = 0
  }
  frame(now) {
    // Start a fresh FPS sample after loading or recovering from a stall.
    if (this.last == null || now - this.last >= stallMs) {
      this.start = now
      this.count = this.slow = 0
    } else this.count++
    this.last = now
  }
  check(now, target) {
    this.start ??= now
    if (now - (this.last ?? this.start) >= stallMs) return 'stalled'
    // Until the first submission, start is the fixed startup deadline anchor.
    // Rolling an empty FPS sample would keep postponing the stall forever.
    if (this.last == null) return null
    const elapsed = now - this.start
    if (elapsed < 950) return null
    const fps = (1000 * this.count) / elapsed
    this.count = 0
    this.start = now
    if (fps < Math.min(18, target * 0.76)) this.slow++
    else this.slow = 0
    return this.slow >= 2 ? 'slow' : this.slow === 0 ? 'ok' : null
  }
}
