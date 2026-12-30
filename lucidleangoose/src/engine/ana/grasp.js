// Every task appends the same articulated sample after its own task data.
import { handAnatomy, handFrames, frameOffset } from './hand-anatomy.js'
import { blendLinks, bodySample } from './body-sample.js'

import { person } from '../characters/muscle-body/model.js'
import { articulatedPaths } from '../characters/muscle-body/paths.js'

const paths = articulatedPaths(person())
const COUNT = 49

export function grasp(w, START = 1040, getRest = w.bin_rest) {
  if (getRest === w.bin_rest && typeof w.bin_digit_channels !== 'function')
    throw Error('Ana needs the independent finger controller. Reload the studio to update it.')
  if (w.motor_path_count?.() !== paths.length || !w.motor_paths)
    throw Error('Ana needs the articulated muscle paths. Reload the studio to update it.')
  const skill = getRest === w.bin_rest ? 1 : getRest === w.d_rest ? 2 : 0
  const extended = w.hand_parent(50) === 4
  const rows = extended && w.hand_parent(4) === 54
  const girdle = rows && w.hand_parent(2) === 58
  if (rows && !girdle) throw Error('Reload the studio for articulated shoulder blades')
  const RANGES = (girdle ? 1264 : 1193) + 68 * 37
  const base = START + RANGES + 92
  const parents = Array.from({ length: girdle ? 60 : rows ? 56 : extended ? 54 : COUNT }, (_, b) => w.hand_parent(b))
  const rest = parents.map((_, b) => [0,1,2].map(k => getRest(b, k)))
  // Added metacarpals have higher indices than their finger children.
  const order = []
  function visit(j) {
    if (j < 0 || order.includes(j)) return
    visit(parents[j])
    order.push(j)
  }
  parents.forEach((_,j)=>visit(j))
  return {
    rest: rest.slice(0,COUNT), linkRest: rest,
    // Capture actual path tensions alongside the hand tendons. Replay and
    // interpolation use the same timestamps as the displayed links.
    read(offset) {
      const ptr = w.motor_paths(skill)
      const sample = new Float32Array(base + 4 * paths.length)
      sample.set(new Float32Array(w.memory.buffer, offset, base))
      sample.set(new Float64Array(w.memory.buffer, ptr, 4 * paths.length), base)
      return sample
    },
    network(state) {
      const field = i => state.subarray(base + i * paths.length, base + (i + 1) * paths.length)
      return { paths, activation: field(0), force: field(1), length: field(2), speed: field(3) }
    },
    sample(a,b,t,objects = b[5]) {
      const out = bodySample(a,b,t,rest,START,objects)
      if (a !== b) blendLinks(out,a,b,t,rest,START,parents,frameOffset,order)
      return out
    },
    links: state => state.subarray(START, START + COUNT * 12),
    sampleHands: state => state.subarray(START, START + (girdle ? 1246 : rows ? 1114 : extended ? 1088 : 1002)),
    fingers: state => handFrames(state.subarray(START)),
    inspect(state,point) {
      const s = state.subarray(START)
      return handAnatomy({ hand_range: (side,i,k) => s[RANGES+46*side+2*i+k] }, s, point)
    }
  }
}
