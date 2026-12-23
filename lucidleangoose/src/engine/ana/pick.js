// Task 'pick': Ana looks for an apple on a branch, takes it with her right hand, turns it off its stalk and holds it. Physics, senses and the learned network are
// rummage/src/d3/orchard.rs as WebAssembly (rummage/ana-bin). No force moves an apple to the hand: the stalk breaks by her pull and turn, and friction holds the apple.
// She has not learned to put an apple into a basket: after a while her arm rests, the hand opens and the apple falls. Record: docs/people-body/orchard-pick.md
import { networks, solvers } from './files.js'
const NB = 17, NM = 62, LINKS = 24, ACT = 228, OBJ = 290, SEEN = 338, HITS = 840, SIZE = 1040, RATE = 30, LIMIT = 11.9
const SENSES = ['All senses', 'Eyes closed', 'Lights dim', 'No touch', 'No sense of trunk tilt', 'No foot pressure', 'No muscle length', 'No colour', 'No field beyond 25 degrees', 'No detail at the centre']
/** Which apple: number of the set in orchard.rs. The mixture is near that of her practice; an apple out of reach is not in it. */
const WHERE = [['any', 'Anywhere'], ['0', 'Usual height'], ['1', 'High'], ['2', 'Low'], ['3', 'Far'], ['4', 'Strong stalk']], MIX = [0, 1, 0, 2, 0, 3, 0, 2, 1, 0, 2, 0, 3]
const RED = [0.46, 0.028, 0.020, 0.26], BARK = [0.115, 0.074, 0.046, 0.85], TWIG = [0.16, 0.088, 0.042, 0.7], LEAF = [0.062, 0.135, 0.022, 0.45], LEAFY = 0.07, ROUND = 0.036
const HOLD = 3.4, REST = 2.6 // s after a win, and for the arm to come down
const sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l) }, cross = ([x, y, z], [i, j, k]) => [y * k - z * j, z * i - x * k, x * j - y * i]

/** limbs: thick branches of the place, [[x, y, z, radius], ...] in metres; the branch of the solver joins the nearest one that fits. */
export async function pick(who, { limbs = null } = {}) {
  const get = async (u) => { const r = await fetch(u); if (!r.ok) throw Error('The apples did not load.'); return r.arrayBuffer() }
  const [code, net] = await Promise.all([get(solvers.pick), get(networks.pick)]), size = who.len
  const w = (await WebAssembly.instantiate(code, {})).instance.exports
  const room = w.bin_room(net.byteLength); new Uint8Array(w.memory.buffer, room, net.byteLength).set(new Uint8Array(net)); w.bin_learned(); w.bin_who(0)
  const read = () => { const from = w.bin_state(); return new Float32Array(w.memory.buffer, from, SIZE).slice() }, tree = () => { const from = w.bin_tree_state(); return new Float32Array(w.memory.buffer, from, 52).slice() }
  let mode = 0, seed = 1, where = 'any', strength = 1, sense = 0, owed = 0, was, now, state, wood, before, branch = [], phase = 'try', since = 0, picked = 0, tried = 0, coming = null
  const lying = [] // apples that she let fall
  const tone = () => seed - (phase === 'rest')
  const set = () => (where === 'any' ? MIX[seed % MIX.length] : +where)
  /** A thing along the line from a to b, thick ra and rb: its x axis is the line. One mesh serves all lengths and sizes: the place carries them. */
  const along = (kind, a, b, ra, rb, colour) => { const d = sub(b, a), x = unit(d), y = unit(cross(Math.abs(x[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], x)), z = cross(x, y); return { kind, dims: [1, Math.round(10 * rb / ra) / 10], colour, at: [...a, ...[0, 1, 2].flatMap((k) => [d[k], y[k] * ra, z[k] * ra])] } }
  const leaf = (p, n, l, tone) => { const a = 2.4 * n + 0.7 * tone, e = -0.35 + 0.5 * Math.sin(5.1 * n + tone), x = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)], z = unit(cross(x, [0.3 * Math.sin(3 * n), 1, 0.3 * Math.cos(4 * n)])), y = cross(z, x), s = l / LEAFY; return { kind: 'leaf', dims: [LEAFY], colour: LEAF.map((v, k) => (k < 3 ? v * (0.8 + 0.5 * Math.abs(Math.sin(7.7 * n + tone))) : v)), at: [...p, ...[0, 1, 2].flatMap((k) => [x[k] * s, y[k] * s, z[k] * s])] } }
  const apple = (s, held = false, k = 1) => ({ kind: 'apple', dims: [ROUND], at: Array.from(s.subarray(0, 12), (v, i) => (i < 3 ? v : (v * k * s[12]) / ROUND)), colour: RED, held })
  /** The part of the branch that does not move: from the thick end of the solver's branch in a bow to a limb of the tree. far: 0 at that end, 1 at the limb. */
  function grow(wood, tone) {
    const u = 1 / size, end = [...wood.subarray(14, 17)], from = [...wood.subarray(11, 14)], away = unit(sub(end, from)), list = []
    const good = (limbs ?? []).map((l) => ({ p: l.slice(0, 3).map((v) => v * u), r: l[3] * u })).map((l) => { const d = sub(l.p, end), n = Math.hypot(...d); return { ...l, cost: n + 0.8 * Math.max(0, 0.5 - d.reduce((s, v, i) => s + v * away[i], 0) / (n || 1)) + 1.2 * Math.max(0, end[1] - l.p[1]) } }).sort((a, b) => a.cost - b.cost)[0]
    const to = good?.p ?? add(add(end, away, 0.5), [0, 0.25, 0]), thick = Math.min(good?.r ?? 0.016, 0.022), bend = 0.35 * Math.hypot(...sub(to, end)), c1 = add(end, away, bend), c2 = add(to, [0, 0.12, 0]), n = 7
    const at = (t) => { const s = 1 - t; return [0, 1, 2].map((k) => s * s * s * end[k] + 3 * s * s * t * c1[k] + 3 * s * t * t * c2[k] + t * t * t * to[k]) }
    for (let i = 0; i < n; i++) { const a = at(i / n), b = at((i + 1) / n), r = (t) => 0.0075 + (thick - 0.0075) * t; list.push({ far: i / n, ...along('limb', a, b, r(i / n) * u, r((i + 1) / n) * u, BARK) }); for (let j = 0; j < 3; j++) list.push({ far: (i + 0.33 * j) / n, ...leaf(at((i + 0.33 * j) / n), 3 * i + j, (0.062 + 0.02 * Math.sin(i + 2 * j)) * u, tone) }) }
    return list
  }
  /** The end of the branch that the solver moves: tip, twig and leaves. bent: how far the tip is from its place without a load. */
  function shoot(wood, tip, tone, leaves = (i) => wood.subarray(20 + 4 * i, 23 + 4 * i)) {
    const u = 1 / size, end = Array.from(wood.subarray(14, 17)), knee = add(add(end, sub(tip, end), 0.55), [0, 0.012, 0])
    return [along('limb', end, knee, 0.0075 * u, 0.0058 * u, BARK), along('limb', knee, tip, 0.0058 * u, 0.0032 * u, BARK), ...Array.from({ length: wood[19] }, (_, i) => leaf(leaves(i), i + 40, 2.5 * wood[23 + 4 * i], tone))]
  }
  const top = (a) => [0, 1, 2].map((k) => a[k] + a[4 + 3 * k] * a[12] * 0.86)
  /** A branch that is only in the picture, before the solver has it. g: 0 not there, 1 whole; it comes from its limb. */
  const drawn = ({ wood, list, fruit, tone }, g) => [...list.filter((p) => p.far >= 1 - g / 0.75), ...(g < 0.75 ? [] : [...shoot(wood, Array.from(wood.subarray(8, 11)), tone), along('limb', wood.subarray(8, 11), top(fruit), 0.0016 / size, 0.0013 / size, TWIG), apple(fruit, false, Math.min(1, 4 * g - 3 + 0.05))])]
  const look = () => { state = now.slice(); for (let i = LINKS; i < SEEN; i++) state[i] = was[i] + (now[i] - was[i]) * owed }
  const begin = () => { was = now = read(); wood = before = tree(); owed = 0; phase = 'try'; since = 0; tried++; state = now; coming = null; branch = grow(wood, seed) }
  const fresh = () => { lying.length = 0; w.bin_inner(1, 0, 0); w.bin_tree(mode, seed, set(), strength, sense); begin() }
  /** Her arm rests, and her eyes go to the place of the next apple. */
  const rest = () => {
    if (now[2] > 0) { seed++; return fresh() } if (phase === 'rest') return
    phase = 'rest'; since = 0; seed++; w.bin_mode(3); const from = w.bin_tree_coming(seed, set()), all = new Float32Array(w.memory.buffer, from, 64).slice()
    coming = { set: set(), wood: all, tone: seed, fruit: Float32Array.from([...all.subarray(52, 64), all[17]]), list: grow(all, seed) }
  }
  /** The next apple for the same body. */
  const next = () => { if (!wood[1]) { lying.push(now.slice(OBJ, OBJ + 13)); if (lying.length > 8) lying.shift() } w.bin_tree_next(mode, seed, coming.set); begin() }
  fresh()
  return {
    name: 'pick',
    /** The place is ready: its limbs. */
    joins(list) { limbs = list; branch = grow(wood, seed) },
    note: 'She learned this by practice; nothing pulls the apple to her hand. She has not learned to put an apple in the basket yet, so she holds it for a while and then lets it fall.',
    rest: Array.from({ length: NB }, (_, b) => [0, 1, 2].map((k) => w.bin_rest(b, k))),
    get links() { return state.subarray(LINKS, ACT) },
    get muscles() { return state.subarray(ACT, ACT + NM) },
    /** Load of each muscle as a share of its strongest force (layout: bin.js). */
    get loads() { const from = w.bin_felt(), all = new Float32Array(w.memory.buffer, from, 62 + 3 * NM); return Float32Array.from({ length: NM }, (_, m) => all[63 + 3 * m]) },
    get contacts() { return Array.from({ length: now[6] }, (_, i) => Array.from(now.subarray(HITS + 4 * i, HITS + 4 * i + 4))) },
    get fallen() { return now[2] > 0 },
    get signals() { const g = new Float32Array(w.memory.buffer, w.bin_sight(), 8); return { act: this.muscles, look: g[0] > 0 ? [g[1], g[2]] : null, pop: g[3], down: this.fallen } },
    get things() {
      const mix = (k) => [0, 1, 2].map((i) => before[k + i] + (wood[k + i] - before[k + i]) * owed), a = state.subarray(OBJ, OBJ + 13), tip = mix(8), whole = wood[1] > 0, up = [a[4], a[7], a[10]], end = top(a), u = 1 / size
      const stalk = whole ? along('limb', tip, end, 0.0016 * u, 0.0013 * u, TWIG) : along('limb', end, add(end, up, Math.max(0.008, wood[7] * 0.9)), 0.0013 * u, 0.0016 * u, TWIG), held = !whole && now[3] > 0
      // In the rest the empty branch goes and the next one comes. The solver does not know them then; her arm hangs.
      const gone = phase === 'rest' && !whole ? 1 - since / 0.8 : 1
      return [apple(a, held), { ...stalk, held }, ...(gone >= 1 ? shoot(wood, tip, tone(), (i) => mix(20 + 4 * i)) : []), ...branch.filter((p) => p.far >= 1 - gone), ...(coming ? drawn(coming, Math.max(0, Math.min(1, (since - 0.9) / 1.1))) : []), ...lying.map((s) => apple(s))]
    },
    /** For the view of the whole body: half of the height that must be seen, and its middle over the pivot, m. A high apple hangs at 1.95 m. */
    tall: [1.12, 0.30],
    /** The view stands between her and the branch, m. */
    beside: [0.2, 0.06, 0.05],
    get focus() { const h = state.subarray(LINKS + 48, LINKS + 51); return [h[0], h[1] - 0.24 / size, h[2]] },
    get says() {
      const s = now
      if (!s[7]) return 'The calculation failed'
      if (s[2]) return 'She fell'
      if (phase === 'rest') return since > 1.2 ? 'Looking at the next one' : 'Her arm rests'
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
        else if ((phase === 'won' && since > HOLD) || (phase === 'lost' && since > 0.7)) rest()
        else if (phase === 'rest' && since > REST) next()
      }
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
    get trial() { return { phase, seed, set: set(), picked, tried, tree: wood, state: now } },
    /** For checks: this apple from quiet standing. */
    start(n, which = 'any') { seed = n; where = String(which); fresh(); look() },
  }
}
