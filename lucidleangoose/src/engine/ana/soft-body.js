// The soft body of Ana: one tissue volume (../characters/tissue.js) on a thread of its own for all layers. Skin, underwear and clothes always take its swing; muscles and organs also its shape, when they are in the picture.
// Record: docs/people-body/body-sdf.md, "The swing of the soft body".
import { ANA_FILES } from './files.js'
import RIG from './bone-rig.json' with { type: 'json' }
import tissueCode from '../../../public/characters/tissue.wasm?url&no-inline'
import TissueWorker from '../characters/tissue-worker.js?worker'
import { workOf } from '../characters/tissue.js'
import { lateTrust, tissueCarrier } from '../characters/tissue-bind.js'
import { COUNT, layerRig } from '../characters/layer-rig.js'
import { readHeadSdf } from '../characters/skin-shell.js'
import { skinOf, softBind } from '../characters/soft-bind.js'
import { surface } from '../characters/body-tape.js'
import { fadeOf, partOf, supportOf } from './soft-parts.js'
import { firstShapes, presentShapes } from './suit-body.js'

export const HAS_TISSUE = !!ANA_FILES['ana-tissue.bin']
/** calm: reduced motion, then the tissue goes to its place without a swing back. */
export async function createSoftBody({ calm = false } = {}) {
  const [file, wasm] = await Promise.all([ANA_FILES['ana-tissue.bin'], tissueCode].map(async (u) => { const r = await fetch(u); if (!r.ok) throw Error('The tissue did not load.'); return r.arrayBuffer() })), worker = new TissueWorker(), read = await readHeadSdf(file.slice(0)), skin = skinOf(read), bind = softBind(skin), count = skin.node.length
  let busy = true, owed = 0, clock = 0, sent = 0, shown = 0, trust = 1, stats = null, broken = null, carrier = null, rig = null, rest = null, way = null, fresh = false, shapes = firstShapes(), asked = shapes, since = 0, first = null, scale = 0, worn = 0
  const ways = new Float32Array(4 * count), support = Float32Array.from({ length: count }, (_, j) => supportOf(skin.at[3 * j + 1], skin.part[j]))
  worker.onerror = (e) => { broken = Error('Tissue: ' + e.message) }
  worker.onmessage = ({ data }) => { busy = false; if (data.nodes) return; if (data.solved) carrier?.take(data.shift); way = data.way; fresh = true; shown = sent; stats = { ...stats, ...(data.check ?? {}), ms: data.ms, steps: data.steps } }
  worker.postMessage({ file, wasm, matrices: COUNT, skin: skin.node, calm }, [file])
  /** Another body (design or editor): how many times deeper the tissue is at each point of the skin. The bones stay, so all that the surface moves out is tissue. */
  const deeper = () => { first ??= surface(firstShapes(), skin.at); const now = asked === firstShapes() ? first : surface(asked, skin.at); return Float32Array.from(now, (d, j) => Math.max(-60, Math.min(120, first[j] - d)) / 1000) }
  return {
    count, get carrier() { return (carrier ??= tissueCarrier(read)) }, get stats() { return broken ? { error: broken.message } : stats && { ...stats, trust } },
    /** at(i): place at rest, m; arm(i): how much it hangs on an arm, 0 to 1. -> { node, share } for `count` points. */
    async bind(points, at, arm, pause = null) { const node = new Uint16Array(4 * points), share = new Uint8Array(4 * points); for (let i = 0; i < points; i++) { if (pause && i % 4000 === 3999) await pause(); const [x, y, z] = at(i), part = partOf(y, z, arm(i)); bind(x, y, z, part, fadeOf(x, y, part), node, share, 4 * i) } return { node, share } },
    /** The swing of each point of the skin now: 4 numbers, metres at the size of the rest pose. */
    ways,
    get busy() { return busy },
    /** The present swing of bound points, 4 numbers for each, times `by`. */
    move({ node, share }, out, by) { for (let i = 0; i < node.length; i += 4) { let x = 0, y = 0, z = 0; for (let k = i; k < i + 4; k++) { const s = share[k], j = 4 * node[k]; x += s * ways[j]; y += s * ways[j + 1]; z += s * ways[j + 2] } out[i] = (x * by) / 255; out[i + 1] = (y * by) / 255; out[i + 2] = (z * by) / 255 } },
    /** M: the matrices of the figure; inside: those of all bones (body-bones.js) when muscles or organs are drawn, else null. joints: the rest joints. held: how much the trousers hold the tissue under them, 0 to 1. -> true when the swing changed. */
    update(M, inside, joints, activation, dt, held = 0) {
      if (joints !== rest) { rest = joints; rig = layerRig(RIG, joints) }
      const all = inside ?? rig(M); owed = Math.min(0.1, owed + dt); clock += dt
      if (inside) { trust = lateTrust(clock - shown, trust, dt); this.carrier.follow(all, trust) }
      const now = presentShapes(); if (now !== asked) { asked = now; since = performance.now() }
      const seen = fresh; if (fresh || held !== worn) { fresh = false; worn = held; if (way) for (let j = 0; j < count; j++) { const s = 1 - held * support[j]; ways[4 * j] = s * way[3 * j]; ways[4 * j + 1] = s * way[3 * j + 1]; ways[4 * j + 2] = s * way[3 * j + 2] } }
      if (!busy && !broken && owed > 0) { busy = true; sent = clock; const t = owed; owed = 0; const other = asked !== shapes && performance.now() - since > 250; if (other) shapes = asked; worker.postMessage({ dt: t, palette: all.slice(), solve: !!inside, work: inside ? workOf(read.volume.groups, activation) : null, ...(other && { deeper: deeper() }) }) }
      return seen
    },
    close() { worker.terminate() },
  }
}
