// Task 'pick': Ana looks for an apple on a bough, takes it with her right hand, turns it off its stalk and holds it. Physics, senses and the learned network are
// rummage/src/d3/orchard.rs as WebAssembly (rummage/ana-bin). No force moves an apple to the hand: the stalk breaks by her pull and turn, and friction holds the apple.
// She has not learned to put an apple into a basket: after a while her arm rests, the hand opens and the apple falls. Record: docs/people-body/orchard-pick.md
// The apples and their boughs belong to the tree of the place (worlds/orchard-trees.js); crop.js says which cases of the solver hang there.
import { CROP } from './crop.js'
import { networks, solvers } from './files.js'
import { pickingFace } from './pick-face.js'
import { RESTING } from '../../../docs/studies/faces/expressions.js'
const NB = 17, NM = 62, LINKS = 24, ACT = 228, OBJ = 290, SEEN = 338, HITS = 840, SIZE = 1040, RATE = 30, LIMIT = 11.9
const SENSES = ['All senses', 'Eyes closed', 'Lights dim', 'No touch', 'No sense of trunk tilt', 'No foot pressure', 'No muscle length', 'No colour', 'No field beyond 25 degrees', 'No detail at the centre']
const WHERE = [['any', 'Anywhere'], ['0', 'Usual height'], ['1', 'High'], ['2', 'Low'], ['3', 'Far'], ['4', 'Strong stalk']]
const RED = [0.46, 0.028, 0.020, 0.26], ROUND = 0.036
const HOLD = 3.4, REST = 2.6, RIPE = 1.4 // s after a win, for the arm to come down, and for an apple to come back on its bough
/** Turn (x, y, z, w) from the nine numbers of a rotation, rows, at 3 to 11 of an apple. */
export function turn(s) {
  const m = (i, j) => s[3 + 3 * i + j], w = Math.sqrt(Math.max(0, 1 + m(0, 0) + m(1, 1) + m(2, 2))) / 2
  const [x, y, z] = [[2, 1], [0, 2], [1, 0]].map(([i, j], k) => { const q = Math.sqrt(Math.max(0, 1 + 2 * m(k, k) - m(0, 0) - m(1, 1) - m(2, 2))) / 2; return m(i, j) < m(j, i) ? -q : q })
  return [x, y, z, w]
}
export async function pick(who, { anatomical = false } = {}) {
  const paths = anatomical ? await import('./skill-paths.js') : null
  const solver = paths ? new URL('../../../docs/studies/rummage/ana-paths.wasm', import.meta.url).href : solvers.pick
  const get = async (u) => { const r = await fetch(u); if (!r.ok) throw Error('The apples did not load.'); return r.arrayBuffer() }
  const [code, net] = await Promise.all([get(solver), get(paths?.policies.pick ?? networks.pick)]), size = who.len
  const w = (await WebAssembly.instantiate(code, {})).instance.exports
  const room = w.bin_room(net.byteLength); new Uint8Array(w.memory.buffer, room, net.byteLength).set(new Uint8Array(net)); w.bin_learned(); w.bin_who(0)
  const read = () => { const from = w.bin_state(); return paths ? paths.sample(w, from, SIZE) : new Float32Array(w.memory.buffer, from, SIZE).slice() }, tree = () => { const from = w.bin_tree_state(); return new Float32Array(w.memory.buffer, from, 52).slice() }
  let mode = 0, at = 0, to = 0, where = 'any', strength = 1, sense = 0, owed = 0, was, now, state, wood, before, phase = 'try', since = 0, picked = 0, tried = 0
  // For each apple of the crop: how much of it is there (0 picked, 1 ripe), and how far its bough rests from the wind (1: the solver has it).
  const ripe = CROP.map(() => 1), calm = CROP.map(() => 0), back = CROP.map(() => false)
  let letGo = false
  // New noise in her senses for each trial, or she would do the same thing at the same apple for ever.
  let noise = Math.floor(Math.random() * 1e6)
  const lying = [], face = pickingFace(RESTING[who.name]) // apples that she let fall; her face
  /** The next apple: the next one in the crop that still hangs and fits the setting. Without one, that apple comes back; when none is left, all do. */
  const choose = () => {
    const fits = CROP.map((_, i) => (at + 1 + i) % CROP.length).filter((k) => where === 'any' || CROP[k].set === +where)
    if (CROP.every((_, k) => (k === at ? !wood[1] : ripe[k] === 0))) back.fill(true)
    const k = fits.find((k) => k !== at && (ripe[k] > 0 || back[k])) ?? fits[0]; back[k] ||= ripe[k] < 1; return k
  }
  const apple = (s) => ({ kind: 'apple', dims: [ROUND], at: Array.from(s.subarray(0, 12), (v, i) => (i < 3 ? v : (v * s[12]) / ROUND)), colour: RED })
  const look = () => { state = now.slice(); for (let i = LINKS; i < SEEN; i++) state[i] = was[i] + (now[i] - was[i]) * owed }
  const begin = () => { was = now = read(); wood = before = tree(); owed = 0; phase = 'try'; since = 0; tried++; state = now; at = to; ripe[at] = 1; back[at] = false; calm[at] = 1 }
  const fresh = () => { lying.length = 0; w.bin_inner(1, 0, 0); w.bin_noise(++noise); w.bin_tree(mode, CROP[to].seed, CROP[to].set, strength, sense); paths?.tune(w, 'pick'); begin() }
  /** Her arm rests, and her eyes go to the place of the next apple. */
  const rest = () => {
    if (phase === 'rest') return
    to = choose(); if (now[2] > 0) { ripe.fill(1); return fresh() }
    phase = 'rest'; since = 0; w.bin_mode(3); w.bin_tree_coming(CROP[to].seed, CROP[to].set)
  }
  /** The next apple for the same body. An apple that is off the tree stays where it fell. */
  const next = () => { if (!wood[1]) { lying.push(now.slice(OBJ, OBJ + 13)); if (lying.length > 8) lying.shift(); ripe[at] = 0 } w.bin_noise(++noise); w.bin_tree_next(mode, CROP[to].seed, CROP[to].set); begin() }
  fresh()
  return {
    name: 'pick',
    note: 'She learned this by practice. She always picks from the same six places. Nothing pulls the apple to her hand: she turns it off its stalk and holds it. Here she misses about one apple in seven, most often the last two of the six, and each try is a little different; with apples in new places she misses about one in nine. Between two apples her eyes are given the place of the next one; in the reach she has only her own senses. She has not learned to put an apple in the basket yet, so after a while she lets it go. The skill has passed its final test, on apples that she had not met before.',
    rest: Array.from({ length: NB }, (_, b) => [0, 1, 2].map((k) => w.bin_rest(b, k))),
    get network() { return paths?.network(state, SIZE) },
    get links() { return state.subarray(LINKS, ACT) },
    get muscles() { return state.subarray(ACT, ACT + NM) },
    /** Load of each muscle as a share of its strongest force (layout: bin.js). */
    get loads() { const from = w.bin_felt(), all = new Float32Array(w.memory.buffer, from, 62 + 3 * NM); return Float32Array.from({ length: NM }, (_, m) => all[63 + 3 * m]) },
    get contacts() { return Array.from({ length: now[6] }, (_, i) => Array.from(now.subarray(HITS + 4 * i, HITS + 4 * i + 4))) },
    get fallen() { return now[2] > 0 },
    get resting() { return face.resting },
    get signals() { const g = new Float32Array(w.memory.buffer, w.bin_sight(), 8); return { act: this.muscles, look: g[0] > 0 ? [g[1], g[2]] : null, pop: g[3], down: this.fallen } },
    /** The apples on the ground. The apple that she picks is one of the tree: hang(). */
    get things() { return lying.map((s) => apple(s)) },
    /** The crop on the boughs of the tree. values, fruit: nearValues and fruit of worlds/orchard-trees.js, in the order of CROP, m. The end of the bough goes where the solver has it. */
    hang(values, fruit) {
      const mix = (k) => before[k] + (wood[k] - before[k]) * owed, s = state.subarray(OBJ, OBJ + 13), whole = wood[1] > 0
      fruit.forEach((f, k) => {
        const sway = values.sway(k), still = sway.map((v, i) => calm[k] * ((k === at ? mix(8 + i) * size - f.at[i] : 0) - v))
        f.r = CROP[k].r * ripe[k]
        if (!ripe[k]) { values.hide(k); values.data.set(still, 4 + 16 * k) }
        else if (k === at) values.place(k, Array.from(s.subarray(0, 3), (v) => v * size), turn(s), whole ? [0, 1, 2].map((i) => mix(8 + i) * size) : null, still)
        else values.hang(k, still)
      })
    },
    /** For the view of the whole body: half of the height that must be seen, and its middle over the pivot, m. A high apple hangs at 1.95 m. */
    tall: [1.12, 0.30],
    /** From her right side: no bough hides her hands or her body. Turn and height of the camera, rad. */
    from: { whole: [-1.25, 0.05] },
    /** The view stands between her and the branch, m. */
    beside: [0.2, 0.06, 0.05],
    get focus() { const h = state.subarray(LINKS + 48, LINKS + 51); return [h[0], h[1] - 0.24 / size, h[2]] },
    get says() { return this.status + (paths ? ' · 84 paths · WASM' : '') },
    get status() {
      const s = now
      if (!s[7]) return 'The calculation failed'
      if (s[2]) return 'She fell'
      if (phase === 'rest') return since > 1.3 ? 'Looking at the next one' : letGo ? 'She lets it go' : 'Her arm rests'
      if (phase === 'won') return s[3] ? 'She has an apple' : 'She had it, and it fell'
      if (phase === 'lost') return 'This one got away'
      return !wood[1] && s[3] ? 'It is off the tree' : s[3] ? 'She turns it off its stalk' : s[0] < 0.4 ? 'Looking for an apple' : 'Reaching'
    },
    advance(dt) {
      owed += (dt * RATE) / Math.sqrt(size)
      let n = Math.min(3, Math.floor(owed)); owed -= Math.floor(owed)
      while (n-- > 0) {
        was = now; before = wood; w.bin_step(); now = read(); wood = tree(); since += Math.sqrt(size) / RATE
        if (now[2] > 0) continue
        if (phase === 'try' && now[1] > 0) { phase = 'won'; since = 0; picked++ }
        else if (phase === 'try' && (now[0] >= LIMIT * Math.sqrt(size) || (!wood[1] && now[OBJ + 1] < 0.25 / size))) { phase = 'lost'; since = 0 }
        else if ((phase === 'won' && since > HOLD) || (phase === 'lost' && since > 0.7)) { letGo = phase === 'won' && now[3] > 0; rest() }
        else if (phase === 'rest' && since > REST) next()
      }
      const step = Math.min(dt, 0.1); face.step(step, { has: phase === 'won' && now[3] > 0, away: phase === 'lost' || (phase === 'won' && !now[3]) })
      CROP.forEach((_, k) => { if (back[k] && k !== at) { ripe[k] = Math.min(1, ripe[k] + step / RIPE); if (ripe[k] === 1) back[k] = false } calm[k] = Math.max(0, Math.min(1, calm[k] + (k === (phase === 'rest' ? to : at) ? step : -step))) })
      look()
    },
    push(size, [x, z]) { const l = Math.hypot(x, z) || 1; w.bin_push((x / l) * size, (z / l) * size) },
    actions: [
      { id: 'next', label: () => (now[2] > 0 ? 'Stand up' : 'Next apple'), run: rest },
      { id: 'push', label: () => 'Push', run: (ana) => ana.shove?.(6) },
    ],
    settings: [
      { id: 'where', label: 'The apple hangs', choices: WHERE, get: () => where, set: (v) => { where = v; phase === 'rest' || rest() } },
      { id: 'mode', label: 'Controller', choices: [['0', 'Practised'], ['1', 'Script'], ['2', 'Reflex only']], get: () => String(mode), set: (v) => { mode = +v; phase === 'rest' || rest() } },
      { id: 'strength', label: 'Muscle strength', range: [0.5, 1.5, 0.05], get: () => strength, set: (v) => { strength = v; w.bin_strength(v) } },
      { id: 'sense', label: 'Senses', choices: SENSES.map((s, i) => [String(i), s]), get: () => String(sense), set: (v) => { sense = +v; w.bin_sense(sense) } },
    ],
    /** For checks: what is on, and the numbers of the tree. */
    get trial() { return { phase, at, ...CROP[at], picked, tried, ripe, tree: wood, state: now } },
    /** For checks: this apple of the crop from quiet standing, always with the same noise. */
    start(k) { noise = k; to = k; ripe.fill(1); fresh(); look() },
  }
}
