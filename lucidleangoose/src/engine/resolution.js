// Keep the feedback loop independent of the display's nominal refresh rate.
// Sample time between GPU submissions, including missed animation callbacks.
export class Resolution {
  constructor(
    target = 60,
    { headset = /Oculus|Meta[ -]?Quest|\bQuest\b/i.test(globalThis.navigator?.userAgent) } = {},
  ) {
    this.target = target
    this.headset = headset
    this.forced = false
    this.economy = false
    this.begin()
  }
  begin(initial = 1) {
    if (this.headset && !this.forced) {
      // Start each world within the compositor's budget. A heavy scene
      // should not leave a subsequent, cheaper world in emergency mode.
      this.economy = false
      this.scale = Math.min(initial, 0.75)
    } else this.scale = this.economy ? Math.min(initial, 0.52) : initial
    this.reset()
  }
  setLite(force) {
    this.forced = this.economy = force
    this.begin()
  }
  reset() {
    this.window = this.frames = this.slow = this.fast = this.steady = 0
    this.longest = this.trial = this.cooldown = 0
  }
  sample(seconds) {
    if (!Number.isFinite(seconds) || seconds <= 0 || seconds > 2) return
    this.window += seconds
    this.frames++
    this.longest = Math.max(this.longest, seconds)
    // Ignore isolated shader compilation stalls and short runs after resize.
    if (this.window < 0.85 || this.frames < 5) return
    const fps = this.frames / this.window
    const stalled = this.longest > this.window / 2
    this.window = this.frames = this.longest = 0
    if (this.headset && !this.forced) {
      if (!stalled) this.sampleHeadset(fps)
      return
    }
    const severe = fps < Math.min(12, this.target * 0.62)
    this.slow = fps < Math.min(20, this.target * 0.79) ? this.slow + 1 : 0
    this.steady = fps >= 28 ? this.steady + 1 : 0
    this.fast = fps >= this.target * 0.96 ? this.fast + 1 : 0
    if (!this.economy && (severe || this.slow >= 2)) {
      this.economy = true
      this.scale = Math.min(this.scale, severe ? 0.45 : 0.61)
      this.fast = 0
    } else if (this.steady >= 2 && this.scale < 0.65 && !this.fast) {
      // A short burst of heavy work should not leave a 30 Hz device
      // permanently stuck at emergency resolution.
      this.scale = Math.min(0.65, this.scale + 0.05)
    } else if (fps < this.target * 0.82) {
      // Reduce further only when playback is suffering. A display capped
      // at 30 Hz should not spend its whole time at the lowest resolution.
      const floor = this.slow ? 0.38 : fps < 28 ? 0.53 : 0.65
      const next = this.scale * Math.max(0.72, Math.sqrt(fps / this.target))
      this.scale = Math.min(this.scale, Math.max(floor, next))
    } else if (this.fast >= 2) {
      if (this.economy && !this.forced && this.fast >= 4 && this.scale >= 0.75 && fps >= 24) {
        this.economy = false
        this.scale = 0.62
        this.reset()
      } else this.scale = Math.min(1, this.scale + 0.09)
    }
  }
  sampleHeadset(fps) {
    // A 2D browser panel can be scheduled at 24, 30 or 36 Hz. A stable
    // panel can recover detail even when the headset refreshes at 90 Hz.
    // This threshold only governs quality, never the frame submission rate.
    const goal = Math.min(this.target, 30)
    this.slow = fps < goal * 0.74 ? this.slow + 1 : 0
    this.steady = fps >= goal * 0.78 ? this.steady + 1 : 0
    this.fast = fps >= goal * 0.95 ? this.fast + 1 : 0
    if (this.trial) this.trial--
    if (this.cooldown) this.cooldown--
    const severe = fps < goal * 0.5
    if (severe || this.slow >= 2) {
      // Try cheaper effects before shrinking the panel. Back off for
      // ~15 s if a larger render target or full effects proved too costly.
      if (this.trial) this.cooldown = 18
      if (this.economy || severe) this.scale = Math.max(0.5, this.scale - (severe ? 0.25 : 0.125))
      this.economy = true
    } else if (!this.cooldown) {
      const limit = this.fast >= 3 ? 1 : this.steady >= 3 ? 0.75 : 0
      if (this.scale < limit) this.scale = Math.min(limit, this.scale + 0.125)
      else if (this.scale === 1 && this.economy && this.fast >= 6) this.economy = false
      else return
      this.trial = 4
      this.fast = this.steady = 0
    }
  }
  ratio({ width, height, dpr, manual, full, software, character, minScale = 0, seen = 1 }) {
    const base = Math.min(dpr, 1.5)
    if (manual != null) return base * manual
    // seen: the share of the height that an open sheet leaves free. The subject is smaller there and costs less, so it gets more points.
    const pixels = width * height, scale = Math.min(1, this.scale / Math.sqrt(seen))
    let ratio = base * (full ? 1 : Math.max(minScale, scale))
    if (this.headset && !this.forced && !full) {
      // Reserve GPU time for the system compositor. One budget across
      // both effect profiles avoids multiplying two resolution penalties.
      const ceiling = Math.min(base, Math.sqrt((1280 * 720) / pixels))
      const floor = Math.min(base, Math.sqrt((640 * 360) / pixels))
      ratio = Math.max(floor, ceiling * Math.max(minScale, this.scale))
    } else if (this.economy && (!full || this.forced)) {
      // The UI is always drawn at CSS resolution. Bound the 3D workload on
      // large canvases as well as dense phones. Keep a sharp paused view.
      ratio = Math.min(dpr, 1.1, Math.sqrt(480000 / (pixels * seen))) * (full ? 1 : scale)
    }
    if (software)
      ratio = Math.min(ratio, Math.sqrt((full ? 480000 : character ? 92000 : 175000) / pixels))
    return ratio
  }
}
