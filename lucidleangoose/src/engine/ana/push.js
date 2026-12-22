// Task 'push': Ana stands on her own muscles and catches her balance. The solver is rummage/src/d3 as WebAssembly. Layout of its state: figure 'ana_tick'.
import { solvers } from './files.js'
const NB = 17, NM = 62, RATE = 240

export async function push(who, { strength = 1, steps = true } = {}) {
  const r = await fetch(solvers.push)
  if (!r.ok) throw Error('The body of Ana did not load.')
  const w = (await WebAssembly.instantiate(await r.arrayBuffer(), {})).instance.exports
  let owed = 0, catching = 0, off = false, state
  const read = (p) => { state = new Float32Array(w.memory.buffer, p, 512) }
  const stand = () => { off = false; catching = 0; w.ana_stand(strength); w.ana_steps(steps ? 1 : 0); read(w.ana_tick(0)) }
  w.ana_who(0); stand()
  return {
    name: 'push',
    rest: Array.from({ length: NB }, (_, b) => [0, 1, 2].map((k) => w.ana_rest(b, k))),
    get links() { return state.subarray(4, 4 + 12 * NB) },
    get muscles() { return state.subarray(4 + 12 * NB, 4 + 12 * NB + NM) },
    get contacts() { const o = 4 + 12 * NB + NM; return Array.from({ length: state[2] }, (_, i) => Array.from(state.subarray(o + 4 * i, o + 4 * i + 4))) },
    get fallen() { return state[1] > 0 },
    /** What the face needs to know (docs/studies/faces/body.js). */
    get signals() { return { act: this.muscles, look: null, pop: 0, down: this.fallen } },
    get says() {
      if (!state[3]) return 'The calculation failed'
      if (off) return 'Muscles off'
      if (state[1]) return 'She fell'
      const p = w.ana_phase()
      return p === 1 ? 'Stepping' : p > 1 ? 'Feet together' : catching > 0 ? 'Catching the balance' : 'Standing'
    },
    advance(dt) {
      owed += (dt * RATE) / Math.sqrt(who.len)
      const n = Math.floor(owed); owed -= n; catching -= n / RATE
      w.ana_steps(steps ? 1 : 0); read(w.ana_tick(n))
    },
    /** A push of so many N·s along [x, z] on the floor. */
    push(size, [x, z]) { const l = Math.hypot(x, z) || 1; w.ana_push((x / l) * size, (z / l) * size); catching = 1.6 },
    again: stand,
    limp() { off = true; w.ana_limp(1) },
    set(name, value) { if (name === 'strength') { strength = value; w.ana_strength(value) } else if (name === 'steps') steps = value },
  }
}
