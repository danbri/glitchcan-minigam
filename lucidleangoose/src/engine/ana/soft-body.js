// The soft body of Ana: the swing of her tissue volume, in a compute shader (../characters/swing-gpu.js), for skin, underwear and clothes. The same solved nodes drive the internal SDF lattices.
// Record: docs/people-body/body-sdf.md, "The swing of the soft body".
import { ANA_FILES } from './files.js'
import SwingWorker from '../characters/swing-worker.js?worker'
import { createTissueRun, tissueMaterial } from './tissue-run.js'
import { createSwingGpu } from '../characters/swing-gpu.js'
import { readHeadSdf } from '../characters/skin-shell.js'
import { skinOf, softBind } from '../characters/soft-bind.js'
import { surface } from '../characters/body-tape.js'
import { clothBind, clothWay, outward } from './clothes-follow.js'
import { fadeOf, partOf } from './soft-parts.js'
import { firstShapes, presentShapes } from './suit-body.js'

export const HAS_TISSUE = !!ANA_FILES['ana-tissue.bin']
/** calm: reduced motion, then the tissue goes to its place without a swing back. */
export async function createSoftBody({ device }, { calm = false, drive, palette, joints, linkRest, size = 1 } = {}) {
  const r = await fetch(ANA_FILES['ana-tissue.bin']); if (!r.ok) throw Error('The tissue did not load.')
  const file = await r.arrayBuffer(), volume = await readHeadSdf(file.slice(0)), skin = skinOf(volume), normal = outward(volume.a, skin.node), bind = softBind(skin), count = skin.node.length, worker = new SwingWorker(), ask = (what, move) => new Promise((yes, no) => { worker.onmessage = ({ data }) => yes(data); worker.onerror = (e) => no(Error('Soft body: ' + e.message)); worker.postMessage(what, move ?? []) })
  const recruitment = await drive.bind(volume.volume.groups)
  const setup = tissueMaterial(volume, linkRest)
  const { muscles, families } = setup.tables
  const waves = await ask({ file, skin: skin.node, calm, material: { muscles, families } }, [file])
  const gpu = await createSwingGpu(device, waves, skin.node, recruitment, palette.unit)
  const tissue = await createTissueRun(device, volume, gpu.field, recruitment, palette, joints, setup)
  let initialized = false
  let shapes = firstShapes(), asked = null, since = 0, first = null, busy = false, later = 0
  /** Another body (design or editor): how many metres deeper the tissue is at each point of the skin. The bones stay, so all that the surface moves out is tissue. */
  const deeper = () => { first ??= surface(firstShapes(), skin.at); const now = asked === firstShapes() ? first : surface(asked, skin.at); return Float32Array.from(now, (d, j) => Math.max(-60, Math.min(120, first[j] - d)) / 1000) }
  return {
    count, gpu, volume, skin, tissue,
    /** The clothes on the present body (clothes-follow.js). cloth(): once for each garment; way(): the way of its points, m. changed: called when the body is another one. */
    cloth: (points, pos, arm, mesh) => clothBind(skin, points, pos, arm, mesh), way(bound) { asked = presentShapes(); return clothWay(bound, normal, deeper()) }, changed: null,
    /** at(i): place at rest, m; arm(i): how much it hangs on an arm, 0 to 1. -> { node, share } for `count` points. */
    async bind(points, at, arm, pause = null) { const node = new Uint16Array(4 * points), share = new Uint8Array(4 * points); for (let i = 0; i < points; i++) { if (pause && i % 4000 === 3999) await pause(); const [x, y, z] = at(i), part = partOf(y, z, arm(i)); bind(x, y, z, part, fadeOf(x, y, part), node, share, 4 * i) } return { node, share } },
    // A new simulation starts at rest even when the first frame is
    // paused. Normal steps need no copy of the CPU pose.
    update(dt, restarted) {
      const now = presentShapes(); if (now !== asked) { asked = now; since = performance.now(); clearTimeout(later); later = setTimeout(() => this.changed?.(), 120) } // a timer, because a still picture asks for no next one
      if (!busy && asked !== shapes && performance.now() - since > 250) { busy = true; shapes = asked; ask({ deeper: deeper() }).then((t) => { gpu.fill(t); busy = false }).catch((e) => console.warn(e)) }
      if (dt > 0 || restarted || !initialized) {
        gpu.step(dt, null, { first: restarted, size, volume: tissue })
        initialized = true
      } else tissue.update(0, false)
    },
    close() { clearTimeout(later); worker.terminate(); tissue.close(); gpu.destroy() },
  }
}
