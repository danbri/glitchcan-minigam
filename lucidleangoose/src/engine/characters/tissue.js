// The tissue volume of a person (tissue/src/lib.rs, WebAssembly): tetrahedra from the bones to the skin, one way. Data: scripts/layers/volume.py.
// Record, values and faults: docs/people-body/body-sdf.md, "The tissue volume".
import { boneIndex } from './layer-rig.js'

/** Pa, s, kg/m3. Soft tissue at rest is nearly at constant volume: bulk is many times shear. */
export const TISSUE = Object.freeze({
  bone: { shear: 40000, bulk: 4e5, tau: 0.01, density: 1500 },
  muscle: { shear: 3500, bulk: 2.5e5, tau: 0.02, density: 1060 },
  other: { shear: 1500, bulk: 1.5e5, tau: 0.02, density: 940 },
  pull: 150000, // fibres of a muscle that works, at full work
  passive: .5, // of that, for each part of its length that a muscle at rest is too long
  // The swing (tissue/src/swing.rs): stiffness against small quick shifts, Pa; damping a (1/s) and b (s); longest way as a part of the depth. No numbers for regions: scripts/layers/volume-wobble.mjs measures what follows.
  swing: { bone: 40000, muscle: 10000, other: 700, a: 1.5, b: 0.0139, most: 0.35 },
  press: 20000, // N/m: a node of the skin that is in other skin
  hold: 40000, // N/m: a node in a bone to its place
})

/** Which of the 62 muscles of the solver work for a group: right side; + 20 for the left arm, + 12 for the left leg. The solver has pairs on joints, so this is by function. */
const DRIVES = { neck: [58, 59], shoulder: [6, 7, 8, 11], chest: [9, 10], 'upper back': [7, 8], 'broad back': [7, 9], abdomen: [0], 'upper arm front': [12], 'upper arm back': [13], seat: [35, 36], 'thigh front': [41], 'thigh inner': [37], 'thigh back': [35, 40], calf: [43], shin: [42], foot: [43], forearm: [16, 17] }
/** Work of each group, 0 to 1, right and left one after the other. The left forearm has no muscles in the solver. */
export function workOf(groups, activation, out = new Float32Array(2 * groups.length)) {
  groups.forEach((g, i) => { for (const left of [0, 1]) { const l = (DRIVES[g] ?? []).map((k) => activation[!left || k < 6 || k > 57 ? k : k > 33 ? k + 12 : k + 20]); out[2 * i + left] = l.length && !(left && g === 'forearm') ? Math.min(1, Math.max(0, l.reduce((s, v) => s + Math.max(0, v), 0) / l.length)) : 0 } })
  return out
}

/** Axis and angle of the turn in a 3 x 4 matrix; and the turn again as 9 numbers. */
function turnOf(m, o) {
  const a = [m[o + 9] - m[o + 6], m[o + 2] - m[o + 8], m[o + 4] - m[o + 1]], s = Math.hypot(...a), c = m[o] + m[o + 5] + m[o + 10] - 1, angle = Math.atan2(s, c)
  if (s > 1e-4) return [a.map((v) => v / s), angle]
  if (c > 0) return [[1, 0, 0], 0]
  const d = [m[o], m[o + 5], m[o + 10]].map((v) => Math.sqrt(Math.max(0, (v + 1) / 2))), k = d.indexOf(Math.max(...d)), row = [[m[o], m[o + 1], m[o + 2]], [m[o + 1], m[o + 5], m[o + 6]], [m[o + 2], m[o + 6], m[o + 10]]][k] // half a turn
  return [d.map((v, i) => (i === k || row[i] >= 0 ? v : -v)), Math.PI]
}
function about([x, y, z], t) { const c = Math.cos(t), s = Math.sin(t), k = 1 - c; return [c + x * x * k, x * y * k - z * s, x * z * k + y * s, x * y * k + z * s, c + y * y * k, y * z * k - x * s, x * z * k - y * s, y * z * k + x * s, c + z * z * k] }

/** The arm or leg of each node (1 to 4; its lower half: 8 more), 0: trunk. In one limb only the bend side of the upper half and that of the lower half can touch. */
function limbs({ a, volume }) {
  const of = volume.bones.map((b) => (/^humerus/.test(b) ? 1 : /^(ulna|radius)/.test(b) ? 9 : /^(femur|patella)/.test(b) ? 3 : /^(shin|foot)/.test(b) ? 11 : 0)).map((v, i) => (v && volume.bones[i].endsWith('/1') ? v + 1 : v))
  return Uint8Array.from({ length: a.node.length / 3 }, (_, i) => { const s = Array(13).fill(0); for (let k = 0; k < 4; k++) s[of[a.bone[4 * i + k]]] += a.share[4 * i + k]; return s.indexOf(Math.max(...s)) })
}

/** file: what readHeadSdf gives. wasm: bytes. matrices: number of matrices of layerRig. */
/** loose: places where the soft tissue is looser than elsewhere: [{ at: [x, y, z] m at rest, radius, by }], for both sides. */
export async function createTissue({ file, wasm, matrices, tissue = TISSUE, loose = [] }) {
  const { a, volume } = file, n = a.node.length / 3, nt = a.tet.length / 4, x = (await WebAssembly.instantiate(wasm, {})).instance.exports
  const index = volume.bones.map((b) => boneIndex(b.replace(/\/1$/, ''), b.endsWith('/1') ? 1 : 0)), stuff = new Float32Array(9 * nt), quick = new Float32Array(nt), hold = Float32Array.from(a.firm, (h) => h * tissue.hold), work = 2 * volume.groups.length
  for (let t = 0; t < nt; t++) {
    const b = a.made[2 * t] / 255, m = a.made[2 * t + 1] / 255, mix = [[tissue.bone, b], [tissue.muscle, m], [tissue.other, 1 - b - m]], sum = (k) => mix.reduce((s, [q, w]) => s + q[k] * w, 0), g = a.group[t], l = Math.hypot(...a.fibre.subarray(3 * t, 3 * t + 3)) || 1
    stuff.set([sum('shear'), sum('bulk'), sum('tau'), g < 255 && l > 1 ? tissue.pull * m : 0, sum('density'), g < 255 ? g : 0, a.fibre[3 * t] / l, a.fibre[3 * t + 1] / l, a.fibre[3 * t + 2] / l], 9 * t); quick[t] = b * tissue.swing.bone + m * tissue.swing.muscle + (1 - b - m) * tissue.swing.other
    const at = [0, 1, 2].map((c) => [0, 1, 2, 3].reduce((s, k) => s + a.node[3 * a.tet[4 * t + k] + c] / 4, 0)); for (const l of loose) { const u = Math.min(1, Math.hypot(at[0] - l.at[0], at[1] - l.at[1], Math.abs(at[2]) - l.at[2]) / l.radius); quick[t] *= 1 - (1 - l.by) * (1 - u * u) ** 2 * (1 - m) }
  }
  const give = (d) => { const p = x.tissue_room(d.byteLength); new Uint8Array(x.memory.buffer, p, d.byteLength).set(new Uint8Array(d.buffer, d.byteOffset, d.byteLength)); return p }
  x.tissue_new(n, give(a.node), give(Uint8Array.from(a.bone, (b) => index[b])), give(a.share), give(hold), give(a.way ? Float32Array.from(a.way, (v, i) => (i % 4 === 3 ? v * tissue.hold : v)) : new Float32Array(4 * n)), nt, give(Uint32Array.from(a.tet)), give(stuff), work, matrices)
  if (a.skin) x.tissue_skin(give(Uint32Array.from(a.skin)), a.skin.length / 3, tissue.press, give(limbs(file)))
  x.tissue_slack(tissue.passive); x.tissue_swing(give(quick), tissue.swing.a, tissue.swing.b, tissue.swing.most)
  // Middle of the places that each bone holds, for start().
  const middle = new Float32Array(4 * matrices); for (let i = 0; i < n; i++) if (a.hold[i] < 65534) { const o = 4 * index[a.hold[i]]; for (let k = 0; k < 3; k++) middle[o + k] += a.node[3 * i + k]; middle[o + 3]++ }
  const unit = (palette, to) => { const k = 1 / Math.hypot(palette[0], palette[4], palette[8]); for (let i = 0; i < to.length; i++) to[i] = palette[i] * k; return to }
  const far = (p, len) => new Float32Array(x.memory.buffer, p, len)
  let deepAt = null
  return {
    nodes: n, tets: nt, index, groups: volume.groups,
    /** palette: 12 numbers for each matrix. The solver works at the size of the rest pose: places are in the world divided by the size of the person. work: 0 to 1 for each group and side (2 x group + left). */
    step(time, palette, work = null, { sub = 1, rounds = 2 } = {}) { unit(palette, far(x.tissue_matrices(), 12 * matrices)); if (work) far(x.tissue_work(), work.length).set(work); x.tissue_step(time, sub, rounds) },
    /** Begin in any pose: from rest in small steps, seen from the pelvis, then to the place of the person. No tetrahedron turns over on the way. */
    start(palette, steps = 60) {
      x.tissue_reset(); far(x.tissue_work(), work).fill(0)
      const M = unit(palette, new Float32Array(12 * matrices)), P = M.slice(0, 12), rel = new Float32Array(12 * matrices), quat = [], from = []
      for (let b = 0; b < matrices; b++) {
        const o = 12 * b; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) rel[o + 4 * r + c] = [0, 1, 2].reduce((s, k) => s + P[4 * k + r] * (M[o + 4 * k + c] - (c === 3 ? P[4 * k + 3] : 0)), 0)
        const c = middle.subarray(4 * b, 4 * b + 4), p = c[3] ? [c[0] / c[3], c[1] / c[3], c[2] / c[3]] : [0, 0, 0]; quat[b] = turnOf(rel, o); from[b] = [p, [0, 1, 2].map((r) => rel[o + 4 * r] * p[0] + rel[o + 4 * r + 1] * p[1] + rel[o + 4 * r + 2] * p[2] + rel[o + 4 * r + 3])]
      }
      for (let i = 1; i <= steps; i++) {
        const to = far(x.tissue_matrices(), 12 * matrices), u = i / steps
        for (let b = 0; b < matrices; b++) { const [axis, angle] = quat[b], [p, q] = from[b], R = about(axis, angle * u), t = p.map((v, k) => v + (q[k] - v) * u); for (let r = 0; r < 3; r++) to.set([R[3 * r], R[3 * r + 1], R[3 * r + 2], t[r] - R[3 * r] * p[0] - R[3 * r + 1] * p[1] - R[3 * r + 2] * p[2]], 12 * b + 4 * r) }
        x.tissue_step(1 / 60, 1, 4)
      }
      far(x.tissue_matrices(), 12).set(P); x.tissue_turn()
    },
    /** Only the bones and the swing: enough for skin and clothes, and much less work than step(). first: the bones jump to this pose. After it, start() before the next step(). */
    follow(time, palette, first = false) { unit(palette, far(x.tissue_matrices(), 12 * matrices)); x.tissue_follow(time, first) },
    /** How far each node swings from its place, m. */
    way: () => far(x.tissue_way(), 3 * n),
    /** Distance of each node at rest to the nearest node in a bone, m. */
    deep: () => far(x.tissue_deep(), n).slice(),
    /** Another body: how many times deeper its soft tissue is at each node, 1 for the body of the file. */
    deeper(by) { deepAt ??= x.tissue_room(4 * n); far(deepAt, n).set(by); x.tissue_deeper(deepAt) },
    places: () => far(x.tissue_places(), 3 * n), plain: () => far(x.tissue_base(), 3 * n), reset: () => x.tissue_reset(),
    /** Skin in skin at the start of the last step: number of nodes, deepest in m. */
    met: () => [...far(x.tissue_met(), 2)],
    check() { const [least, turned, volume, plainLeast, plainTurned, plainVolume, off, refused] = far(x.tissue_check(), 8); return { least, turned, volume, off, refused, plain: { least: plainLeast, turned: plainTurned, volume: plainVolume } } },
  }
}
