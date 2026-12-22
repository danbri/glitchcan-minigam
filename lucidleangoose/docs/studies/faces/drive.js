// From the state of the body to the drive of the face muscles. Every rule in this file is a designed reflex, written by hand from the sources in
// docs/people-body/faces.md. Nothing here is learned. A learned controller can write `extra` instead, or can set the drives of the face itself.
//
// Input: one plain object. Each value can be left out. Other parts of the body write it at any rate.
//   arousal 0..1    how awake and excited the body is (0.3: quiet)
//   danger  0..1    0 home and safe, 1 danger and fight
//   effort  0..1    load of the muscles of the body as a share of their strength
//   tired   0..1    how much of the capacity is used up
//   breath  -1..1   air flow: -1 fast out, +1 fast in. vent 0..1: how much air the body needs in each minute
//   gaze    [x, y, z] in metres in the rest frame of the head, or null; busy 0..1: how strongly something holds the attention (a red pop: 1)
//   free    true: the gaze has no goal, so the eyes may look to the side now and then
//   dry     0..1    dryness of mouth and air at the eye
//   cold    0..1    cold air: nose and ears become red, cheeks pale
//   mouth   { jaw: rad or null, shut: 0..1, open: 0..1, round: 0..1 }: from the tongue gym, see tongue.js
//   face.reflex.push(size 0..1): a sudden push or a loud sound (an event, not a level)
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), over = (v, a) => clamp((v - a) / (1 - a))
export const REST = { arousal: .3, danger: 0, effort: 0, tired: 0, breath: 0, vent: .1, gaze: null, busy: 0, dry: .15, cold: 0, mouth: null }

export class Reflexes {
  constructor(face, seed = 1) { this.face = face; this.signal = { ...REST }; this.extra = {}; this.resting = {}; this.film = .2; this.mean = 0; this.blinks = []; this.shock = null; this.shut = 0; this.long = .09; this.t = 0; this.seed = seed * 7919 % 2147483647 || 1; this.low = { effort: 0, arousal: .3, danger: 0, tired: 0 }; this.drives = {}; this.last = [0, 0]; this.pupil = .15; this.next = .8; this.heat = 0; this.sweat = 0; this.red = 0 }
  random() { return (this.seed = this.seed * 16807 % 2147483647) / 2147483647 }
  /** A sudden push. The size grows with danger (a startle is larger in fear). */
  push(size) { this.shock = { t: 0, size: clamp(size * (.7 + .5 * this.low.danger)) } }
  blink(long) { if (this.shut <= -.1) { this.shut = this.long = long ?? .09; this.blinks.push(this.t); if (this.blinks.length > 60) this.blinks.shift() } }
  /** Blinks in each minute, from the last minute. */
  get rate() { const a = this.blinks.filter(t => t > this.t - 60).length; return Math.round(a * 60 / Math.min(60, Math.max(10, this.t))) }
  step(dt) {
    const s = this.signal, f = this.face, L = this.low, d = {}; this.t += dt; for (const k in L) L[k] += (s[k] - L[k]) * (1 - Math.exp(-dt / (k === 'tired' ? 1 : .25)))
    const add = (id, v) => { d[id] = (d[id] ?? 0) + v }, { effort: E, arousal: A, danger: D } = L, W = f.openLook ? L.tired * L.tired : L.tired // a person with the open look stays awake until the tiredness is large
    // Eyelids: the levator holds the lid up while awake; the tired lid hangs, and the brow muscle helps to lift it.
    add('levatorPalpebrae', clamp(.5 + .16 * (A - .3) + .32 * D - .27 * W * (1 - .7 * D), .08, 1))
    // Effort: frown first, then narrow eyes, then the mouth corners go out and the teeth press together.
    add('corrugator', .75 * E ** 1.3); add('procerus', .3 * E * E); add('oculiOrbital', .6 * over(E, .25)); add('risorius', .55 * over(E, .5)); add('platysma', .5 * over(E, .6)); add('levatorLabii', .35 * over(E, .55)); const press = over(E, .3) * (1 - over(s.vent, .5)); add('masseter', .22 * press); add('temporalis', .22 * press)
    // Tired: brow up a little, mouth corners and jaw sink.
    add('frontalisInner', .22 * W); add('depressorAnguli', .16 * W); add('openers', .05 * over(W, .4))
    // Danger: brows up and together, lids up, corners back. Safe and quiet: almost no tone; a little warmth in cheek and eye (a choice).
    add('frontalisInner', .55 * D); add('frontalisOuter', .3 * D); add('corrugator', .35 * D); add('risorius', .3 * D); add('platysma', .22 * D); const home = (1 - over(D, .05)) * (1 - E) * (1 - .7 * W); add('zygomaticusMajor', .10 * home); add('oculiOrbital', .03 * home)
    // Attention: the brow comes down a little, the blink waits.
    add('corrugator', .10 * s.busy)
    // Breath: the nostrils open before air goes in; with a large need the mouth opens.
    const pant = over(s.vent, .35), inn = clamp(s.breath), out = clamp(-s.breath); add('levatorAlaeque', (.10 + .25 * s.vent) * inn); add('openers', pant * (.30 + .10 * inn)); add('orisOuter', .22 * pant * out); add('platysma', .15 * pant * inn)
    // Tear film: it dries while the eye is open; at the limit the eye shuts. The mean time follows the sources: about 17 blinks in a minute at rest, fewer with attention.
    const talk = s.mouth ? 1 : 0, per = 17 * (1 + .55 * talk) * (1 - .72 * s.busy * (1 - .5 * W)) * (1 + 1.1 * s.dry) * (1 + .5 * W) * (1 + .3 * (A - .3)) / 1.165; this.film -= dt * per / 60 / (this.mean ||= .35 + 1.3 * this.random()); if (this.film <= 0) { this.blink(.085 + .13 * W * W + .03 * this.random()); this.film = 1; this.mean = 0 }
    const e = f.eyes[0], g = f.wanted?.(0) ?? [e.yaw, e.pitch], jump = Math.hypot(g[0] - e.yaw, g[1] - e.pitch); if (jump > .5 && this.random() < dt * 9) this.blink() // large turns of the eyes come with a blink
    // The eyes never stand still: small jumps of 0.3 to 1.5 degrees, two in three seconds, and at rest a look to the side now and then (sizes and times are choices).
    if (!f.openLook && (this.next -= dt) <= 0) { const calm = 1 - s.busy, big = !s.busy && (!s.gaze || s.free) && this.random() < .16 * (1 - D), r = big ? .06 + .13 * this.random() : (.005 + .021 * this.random()) * (.4 + .6 * calm), t = this.random() * 6.283; f.wander = [r * Math.cos(t), r * Math.sin(t) * (big ? .4 : .8)]; this.next = (big ? .5 : .5) + 1.9 * this.random() }
    this.shut -= dt; if (this.shut > 0) { add('oculiLid', 1); d.levatorPalpebrae = 0 }
    // Startle: eye blink after 40 ms, then neck, mouth and brow for a short time; after a quarter of a second the surprise: brows and lids up, jaw drops.
    if (this.shock) { const k = this.shock, t = k.t += dt, z = k.size, win = (a, b, c) => clamp((t - a) / .02) * (1 - clamp((t - b) / c)); if (win(.04, .12, .05) > .1) { add('oculiLid', z * 1.4); add('oculiOrbital', .8 * z) } const q = win(.06, .16, .12); add('platysma', .8 * z * q); add('risorius', .6 * z * q); add('corrugator', .5 * z * q); add('masseter', .15 * z * q)
      const r = win(.25, .7 + .5 * z, .7); add('frontalisInner', .8 * z * r); add('frontalisOuter', .75 * z * r); if (this.shut <= 0) add('levatorPalpebrae', .3 * z * r); add('openers', .20 * z * r); if (t > 2.6) this.shock = null }
    // Speech: the lips take the activation of the tongue gym; the jaw is one bone, so the face takes its angle from there.
    const m = s.mouth; f.jaw.held = m?.jaw ?? null; if (m) { const shut = m.shut ?? 0, open = m.open ?? 0, round = m.round ?? 0; add('orisInner', shut); add('orisOuter', round); add('mentalis', .55 * shut); add('depressorLabii', open); add('levatorLabii', .55 * open) }
    // Blood and sweat are slow. Heat collects with effort; the skin becomes red after some seconds and stays red after the effort; sweat comes later (times are choices).
    const H = clamp(.75 * E + .45 * over(s.vent, .2)); this.heat += (H - this.heat) * (1 - Math.exp(-dt / (H > this.heat ? 14 : 45))); this.red += (clamp(.35 * E + .75 * this.heat) - this.red) * (1 - Math.exp(-dt / 3)); this.sweat += (clamp(1.5 * (this.heat - .3)) - this.sweat) * (1 - Math.exp(-dt / (this.heat > .3 ? 16 : 60)))
    const own = Object.keys(this.extra).length ? this.extra : this.resting, calm = own === this.extra ? 1 : (1 - .8 * D) * (1 - .6 * E) // an expression that is asked for replaces the resting face; danger and effort cover it
    for (const k in own) { const v = Array.isArray(own[k]) ? own[k].map(x => x * calm) : own[k] * calm; d[k] = Array.isArray(v) ? [(d[k] ?? 0) + v[0], (d[k] ?? 0) + v[1]] : (d[k] ?? 0) + v }
    f.drive.fill(0); for (const k in d) Array.isArray(d[k]) ? (f.set(k, d[k][0], 0), f.set(k, d[k][1], 1)) : f.set(k, d[k]); this.drives = d; f.gaze = s.gaze
    this.pupil += ((this.face.openLook ? .175 : .115) + .075 * A + .04 * D - .02 * W - this.pupil) * (1 - Math.exp(-dt / .4))
  }
  /** Jump to the state after minutes, for a slider or a still picture. */
  settle() { const s = this.signal; for (const k in this.low) this.low[k] = s[k]; this.heat = clamp(.75 * s.effort + .45 * over(s.vent, .2)); this.red = clamp(.35 * s.effort + .75 * this.heat); this.sweat = clamp(1.5 * (this.heat - .3)) }
  /** Values for the skin and the eyes in head.js. */
  look(u) { const L = this.low, s = this.signal; u.pupil.value = this.pupil; u.flush.value = this.red; if (u.sweat) { u.sweat.value = this.sweat; u.cold.value = s.cold ?? 0; u.dry.value = clamp(s.dry - .1) } u.pale.value = clamp(L.danger - .3 * L.effort); u.tired.value = L.tired; u.sore.value = clamp(.55 * L.tired + .5 * (s.dry - .3)); u.wet.value = clamp(1 - s.dry * 1.1) }
}
