// Reads public/characters/ana-head-skin.bin in Node and measures the field against the mesh of the face: at rest, and with the face moved (the cage bends the
// field in straight pieces, the mesh has more points). node scripts/layers/head-check.mjs. Format of the file: docs/people-body/body-sdf.md.
import { readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { ANA_FACE } from './ana-face.mjs'
registerHooks({ resolve: (s, c, next) => next(s.split('?')[0], c), load: (u, c, next) => next(u, { ...c, format: u.endsWith('.js') ? 'module' : c.format }) })
const root = new URL('../../', import.meta.url), get = (f) => { const b = readFileSync(new URL(f, root)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
const { readHeadSdf } = await import(new URL('src/engine/characters/skin-shell.js', root)), { readBricks } = await import(new URL('src/engine/brick-sdf.js', root))
const { Face, unpack } = await import(new URL('docs/studies/faces/face.js', root)), { heal } = await import(new URL('docs/studies/faces/hair.js', root))
const file = await readHeadSdf(get('public/characters/ana-head-skin.bin')), skin = file.bodies[0], face = new Face(unpack(get('docs/studies/faces/face.bin')), unpack(get('docs/studies/faces/ana.bin')), ANA_FACE)
heal(face); face.pose()
const n = face.n, dup = face.common.a.dup, cage = file.a.cage, T = cage.length / 3, id = (i) => (i < n ? i : dup[i - n]), part = face.common.a.part, R = face.pos.slice(), N = face.nor.slice()
const line = (name, list) => { const s = [...list].sort((a, b) => a - b), at = (q) => (1000 * s[Math.min(s.length - 1, Math.floor(q * s.length))]).toFixed(3); console.log(name, 'mm: mean', (1000 * s.reduce((a, b) => a + b, 0) / s.length).toFixed(3), '95 %', at(0.95), '99 %', at(0.99), 'greatest', at(1)) }
const v3 = (a, i) => [a[3 * i], a[3 * i + 1], a[3 * i + 2]], sub = (a, b) => a.map((v, k) => v - b[k]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const outer = Array.from({ length: n }, (_, i) => i).filter((i) => !part[i] && R[3 * i + 1] > 1.45), inner = Array.from({ length: n }, (_, i) => i).filter((i) => part[i])
line('at rest, skin that is seen, ' + outer.length + ' points', outer.map((i) => Math.abs(readBricks(skin, v3(R, i))))); line('at rest, inside of mouth and eye sockets, ' + inner.length + ' points', inner.map((i) => Math.abs(readBricks(skin, v3(R, i)))))
// In motion only the points that the field draws: the thin places (file.a.band) are the mesh itself.
const corner = new Set(Array.from(cage, id)), asMesh = new Set(Array.from(file.a.band, id).filter((i) => !corner.has(i))), drawn = outer.filter((i) => !asMesh.has(i)); console.log('points of the seen skin that stay mesh and are not in the numbers for motion:', outer.length - drawn.length)
// Each point of the mesh in its nearest cage triangle: weights and height.
const cell = new Map(), H = 0.006, key = (p) => p.map((v) => Math.floor(v / H)).join(); for (let t = 0; t < T; t++) { const q = [0, 1, 2].map((k) => v3(R, id(cage[3 * t + k]))), lo = [0, 1, 2].map((k) => Math.floor((Math.min(q[0][k], q[1][k], q[2][k]) - 0.002) / H)), hi = [0, 1, 2].map((k) => Math.floor((Math.max(q[0][k], q[1][k], q[2][k]) + 0.002) / H)); for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const c = [x, y, z].join(); cell.has(c) ? cell.get(c).push(t) : cell.set(c, [t]) } }
const bind = drawn.map((i) => { const p = v3(R, i); let best = null, low = 1; for (const t of cell.get(key(p)) ?? []) { const [a, b, c] = [0, 1, 2].map((k) => v3(R, id(cage[3 * t + k]))), e = sub(b, a), f = sub(c, a), w = sub(p, a), ee = dot(e, e), ef = dot(e, f), ff = dot(f, f), D = ee * ff - ef * ef; let u = (ff * dot(w, e) - ef * dot(w, f)) / D, v = (ee * dot(w, f) - ef * dot(w, e)) / D; u = Math.max(0, u); v = Math.max(0, v); if (u + v > 1) { const s = u + v; u /= s; v /= s } const d = Math.hypot(...sub(p, a.map((x, k) => x + u * e[k] + v * f[k]))); if (d < low) { low = d; best = [t, 1 - u - v, u, v] } } if (!best) return null; const at = (A, k) => [0, 1, 2].reduce((s, q) => s + best[1 + q] * A[3 * id(cage[3 * best[0] + q]) + k], 0); return { i, best, high: dot(sub(p, [0, 1, 2].map((k) => at(R, k))), [0, 1, 2].map((k) => at(N, k))) } }).filter(Boolean)
for (const [name, set] of [['smile', { zygomaticusMajor: 0.9, oculiOrbital: 0.5 }], ['jaw open', { openers: 1 }], ['brows up', { frontalisInner: 1, frontalisOuter: 1 }], ['anger', { corrugator: 1, levatorLabii: 0.7, orisOuter: 0.6 }]]) {
  for (const k of face.ids) face.set(k, set[k] ?? 0); for (let i = 0; i < 90; i++) face.step(1 / 60); face.pose()
  let far = 0; for (const i of outer) far = Math.max(far, Math.hypot(...sub(v3(face.pos, i), v3(R, i))))
  line(name + ' (skin moves up to ' + (1000 * far).toFixed(1) + ' mm), field against mesh', bind.map(({ i, best, high }) => Math.hypot(...[0, 1, 2].map((k) => [0, 1, 2].reduce((s, q) => s + best[1 + q] * (face.pos[3 * id(cage[3 * best[0] + q]) + k] + high * face.nor[3 * id(cage[3 * best[0] + q]) + k]), 0) - face.pos[3 * i + k]))))
}
