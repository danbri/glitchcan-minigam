// The soft body of Ana: the swing of her tissue volume, in a compute shader (../characters/swing-gpu.js), for skin, underwear and clothes. Muscles and organs have their own shape of the volume (body-bones.js).
// Record: docs/people-body/body-sdf.md, "The swing of the soft body".
import { ANA_FILES } from './files.js'
import RIG from './bone-rig.json' with { type: 'json' }
import SwingWorker from '../characters/swing-worker.js?worker'
import { createSwingGpu } from '../characters/swing-gpu.js'
import { workOf } from '../characters/tissue.js'
import { layerRig } from '../characters/layer-rig.js'
import { readHeadSdf } from '../characters/skin-shell.js'
import { skinOf, softBind } from '../characters/soft-bind.js'
import { surface } from '../characters/body-tape.js'
import { clothBind, clothWay, outward } from './clothes-follow.js'
import { fadeOf, partOf, supportOf } from './soft-parts.js'
import { firstShapes, presentShapes } from './suit-body.js'

export const HAS_TISSUE = !!ANA_FILES['ana-tissue.bin']
/** calm: reduced motion, then the tissue goes to its place without a swing back. */
export async function createSoftBody({ device }, { calm = false } = {}) {
  const r = await fetch(ANA_FILES['ana-tissue.bin']); if (!r.ok) throw Error('The tissue did not load.')
  const file = await r.arrayBuffer(), volume = await readHeadSdf(file.slice(0)), skin = skinOf(volume), normal = outward(volume.a, skin.node), bind = softBind(skin), count = skin.node.length, worker = new SwingWorker(), ask = (what, move) => new Promise((yes, no) => { worker.onmessage = ({ data }) => yes(data); worker.onerror = (e) => no(Error('Soft body: ' + e.message)); worker.postMessage(what, move ?? []) })
  const gpu = await createSwingGpu(device, await ask({ file, skin: skin.node, calm }, [file]), skin.node, Float32Array.from({ length: count }, (_, j) => supportOf(skin.at[3 * j + 1], skin.part[j])))
  const work = new Float32Array(2 * volume.volume.groups.length)
  let rig = null, rest = null, shapes = firstShapes(), asked = null, since = 0, first = null, busy = false, last = null, later = 0
  /** Another body (design or editor): how many metres deeper the tissue is at each point of the skin. The bones stay, so all that the surface moves out is tissue. */
  const deeper = () => { first ??= surface(firstShapes(), skin.at); const now = asked === firstShapes() ? first : surface(asked, skin.at); return Float32Array.from(now, (d, j) => Math.max(-60, Math.min(120, first[j] - d)) / 1000) }
  return {
    count, gpu,
    /** The clothes on the present body (clothes-follow.js). cloth(): once for each garment; way(): the way of its points, m. changed: called when the body is another one. */
    cloth: (points, pos, arm, mesh) => clothBind(skin, points, pos, arm, mesh), way(bound) { asked = presentShapes(); return clothWay(bound, normal, deeper()) }, changed: null,
    /** at(i): place at rest, m; arm(i): how much it hangs on an arm, 0 to 1. -> { node, share } for `count` points. */
    async bind(points, at, arm, pause = null) { const node = new Uint16Array(4 * points), share = new Uint8Array(4 * points); for (let i = 0; i < points; i++) { if (pause && i % 4000 === 3999) await pause(); const [x, y, z] = at(i), part = partOf(y, z, arm(i)); bind(x, y, z, part, fadeOf(x, y, part), node, share, 4 * i) } return { node, share } },
    /** M: the matrices of the figure; all: those of all bones (body-bones.js) when they are drawn, else null. joints: the rest joints. held: how much the trousers hold the tissue under them, 0 to 1. */
    update(M, all, joints, dt, held = 0, activation = null) {
      if (joints !== rest) { rest = joints; rig = layerRig(RIG, joints) }
      const now = presentShapes(); if (now !== asked) { asked = now; since = performance.now(); clearTimeout(later); later = setTimeout(() => this.changed?.(), 120) } // a timer, because a still picture asks for no next one
      if (!busy && asked !== shapes && performance.now() - since > 250) { busy = true; shapes = asked; ask({ deeper: deeper() }).then((t) => { gpu.fill(t); busy = false }).catch((e) => console.warn(e)) }
      if (!(dt > 0) && last) return
      const P = all ?? rig(M), t = Math.min(0.05, dt)
      // A jump of the person, for example a new start of the task, is not a movement.
      const jump = !last || [0, 1].some((b) => Math.hypot(P[12 * b + 3] - last[b][0], P[12 * b + 7] - last[b][1], P[12 * b + 11] - last[b][2]) > 0.03 + 8 * dt); last = [0, 1].map((b) => [P[12 * b + 3], P[12 * b + 7], P[12 * b + 11]])
      gpu.step(t, P, { first: jump, held, work: activation ? workOf(volume.volume.groups, activation, work) : null })
    },
    close() { clearTimeout(later); worker.terminate(); gpu.destroy() },
  }
}
