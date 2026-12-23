// The tissue volume of a person (tissue/src/lib.rs, WebAssembly): tetrahedra from the bones to the skin, one way. Data: scripts/layers/volume.py.
// Record, values and faults: docs/people-body/body-sdf.md, "The tissue volume".
import { boneIndex } from './layer-rig.js'

/** Pa, s, kg/m3. Soft tissue at rest is nearly at constant volume: bulk is many times shear. */
export const TISSUE = Object.freeze({
  bone: { shear: 40000, bulk: 4e5, tau: 0.01, density: 1500 },
  muscle: { shear: 3500, bulk: 2.5e5, tau: 0.02, density: 1060 },
  other: { shear: 1500, bulk: 1.5e5, tau: 0.02, density: 940 },
  pull: 60000, // fibres of a muscle that works, at full work
  hold: 40000, // N/m: a node in a bone to its place
})

/** file: what readHeadSdf gives. wasm: bytes. matrices: number of matrices of layerRig. */
export async function createTissue({ file, wasm, matrices, tissue = TISSUE }) {
  const { a, volume } = file, n = a.node.length / 3, nt = a.tet.length / 4, x = (await WebAssembly.instantiate(wasm, {})).instance.exports
  const index = volume.bones.map((b) => boneIndex(b.replace(/\/1$/, ''), b.endsWith('/1') ? 1 : 0)), stuff = new Float32Array(9 * nt), hold = Float32Array.from(a.hold, (h) => (h === 65535 ? 0 : tissue.hold)), work = 2 * volume.groups.length
  for (let t = 0; t < nt; t++) {
    const b = a.made[2 * t] / 255, m = a.made[2 * t + 1] / 255, mix = [[tissue.bone, b], [tissue.muscle, m], [tissue.other, 1 - b - m]], sum = (k) => mix.reduce((s, [q, w]) => s + q[k] * w, 0), g = a.group[t], l = Math.hypot(...a.fibre.subarray(3 * t, 3 * t + 3)) || 1
    stuff.set([sum('shear'), sum('bulk'), sum('tau'), g < 255 && l > 1 ? tissue.pull * m : 0, sum('density'), g < 255 ? g : 0, a.fibre[3 * t] / l, a.fibre[3 * t + 1] / l, a.fibre[3 * t + 2] / l], 9 * t)
  }
  const give = (d) => { const p = x.tissue_room(d.byteLength); new Uint8Array(x.memory.buffer, p, d.byteLength).set(new Uint8Array(d.buffer, d.byteOffset, d.byteLength)); return p }
  x.tissue_new(n, give(a.node), give(Uint8Array.from(a.bone, (b) => index[b])), give(a.share), give(hold), nt, give(Uint32Array.from(a.tet)), give(stuff), work, matrices)
  const far = (p, len) => new Float32Array(x.memory.buffer, p, len)
  return {
    nodes: n, tets: nt, index, groups: volume.groups,
    /** palette: 12 numbers for each matrix. work: 0 to 1 for each group and side (2 x group + left). */
    step(time, palette, work = null, { sub = 1, rounds = 8 } = {}) { far(x.tissue_matrices(), 12 * matrices).set(palette); if (work) far(x.tissue_work(), work.length).set(work); x.tissue_step(time, sub, rounds) },
    places: () => far(x.tissue_places(), 3 * n), plain: () => far(x.tissue_base(), 3 * n), reset: () => x.tissue_reset(),
    check() { const [least, turned, volume, plainLeast, plainTurned, plainVolume, off, refused] = far(x.tissue_check(), 8); return { least, turned, volume, off, refused, plain: { least: plainLeast, turned: plainTurned, volume: plainVolume } } },
  }
}
