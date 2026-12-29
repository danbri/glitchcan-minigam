// @deprecated Offline 17-link policy comparisons only. Never load from an Ana task.
// The feature-built WASM uses the same table as Balance. Store each path
// sample with its pose so slow replay never shows today's forces on old links.
import { person } from '../characters/muscle-body/model.js'
import { musclePaths, PATH_COUNT } from '../characters/muscle-body/paths.js'

const paths = musclePaths(person())
const count = 4 * PATH_COUNT

export function sample(w, offset, size) {
  const out = new Float32Array(size + count)
  const data = w.path_state()
  out.set(new Float32Array(w.memory.buffer, offset, size))
  out.set(new Float64Array(w.memory.buffer, data, count), size)
  return out
}

export function network(state, size) {
  const field = i => state.subarray(size + i * PATH_COUNT, size + (i+1) * PATH_COUNT)
  return { paths, activation: field(0), force: field(1), length: field(2), speed: field(3) }
}

export { tune } from './transfer.js'
export const policies = {
  bin: new URL('../../../docs/studies/rummage/bin-paths.bin', import.meta.url).href,
  pick: new URL('../../../docs/studies/rummage/pick-paths.bin', import.meta.url).href,
  dance: new URL('../../../docs/studies/dance/dance-paths.bin', import.meta.url).href,
}
