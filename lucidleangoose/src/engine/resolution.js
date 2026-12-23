// The size of the picture follows the rate that the device holds. The levels and one step of the
// controller are proved (lean/Pace.lean, pace-plan.js): it goes down until the rate is held, tries a
// larger picture ever more rarely after a failed try, and each level has fewer points than the last.
// Here: from the time between pictures (missed animation callbacks included) to one word for that step.
// A headset has its own rules (sampleHeadset). Why, measurements and how to test: skills/frame-rate.
import { LITE, SIZES, start, step } from './pace-plan.js'

const levelOf = (scale) => { const k = SIZES.findIndex((v) => v <= scale + 1e-6); return k < 0 ? SIZES.length - 1 : k }

export class Resolution {
  constructor(
    target = 60,
    { headset = /Oculus|Meta[ -]?Quest|\bQuest\b/i.test(globalThis.navigator?.userAgent) } = {},
  ) {
    this.target = target
    this.headset = headset
    this.forced = false
    this.economy = false
    this.rest = this.skip = 0
    this.begin()
  }
  begin(initial = 1) {
    if (this.headset && !this.forced) {
      // Start each world within the compositor's budget. A heavy scene
      // should not leave a subsequent, cheaper world in emergency mode.
      this.economy = false
      this.scale = Math.min(initial, 0.75)
    } else {
      this.plan = start(this.forced ? LITE - 1 : this.economy ? LITE : levelOf(initial))
      this.scale = SIZES[this.plan.k]
    }
    // goal: the rate that this display can show, at most the target. capped: no picture came sooner.
    if (!this.capped) this.goal = this.target
    this.held = this.from = 0
    this.reset()
  }
  setLite(force) {
    this.forced = this.economy = force
    this.begin()
  }
  reset() {
    this.window = this.frames = this.slow = this.fast = this.steady = 0
    this.longest = this.trial = this.cooldown = this.short = 0
  }
  sample(seconds) {
    if (!Number.isFinite(seconds) || seconds <= 0 || seconds > 2) return
    // rest: seconds after a world opens, while its shaders are made. skip: the first pictures of a new size.
    if (!this.headset && this.rest > 0) return void (this.rest -= seconds)
    if (this.skip > 0) return void this.skip--
    this.window += seconds
    this.frames++
    this.longest = Math.max(this.longest, seconds)
    if (this.headset && !this.forced) {
      // Ignore isolated shader compilation stalls and short runs after resize.
      if (this.window < 0.85 || this.frames < 5) return
      const fps = this.frames / this.window, stalled = this.longest > this.window / 2
      this.window = this.frames = this.longest = 0
      if (!stalled) this.sampleHeadset(fps)
      return
    }
    if (this.goal > this.target) this.goal = this.target
    if (seconds < 0.75 / this.goal) this.short++
    // A failed try to a larger picture ends after six pictures, not after the whole window.
    const failed = this.plan.trial === 8 && this.frames >= 6 && this.window > (1.5 * this.frames) / this.goal
    if (!failed && (this.window < 0.6 || this.frames < 5)) return
    const fps = this.frames / this.window, stalled = this.longest > this.window / 2, short = this.short > this.frames / 5
    this.window = this.frames = this.longest = this.short = 0
    if (stalled) return // one long stop (a shader, a file) says nothing about the size
    if (short) this.capped = false
    this.pace(fps)
  }
  pace(fps) {
    if (this.scale !== SIZES[this.plan.k]) this.plan = start(levelOf(this.scale)) // somebody else set the size
    if (fps > 1.15 * this.goal) this.goal = Math.min(this.target, fps)
    const { k, trial } = this.plan, least = Math.min(20, 0.79 * this.goal)
    // Down to Lite only when the pictures come slower than 20 a second.
    const slow = fps < (k < LITE - 1 ? 0.9 * this.goal : least)
    let jump = 0
    if (slow && trial && fps > 0.9 * this.held) this.cap(fps) // as fast as with a smaller picture: the size is not the reason
    else if (slow) {
      if (!trial) this.from ||= fps
      jump = Math.max(1, Math.round((0.5 * Math.log(fps / this.goal)) / Math.log(0.81)))
      if (fps >= least) jump = Math.min(jump, LITE - 1 - k)
      else if (fps < 12) jump = Math.max(jump, LITE + 1 - k)
      if (!trial) this.held = 0
    } else {
      // All the way down and not faster: a display of 30 Hz, or the work outside the points.
      if (k === LITE - 1 && this.from && fps < 0.9 * this.goal && fps < 1.2 * this.from) this.cap(fps)
      if (k <= LITE - 1) this.from = 0
      this.held = Math.max(this.held, fps)
    }
    this.plan = step(this.plan, jump)
    if (this.plan.k !== k) this.skip = 2
    this.scale = SIZES[this.plan.k]
    this.economy = this.forced || this.plan.k >= LITE
  }
  cap(fps) {
    this.goal = Math.min(this.goal, fps)
    this.capped = true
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
  ratio({ width, height, dpr, manual, full, software, character, minScale = 0 }) {
    const base = Math.min(dpr, 1.5)
    if (manual != null) return base * manual
    // Each level must draw fewer points than the last (Pace.sizes_fall). Never divide the size by something with a limit of 1.
    const pixels = width * height, scale = this.scale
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
      const lite = Math.min(dpr, 1.1, Math.sqrt(480000 / pixels))
      ratio = this.forced ? lite * (full ? 1 : scale) : Math.min(base * scale, (lite * scale) / SIZES[LITE])
    }
    if (software)
      ratio = Math.min(ratio, Math.sqrt((full ? 480000 : character ? 92000 : 175000) / pixels))
    return ratio
  }
}
