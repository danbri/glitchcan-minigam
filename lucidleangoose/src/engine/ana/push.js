// Task 'push': Ana stands on her own muscles and catches her balance. Two solvers: WebAssembly (rummage/src/d3), and compute shaders with solver=gpu in the address until their speed on phones is known.
import { solvers } from './files.js'
const NB = 17, NM = 62, RATE = 240

/** rummage/src/d3 as WebAssembly. Layout of its state: figure 'ana_tick'. */
async function wasm(walk) {
  const paths = walk && await import('./skill-paths.js')
  const policy = walk && (await import('./walk.json')).default
  const sports = walk && (await import('./sports.json')).default
  const url = walk ? new URL('../../../docs/studies/ana-push/walk-paths.wasm', import.meta.url) : solvers.push
  const r = await fetch(url)
  if (!r.ok) throw Error('The body of Ana did not load.')
  const w = (await WebAssembly.instantiate(await r.arrayBuffer(), {})).instance.exports; let state
  const read = (p) => { state = paths ? paths.sample(w, p, 512) : new Float32Array(w.memory.buffer, p, 512) }
  w.ana_who(0); w.ana_body(2); w.ana_stand(1) // body version 2: her feet do not creep, and the standing foot spins less when she catches herself (docs/people-body/fall-well.md)
  return {
    rest: Array.from({ length: NB }, (_, b) => [0, 1, 2].map((k) => w.ana_rest(b, k))), note: walk ? ' · 84 paths · WASM' : '',
    get network() { return walk ? paths.network(state, 512) : null },
    walk(on) {
      if (on) {
        const ptr = w.walk_policy()
        new Float64Array(w.memory.buffer, ptr, 17).set(policy)
      }
      w.ana_walk(+on)
    },
    drill(kind, brace) {
      const ptr = w.drill_policy(), b = w.brace_policy()
      if (kind === 'run' || kind === 'box') new Float64Array(w.memory.buffer, ptr, 24).set(sports[kind])
      if (brace) new Float64Array(w.memory.buffer, b, 8).set(sports.fall)
      w.drill_mode(kind === 'run' ? 1 : kind === 'box' ? 2 : 0)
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
    get links() { return state.subarray(4, 4 + 12 * NB) }, get muscles() { return state.subarray(4 + 12 * NB, 4 + 12 * NB + NM) },
    get loads() { const from = w.ana_sense(); return new Float32Array(w.memory.buffer, from + 4 * (24 + 2 * NM), NM).slice() }, // its list of senses: feet 8, touch 11, tilt 2, turning 3, then length and speed
    get contacts() { const o = 4 + 12 * NB + NM; return Array.from({ length: state[2] }, (_, i) => Array.from(state.subarray(o + 4 * i, o + 4 * i + 4))) },
    get down() { return state[1] > 0 }, get right() { return !!state[3] }, get phase() { return w.ana_phase() },
    stand(strength, steps) {
      w.ana_stand(strength)
      w.ana_steps(+steps)
      read(w.ana_tick(0))
    }, step(n, steps) { w.ana_steps(+steps); read(w.ana_tick(n)) },
    push: (x, z) => w.ana_push(x, z), strength: (v) => w.ana_strength(v), limp: () => w.ana_limp(1), close() {},
  }
}
// The work audit reads every axis of every step. Keep this reference mode
// explicit. Never substitute another solver if an anatomical run fails.
async function audited() {
  const [{ createPerson, createRoom }, { person }] = await Promise.all([
    import('../characters/muscle-body/solve.js'), import('../characters/muscle-body/model.js'),
  ])
  const model = person()
  let s, room, links, impulse, remaining
  const update = () => {
    links = Float32Array.from(s.kin.p.flatMap((p, b) => [...p, ...s.kin.r[b].flat()]))
  }
  return {
    rest: model.links.map(l => l.rest), note: ' · 84 paths · JS audit',
    get links() { return links }, get muscles() { return s.network.display }, get loads() { return s.force },
    get network() { return s.network }, get work() { return s.audit.step },
    get contacts() { return [] }, get down() { return !!s.tumble },
    get right() { return Number.isFinite(s.x[1]) }, get phase() { return s.stepper?.phase ?? 0 },
    stand(strength, steps) {
      s = createPerson(model, { strength, step: steps, anatomical: true, audit: true })
      room = createRoom({ people: [s] })
      remaining = 0
      update()
    },
    step(n) {
      for (let i = 0; i < Math.min(12, n); i++) {
        if (remaining) { s.ext = impulse; remaining-- }
        room.step()
      }
      if (n) update()
    },
    push(x, z) { impulse = [x/24, 0, z/24]; remaining = 24 },
    strength(v) { s.strength = v }, limp() { s.strength = s.know = 0 }, close() {},
  }
}

/** Compute shaders (characters/muscle-body/solve-gpu.js). The state is one or two pictures late. */
async function onGpu(device, anatomical) {
  const [{ createRoomsGpu }, { createPerson }, { person }] = await Promise.all([import('../characters/muscle-body/solve-gpu.js'), import('../characters/muscle-body/solve.js'), import('../characters/muscle-body/model.js')])
  const model = person(), fresh = (strength = 1, step = true) => createPerson(model, { strength, step, anatomical })
  const seed = fresh(), g = await createRoomsGpu(device, { people: [seed] })
  const go = (n) => { const cmd = device.createCommandEncoder(); g.encode(cmd, n); device.queue.submit([cmd.finish()]) }
  let state = await g.read(), busy = false, turn = 0, owed = 0, closed = false
  await device.queue.onSubmittedWorkDone(); const t = performance.now(); go(24); await device.queue.onSubmittedWorkDone(); const ms = (performance.now() - t) / 24
  const look = async () => { const mine = turn; busy = true; try { const next = await g.read(); if (mine === turn) state = next } catch (e) { if (!closed) throw e } finally { busy = false } }
  return {
    rest: model.links.map((l) => l.rest), note: ` · GPU${anatomical ? ' · 84 paths' : ''} ${ms.toFixed(2)} ms (limit 4.2)`, contacts: [],
    get network() { return anatomical ? { ...state.network, paths: seed.network.paths } : null },
    get links() { return state.links }, get muscles() { return state.network?.display ?? state.act }, get loads() { return state.force },
    get down() { return state.down > 0 }, get right() { return Number.isFinite(state.x[1]) }, get phase() { return state.phase },
    stand(strength, steps) { turn++; owed = 0; const s = fresh(strength, steps); g.set(0, s); state = { ...state, network: s.network, down: 0, phase: 0, x: s.x, act: Float32Array.from(s.act), force: Float32Array.from(s.force), links: Float32Array.from(s.kin.p.flatMap((p, b) => [...p, ...s.kin.r[b].flat()])) } },
    // One order at a time: a slow GPU shows her slowly and does not fall behind.
    step(n) { owed = Math.min(owed + n, 12); if (busy || !owed) return; go(owed); owed = 0; look() },
    push: (x, z) => g.push(0, [x, 0, z]), strength: (v) => g.write(0, 'strength', [v]), limp() { g.write(0, 'strength', [0]); g.write(0, 'know', [0]) }, close() { closed = true; g.destroy() },
  }
}

export async function push(who, { strength = 1, steps = true, device = null, gpu = false, anatomical = false, walk = false, drill = null } = {}) {
  if (anatomical && gpu && !device) throw Error('The anatomical GPU model needs WebGPU')
  const s = walk ? await wasm(true) : gpu && device ? await onGpu(device, anatomical) : anatomical ? await audited() : await wasm(false); let owed = 0, catching = 0, off = false, size = walk ? 8 : 30
  const choices = [['walk', 'Walk'], ['run', 'Run trial'], ['box', 'Shadowbox'], ['fall', 'Breakfall']]
  let kind = walk && choices.some(([v]) => drill === v) ? drill : 'walk'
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
    off = false
    elapsed = owed = catching = 0
    walking = false
    active = kind !== 'walk'
    s.stand(strength, steps)
    if (walk) {
      if (active) s.drill(kind, bracing)
      else move(steps)
    }
  }
  const stop = () => {
    active = false
    s.drill('idle', false)
  }
  stand()
  return {
    name: 'push', rest: s.rest, close: s.close, ownHead: anatomical || walk,
    get network() { return s.network }, get work() { return s.work },
    get links() { return s.links },
    get muscles() { return s.muscles },
    /** Load of each muscle as a share of its strongest force. */
    get loads() { return s.loads },
    get contacts() { return s.contacts },
    get fallen() { return s.down },
    /** What the face needs to know (docs/studies/faces/body.js). */
    get signals() { return { act: this.muscles, look: null, pop: 0, down: this.fallen } },
    get says() {
      if (!s.right) return 'The calculation failed'
      if (off) return 'Muscles off'
      if (kind === 'fall' && elapsed >= 144) {
        const [head, , body] = s.impact()
        return body ? 'Peak ground force · head ' + Math.round(head) + ' N · body excluding feet ' + Math.round(body) + ' N' : 'Catching the fall'
      }
      if (kind === 'run' && active && !s.down && elapsed >= s.brakeTick) return 'Braking' + s.note
      if (active && !s.down) return (kind === 'run' ? 'Run trial' : kind === 'box' ? 'Shadowboxing' : 'Preparing to fall') + s.note
      const p = s.phase
      return (s.down ? 'She fell' : p === 1 ? 'Stepping' : walk && walking && steps ? 'Walking' : p > 1 ? 'Feet together' : catching > 0 ? 'Catching the balance' : 'Standing') + s.note
    },
    advance(dt) {
      owed += (dt * RATE) / Math.sqrt(who.len)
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
        if (kind === 'fall' && elapsed < trigger && elapsed + n >= trigger) {
          s.step(trigger - elapsed, steps)
          s.push(...directions[direction])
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
      { id: 'again', label: () => kind === 'walk' ? 'Stand up' : 'Restart', run: stand },
    ],
    settings: [
      ...(walk ? [
        { id: 'drill', label: 'Drill', main: true, choices, get: () => kind, set: v => { kind = v; steps = true; stand() } },
        { id: 'brace', label: 'Early bracing in sports drills', get: () => bracing, set: v => { bracing = v; if (kind !== 'walk') stand() } },
        { id: 'direction', label: 'Fall direction', choices: Object.keys(directions).map(v => [v, v]), get: () => direction, set: v => { direction = v; if (kind === 'fall') stand() } },
        { id: 'continuous', label: 'Walk beyond 30 seconds', get: () => continuous, set: v => { continuous = v } }] : []),
      { id: 'size', label: 'Push, N·s', range: [4, 70, 1], get: () => size, set: (v) => { size = v } },
      { id: 'strength', label: 'Muscle strength', range: [0.3, 1.3, 0.05], get: () => strength, set: (v) => { strength = v; s.strength(v) } },
      { id: 'steps', label: 'Can step', get: () => steps, set: (v) => { steps = v; if (walk && !steps && kind === 'walk') move(false) } },
      { id: 'limp', label: 'Muscles off', run: () => { off = true; if (active) stop(); if (walk) move(false); s.limp() } },
    ],
  }
}
