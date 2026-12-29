// The thickness of the fat under the skin of Ana, for each point of the cage of ana-skin.bin: from the skin straight in to the first muscle, tendon or bone, in the rest pose.
// node scripts/sdf-body/fat.mjs [--dry]: writes the array `fat` (steps of 0.2 mm from the skin) into public/characters/ana-skin.bin and prints the thickness by region and the volume. Run it again after cage.mjs with skin, or when ana-body-muscles.bin or ana-body-bones.bin change.
// Record: docs/people-body/body-sdf.md, "Fat".
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync, gzipSync } from 'node:zlib'
import { openField } from '../layers/muscle-shape.mjs'
import { fleshOf } from '../layers/flesh.mjs'
const { min, max, abs, floor, hypot, round } = Math, XYZ = [0, 1, 2], here = (f) => new URL('../../public/characters/' + f, import.meta.url)
const STEP = 0.2, SKIN = 2, LEAST = 2.6, MOST = 45 // mm: unit of the array, thickness of the skin itself, least and greatest depth of the inner side of the fat
const file = process.env.ANA_SKIN ?? here('ana-skin.bin'), b = gunzipSync(readFileSync(file)), size = b.readUInt32LE(4), head = JSON.parse(b.subarray(8, 8 + size)), types = { Float32Array, Uint16Array, Int8Array, Uint8Array }
const get = (k) => { const [at, n, t] = head.arrays[k], T = types[t]; return new T(b.buffer.slice(b.byteOffset + 8 + size + at, b.byteOffset + 8 + size + at + n * T.BYTES_PER_ELEMENT)) }
const points = get('points'), cage = get('cage'), n = points.length / 12, P = Array.from({ length: n }, (_, i) => Array.from(points.subarray(12 * i, 12 * i + 3), (v) => v / 1000)), N = Array.from({ length: n }, (_, i) => Array.from(points.subarray(12 * i + 4, 12 * i + 7)))
const flesh = fleshOf(readFileSync(here('ana-body-muscles.bin'))), names = JSON.parse(gunzipSync(readFileSync(here('ana-body-bones.bin'))).subarray(8, 8 + gunzipSync(readFileSync(here('ana-body-bones.bin'))).readUInt32LE(4))).bodies.filter((q) => q.kind === 'bone' && q.name !== 'shod')
const bones = names.map((q) => ({ ...openField(here('ana-body-bones.bin'), q.name), pair: q.pair })), within = (f, p) => XYZ.every((k) => p[k] >= f.lo[k] && p[k] <= f.lo[k] + 8 * f.size[k] * f.h)
const firm = (p) => { const f = flesh([p[0], p[1], abs(p[2])]); if (f !== null && f < 0.0004) return true; return bones.some((q) => { const r = q.pair ? [p[0], p[1], abs(p[2])] : p; return within(q, r) && q.at(r) < 0.0004 }) }
const deep = P.map((p, i) => { for (let d = 0.001; d < MOST / 1000; d += 0.0005) if (firm(p.map((v, k) => v - N[i][k] * d))) return 1000 * d; return null })
const near = Array.from({ length: n }, () => new Set()); for (let t = 0; t < cage.length; t += 3) for (const [a, c] of [[0, 1], [1, 2], [2, 0]]) { near[cage[t + a]].add(cage[t + c]); near[cage[t + c]].add(cage[t + a]) }
// Where nothing firm was found, the thickness goes over from the points round it.
let fat = deep.map((d) => d), open = fat.filter((d) => d === null).length; const lost = open
for (let r = 0; r < 40 && open; r++) { const next = fat.map((d, i) => { if (d !== null) return d; const l = [...near[i]].map((j) => fat[j]).filter((v) => v !== null); return l.length ? l.reduce((s, v) => s + v, 0) / l.length : null }); fat = next; open = fat.filter((d) => d === null).length }
fat = fat.map((d) => max(LEAST, min(MOST, d ?? LEAST)))
// Even over the neighbours, but never far into what is firm.
for (let r = 0; r < 3; r++) fat = fat.map((d, i) => { const l = [...near[i]]; return max(LEAST, min((deep[i] ?? MOST) + 1, 0.5 * d + (0.5 * l.reduce((s, j) => s + fat[j], 0)) / max(1, l.length))) })
// The inner side may not turn over in a narrow place.
const at = (i, d) => P[i].map((v, k) => 1000 * v - N[i][k] * d), sub = (a, c) => a.map((v, k) => v - c[k]), cross = (a, c) => [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]], dot = (a, c) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2]
let turned = 0; for (let r = 0; r < 60; r++) { turned = 0; const less = new Set(); for (let t = 0; t < cage.length; t += 3) { const q = [0, 1, 2].map((k) => cage[t + k]), A = q.map((i) => at(i, 0)), B = q.map((i) => at(i, fat[i])), o = cross(sub(A[1], A[0]), sub(A[2], A[0])), w = cross(sub(B[1], B[0]), sub(B[2], B[0])); if (dot(o, w) < 0.04 * dot(o, o) && q.some((i) => fat[i] > LEAST)) { turned++; q.forEach((i) => less.add(i)) } } if (!turned) break; for (const i of less) fat[i] = max(LEAST, 0.9 * fat[i]) }
const out = Uint8Array.from(fat, (d) => min(255, round(d / STEP)))
// Volume between the skin and the inner side, and thickness by region.
const wedge = (a, c, d, e) => abs(dot(sub(c, a), cross(sub(d, a), sub(e, a)))) / 6; let volume = 0, area = 0
const region = (i) => { const [x, y, z0] = P[i], z = abs(z0), g = points[12 * i + 7] & 2, s = points[12 * i + 3], m = N[i]; if (g && s > 0.5) return y > 1.1 ? (m[0] > 0 ? 'upper arm front' : 'upper arm back') : 'forearm'; if (y < 0.1) return 'foot'; if (y < 0.46) return m[0] > 0 ? 'lower leg front' : 'calf'; if (y < 0.8) return m[0] > 0 ? 'thigh front' : 'thigh back'; if (y < 1) return m[0] < -0.4 ? 'seat' : abs(m[2]) > 0.6 ? 'hip' : 'lower belly'; if (y < 1.16) return m[0] > 0.5 ? 'belly' : m[0] < -0.4 ? 'loin' : 'flank'; return void x, void z, m[0] > 0 ? 'chest' : 'back' }
const by = new Map(); deep.forEach((d, i) => { const r = region(i); if (!by.has(r)) by.set(r, []); by.get(r).push([d === null ? null : max(0, d - SKIN), max(0, out[i] * STEP - SKIN)]) })
for (let t = 0; t < cage.length; t += 3) { const q = [0, 1, 2].map((k) => cage[t + k]).sort((x, y) => x - y), A = q.map((i) => at(i, SKIN)), B = q.map((i) => at(i, out[i] * STEP)); volume += wedge(B[0], B[1], B[2], A[2]) + wedge(B[0], B[1], A[1], A[2]) + wedge(B[0], A[0], A[1], A[2]); area += hypot(...cross(sub(A[1], A[0]), sub(A[2], A[0]))) / 2 }
const at2 = (l, v) => l.sort((x, y) => x - y)[floor(v * (l.length - 1))]
console.log('points', n, 'nothing firm within', MOST, 'mm:', lost, 'inner triangles still turned over:', turned)
for (const [r, l] of [...by].sort()) { const f = l.map((x) => x[1]), m = l.filter((x) => x[0] !== null).map((x) => x[0]); console.log(r.padEnd(18), 'fat mm: 10 %', at2(f, 0.1).toFixed(1), ' median', at2(f, 0.5).toFixed(1), ' 90 %', at2(f, 0.9).toFixed(1), ' measured median', m.length ? at2(m, 0.5).toFixed(1) : '-', ' points', l.length, ' filled', l.length - m.length) }
console.log('fat below the neck line, without the hands:', (volume / 1e6).toFixed(2), 'l =', (volume / 1e6 * 0.92).toFixed(1), 'kg; skin area', (area / 1e6).toFixed(2), 'm2')
if (!process.argv.includes('--dry')) {
  const old = Object.entries(head.arrays).filter(([k]) => k !== 'fat'), arrays = {}, blob = []; let to = 0
  const put = (k, d, count, t) => { const pad = (8 - (d.length % 8)) % 8; arrays[k] = [to, count, t]; blob.push(d, Buffer.alloc(pad)); to += d.length + pad }
  for (const [k, [from, count, t]] of old) put(k, b.subarray(8 + size + from, 8 + size + from + count * types[t].BYTES_PER_ELEMENT), count, t); put('fat', Buffer.from(out), out.length, 'Uint8Array')
  const text = Buffer.from(JSON.stringify({ ...head, arrays })), pad = Buffer.alloc((8 - (text.length % 8)) % 8, 32), start = Buffer.alloc(8); start.write('LGS1', 0, 'latin1'); start.writeUInt32LE(text.length + pad.length, 4)
  const whole = gzipSync(Buffer.concat([start, text, pad, ...blob]), { level: 9 }); writeFileSync(file, whole); console.log('file', whole.length, 'bytes')
}
