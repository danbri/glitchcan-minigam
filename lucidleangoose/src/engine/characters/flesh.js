// Soft tissue of the body layers: fat, the fascia sheet round the muscles, muscle and the tissue between, as tetrahedra from bone to
// skin. The bones lead and the tissue follows: no force goes back to the skeleton or to its learned skills.
//   const flesh = await createFlesh({ mesh, wasm, matrices: COUNT })     // public/characters/ana-flesh.bin and flesh.wasm (flesh/, Rust)
//   const tissue = { nodes: flesh.nodes, bind: bindSurfaces(flesh, layerSurfaces(file)) }   // for layer-gpu.js
//   const shift = flesh.step(dt, palette, muscleWork(...))               // palette: all matrices of layer-rig.js
// Method, values and their sources, measurements, faults: docs/people-body/body-layers.md.
import { boneIndex } from './layer-rig.js'

/**
 * Pa, seconds, kg/m3, N/m. shear and bulk: small strain moduli. tau: viscous time. Chosen inside published ranges, see the record; not fitted to a
 * person. bulk is far below that of water, so the volume is kept by measurement and not by assumption.
 */
export const TISSUE = Object.freeze({
  fat: { shear: 1200, bulk: 1.2e5, tau: .006, density: 920 },
  fascia: { shear: 2000, bulk: 1.2e5, tau: .004, density: 1050 }, // loose tissue of the sheet: the muscles slide under it
  muscle: { shear: 3500, bulk: 3e5, tau: .008, density: 1060 },
  other: { shear: 2500, bulk: 2e5, tau: .008, density: 1030 },
  bone: { shear: 60000, bulk: 1e6, tau: 0, density: 1500 },
  pull: 250000, // greatest active stress of muscle
  tendon: 4e6, // stiffness along the last part of a muscle, to its bone
  cord: 4000, // N/m, one line of tendon from the end of a muscle to bone
  line: { fascia: 900, skin: 180 }, // membrane stiffness, stretch only, from 2 % on
})

const KIND = { u1: Uint8Array, i1: Int8Array, i2: Int16Array, u2: Uint16Array }
export function readFlesh(buffer) {
  const view = new DataView(buffer)
  if (view.getUint32(0) !== 0x4c474631) throw Error('Not a tissue file')
  const size = view.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 8, size))), a = {}
  for (const [name, [offset, length, type]] of Object.entries(head.arrays)) a[name] = new KIND[type](buffer, 8 + size + offset, length)
  return { ...head, arrays: a, rest: Float32Array.from(a['node.p'], (v) => v / 2e4), tets: Uint32Array.from(a['tet.i']) }
}

/** The ends of each muscle are tendon: 1 for a tetrahedron in the first or last part of the length along the fibres. */
export function tendonEnds(mesh, part = .14) {
  const { tets, rest } = mesh, { 'tet.muscle': muscle, 'tet.fibre': fibre } = mesh.arrays, n = muscle.length, end = new Uint8Array(n), groups = new Map()
  for (let t = 0; t < n; t++) if (muscle[t] < 65535 && (fibre[3 * t] || fibre[3 * t + 1] || fibre[3 * t + 2])) groups.set(muscle[t], [...(groups.get(muscle[t]) ?? []), t])
  for (const list of groups.values()) {
    const axis = [0, 1, 2].map((k) => list.reduce((s, t) => s + fibre[3 * t + k], 0)), l = Math.hypot(...axis) || 1
    const at = list.map((t) => [0, 1, 2].reduce((s, k) => s + axis[k] / l * (rest[3 * tets[4 * t] + k] + rest[3 * tets[4 * t + 1] + k] + rest[3 * tets[4 * t + 2] + k] + rest[3 * tets[4 * t + 3] + k]) / 4, 0))
    const lo = Math.min(...at), hi = Math.max(...at)
    list.forEach((t, i) => { if (at[i] < lo + part * (hi - lo) || at[i] > hi - part * (hi - lo)) end[t] = 1 })
  }
  return end
}

/**
 * Tendons: from each node at the end of a muscle to a node on bone that lies beyond it. They only resist stretch.
 * The bone is the nearest one in that direction, which is not always the true insertion: a long tendon over a joint is cut short here.
 */
export function tendons(mesh, end, reach = .09) {
  const { tets, rest } = mesh, { 'tet.muscle': muscle, 'tet.fibre': fibre, 'node.on': on } = mesh.arrays, main = mesh.arrays['node.b'], bone = [], out = new Map()
  // The forearm hangs 3 cm from the hip: no tendon goes from one to the other.
  const ARM = new Set([2, 3, 4, 8, 9, ...Array.from({ length: 28 }, (_, i) => 17 + i), ...['radius', 'ulna'].flatMap((k) => [boneIndex(k, 0), boneIndex(k, 1)])]), arm = (i) => rest[3 * i + 1] < 1.2 && ARM.has(on[i] < 65534 ? boneIndex(...mesh.links[on[i]]) : main[4 * i]), middle = new Map()
  for (let i = 0; i < on.length; i++) if (on[i] < 65534) bone.push(i)
  const centre = (t) => [0, 1, 2].map((c) => (rest[3 * tets[4 * t] + c] + rest[3 * tets[4 * t + 1] + c] + rest[3 * tets[4 * t + 2] + c] + rest[3 * tets[4 * t + 3] + c]) / 4)
  for (let t = 0; t < muscle.length; t++) if (muscle[t] < 65535) { const m = middle.get(muscle[t]) ?? [0, 0, 0, 0], c = centre(t); middle.set(muscle[t], [m[0] + c[0], m[1] + c[1], m[2] + c[2], m[3] + 1]) }
  for (let t = 0; t < muscle.length; t++) {
    if (!end[t]) continue
    const m = middle.get(muscle[t]), c = centre(t), away = Math.sign([0, 1, 2].reduce((s, k) => s + (c[k] - m[k] / m[3]) * fibre[3 * t + k], 0)) || 1
    for (let k = 0; k < 4; k++) {
      const i = tets[4 * t + k], key = i * 65536 + muscle[t]
      if (on[i] < 65535 || out.has(key)) continue
      let best = -1, low = reach
      for (const j of bone) {
        if (arm(i) !== arm(j)) continue
        const d = [0, 1, 2].map((a) => rest[3 * j + a] - rest[3 * i + a]), l = Math.hypot(...d), along = away * (d[0] * fibre[3 * t] + d[1] * fibre[3 * t + 1] + d[2] * fibre[3 * t + 2]) / 127
        const cost = l * (1.6 - along / (l || 1))
        if (along > .25 * l && cost < low) { low = cost; best = j }
      }
      if (best >= 0) out.set(key, [i, best])
    }
  }
  return [...out.values()]
}

/** mesh, wasm: bytes. matrices: number of matrices in the palette. */
export async function createFlesh({ mesh: bytes, wasm, matrices, tissue = TISSUE, sub = 8 }) {
  const mesh = readFlesh(bytes), a = mesh.arrays, n = mesh.rest.length / 3, nt = mesh.tets.length / 4, x = (await WebAssembly.instantiate(wasm, {})).instance.exports
  const share = Float32Array.from(a['node.w'], (v) => v / 255), bone = a['node.b'].slice(), on = new Uint16Array(n), stuff = new Float32Array(9 * nt), density = new Float32Array(nt), end = tendonEnds(mesh)
  for (let i = 0; i < n; i++) {
    const f = a['node.on'][i]; on[i] = f
    if (f < 65534) { const [link, left] = mesh.links[f]; bone.set([boneIndex(link, left), 0, 0, 0], 4 * i); share.set([1, 0, 0, 0], 4 * i) }
  }
  for (let t = 0; t < nt; t++) {
    const kind = a['tet.kind'][t], b = a['tet.bone'][t] / 255, m = a['tet.share'][t] / 255, has = kind === 0 && a['tet.muscle'][t] < 65535 && m > .05
    const mix = kind === 2 ? [[tissue.fat, 1]] : kind === 1 ? [[tissue.fascia, 1]] : [[tissue.bone, b], [tissue.muscle, m * (1 - b)], [tissue.other, Math.max(0, (1 - m) * (1 - b))]]
    const sum = (k) => mix.reduce((s, [q, w]) => s + q[k] * w, 0)
    density[t] = sum('density')
    stuff.set([sum('shear'), sum('bulk'), sum('tau'), has ? (end[t] ? tissue.tendon : tissue.pull) * m : 0, has && end[t] ? 1 : 0, has ? a['tet.muscle'][t] : 0, ...a['tet.fibre'].subarray(3 * t, 3 * t + 3)].map((v, k) => (k > 5 ? v / 127 : v)), 9 * t)
  }
  // Lines on the edges of the skin and the fascia. A line with half of two triangles beside it is E t × width / length, about 0.87 E t (N/m).
  const ends = [], stiff = []
  for (const [name, k] of Object.entries(tissue.line)) {
    const seen = new Set(), tri = a[name + '.i']
    for (let j = 0; j < tri.length; j += 3) for (const [p, q] of [[tri[j], tri[j + 1]], [tri[j + 1], tri[j + 2]], [tri[j + 2], tri[j]]]) { const key = Math.min(p, q) * 65536 + Math.max(p, q); if (!seen.has(key)) { seen.add(key); ends.push(p, q); stiff.push(.87 * k) } }
  }
  const cords = tendons(mesh, end)
  for (const [p, q] of cords) { ends.push(p, q); stiff.push(tissue.cord) }
  const give = (data) => { const p = x.flesh_room(data.byteLength); new Uint8Array(x.memory.buffer, p, data.byteLength).set(new Uint8Array(data.buffer, data.byteOffset, data.byteLength)); return p }
  x.flesh_new(n, give(mesh.rest), give(bone), give(share), give(on), nt, give(mesh.tets), give(stuff), give(density), stiff.length, give(Uint32Array.from(ends)), give(Float32Array.from(stiff)), 2 * mesh.muscles, matrices)
  const far = (p, len) => new Float32Array(x.memory.buffer, p, len)
  return {
    mesh, nodes: n, tets: nt, ends: end, stuff, sub, cords,
    /** palette: 12 numbers for each matrix. work: 0 to 1 for each muscle, below 0 counts as 0. Returns 4 numbers for each node: the distance from the skinned place (m). */
    step(dt, palette, work) {
      far(x.flesh_matrices(), 12 * matrices).set(palette)
      if (work) { const w = far(x.flesh_work(), 2 * mesh.muscles); for (let i = 0; i < w.length; i++) w[i] = Math.max(0, work[i]) }
      x.flesh_step(dt, this.sub)
      return far(x.flesh_shift(), 4 * n)
    },
    /** 4 numbers for each node: place and inverse mass. */
    places: () => far(x.flesh_places(), 4 * n),
    reset: () => x.flesh_reset(),
    /** Smallest volume ratio of a tetrahedron, share that is turned over, total volume over rest, error that 99 % stay below. */
    check() { const [least, turned, volume, error] = far(x.flesh_check(), 4); return { least, turned, volume, error } },
  }
}

/** Tie points of a surface to the four nodes of the tetrahedron that holds them, or of the nearest one. */
export function bindPoints(mesh, points) {
  const { rest, tets } = mesh, nt = tets.length / 4, size = .03, cells = new Map(), key = (a, b, c) => (a + 64) * 65536 + (b + 64) * 256 + c + 64, inverse = new Float32Array(12 * nt)
  for (let t = 0; t < nt; t++) {
    const p = [0, 1, 2, 3].map((k) => [0, 1, 2].map((c) => rest[3 * tets[4 * t + k] + c])), e = [1, 2, 3].map((k) => p[k].map((v, c) => v - p[0][c]))
    const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], r = [cross(e[1], e[2]), cross(e[2], e[0]), cross(e[0], e[1])], det = e[0][0] * r[0][0] + e[0][1] * r[0][1] + e[0][2] * r[0][2]
    inverse.set([...r.flat().map((v) => v / det), ...p[0]], 12 * t)
    const lo = [0, 1, 2].map((c) => Math.floor((Math.min(...p.map((q) => q[c])) - .006) / size)), hi = [0, 1, 2].map((c) => Math.floor((Math.max(...p.map((q) => q[c])) + .006) / size))
    for (let a = lo[0]; a <= hi[0]; a++) for (let b = lo[1]; b <= hi[1]; b++) for (let c = lo[2]; c <= hi[2]; c++) { const k = key(a, b, c), list = cells.get(k); if (list) list.push(t); else cells.set(k, [t]) }
  }
  const n = points.length / 3, node = new Uint16Array(4 * n), share = new Uint8Array(4 * n), w = [0, 0, 0, 0]
  for (let i = 0; i < n; i++) {
    const x = points[3 * i], y = points[3 * i + 1], z = points[3 * i + 2], list = cells.get(key(Math.floor(x / size), Math.floor(y / size), Math.floor(z / size)))
    let best = -1, low = -.8, keep = null
    for (const t of list ?? []) {
      const o = 12 * t, a = x - inverse[o + 9], b = y - inverse[o + 10], c = z - inverse[o + 11]
      for (let k = 0; k < 3; k++) w[k + 1] = inverse[o + 3 * k] * a + inverse[o + 3 * k + 1] * b + inverse[o + 3 * k + 2] * c
      w[0] = 1 - w[1] - w[2] - w[3]
      const least = Math.min(...w)
      if (least > low) { low = least; best = t; keep = w.slice() }
      if (least >= -1e-4) break
    }
    if (best < 0) continue // head, hands, feet: no soft tissue
    const s = keep.map((v) => Math.max(0, v)), sum = s[0] + s[1] + s[2] + s[3]
    for (let k = 0; k < 4; k++) { node[4 * i + k] = tets[4 * best + k]; share[4 * i + k] = Math.round(255 * s[k] / sum) }
  }
  return { node, share }
}
/** For layer-gpu.js. Bones and discs do not move with the tissue. */
export const bindSurfaces = (flesh, surfaces, names = ['skin', 'underwear', 'fat', 'muscle', 'sheet']) => Object.fromEntries(names.map((k) => [k, bindPoints(flesh.mesh, surfaces[k].position)]))
