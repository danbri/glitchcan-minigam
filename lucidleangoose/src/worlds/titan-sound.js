// Drift City's sound in #titancity: the city round the ear (wind, the pad through the day, suit-radio voices, the
// tubes overhead, radios, markets, bells, the Hive, the spaceport, liquid shores) and the four rooms' live music,
// crowd and applause. The synthesis is Drift's own code (src/worlds/drift-sound/audio.js, venue.js), served as one module by
// scripts/drift-sound.mjs and loaded when the person turns the sound on. This file is what Drift's main.js gave it:
// the places round the ear (driftAudioWorld, a port of main.js audioWorld from Drift's cells, titan-gen.js), the
// listener, the room you are in, the clock. docs/titan-world-20261214.md section 11.11.4.

const TOD = ['day', 'dusk', 'night', 'snow']
const clampv = (v, a, b) => Math.max(a, Math.min(b, v))

/**
 * Drift's audioWorld (main.js) from the generator: the sounding places round an ear at Drift's local (x, z) and
 * height y, alt metres over the ground. look: Drift's time of day; snow 0..1. props: a Drift story's props
 * (titan-props.js records); flocks: the fliers (titan-fliers.js createFlocks). Drift's rush hour is not ported.
 */
export function driftAudioWorld(gen, { x, y, z, alt }, look = 'day', snow = 0, { props = [], flocks = null } = {}) {
  const C = gen.C
  const P = { sidewalks: [], busy: [], persons: [], tubeLines: [], flocks: [], lamps: [], radios: [] }
  const W = { mode: 'surface', speed: 0, alt, people: 0, tubes: 0, flierDist: 1e9, story: 0, tod: Math.max(0, TOD.indexOf(look)), snow, places: P }
  let city = 0,
    busy = 0
  const cx0 = Math.floor(x / C),
    cz0 = Math.floor(z / C)
  const nearest = (key, pos) => {
    const d = Math.hypot(pos[0] - x, pos[2] - z)
    if (!P[key] || d < P[key + 'D']) {
      P[key] = pos
      P[key + 'D'] = d
    }
  }
  if (alt < 600) {
    for (let j = -8; j <= 8; j++)
      for (let i = -8; i <= 8; i++) {
        const cx = cx0 + i,
          cz = cz0 + j,
          o = gen.cellAt(cx, cz)
        if (o.wild) continue
        const mx = (cx + 0.5) * C,
          mz = (cz + 0.5) * C
        const near = Math.abs(i) <= 2 && Math.abs(j) <= 2
        if (o.typ <= 3 || (o.typ >= 8 && o.typ <= 11) || o.typ === 13) {
          if (near) {
            city++
            const side = gen.hsh(cx, cz, 951) < 0.5 ? -1 : 1,
              sp = [mx + side * 10.3, 0.8, mz + (gen.hsh(cx, cz, 952) - 0.5) * 18]
            P.sidewalks.push(sp)
            if (o.fl & 1024) {
              busy++
              P.busy.push([sp[0], 1.6, sp[2]])
            }
            if (gen.hsh(cx, cz, 950) < 0.1 && P.radios.length < 2) P.radios.push([mx, 5 + gen.hsh(cx, cz, 953) * 12, mz])
            // the skaters' cables: the nearest point on each ring
            for (let ln = 0; ln < 2; ln++)
              if (gen.hsh(cx * 11 + ln, cz * 5, 183) < 0.22) {
                const R = ln ? 10.45 : 9.95,
                  lx = x - mx,
                  lz = z - mz
                const q = Math.abs(lx) >= Math.abs(lz) ? [Math.sign(lx) * R, clampv(lz, -R, R)] : [clampv(lx, -R, R), Math.sign(lz) * R]
                nearest('cable', [mx + q[0], 4.4, mz + q[1]])
              }
          }
          if (o.zone === 6 && o.typ === 1) nearest('dorm', [mx, 14, mz])
          if (o.fl & 8) nearest('wheel', [mx, 30, mz])
          if (o.fl & 16) nearest('market', [mx, 3, mz])
          if (o.typ === 11 && (o.fl & 3) === 1) nearest('pagoda', [mx, 16, mz])
        }
        if (o.typ === 9) nearest('industry', [mx, 8, mz])
        if (o.typ === 10) nearest('spaceport', [mx, 5, mz])
      }
    // the Hive's walls (620 x 420 m, 240 m high) and the pod fab's receiver
    const H = gen.HIVE_C
    if (H) {
      const hx = clampv(x, H[0] - 310, H[0] + 310),
        hz = clampv(z, H[1] - 210, H[1] + 210)
      if (Math.hypot(hx - x, hz - z) < 900) P.hive = [hx, clampv(y, 5, 230), hz]
    }
    const F = gen.FAB_C
    if (F && Math.hypot(F[0] - x, F[1] - z) < 800) P.fab = [F[0], 104, F[1]]
    if (city > 3) {
      const kx = Math.round(x / C),
        kz = Math.round(z / C)
      P.tubeLines.push([kx * C, 11, z, 0, 1], [x, 11, kz * C, 1, 0])
    }
    // the nearest liquid: a methane shore, or a river running above the datum
    outer: for (const r of [12, 35, 80, 160])
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2,
          px = x + Math.cos(a) * r,
          pz = z + Math.sin(a) * r,
          t = gen.terrainAt(px, pz)
        if (t[1] > t[0] + 0.3) {
          if (t[1] > 0.5) P.river = [px, t[1], pz]
          else P.water = [px, t[1], pz]
          break outer
        }
      }
    if (gen.cellAt(cx0, cz0).wild && W.tod >= 2) P.cold = [x + 70, y - 5, z]
  }
  W.people = Math.min(1, (city / 25) * 0.5 + (busy / 25) * 0.9)
  W.tubes = Math.min(1, city / 18)
  // the fliers (titan-fliers.js): the flocks' centres, nearest first, and the nearest flier (Drift's flierDist)
  if (flocks) {
    P.flocks = flocks.centres().sort((a, b) => Math.hypot(a[0] - x, a[1] - y, a[2] - z) - Math.hypot(b[0] - x, b[1] - y, b[2] - z))
    W.flierDist = flocks.nearest({ x, y, z })
  }
  // the story's scene (Drift's audioWorld): people talking, lit lamps, and the radios on the stall, in the pagoda and on
  // the ferry; props in a room are heard there by its own sound, not here
  let n = 0
  for (const p of props) {
    if (!p || p.room) continue
    if (p.kind === 0 && Math.hypot(p.x - x, p.z - z) < 30) {
      n++
      P.persons.push([p.x, p.y + 1.55, p.z])
    }
    if (p.kind === 4 && p.param > 0.5) P.lamps.push([p.x, p.y + 3.6, p.z])
    if (p.kind === 1) {
      P.lamps.push([p.x, p.y + 1.3, p.z])
      P.radios.unshift([p.x, p.y + 1.2, p.z, 0])
    }
    if (p.kind === 3) P.radios.unshift([p.x, p.y + 1.2, p.z, 2])
    if (p.kind === 5) P.radios.unshift([p.x, p.y + 2, p.z, 3])
  }
  W.story = Math.min(1, n * 0.35)
  return W
}

/**
 * The sound of one #titancity world. gen: Drift's generator; ear(): { x, y, z, alt, f, up } (Drift's local frame:
 * x east, y up, z south; f and up unit vectors in it), or null; room(): Drift's room kind the ear is in (1 to 4) or
 * 0; look(): the time of day; paused(): the page is paused; voice: the guide's Audio element (muted with the rest).
 * on(true) loads the synthesis and starts it (call it from a gesture: a browser starts audio only on one).
 */
/**
 * Drift's footfalls (main.js audioFeet): each walker near the ear sounds a step when its gait passes one (two a
 * cycle; a cape glider one in two cycles), at most four a frame, by Drift's walker kind (0 exo: a clank, 1 android:
 * a servo, 2 loper: boots, 3 glider: the cape). walkers: [{ id, x, z, phase, kind }] in Drift's local metres (DRIFT_WALKER
 * maps outfits.js kinds to Drift's). last: Map id -> step.
 * Returns the steps to sound: [{ kind, at, gain }].
 */
/** outfits.js kinds as Drift's walker kinds (main.js walkers: 0 exoskeleton, 1 android, 2 suited walker, 3 cape glider). */
export const DRIFT_WALKER = Object.freeze({ exo: 0, android: 1, loper: 2, glider: 3, coat: 2, casual: 2 })
export function footfalls(walkers, last, hash = (a, b) => ((Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1 + 1) % 1) {
  const out = [],
    seen = new Map()
  for (const w of walkers) {
    const step = w.kind === 3 ? Math.floor(w.phase / 2) : Math.floor(w.phase * 2)
    const prev = last.get(w.id)
    seen.set(w.id, step)
    if (prev === undefined || step === prev || out.length >= 4) continue
    const id = typeof w.id === 'number' ? w.id : [...String(w.id)].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 100003
    out.push({ kind: w.kind, at: [w.x, w.kind === 1 ? 0.6 : w.kind === 3 ? 1.2 : 0.05, w.z], gain: 0.35 + 0.25 * hash(id, step) })
  }
  last.clear()
  for (const [k, v] of seen) last.set(k, v)
  return out
}

/**
 * Drift's rush (main.js directorStep, kind "rush"): at street level in the city (below 300 m), one director event
 * every 20 to 75 s, and the rush is one of ten kinds by Drift's weights (1.6 of 16.7 by day, of 19.2 at night, when the
 * blackout and the lanterns weigh more). A rush lasts 20 s: four vendors call ahead of you (audioRush) and the crowd's
 * murmur rises by half and falls back over the 20 s (Drift's AUW.people += DIR.rush * 0.5). Drift's rush is a sound:
 * its crowd and its tube traffic keep the same density at every hour (scene.wgsl pedDensity, laneQ).
 * state: { next, rush }; returns true when a rush starts now.
 */
export function rushStep(state, dt, { city, night, random = Math.random }) {
  state.rush = Math.max(0, state.rush - dt / 20)
  if (!city) return false
  state.next -= dt
  if (state.next > 0) return false
  state.next = 20 + random() * 55
  const total = 3 + 2 + 1.6 + 2 + 1.1 + (night ? 2.2 : 0.3) + 2 + (night ? 1.6 : 0.4) + 1.2 + 1.5
  if (random() * total >= 1.6) return false
  state.rush = 1
  return true
}

export function createTitanSound({ gen, ear, room, look, paused = () => false, voice = () => null, walkers = () => [], flocks = null, props = () => [], morse = null }) {
  const director = { next: 18, rush: 0 }
  let drift = null,
    loading = null,
    enabled = false,
    acc = 0,
    w = null,
    clock = 0,
    level = 1,
    feetT = 0
  const feetLast = new Map()
  const timers = []
  const listeners = []
  const env = {
    // the shell's master volume (foafos onAudio; Drift's hostGain)
    hostGain: () => level,
    hostPaused: paused,
    TALE: { on: false, props: [] },
    get GUIDE() {
      return { audio: voice() }
    },
    FEET: { list: [] },
    // the city's Morse (engine/morse.js state: key, text): the radio layer's faint tone keys it with the masts
    MORSE: morse ?? { key: 0 },
    // Drift's roomNow: the room place you have arrived at ({ room: kind }), or null
    roomNow: () => {
      const k = room()
      return k ? { room: k } : null
    },
    // Drift starts its sound on any tap while it is on; here only the sound switch starts it
    addEventListener() {},
    setInterval: (fn, ms) => timers.push(setInterval(fn, ms)),
  }
  async function load() {
    const { createDriftSound } = await import('virtual:drift-sound')
    drift = createDriftSound(env)
    return drift
  }
  return {
    get on() {
      return enabled
    },
    /** Turn the sound on or off (from a gesture). Resolves when it has started or stopped. */
    async set(want) {
      enabled = !!want
      if (enabled && !drift) await (loading ??= load())
      if (!drift) return enabled
      drift.audioSetOn(enabled)
      if (enabled) drift.audioInit()
      return enabled
    },
    /** The master volume, 0 to 1 (Drift's hostSetLevel: the graph's master at half the level). */
    setLevel(v) {
      level = Math.max(0, Math.min(1, Number(v)))
      if (!(level >= 0)) level = 1
      const AU = drift?.AU
      if (AU?.ready && AU.on && AU.ctx) AU.master.gain.setTargetAtTime(0.5 * level, AU.ctx.currentTime, 0.1)
      return level
    },
    /** The shell's pause: hold the graph (Drift's hostPause suspends its context), and let it go again. */
    hold(on) {
      const ctx = drift?.AU?.ctx
      if (!ctx) return
      if (on && ctx.state === 'running') ctx.suspend()
      else if (!on && enabled) ctx.resume()
    },
    get level() {
      return level
    },
    /** Drift's chime on a found clue (audio.js audioChime); true if it sounded. */
    chime() {
      if (!drift || !enabled || !drift.AU?.ready) return false
      drift.audioChime()
      return true
    },
    /** Each frame: the listener, the city's sounds (twice a second), the room's music. */
    step(dt) {
      if (!drift || !enabled) return
      clock += dt
      drift.setClock(clock)
      const e = ear()
      if (!e) return
      drift.audioListener([e.x, e.y, e.z], e.f, e.up)
      // the walkers' feet (Drift's audioFeet: the list four times a second, the steps every frame); not in a room
      feetT -= dt
      if (feetT <= 0) {
        feetT = 0.25
        env.FEET.list = e.alt < 120 && !room() ? walkers(e.x, e.z, 30, 16) : []
      }
      for (const f of footfalls(env.FEET.list, feetLast)) {
        if (f.kind === 0) drift.auClank(f.at, f.gain)
        else if (f.kind === 1) drift.auServo(f.at, f.gain)
        else if (f.kind === 2) drift.auBoots(f.at, f.gain)
        else if (f.kind === 3) drift.auCape(f.at, f.gain)
        else drift.auClank(f.at, f.gain * 0.4)
      }
      acc -= dt
      const story = props()
      env.TALE.on = story.length > 0
      env.TALE.props = story
      if (!w || acc <= 0) {
        acc = 0.5
        w = driftAudioWorld(gen, e, look(), look() === 'snow' ? 1 : 0, { props: story, flocks })
      }
      // Drift's rush: vendors call ahead and the crowd's murmur rises for 20 s (rushStep)
      const city = w.people > 0 || w.tubes > 0
      if (rushStep(director, dt, { city: city && e.alt < 300 && !room(), night: look() !== 'day' })) {
        const fl = Math.hypot(e.f[0], e.f[2]) || 1,
          d = 15 + Math.random() * 25
        drift.audioRush([e.x + (e.f[0] / fl) * d, e.y, e.z + (e.f[2] / fl) * d])
      }
      const people = w.people
      if (city) w.people = Math.min(1, people + director.rush * 0.5)
      drift.audioStep(dt, w)
      w.people = people
      drift.venueStep()
    },
    dispose() {
      enabled = false
      for (const t of timers) clearInterval(t)
      if (drift?.AU.ctx) drift.AU.ctx.close().catch(() => {})
    },
  }
}
