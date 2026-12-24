// Task 'push': Ana stands on her own muscles and catches her balance. The solver is rummage/src/d3 as WebAssembly. Layout of its state: figure 'ana_tick'.
import { networks, solvers } from './files.js'
const NB = 17, NM = 62, RATE = 240

export async function push(who, { strength = 1, steps = true } = {}) {
  const get = async (url) => { const r = await fetch(url); if (!r.ok) throw Error('The body of Ana did not load.'); return r.arrayBuffer() }
  const [code, net] = await Promise.all([get(solvers.push), get(networks.push)]), w = (await WebAssembly.instantiate(code, {})).instance.exports
  let owed = 0, catching = 0, off = false, state
  const read = (p) => { state = new Float32Array(w.memory.buffer, p, 512) }
  const stand = () => { off = false; catching = 0; w.ana_stand(strength); w.ana_steps(steps ? 1 : 0); read(w.ana_tick(0)) }
  w.ana_who(0); w.ana_body(6)
  { const at = w.ana_room(net.byteLength); new Uint8Array(w.memory.buffer, at, net.byteLength).set(new Uint8Array(net)); if (!w.ana_learned()) throw Error('The network of the fall does not fit.') }
  stand() // body version 6: firm feet, flesh over bone and hard ends of the joints (docs/people-body/fall-well.md)
  let size = 30
  return {
    name: 'push',
    rest: Array.from({ length: NB }, (_, b) => [0, 1, 2].map((k) => w.ana_rest(b, k))),
    get links() { return state.subarray(4, 4 + 12 * NB) },
    get muscles() { return state.subarray(4 + 12 * NB, 4 + 12 * NB + NM) },
    /** Load of each muscle as a share of its strongest force. In this solver's list of senses: feet 8, touch 11, tilt 2, turning 3, then length and speed. */
    get loads() { const from = w.ana_sense(); return new Float32Array(w.memory.buffer, from + 4 * (24 + 2 * NM), NM).slice() },
    get contacts() { const o = 4 + 12 * NB + NM; return Array.from({ length: state[2] }, (_, i) => Array.from(state.subarray(o + 4 * i, o + 4 * i + 4))) },
    get fallen() { return state[1] > 0 },
    /** What the face needs to know (docs/studies/faces/body.js). */
    get signals() { return { act: this.muscles, look: null, pop: 0, down: this.fallen } },
    get says() {
      if (!state[3]) return 'The calculation stopped. Press Stand up.'
      if (off) return 'She fainted'
      if (state[1]) return 'She fell'
      if (w.ana_falling()) return 'Falling'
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
    /** For the test of a stop: makes the state impossible. The page keeps the last good picture until 'Stand up'. */
    fail: () => w.ana_break(),
    actions: [
      { id: 'push', label: () => 'Push', run: (ana) => ana.shove?.(size) },
      { id: 'again', label: () => 'Stand up', run: stand },
    ],
    settings: [
      { id: 'size', label: 'Push, N·s', range: [4, 70, 1], get: () => size, set: (v) => { size = v } },
      { id: 'strength', label: 'Muscle strength', range: [0.3, 1.3, 0.05], get: () => strength, set: (v) => { strength = v; w.ana_strength(v) } },
      { id: 'steps', label: 'Can step', get: () => steps, set: (v) => { steps = v } },
      { id: 'limp', label: 'Faint', run: () => { off = true; w.ana_limp(1) } },
    ],
  }
}
