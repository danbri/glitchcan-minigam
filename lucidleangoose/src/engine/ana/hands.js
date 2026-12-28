// Task 'hands': both hands with all joints and tendons (body 3), moved by 68 muscles. The solver is rummage/hands-bin as WebAssembly. Layout of its state:
// docs/studies/hands/hands.js. Record: docs/people-body/hands.md. The body stays in place; only arms below the elbow and the hands move.
import { Matrix4 } from 'three'
import { handAnatomy } from './hand-anatomy.js'
import { solvers } from './files.js'
const NB = 49, TOUCH = 588, THING = 1002, HIT = 1032, SIZE = 1193 + 68 * 37, QUIET = new Float32Array(80)
// Links of the right and left hand: palm, 4 fingers of 3 bones and the thumb.
const LINKS = [[4, ...Array.from({ length: 15 }, (_, i) => 17 + i)], [33, ...Array.from({ length: 15 }, (_, i) => 34 + i)]]
const POSES = [[0, 'Relax', 'Hands relaxed'], [7, 'Open', 'Hands open'], [1, 'Fist', 'Fists'], [2, 'Point', 'Points'], [3, 'Pinch', 'Thumb on index finger'], [4, 'Spread', 'Fingers spread'], [5, 'Hold a ball', 'Holds a ball'], [6, 'Hold a cup', 'Holds a cup']]

export async function hands(who) {
  const r = await fetch(solvers.hands)
  if (!r.ok) throw Error('The hands did not load.')
  const w = (await WebAssembly.instantiate(await r.arrayBuffer(), {})).instance.exports
  w.hand_who(0)
  const read = () => {
    const from = w.hand_state(), s = new Float32Array(w.memory.buffer, from, SIZE).slice() // the call can move the memory
    return s
  }
  let state = read(), owed = 0, pose = 0, side = 2, failed = false
  const sides = () => (side === 2 ? [0, 1] : [side])
  const at = (b) => { const o = 12 * b, s = state; return new Matrix4().set(s[o + 3], s[o + 4], s[o + 5], s[o], s[o + 6], s[o + 7], s[o + 8], s[o + 1], s[o + 9], s[o + 10], s[o + 11], s[o + 2], 0, 0, 0, 1) }
  const take = (p) => { pose = p; for (const t of sides()) w.hand_pose(t, p) }
  const wrist = (id, label, k, lo, hi) => { let v = 0; return { id, label, range: [lo, hi, 1], get: () => v, set: (x) => { v = x; for (const t of sides()) w.hand_wrist(t, k, x) } } }
  return {
    name: 'hands', real: true, ownHead: true, // the mesh gets the real hands (figure.js)
    rest: Array.from({ length: NB }, (_, b) => [0, 1, 2].map((k) => w.hand_rest(b, k))),
    get links() { return state.subarray(0, 12 * NB) },
    get fingers() { return LINKS.map((l) => l.map(at)) },
    // The body motor channels and the tendon channels have different layouts.
    get muscles() { return QUIET },
    handAnatomy: point => handAnatomy(w, state, point),
    get contacts() { return Array.from({ length: state[HIT] }, (_, i) => Array.from(state.subarray(HIT + 1 + 4 * i, HIT + 5 + 4 * i))) },
    get fallen() { return false },
    get signals() { return { act: QUIET, look: null, pop: 0, down: false } },
    /** Things in the hands: kind 'ball' or 'cup', place and rotation rows (12 numbers), dims: radius and half length, in the units of the body. */
    get things() { return [0, 1].map((i) => { const o = THING + 15 * i; return { kind: { 5: 'ball', 6: 'cup' }[state[o]], at: Array.from(state.subarray(o + 1, o + 13)), dims: [state[o + 13], state[o + 14]] } }).filter((t) => t.kind) },
    /** Sum of the forces on the skin of a hand, N. */
    touch: (t) => { let f = 0; for (let p = 0; p < 48; p++) if (p % 3 < 2) f += state[TOUCH + 48 * t + p]; return f },
    /** What a camera looks at: the middle of the hands. */
    get focus() { const s = state, p = [4, 33].map((b) => [0, 1, 2].map((k) => s[12 * b + k] - 0.07 * s[12 * b + 4 + 3 * k])); return side === 2 ? p[0].map((v, k) => (v + p[1][k]) / 2) : p[side] },
    get says() { return failed ? 'The calculation failed' : POSES.find(([p]) => p === pose)[2] },
    advance(dt) {
      if (failed) return
      const step = w.hand_dt(); owed += dt; let n = Math.min(24, Math.floor(owed / step)); owed %= step
      const end = performance.now() + 22; while (n-- > 0 && performance.now() < end) w.hand_step(1)
      const next = read(); if (w.hand_ok() && next.every(Number.isFinite)) state = next; else failed = true
    },
    push() {},
    actions: [],
    settings: [
      { id: 'pose', label: 'Hands', main: true, choices: POSES.map(([p, text]) => [String(p), text]), get: () => String(pose), set: (v) => take(+v) },
      { id: 'side', label: 'Which hand', choices: [['2', 'Both'], ['0', 'Right'], ['1', 'Left']], get: () => String(side), set: (v) => { side = +v } },
      wrist('turn', 'Forearm, palm down', 0, -80, 75), wrist('bend', 'Wrist, bend', 1, -60, 65), wrist('lean', 'Wrist, thumb side', 2, -28, 18),
      { id: 'tired', label: 'Muscles get tired', get: () => false, set: (v) => w.hand_tire(+v) },
    ],
  }
}
