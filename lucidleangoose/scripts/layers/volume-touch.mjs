// Skin in skin, measured apart from the solver: node scripts/layers/volume-touch.mjs <volume.bin> <poses.json> [press ...]   (WASM=<file> for another build)
// A point 0.5 mm over a node of the skin lies in the body when the winding number of the whole skin there is 1. Depth: distance to the nearest triangle of skin that looks the other way and does not have the node itself.
// The record says why the count of the solver (tissue.met()) is not enough: docs/people-body/body-sdf.md, "The tissue volume".
import { readFileSync } from 'node:fs'
import { readHeadSdf } from '../../src/engine/characters/skin-shell.js'
import { COUNT } from '../../src/engine/characters/layer-rig.js'
import { createTissue, TISSUE } from '../../src/engine/characters/tissue.js'
import { POSES, poser, restOf } from './body-poses.mjs'
const root = new URL('../../', import.meta.url), bytes = (f) => { const b = readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }, [volume, poses, ...presses] = process.argv.slice(2)
const file = await readHeadSdf(bytes(volume)), bones = await readHeadSdf(bytes(new URL('public/characters/ana-body-bones.bin', root))), pose = poser(bones.rest, restOf(poses)), { node: R, skin: sk } = file.a
const at = (p, i) => [p[3 * i], p[3 * i + 1], p[3 * i + 2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], long = (a) => Math.sqrt(dot(a, a))
const tris = Array.from({ length: sk.length / 3 }, (_, t) => [sk[3 * t], sk[3 * t + 1], sk[3 * t + 2]]), on = [...new Set(sk)]
/** Distance from p to a triangle. */
function toTriangle(p, a, b, c) {
  const n = cross(sub(b, a), sub(c, a)), l = long(n) || 1, inside = [[a, b], [b, c], [c, a]].every(([u, v]) => dot(cross(sub(v, u), sub(p, u)), n) >= 0); if (inside) return Math.abs(dot(sub(p, a), n)) / l
  return Math.min(...[[a, b], [b, c], [c, a]].map(([u, v]) => { const e = sub(v, u), t = Math.max(0, Math.min(1, dot(sub(p, u), e) / (dot(e, e) || 1))); return long(sub(p, [u[0] + t * e[0], u[1] + t * e[1], u[2] + t * e[2]])) }))
}
export function touching(x) {
  const T = tris.map((t) => t.map((i) => at(x, i))), face = T.map((t) => cross(sub(t[1], t[0]), sub(t[2], t[0]))), out = new Map(); T.forEach((t, k) => { const c = face[k]; for (const i of tris[k]) { const o = out.get(i) ?? [0, 0, 0]; out.set(i, o.map((v, r) => v + c[r])) } })
  const list = []
  for (const i of on) {
    const n = out.get(i), l = long(n) || 1, own = at(x, i), p = own.map((v, r) => v + (0.0005 * n[r]) / l); let w = 0
    for (const t of T) { const A = sub(t[0], p), B = sub(t[1], p), C = sub(t[2], p), a = long(A), b = long(B), c = long(C); w += Math.atan2(dot(A, cross(B, C)), a * b * c + dot(A, B) * c + dot(B, C) * a + dot(C, A) * b) / (2 * Math.PI) }
    if (w < 0.5) continue
    const rest = at(R, i); let depth = 9; T.forEach((t, k) => { if (!tris[k].includes(i) && dot(face[k], n) < 0) depth = Math.min(depth, toTriangle(own, ...t)) }); list.push({ i, rest: rest.map((v) => Math.round(1000 * v)), depth })
  }
  return list
}
const place = ([x, y, z]) => (y > 1200 && Math.abs(z) > 110 ? 'armpit' : y > 1000 ? 'trunk' : y > 850 ? (x > 30 ? 'groin and belly' : 'seat and crotch') : y > 640 ? 'thighs' : y > 380 ? 'knees' : 'lower legs')
for (const press of presses.length ? presses.map(Number) : [1e-6, TISSUE.press]) {
  const body = await createTissue({ file, wasm: readFileSync(process.env.WASM ?? new URL('public/characters/tissue.wasm', root)), matrices: COUNT, tissue: { ...TISSUE, press } })
  let before = new Set() // nodes in a sharp crease that the test sees as inside already at rest
  for (const name of ['standing', ...Object.keys(POSES)]) {
    if (process.env.ONLY && !['standing', ...process.env.ONLY.split('|')].includes(name)) continue
    body.reset(); let ms = 0; for (let i = 1; i <= 90; i++) { const u = Math.min(1, i / 60), M = pose(POSES[name] ?? {}, u * u * (3 - 2 * u)), t = process.cpuUsage(); body.step(1 / 60, M, null, { rounds: +(process.env.ROUNDS ?? 2) }); const q = process.cpuUsage(t); ms += (q.user + q.system) / 9e4 }
    const all = touching(Float32Array.from(body.places())); if (name === 'standing') before = new Set(all.map((q) => q.i)); const list = all.filter((q) => !before.has(q.i)), regions = {}; for (const { rest, depth } of list) { const r = (regions[place(rest)] ??= [0, 0]); r[0]++; r[1] = Math.max(r[1], Math.round(1e4 * depth) / 10) }
    if (process.env.LIST) for (const q of [...list].sort((a, b) => b.depth - a.depth).slice(0, +process.env.LIST)) console.log('  ', q.rest.join(' '), (1000 * q.depth).toFixed(1), 'mm, held', file.a.hold[q.i] < 65534); const k = body.check(); console.log('press', press, name.padEnd(22), String(list.length).padStart(4), 'nodes in skin, more than 2 mm:', String(list.filter((q) => q.depth > 0.002).length).padStart(3), 'deepest', (1000 * Math.max(0, ...list.map((q) => q.depth))).toFixed(1), 'mm', JSON.stringify(regions), 'least', k.least.toFixed(3), 'volume', k.volume.toFixed(3), 'off', (1000 * k.off).toFixed(1), 'ms', ms.toFixed(1))
  }
}
