// Task 'bin': Ana reaches into a bin, finds an apple core and lifts it out. Physics, senses and controller are rummage/src/d3 as WebAssembly
// (rummage/ana-bin). Layout of its state: docs/studies/rummage/ana.js. Record: docs/people-body/rummage-ana.md
import { networks, solvers } from './files.js'
const NB = 17, NM = 62, LINKS = 24, ACT = 228, OBJ = 290, SEEN = 338, HITS = 840, SIZE = 1040
const SENSES = ['All senses', 'Eyes closed', 'Lights dim', 'No touch', 'No sense of trunk tilt', 'No foot pressure', 'No muscle length', 'No colour', 'No field beyond 25 degrees', 'No detail at the centre']
const WALL = [0.0497, 0.2747, 0.2384, 0.55], EDGE = [0.0284, 0.159, 0.1384, 0.7], FLESH = [0.8796, 0.7682, 0.434, 0.7], SKIN = [0.5271, 0.0296, 0.0232, 0.45]
const linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)

export async function bin(who, { anatomical = false } = {}) {
  const paths = anatomical ? await import('./skill-paths.js') : null
  const solver = paths ? new URL('../../../docs/studies/rummage/ana-paths.wasm', import.meta.url).href : solvers.bin
  const get = async (u) => { const r = await fetch(u); if (!r.ok) throw Error('The bin did not load.'); return r.arrayBuffer() }
  const [code, net] = await Promise.all([get(solver), get(paths?.policies.bin ?? networks.bin)])
  const w = (await WebAssembly.instantiate(code, {})).instance.exports
  const room = w.bin_room(net.byteLength); new Uint8Array(w.memory.buffer, room, net.byteLength).set(new Uint8Array(net)); w.bin_learned(); w.bin_who(0)
  const read = () => { const from = w.bin_state(); return paths ? paths.sample(w, from, SIZE) : new Float32Array(w.memory.buffer, from, SIZE).slice() } // the call can move the memory
  let mode = 0, seed = 1, rim = 0.67, strength = 1, junk = 1, sense = 0, owed = 0, was, now, state, walls
  // The bin as boxes: place and size in the units of the body. Its walls let the light through, so that the hand stays in sight.
  function build() {
    const u = 1 / who.len, [near, side, wide, span, depth, top] = state.slice(8, 14), t = 0.012 * u, lo = top - depth, H = depth + t, ends = [near - t / 2, near + wide + t / 2], sides = [side - span / 2 - t / 2, side + span / 2 + t / 2]
    const box = (dims, [x, y, z], colour, alpha = 1) => ({ kind: 'box', dims, at: [x, y, z, 1, 0, 0, 0, 1, 0, 0, 0, 1], colour, alpha })
    walls = [box([wide, 0.012, span], [near + wide / 2, lo - 0.006, side], EDGE)]
    for (const x of ends) walls.push(box([t, H, span + 2 * t], [x, lo + H / 2 - t, side], WALL, 0.34), box([t + 0.004, 0.012, span + 2 * t + 0.004], [x, top, side], EDGE))
    for (const z of sides) walls.push(box([wide, H, t], [near + wide / 2, lo + H / 2 - t, z], WALL, 0.34), box([wide, 0.012, t + 0.004], [near + wide / 2, top, z], EDGE))
    for (const x of [near + 0.03, near + wide - 0.03]) for (const z of [side - span / 2 + 0.03, side + span / 2 - 0.03]) walls.push(box([0.02, lo - 0.012, 0.02], [x, (lo - 0.012) / 2, z], EDGE)) // legs: picture only
  }
  const fresh = () => { w.bin_inner?.(0, -1, 0); w.bin_new(mode, seed, rim, strength, junk, sense); w.bin_place(-2); paths?.tune(w, 'bin'); was = now = state = read(); owed = 0; build() }
  fresh()
  const set = (f) => (v) => { f(v); fresh() }
  return {
    name: 'bin',
    rest: Array.from({ length: NB }, (_, b) => [0, 1, 2].map((k) => w.bin_rest(b, k))),
    get network() { return paths?.network(state, SIZE) },
    get links() { return state.subarray(LINKS, ACT) },
    get muscles() { return state.subarray(ACT, ACT + NM) },
    /** Load of each muscle as a share of its strongest force. In this solver's list of feelings: 31 joints x 2, then for each muscle length, load, capacity. */
    get loads() { const from = w.bin_felt(), all = new Float32Array(w.memory.buffer, from, 62 + 3 * NM); return Float32Array.from({ length: NM }, (_, m) => all[63 + 3 * m]) },
    get contacts() { return Array.from({ length: now[6] }, (_, i) => Array.from(now.subarray(HITS + 4 * i, HITS + 4 * i + 4))) },
    /** Her right hand works from the start of the reach until she falls: then it rests as the left one (person.js). */
    get use() { const t = Math.min(1, Math.max(0, (state[0] - 0.2) / 0.6)); return t * t * (3 - 2 * t) },
    get fallen() { return now[2] > 0 },
    get signals() { const g = new Float32Array(w.memory.buffer, w.bin_sight(), 8); return { act: this.muscles, look: g[0] > 0 ? [g[1], g[2]] : null, pop: g[3], down: this.fallen } },
    /** The bin, the core (two red ends on a stalk) and balls of paper. */
    get things() {
      const list = [...walls], u = 1 / who.len
      for (let i = 0; i < state[5]; i++) {
        const o = OBJ + 16 * i, at = Array.from(state.subarray(o, o + 12))
        if (i) { list.push({ kind: 'paper', dims: [state[o + 12]], at, colour: [...Array.from(state.subarray(o + 13, o + 16), linear), 0.95] }); continue }
        list.push({ kind: 'stalk', dims: [0.009 * u, 0.02 * u], at, colour: FLESH })
        for (const x of [-0.02 * u, 0.02 * u]) list.push({ kind: 'ball', dims: [0.016 * u], at: at.map((v, k) => (k < 3 ? v + at[3 + 3 * k] * x : v)), colour: SKIN })
      }
      return list
    },
    /** The view stands between her and the bin, m. */
    beside: [0.22, 0, 0.05],
    get says() { return this.status + (paths ? ' · 84 paths · WASM' : '') },
    get status() {
      const s = now
      if (!s[7]) return 'The calculation failed'
      if (s[2]) return 'She fell'
      if (s[1]) return s[OBJ + 1] > s[13] ? 'She has it' : 'Lifted, then dropped'
      return s[3] ? 'Holds the core' : s[0] >= 11.9 * Math.sqrt(who.len) ? 'Time is up' : s[0] < 0.4 ? 'Standing' : 'Reaching'
    },
    get lifted() { return now[1] > 0 },
    advance(dt) {
      owed += (dt * 30) / Math.sqrt(who.len)
      let n = Math.min(3, Math.floor(owed)); owed -= Math.floor(owed)
      while (n-- > 0) { was = now; w.bin_step(); now = read() }
      state = now.slice(); for (let i = LINKS; i < SEEN; i++) state[i] = was[i] + (now[i] - was[i]) * owed
    },
    push(size, [x, z]) { const l = Math.hypot(x, z) || 1; w.bin_push((x / l) * size, (z / l) * size) },
    actions: [
      { id: 'next', label: () => 'New bin', run: () => { seed++; fresh() } },
      { id: 'again', label: () => 'Again', run: fresh },
      { id: 'push', label: () => 'Push', run: (ana) => ana.shove?.(6) },
    ],
    settings: [
      { id: 'mode', label: 'Controller', choices: [['0', 'Practised'], ['1', 'Script'], ['2', 'Reflex only']], get: () => String(mode), set: set((v) => { mode = +v }) },
      { id: 'rim', label: 'Bin height, m', range: [0.55, 0.8, 0.01], get: () => rim, set: set((v) => { rim = v }) },
      { id: 'junk', label: 'Balls of paper', range: [0, 2, 1], get: () => junk, set: set((v) => { junk = v }) },
      { id: 'strength', label: 'Muscle strength', range: [0.5, 1.5, 0.05], get: () => strength, set: (v) => { strength = v; w.bin_strength(v) } },
      { id: 'sense', label: 'Senses', choices: SENSES.map((s, i) => [String(i), s]), get: () => String(sense), set: (v) => { sense = +v; w.bin_sense(sense) } },
    ],
  }
}
