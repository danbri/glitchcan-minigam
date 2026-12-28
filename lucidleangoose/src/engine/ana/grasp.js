// Every task appends the same articulated sample after its own task data.
import { handAnatomy, handFrames } from './hand-anatomy.js'
import { blendLinks, bodySample } from './body-sample.js'

const RANGES = 1193 + 68 * 37, COUNT = 49

export function grasp(w, START = 1040, getRest = w.bin_rest) {
  if (getRest === w.bin_rest && typeof w.bin_digit_channels !== 'function')
    throw Error('Ana needs the independent finger controller. Reload the studio to update it.')
  const parents = Array.from({ length: COUNT }, (_, b) => w.hand_parent(b))
  const rest = parents.map((_, b) => [0,1,2].map(k => getRest(b, k)))
  return {
    rest,
    read(offset) { return new Float32Array(w.memory.buffer, offset, START + RANGES + 92).slice() },
    sample(a,b,t,objects = b[5]) {
      const out = bodySample(a,b,t,rest,START,objects)
      if (a !== b) blendLinks(out,a,b,t,rest,START,parents)
      return out
    },
    links: state => state.subarray(START, START + COUNT * 12),
    sampleHands: state => state.subarray(START, START + 1002),
    fingers: state => handFrames(state.subarray(START)),
    inspect(state,point) {
      const s = state.subarray(START)
      return handAnatomy({ hand_range: (side,i,k) => s[RANGES+46*side+2*i+k] }, s, point)
    }
  }
}
