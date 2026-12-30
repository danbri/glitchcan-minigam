// The tissue volume of a person: tetrahedra from the bones to the skin, one way. The solver is a compute shader (tissue-gpu.js); without a GPU, for tests and scripts: tissue-solve.js. Data: scripts/layers/volume.py.
// Record, values and faults: docs/people-body/body-sdf.md, "The tissue volume".
import { boneIndex } from './layer-rig.js'
import { tissueReference, tissueTables } from './tissue-solve.js'

/** Pa, s, kg/m3. Soft tissue at rest is nearly at constant volume: bulk is many times shear. */
export const TISSUE = Object.freeze({
  bone: { shear: 40000, bulk: 4e5, tau: 0.01, density: 1500 },
  muscle: { shear: 3500, bulk: 2.5e5, tau: 0.02, density: 1060 },
  other: { shear: 1500, bulk: 1.5e5, tau: 0.02, density: 940 },
  pull: 150000, // fibres of a muscle that works, at full work
  passive: .5, // of that, for each part of its length that a muscle at rest is too long
  // Calf of runners, Behling 2021, https://doi.org/10.1371/journal.pone.0256296: 10.5 Hz, decay of the power 60.7 1/s. Here for every region.
  wobble: { hz: 10.5, decay: 60.7, most: 0.012 },
  press: 20000, // N/m: a node of the skin that is in other skin
  hold: 40000, // N/m: a node in a bone to its place
})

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

/** file: what readHeadSdf gives. matrices: number of matrices of layerRig. -> the tables of the solver and the values it works with. */
export function tissueSetup(file, matrices, tissue = TISSUE) {
  const { a, volume } = file, n = a.node.length / 3, nt = a.tet.length / 4, index = volume.bones.map((b) => boneIndex(b.replace(/\/1$/, ''), b.endsWith('/1') ? 1 : 0)), stuff = new Float32Array(9 * nt)
  for (let t = 0; t < nt; t++) {
    const b = a.made[2 * t] / 255, m = a.made[2 * t + 1] / 255, mix = [[tissue.bone, b], [tissue.muscle, m], [tissue.other, 1 - b - m]], sum = (k) => mix.reduce((s, [q, w]) => s + q[k] * w, 0), g = a.group[t], l = Math.hypot(...a.fibre.subarray(3 * t, 3 * t + 3)) || 1
    stuff.set([sum('shear'), sum('bulk'), sum('tau'), g < 255 && l > 1 ? tissue.pull * m : 0, sum('density'), g < 255 ? g : 0, a.fibre[3 * t] / l, a.fibre[3 * t + 1] / l, a.fibre[3 * t + 2] / l], 9 * t)
  }
  const tables = tissueTables({ node: a.node, bone: Uint8Array.from(a.bone, (b) => index[b]), share: a.share, hold: Float32Array.from(a.firm, (h) => h * tissue.hold), way: a.way ? Float32Array.from(a.way, (v, i) => (i % 4 === 3 ? v * tissue.hold : v)) : new Float32Array(4 * n), tet: Uint32Array.from(a.tet), stuff, skin: Uint32Array.from(a.skin ?? []), limb: limbs(file), matrices, muscles: 2 * volume.groups.length })
  // The wave model retains its distance to pinned nodes. Only the passive
  // shear energy uses the resolved tissue thickness to the bone surface.
  if (a.support) {
    if (a.support.length !== n) throw Error("Mismatched tissue support cache")
    tables.support = a.support
  }
  return { tables, index, values: { slack: tissue.passive, press: tissue.press, beat: [2 * Math.PI * tissue.wobble.hz, tissue.wobble.decay / 2, tissue.wobble.most] } }
}
/** Rest-position sums and counts, shared by both settling implementations. */
export function tissueCentres({ a }, matrices, index) {
  const middle = new Float32Array(4 * matrices)
  for (let i = 0; i < a.node.length / 3; i++) if (a.hold[i] < 65534) {
    const o = 4 * index[a.hold[i]]
    for (let k = 0; k < 3; k++) middle[o + k] += a.node[3 * i + k]
    middle[o + 3]++
  }
  return middle
}

/** Rest pivot and parent frame for the tissue-bearing parts of the rig.
 * Interpolate local turns, preserving the shared joint along the arc.
 * For the axial fields without a joint, use the centre of attachment. */
export function tissueChain(file, matrices, index, joints) {
  const chain = tissueCentres(file, matrices, index)
  for (let i = 0; i < chain.length; i += 4) {
    for (let k = 0; k < 3; k++) chain[i+k] /= Math.max(1,chain[i+3])
    chain[i+3] = 0
  }
  const joint = (b, parent, pivot = b) => chain.set([...joints[pivot], parent], 4*b)
  joint(1,0)
  for (const side of [0,1]) {
    const arm=boneIndex('humerus',side), leg=boneIndex('femur',side)
    joint(arm,1)
    for (const bone of ['ulna','radius']) joint(boneIndex(bone,side),arm,arm+1)
    for (const bone of ['clavicle','scapula']) chain[4*boneIndex(bone,side)+3]=1
    joint(leg,0)
    joint(leg+1,leg)
    joint(leg+2,leg+1)
    joint(boneIndex('patella',side),leg,leg+1)
  }
  return chain
}

/** solver: makes the solver from tables and values; tissueReference, or that of tissue-gpu.js. */
export function createTissue({ file, matrices, tissue = TISSUE, solver = tissueReference, setup = tissueSetup(file, matrices, tissue) }) {
  const { a, volume } = file, n = a.node.length / 3, { tables, index, values } = setup, x = solver(tables, values), none = new Float32Array(tables.muscles)
  const middle = tissueCentres(file, matrices, index)
  const unit = (palette, to) => { const k = 1 / Math.hypot(palette[0], palette[4], palette[8]); for (let i = 0; i < to.length; i++) to[i] = palette[i] * k; return to }
  return {
    nodes: n, tets: tables.T, solver: x, index, groups: volume.groups,
    /** palette: 12 numbers for each matrix. The solver works at the size of the rest pose: places are in the world divided by the size of the person. work: 0 to 1 for each group and side (2 x group + left). */
    step(time, palette, work = null, { rounds = 2, recruitment = null } = {}) { if (work) x.work.set(work); x.step(time, unit(palette, new Float32Array(12 * matrices)), rounds, recruitment) },
    /** Begin in any pose: from rest in small steps, seen from the pelvis, then to the place of the person. No tetrahedron turns over on the way. */
    start(palette, steps = 60) { for (const go of this.starting(palette, steps)) go() },
    /** The same as a list of small jobs, for a page that does some of them in each picture. */
    starting(palette, steps = 60) {
      const M = unit(palette, new Float32Array(12 * matrices)), P = M.slice(0, 12), rel = new Float32Array(12 * matrices), quat = [], from = []
      for (let b = 0; b < matrices; b++) {
        const o = 12 * b; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) rel[o + 4 * r + c] = [0, 1, 2].reduce((s, k) => s + P[4 * k + r] * (M[o + 4 * k + c] - (c === 3 ? P[4 * k + 3] : 0)), 0)
        const c = middle.subarray(4 * b, 4 * b + 4), p = c[3] ? [c[0] / c[3], c[1] / c[3], c[2] / c[3]] : [0, 0, 0]; quat[b] = turnOf(rel, o); from[b] = [p, [0, 1, 2].map((r) => rel[o + 4 * r] * p[0] + rel[o + 4 * r + 1] * p[1] + rel[o + 4 * r + 2] * p[2] + rel[o + 4 * r + 3])]
      }
      const jobs = [() => { x.reset(); x.work.set(none) }]
      for (let i = 1; i <= steps; i++) jobs.push(() => {
        const to = new Float32Array(12 * matrices), u = i / steps
        for (let b = 0; b < matrices; b++) { const [axis, angle] = quat[b], [p, q] = from[b], R = about(axis, angle * u), t = p.map((v, k) => v + (q[k] - v) * u); for (let r = 0; r < 3; r++) to.set([R[3 * r], R[3 * r + 1], R[3 * r + 2], t[r] - R[3 * r] * p[0] - R[3 * r + 1] * p[1] - R[3 * r + 2] * p[2]], 12 * b + 4 * r) }
        x.step(1 / 60, to, 4)
      })
      jobs.push(() => x.turn(P)); return jobs
    },
    /** Of the reference only; the shader has read(). */
    places: () => x.show, plain: () => x.base, reset: () => x.reset(),
    /** Skin in skin at the start of the last step: number of nodes, deepest in m. */
    met: () => [...x.met], check: () => x.check(),
  }
}
