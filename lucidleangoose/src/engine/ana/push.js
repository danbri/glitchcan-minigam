import { controller } from './controller.js'
// The first 17 links remain in the controller input. The skin uses all 49.
import { grasp } from './grasp.js'
const stretches = [['star', 'Star stretch'], ['reach', 'Forward reach'], ['chair', 'Chair squat'], ['flow', 'Stretch flow'], ['paced', 'Paced flow'], ['circuit', 'Mixed practice']]
const lessonNames = [...stretches.slice(0, 3).map(([, title]) => title),
  'Right weight shift', 'Left weight shift', 'Dance', 'Shadowbox', 'Walk']
const coached = kind => kind === 'paced' || kind === 'circuit'
const NB = 17, NM = 62, RATE = 240

/** rummage/src/d3 as WebAssembly. Layout of its state: figure 'ana_tick'. */
async function wasm(walk, runtime) {
  const rise = (await import('./rise.json', { with: { type: 'json' } })).default
  if (rise.length !== 45 || !rise.every(Number.isFinite)) throw Error('Invalid recovery policy')
  const policy = walk && (await import('./walk.json', { with: { type: 'json' } })).default
  const trail = walk && (await import('./trail.json', { with: { type: 'json' } })).default
  const sprint = walk && (await import('./sprint.json', { with: { type: 'json' } })).default
  if (walk && [trail, sprint].some(p => p.length !== 14 || !p.every(Number.isFinite))) throw Error('Invalid trail gains')
  const sports = walk && (await import('./sports.json', { with: { type: 'json' } })).default
  const stretch = walk && (await import('./stretch.json', { with: { type: 'json' } })).default
  const feedback = walk && (await import('./paced.json', { with: { type: 'json' } })).default
  const flow = walk && (await import('./flow.json', { with: { type: 'json' } })).default
  if (walk && (flow.length !== 19 || !flow.every(Number.isFinite))) throw Error('Invalid exercise policy')
  const circuit = walk && (await import('./circuit.json', { with: { type: 'json' } })).default
  if (walk && (circuit.length !== 27 || !circuit.every(Number.isFinite))) throw Error('Invalid mixed practice policy')
  const w = runtime ?? await controller()
  let state
  w.ana_who(0); w.ana_body(2); w.ana_stand(1) // body version 2: her feet do not creep, and the standing foot spins less when she catches herself (docs/people-body/fall-well.md)
  const hand = grasp(w, 512, w.ana_rest)
  const read = p => { state = hand.read(p) }
  return {
    rest: hand.rest, note: '', runtime: w,
    recover(enabled) {
      const ptr = w.rise_policy(+enabled)
      if (enabled) new Float64Array(w.memory.buffer, ptr, rise.length).set(rise)
    },
    get recovery() { return w.rise_status() },
    get handSample() { return hand.sampleHands(state) },
    get fingers() { return hand.fingers(state) },
    handAnatomy: point => hand.inspect(state, point),
    walk(on) {
      if (on) {
        const ptr = w.walk_policy()
        new Float64Array(w.memory.buffer, ptr, 17).set(policy)
      }
      w.ana_walk(+on)
    },
    drill(kind, brace, level, sensed, seed, cut, quick) {
      const ptr = w.drill_policy(), b = w.brace_policy()
      if (kind === 'run' || kind === 'box') new Float64Array(w.memory.buffer, ptr, 24).set(sports[kind])
      if (brace) new Float64Array(w.memory.buffer, b, 8).set(sports.fall)
      else new Float64Array(w.memory.buffer, b, 8).fill(0)
      if (kind === 'trail' || kind === 'sprint') {
        const at = w.walk_policy()
        new Float64Array(w.memory.buffer, at, policy.length).set(policy)
        const gains = w.trail_start(seed)
        new Float64Array(w.memory.buffer, gains, trail.length).set(kind === 'sprint' ? sprint : trail)
        if (kind === 'sprint') {
          for (const [i, p] of [sports.run, sports.brake].entries()) {
            const ptr = w.sprint_policy(i)
            if (!ptr || p.length !== 24 || !p.every(Number.isFinite)) throw Error('Invalid running gains')
            new Float64Array(w.memory.buffer, ptr, 24).set(p)
          }
        }
        return
      }
      const id = stretches.findIndex(([v]) => v === kind)
      if (id >= 0) {
        const gains = kind === 'circuit' ? circuit : kind === 'paced' && quick ? flow : null
        const address = w.stretch_start(coached(kind) ? 3 : id, level, seed, +sensed)
        new Float64Array(w.memory.buffer, address, 13).set(gains ? gains.slice(0, 13) : stretch)
        if (coached(kind)) {
          const at = w.paced_start(seed, cut)
          new Float64Array(w.memory.buffer, at, 5).set(gains ? gains.slice(13, 18) : feedback)
          if (gains) w.paced_response(gains[18])
          if (kind === 'circuit') {
            const walkAt = w.walk_policy()
            new Float64Array(w.memory.buffer, walkAt, 17).set(policy)
            const extra = w.circuit_start()
            new Float64Array(w.memory.buffer, extra, 8).set(gains.slice(19))
          }
        }
        return
      }
      w.drill_mode(kind === 'run' ? 1 : kind === 'box' ? 2 : 0)
    },
    profile(scale) {
      const dx = w.trail_read(1) * scale
      return Array.from({ length: w.trail_read(0) }, (_, i) => [i * dx, scale * w.trail_read(9 + i)])
    },
    trail(scale) {
      const read = w.trail_read
      return { speed: read(2) * Math.sqrt(scale), flights: read(3), walkSteps: read(4), fasterSteps: read(5),
        phase: read(6), tilt: read(7), distance: read(8) * scale }
    },
    queue: next => w.circuit_queue(next),
    queued: () => w.stretch_status(17),
    lesson() {
      const [id, phase, passed, reps, level] = [0, 1, 2, 3, 4].map(i => w.stretch_status(i))
      return { id, name: lessonNames[id], phase: ['Lift', 'Hold', 'Return', 'Settle', 'Sense pace'][phase], passed, reps, level,
        cue: ['No cue', 'Light', 'Tap', 'Light + tap'][w.stretch_status(5)], rise: w.stretch_status(6) / RATE,
        lastTimingError: w.stretch_status(7) / RATE,
        lastRecovery: w.stretch_status(10) / RATE || null,
        lastSupport: [11, 12].map(field => w.stretch_status(field) / 1000),
        lastCycles: [13, 14].map(field => w.stretch_status(field)),
        lastDistance: w.stretch_status(15) / 1000, lastPassed: !!w.stretch_status(16),
        lastResponse: w.stretch_status(8) / RATE || null, lastReach: w.stretch_status(9) / RATE || null }
    },
    brake() {
      const ptr = w.drill_policy()
      new Float64Array(w.memory.buffer, ptr, 24).set(sports.brake)
    },
    brakeTick: walk && Math.round(sports.at * RATE),
    stopTick: walk && Math.round(sports.stop * RATE),
    impact() {
      const ptr = w.impact()
      return new Float64Array(w.memory.buffer, ptr, 4)
    },
    get links() { return hand.links(state) }, get muscles() { return state.subarray(4 + 12 * NB, 4 + 12 * NB + NM) },
    get loads() { const from = w.ana_sense(); return new Float32Array(w.memory.buffer, from + 4 * (24 + 2 * NM), NM).slice() }, // its list of senses: feet 8, touch 11, tilt 2, turning 3, then length and speed
    get contacts() { const o = 4 + 12 * NB + NM; return Array.from({ length: state[2] }, (_, i) => Array.from(state.subarray(o + 4 * i, o + 4 * i + 4))) },
    get down() { return state[1] > 0 }, get right() { return !!state[3] }, get phase() { return w.ana_phase() },
    stand(strength, steps, load) {
      if (load) w.paced_stand(strength, load)
      else w.ana_stand(strength)
      w.ana_steps(+steps)
      read(w.ana_tick(0))
    }, step(n, steps) { w.ana_steps(+steps); read(w.ana_tick(n)) },
    push: (x, z) => w.ana_push(x, z), strength: (v) => w.ana_strength(v), limp: () => w.ana_limp(1), close() {},
  }
}
export async function push(who, { strength = 1, steps = true, walk = false, drill = null, quick = false, level = 0, sensed = true, seed = 38, course = seed, rollingGround = true, motorDevice, runtime } = {}) {
  const s = await wasm(walk, runtime); let owed = 0, catching = 0, off = false, size = walk ? 8 : 30
  const choices = [['walk', 'Walk'], ['run', 'Run trial'], ['box', 'Shadowbox'], ['fall', 'Breakfall'], ['rise', 'Get up'], ...stretches]
  if (rollingGround) choices.splice(1, 0, ['trail', 'Hill walk'], ['sprint', 'Walk to run'])
  let terrain
  let kind = walk && choices.some(([v]) => drill === v) ? drill : 'walk'
  const stretching = () => active && stretches.some(([v]) => v === kind)
  let load = 0.35, cut = 0
  if (coached(drill) && level === 0) level = 3
  const gpu = motorDevice && (await import('./motor-gpu.js')).motorBatch
  const batch = gpu ? await gpu(motorDevice, 1) : null
  let useGPU = false, inFlight = false, revision = 0, closed = false, gpuFault = false
  let recovery = true
  let bracing = true, direction = 'Front', active = false
  const directions = { Front: [45, 0], Back: [-45, 0], Right: [0, 45], Left: [0, -45] }
  let walking = false, elapsed = 0, continuous = false
  const move = on => {
    walking = on
    elapsed = 0
    if (on) steps = true
    s.walk(on)
  }
  const stand = () => {
    revision++
    gpuFault = false
    useGPU = !!batch && ['trail', 'sprint', 'rise', 'walk'].includes(kind)
    off = false
    elapsed = owed = catching = 0
    walking = false
    active = kind !== 'walk'
    s.stand(strength, steps, coached(kind) ? load : 0)
    s.recover(recovery && kind !== 'fall')
    if (walk) {
      if (active) s.drill(kind, bracing, level, sensed, kind === 'sprint' || kind === 'trail' ? course : seed, cut, quick)
      else move(steps)
      terrain = kind === 'trail' || kind === 'sprint' ? s.profile(who.len) : null
    }
  }
  const stop = () => {
    active = false
    s.drill('idle', false)
    s.recover(false)
  }
  // One in-flight compute submission per actor. Never advance the CPU
  // clock ahead of GPU feedback. When the adapter is slow, simulation lags.
  const pump = async () => {
    if (inFlight || closed || gpuFault) return
    const start = revision, w = s.runtime
    inFlight = true
    try {
      while (start === revision && !closed && owed >= 1) {
        w.ana_steps(+steps)
        if (!w.gpu_supported()) { useGPU = false; break }
        if (active && kind === 'rise' && elapsed === 144) s.push(-100, 0)
        await batch.step([w])
        if (start !== revision || closed) break
        s.step(0, steps)
        elapsed++; owed--; catching -= 1 / RATE
        if (walking && !continuous && elapsed >= 30 * RATE) move(false)
      }
    } catch (e) {
      if (start === revision && !closed) { gpuFault = true; console.error(e) }
    } finally {
      inFlight = false
      if (closed) batch.close()
    }
  }
  stand()
  return {
    name: 'push', rest: s.rest, close() {
      closed = true
      if (!inFlight) batch?.close()
      s.close()
    }, ownHead: walk, real: true,
    get handSample() { return s.handSample },
    get fingers() { return s.fingers }, handAnatomy: s.handAnatomy,
    get links() { return s.links },
    get muscles() { return s.muscles },
    /** Load of each muscle as a share of its strongest force. */
    get loads() { return s.loads },
    get contacts() { return s.contacts },
    get fallen() { return s.down },
    get recovery() { return s.recovery },
    get gpu() { return useGPU && !gpuFault },
    /** What the face needs to know (docs/studies/faces/body.js). */
    get signals() { return { act: this.muscles, look: null, pop: 0, down: this.fallen } },
    get terrain() { return terrain },
    get trail() { return active && terrain ? s.trail(who.len) : null },
    get from() { return terrain ? { whole: [-1.21, 0.16], feet: [-1.4, 0.28] } : undefined },
    get lesson() { return stretching() && !s.down ? s.lesson() : null },
    get says() {
      if (gpuFault) return 'GPU stopped · Restart'
      if (!s.right) return 'The calculation failed'
      if (off) return 'Muscles off'
      const backend = useGPU ? 'GPU · ' : ''
      if (s.recovery && kind !== 'fall') return backend + ['', 'Protecting the landing', 'Trying to stand', 'Finding balance',
        'Sitting · feet loaded', 'Back on her feet', 'Still down'][s.recovery]
      if (kind === 'rise' && active) return backend + (elapsed < 144 ? 'Preparing for a shove' : 'Catching the fall')
      if (kind === 'fall' && elapsed >= 144) {
        const [head, , body] = s.impact()
        return body ? 'Peak ground force · head ' + Math.round(head) + ' N · body excluding feet ' + Math.round(body) + ' N' : 'Catching the fall'
      }
      if (kind === 'run' && active && !s.down && elapsed >= s.brakeTick) return 'Braking' + s.note
      if (terrain && active && !s.down) {
        const { speed, phase, flights, tilt, distance } = this.trail
        const label = ['Walk', 'Accelerate', kind === 'trail' ? 'Fast walk' : flights >= 3 ? 'Flight detected' : 'Run attempt', 'Slow down', 'Recover'][phase]
        if (phase === 4 && kind === 'sprint') return backend + 'Recovery · ' + speed.toFixed(2) + ' m/s · ' + flights + (flights === 1 ? ' flight' : ' flights')
        return backend + label + ' · ' + speed.toFixed(2) + ' m/s · ' + (phase === 4 ? distance.toFixed(2) + ' m' : Math.round(tilt) + '° tilt')
      }
      const lesson = this.lesson
      if (lesson) {
        const { name, phase, passed, reps, level } = lesson
        if (kind === 'circuit') {
          const move = lesson.id >= 5 && phase !== 'Sense pace' && phase !== 'Settle'
          const state = phase === 'Sense pace' ? 'Listening' : move ? 'Moving' : phase
          return name + ' · ' + state + (reps ? ' · ' + passed + '/' + reps : '')
        }
        if (kind === 'paced') {
          const previous = lesson.lastResponse && !(cut & 3)
            ? 'Previous lift · 5 cm in ' + Math.round(1000 * lesson.lastResponse) + ' ms' : 'Sense pace'
          const pace = phase === 'Sense pace' ? previous : lesson.cue + ' · ' + lesson.rise.toFixed(2) + ' s'
          return name + ' · ' + phase.replace('Sense pace', 'Wait') + ' · ' + pace + (reps ? ' · ' + passed + '/' + reps : '')
        }
        return name + ' · ' + phase + (reps ? ' · ' + passed + '/' + reps + ' passed' : '') + (level ? ' · Gust ' + level : '')
      }
      if (active && !s.down) return (kind === 'run' ? 'Run trial' : kind === 'box' ? 'Shadowboxing' : 'Preparing to fall') + s.note
      const p = s.phase
      return (s.down ? 'She fell' : p === 1 ? 'Stepping' : walk && walking && steps ? 'Walking' : p > 1 ? 'Feet together' : catching > 0 ? 'Catching the balance' : 'Standing') + s.note
    },
    advance(dt) {
      owed += (dt * RATE) / Math.sqrt(who.len)
      if (useGPU || inFlight) {
        owed = Math.min(owed, RATE / 4)
        if (useGPU && owed >= 1) void pump()
        return
      }
      const n = Math.floor(owed); owed -= n; catching -= n / RATE
      if (active) {
        if (kind === 'run') {
          // Split display frames on solver ticks. Only the policy changes at these boundaries.
          const end = elapsed + n
          for (const tick of [s.brakeTick, s.stopTick]) {
            if (elapsed < tick && end >= tick) {
              s.step(tick - elapsed, steps)
              elapsed = tick
              if (tick === s.brakeTick) s.brake()
              else stop()
            }
          }
          if (end > elapsed) s.step(end - elapsed, steps)
          elapsed = end
          return
        }
        // Deliver the external test impulse at exactly 0.6 s, independent of display rate.
        const trigger = 144
        if ((kind === 'fall' || kind === 'rise') && elapsed < trigger && elapsed + n >= trigger) {
          s.step(trigger - elapsed, steps)
          s.push(...(kind === 'rise' ? [-100, 0] : directions[direction]))
          if (elapsed + n > trigger) s.step(elapsed + n - trigger, steps)
        } else s.step(n, steps)
        elapsed += n
        return
      }
      // End the request at the same solver tick at any display rate.
      // The balance reflex still has to brake and finish the current step.
      if (walking && !continuous && elapsed + n >= 30 * RATE) {
        const left = Math.max(0, 30 * RATE - elapsed)
        if (left) s.step(left, steps)
        move(false)
        if (n > left) s.step(n - left, steps)
      } else {
        if (walking) elapsed += n
        s.step(n, steps)
      }
    },
    /** A push of so many N·s along [x, z] on the floor. */
    push(size, [x, z]) { const l = Math.hypot(x, z) || 1; s.push((x / l) * size, (z / l) * size); catching = 1.6 },
    again: stand,
    actions: [
      ...(walk ? [{ id: 'walk', label: () => kind === 'walk' ? (walking ? 'Stop walking' : 'Walk') : active ? 'Stop drill' : 'Retry', run: () => {
        if (kind === 'walk') move(!walking)
        else if (active) stop()
        else stand()
      } }] : []),
      { id: 'push', label: () => 'Push', run: (ana) => ana.shove?.(size) },
      { id: 'again', label: () => 'Restart', run: stand },
    ],
    settings: [
      ...(walk ? [
        { id: 'drill', label: 'Drill', main: true, choices, get: () => kind, set: v => { kind = v; steps = true; stand() } },
        ...(rollingGround ? [{ id: 'course', label: 'New terrain', run: () => {
          course = Math.floor(Math.random() * 0x100000000)
          if (kind !== 'sprint') kind = 'trail'
          steps = true; stand()
        } }] : []),
        { id: 'nextMove', label: 'Mixed practice · next movement',
          choices: [['0', 'Follow sequence'], ...lessonNames.map((name, i) => [String(i + 1), name])],
          get: () => String(s.queued()), set: v => {
            if (kind !== 'circuit' || !active) { kind = 'circuit'; steps = true; stand() }
            s.queue(Number(v))
          } },
        { id: 'gust', label: 'Stretch gusts and shoves',
          choices: [['0', 'Calm'], ['5', 'Build up gradually'], ...[1, 2, 3, 4].map(n => [String(n), 'Up to ' + n * 3 + ' N·s'])],
          get: () => String(level), set: v => { level = Number(v); if (stretching()) stand() } },
        { id: 'sensed', label: 'Wait for a steady stretch', get: () => sensed, set: v => { sensed = v; if (stretching()) stand() } },
        { id: 'shuffle', label: 'New stretch cues and gusts', run: () => {
          seed = Math.floor(Math.random() * 0x100000000)
          if (stretching()) stand()
        } },
        { id: 'quick', label: 'Paced flow · faster response trial', get: () => quick,
          set: v => { quick = v; if (kind === 'paced') stand() } },
        { id: 'sleeves', label: 'Forearm load · kg per side', range: [0, 1, 0.05],
          get: () => load, set: v => { load = Number(v); if (coached(kind)) stand() } },
        { id: 'cue', label: 'Pace cues and senses',
          choices: [['0', 'All senses'], ['1', 'Block light'], ['2', 'Block taps'], ['3', 'Block both pace cues'],
            ['4', 'Block facial airflow'], ['8', 'Block command memory'], ['16', 'Block effort sense']],
          get: () => String(cut), set: v => { cut = Number(v); if (coached(kind)) stand() } },
        { id: 'brace', label: 'Early bracing in sports drills', get: () => bracing, set: v => { bracing = v; if (kind !== 'walk') stand() } },
        { id: 'direction', label: 'Fall direction', choices: Object.keys(directions).map(v => [v, v]), get: () => direction, set: v => { direction = v; if (kind === 'fall') stand() } },
        { id: 'continuous', label: 'Walk beyond 30 seconds', get: () => continuous, set: v => { continuous = v } }] : []),
      { id: 'size', label: 'Push, N·s', range: [4, 70, 1], get: () => size, set: (v) => { size = v } },
      { id: 'recovery', label: 'Try to get up after falling', get: () => recovery,
        set: v => { recovery = v; s.recover(v && !off && kind !== 'fall') } },
      { id: 'strength', label: 'Muscle strength', range: [0.3, 1.3, 0.05], get: () => strength, set: (v) => { strength = v; s.strength(v) } },
      { id: 'steps', label: 'Can step', get: () => steps, set: (v) => { steps = v; if (walk && !steps && kind === 'walk') move(false); if (!steps && terrain && active) stop() } },
      { id: 'limp', label: 'Muscles off', run: () => { off = true; if (active) stop(); if (walk) move(false); s.recover(false); s.limp() } },
    ],
  }
}
