// The bare body of Ana in layers (skin with underwear, fat, muscle, bone) with soft tissue, for actor.js. The parts: ../characters/body-layers.js,
// layer-rig.js, layer-gpu.js, flesh.js. Nothing is loaded before a layer is asked for. Record: docs/people-body/body-layers.md.
import layerData from '../../../public/characters/ana-layers.bin?url&no-inline'
import fleshData from '../../../public/characters/ana-flesh.bin?url&no-inline'
import fleshCode from '../../../public/characters/flesh.wasm?url&no-inline'
import { bodyLayers } from '../characters/layer-gpu.js'
import { COUNT } from '../characters/layer-rig.js'
import { layerSurfaces, readLayers } from '../characters/body-layers.js'
import FleshWorker from '../characters/flesh-worker.js?worker'

const get = async (url) => { const r = await fetch(url); if (!r.ok) throw Error('The body layers did not load.'); return r.arrayBuffer() }

/** host: { device, format, asset, light }. joints: the rest joints. bones: the matrix buffer. */
export async function createBody({ device, format, asset, light }, joints, bones) {
  const [buffer, mesh, wasm] = await Promise.all([layerData, fleshData, fleshCode].map(get)), worker = new FleshWorker()
  const surfaces = layerSurfaces(readLayers(buffer)), names = ['skin', 'underwear', 'fat', 'muscle', 'sheet']
  let answer, broken = null
  const ask = (data, list) => new Promise((yes, no) => { answer = { yes, no }; worker.postMessage(data, list) })
  worker.onmessage = ({ data }) => { answer.yes(data) }
  worker.onerror = (e) => { broken = Error('Soft tissue: ' + e.message); answer?.no(broken) }
  const tissue = await ask({ mesh, wasm, matrices: COUNT, points: Object.fromEntries(names.map((k) => [k, surfaces[k].position])) })
  const layers = await bodyLayers({ device, format, asset, buffer, joints, light, bones, tissue })
  let busy = false, owed = 0, shift = null, stats = null
  return {
    layers,
    /** Time that the tissue has to follow. */
    advance(dt) { owed = Math.min(0.1, owed + dt) },
    /** M: the matrices of the figure as they are in the buffer. The tissue runs beside the page and can be one picture late. */
    update(M, activation) {
      const all = layers.update(M, activation, shift); shift = null
      if (busy || owed <= 0 || broken) return
      busy = true
      const dt = owed; owed = 0
      ask({ dt, palette: all.slice(), work: layers.working.slice() }).then((r) => { shift = r.shift; stats = r }, () => {}).finally(() => { busy = false })
    },
    /** ms for one step, and the check of the tissue: smallest volume ratio, share turned over, volume. */
    get tissue() { return broken ? { error: broken.message } : stats && { ms: stats.ms, dt: stats.dt, ...stats.check } },
    get busy() { return busy },
  }
}
