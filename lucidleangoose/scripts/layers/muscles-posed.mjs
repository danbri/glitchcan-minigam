// Surface points of the muscles in poses, as the app places them (tissue volume, quiet), for muscles-posed.py: node scripts/layers/muscles-posed.mjs <folder of a body: scripts/sdf-body, src> <out folder> <muscles.bin> <volume.bin>
// Poses: her left arm to the side at 0, 90, 120, 150, 160 degrees; the test poses knee, sit, bend, overhead. Written: <pose>.json (shapes of the skin), <pose>-points.json: { group: [x, y, z, x0, y0, z0, ...] }, mm, posed and at rest. PLAIN=1: the bones only, without the tissue. CORNERS=1: the corners of the cells instead of the points, for join-check.py.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { readHeadSdf } from '../../src/engine/characters/skin-shell.js'
import { COUNT, layerRig } from '../../src/engine/characters/layer-rig.js'
import { createTissue, TISSUE } from '../../src/engine/characters/tissue.js'
import { tissueCarrier } from '../../src/engine/characters/tissue-bind.js'
import { broadBack } from '../../src/engine/characters/broad-back.js'
import { restOf } from './body-poses.mjs'
const root = new URL('../../', import.meta.url), bytes = (f) => { const b = readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }, [body, out, muscles, volume] = process.argv.slice(2), from = (f) => import(pathToFileURL(resolve(body, 'scripts/sdf-body', f)))
mkdirSync(out, { recursive: true }); const { matricesOf, shapesIn } = await from('shapes.mjs'), { POSES: P } = await from('poses.mjs')
const POSES = { ...Object.fromEntries([0, 90, 120, 150, 160].map((a) => ['arm' + a, { 'upper/1': [a, 0, 0] }])), knee: P.knee, sit: P.sit, bend: P.bend, overhead: P.overhead }
const bones = await readHeadSdf(bytes(new URL('public/characters/ana-body-bones.bin', root))), rig = layerRig(bones.rest, restOf(new URL('scripts/layers/ana-poses.json', root)))
const m = await readHeadSdf(bytes(muscles)), v = await readHeadSdf(bytes(volume)), { corner, cell, bricks, bone } = m.a, share = Float32Array.from(m.a.share, (s, i) => s / [0, 1, 2, 3].reduce((q, k) => q + m.a.share[4 * (i >> 2) + k], 0)), { groups, band, lean } = m.muscles, nc = corner.length / 3
const tissue = await createTissue({ file: v, wasm: readFileSync(process.env.WASM ?? new URL('public/characters/tissue.wasm', root)), matrices: COUNT, tissue: { ...TISSUE, ...JSON.parse(process.env.TISSUE ?? '{}'), wobble: { ...TISSUE.wobble, hz: 0 } } }), carrier = tissueCarrier(v)
const rest = [1, -1].map((s) => { const p = new Float32Array(3 * nc), [side, low, high] = lean ?? [0, 0, 1]; for (let i = 0; i < nc; i++) { p.set(corner.subarray(3 * i, 3 * i + 3), 3 * i); p[3 * i + 2] = s * p[3 * i + 2] + side * Math.min(1, Math.max(0, (p[3 * i + 1] - low) / (high - low))) } return p })
const boneOf = [0, 1].map((l) => Uint8Array.from({ length: 4 * nc }, (_, i) => bone[8 * (i >> 2) + 4 * l + (i & 3)])), bound = rest.map((p, l) => carrier.bind(p, boneOf[l], share))
const back = rest.map((p, l) => (process.env.BACK === '0' ? { move() {} } : broadBack({ group: groups.find((g) => g.name === 'broad back'), cell, rest: p, bones: boneOf[l], shares: share, side: l ? -1 : 1 }))); if (back[0].ring) console.log('ring of the ribs', back[0].ring)
const matrices = (pose) => { const M = Float32Array.from(matricesOf(pose)); for (let i = 0; i < 28; i++) { const s = 12 * [2, 8, 3, 9][Math.floor(i / 7)]; M.copyWithin(12 * (17 + i), s, s + 12) } M.copyWithin(12 * 16, 12, 24); return rig(M).slice() }
// APP=<file>: { M: the matrices of the figure in the app } in place of the poses; the way there from the rest pose is a straight mix.
const app = process.env.APP && JSON.parse(readFileSync(process.env.APP)).M; if (app) { for (const k of Object.keys(POSES)) delete POSES[k]; POSES.app = {} }
const straight = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], mixed = (u) => { const M = Float32Array.from(app, (v, i) => straight[i % 12] * (1 - u) + v * u); for (let i = 0; i < 28; i++) { const s = 12 * [2, 8, 3, 9][Math.floor(i / 7)]; M.copyWithin(12 * (17 + i), s, s + 12) } M.copyWithin(12 * 16, 12, 24); return rig(M).slice() }
const part = (a, u) => (Array.isArray(a) ? a.map((q) => q * u) : a)
for (const [name, pose] of Object.entries(POSES)) {
  if (process.env.ONLY && !process.env.ONLY.split(' ').includes(name)) continue
  let M; tissue.reset(); for (let i = 1; i <= 60; i++) { const u = Math.min(1, i / 45); M = app ? mixed(u) : matrices(Object.fromEntries(Object.entries(pose).map(([k, a]) => [k, part(a, u)]))); tissue.step(1 / 60, M, null, { rounds: 4 }) }
  const x = tissue.places(), b = tissue.plain(); carrier.take(process.env.PLAIN ? null : Float32Array.from(x, (q, i) => q - b[i])); carrier.follow(M)
  const list = {}
  for (const l of [0, 1]) {
    const at = new Float32Array(4 * nc); for (let i = 0; i < nc; i++) for (let k = 0; k < 4; k++) { const s = share[4 * i + k]; if (!s) continue; const o = 12 * boneOf[l][4 * i + k], p = rest[l].subarray(3 * i, 3 * i + 3); for (let r = 0; r < 3; r++) at[4 * i + r] += s * (M[o + 4 * r] * p[0] + M[o + 4 * r + 1] * p[1] + M[o + 4 * r + 2] * p[2] + M[o + 4 * r + 3]) } // away from the volume: the bones
    carrier.move(bound[l], at)
    back[l].move(M, at)
    if (process.env.CORNERS) { writeFileSync(`${out}/${name}-corners${l}.f32`, at); writeFileSync(`${out}/${name}-matrices.f32`, M); if (l) continue; const at8 = [], u8 = [], who = []; groups.forEach((g, i) => { for (let q = g.first; q < g.first + g.count; q++) for (let n = 0; n < 729; n += 2) if (Math.abs(bricks[729 * q + n]) * band / 127 <= 0.0007) { at8.push(...cell.subarray(8 * q, 8 * q + 8)); u8.push(n % 9, Math.floor(n / 9) % 9, Math.floor(n / 81)); who.push(i) } }); for (const [k, v] of [['cells', Uint32Array.from(at8)], ['places', Float32Array.from(u8)], ['who', Uint8Array.from(who)], ['rest0', rest[0]], ['rest1', rest[1]]]) writeFileSync(`${out}/${k}.raw`, v); writeFileSync(out + '/groups.json', JSON.stringify(groups.map((g) => g.name))); continue }
    for (const g of groups) { const o = (list[g.name + (l ? '/1' : '')] = []); for (let q = g.first; q < g.first + g.count; q++) for (let n = 0; n < 729; n += 2) { const d = bricks[729 * q + n]; if (Math.abs(d) * band / 127 > 0.0007) continue; const u = [n % 9, Math.floor(n / 9) % 9, Math.floor(n / 81)].map((w) => w / 8), a = [0, 0, 0], r = [0, 0, 0]; for (let k = 0; k < 8; k++) { const w = (k & 1 ? u[0] : 1 - u[0]) * (k & 2 ? u[1] : 1 - u[1]) * (k & 4 ? u[2] : 1 - u[2]), c = cell[8 * q + k]; for (let e = 0; e < 3; e++) { a[e] += w * at[4 * c + e]; r[e] += w * rest[l][3 * c + e] } } o.push(...a.map((w) => +(1000 * w).toFixed(1)), ...r.map((w) => Math.round(1000 * w))) } }
  }
  if (!process.env.CORNERS) writeFileSync(`${out}/${name}-points.json`, JSON.stringify(list)); if (!app) writeFileSync(`${out}/${name}.json`, JSON.stringify(shapesIn(pose))); console.log(name, JSON.stringify(tissue.check()))
}
