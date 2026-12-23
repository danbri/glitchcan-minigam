// Eyes of Ana at rest in numbers. Run from lucidleangoose: node scripts/measure-gaze.mjs. No browser.
// Lids: distance from the edge of the iris to each lid edge, in mm on the eyeball (minus: the lid covers the iris).
// Gaze: yaw and pitch of each line of sight for targets in front, and how far each line passes from the target.
import { readFileSync } from 'node:fs'
import { Face, unpack } from '../docs/studies/faces/face.js'
import { Reflexes } from '../docs/studies/faces/drive.js'
import { RESTING } from '../docs/studies/faces/expressions.js'
const dir = new URL('../docs/studies/faces/', import.meta.url), load = (f) => { const b = readFileSync(new URL(f, dir)); return unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }
const IRIS = 0.384, KAPPA = 0.07, common = load('face.bin'), a = common.a, deg = (v) => +(v * 57.2958).toFixed(1), mm = (v) => +(v * 1000).toFixed(2)
const f = Object.assign(new Face(common, load('ana.bin'), { age: 0.1, wide: 0.955, soft: 1, uneven: 0 }), { openLook: true }), reflex = new Reflexes(f, 31); reflex.resting = RESTING.Ana
const mid = [0, 1, 2].map((k) => (f.eyes[0].at[k] + f.eyes[1].at[k]) / 2)
const run = (gaze, t = 1.5) => { Object.assign(reflex.signal, { gaze, free: false, busy: 1 }); for (let i = 0; i < t * 120; i++) { reflex.step(1 / 120); f.wander = [0, 0]; if (reflex.shut <= 0) reflex.film = 1; f.step(1 / 120); } f.pose() }
// What a viewer at p sees: from the middle of the iris up and down along the eyeball to the first place that a lid hides.
const tri = []; { const near = new Set(f.lidded); for (let q = 0; q < a.tri.length; q += 3) { const v = [0, 1, 2].map((k) => (a.tri[q + k] < f.n ? a.tri[q + k] : a.dup[a.tri[q + k] - f.n])); if (v.some((x) => near.has(x))) tri.push(v) } }
const sub = (p, q) => p.map((v, k) => v - q[k]), dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], P = (i) => [f.pos[3 * i], f.pos[3 * i + 1], f.pos[3 * i + 2]]
const hidden = (from, to) => { const d = sub(to, from); for (const v of tri) { const A = P(v[0]), e1 = sub(P(v[1]), A), e2 = sub(P(v[2]), A), h = cross(d, e2), k = dot(e1, h); if (Math.abs(k) < 1e-14) continue; const s = sub(from, A), u = dot(s, h) / k; if (u < 0 || u > 1) continue; const q = cross(s, e1), w = dot(d, q) / k; if (w < 0 || u + w > 1) continue; const t = dot(e2, q) / k; if (t > 0 && t < 0.998) return true } return false }
const lids = (s, p) => { const e = f.eyes[s], at = (x) => { const c = Math.cos(e.pitch + x); return [e.at[0] + e.r * c * Math.cos(e.yaw), e.at[1] + e.r * Math.sin(e.pitch + x), e.at[2] + e.r * c * Math.sin(e.yaw)] }, end = (way) => { for (let x = 0; x < 1.2; x += 0.004) if (hidden(p, at(way * x))) return x; return 1.2 }
  const u = end(1), l = end(-1); return `above ${mm((u - IRIS) * e.r)} below ${mm((l - IRIS) * e.r)} open ${mm((u + l) * e.r)}` }
console.log('eyeball r mm', mm(f.eyes[0].r), 'eyes apart mm', mm(Math.abs(f.eyes[0].at[2] - f.eyes[1].at[2])))
for (const [name, d] of [['0.35 m', 0.35], ['0.75 m', 0.75], ['4 m', 4], ['infinity', 1e4]]) {
  const g = [mid[0] + d, mid[1], mid[2]]; run(g)
  console.log(name.padEnd(9), f.eyes.map((e, s) => { const out = KAPPA * Math.sign(e.at[2] - f.eyes[1 - s].at[2]), y = e.yaw - out, dir = [Math.cos(e.pitch) * Math.cos(y), Math.sin(e.pitch), Math.cos(e.pitch) * Math.sin(y)], v = [0, 1, 2].map((k) => g[k] - e.at[k]), along = v.reduce((q, x, k) => q + x * dir[k], 0), miss = Math.hypot(...v.map((x, k) => x - along * dir[k]))
    return `${s ? 'right' : 'left'} pupil ${deg(e.yaw)}/${deg(e.pitch)} sight ${deg(y)} deg, miss ${d > 100 ? '-' : mm(miss)} mm` }).join(' | '))
}
console.log('White that shows, mm along the eyeball (minus: the lid covers the iris); left | right')
for (const up of [-15, -8, 0, 8, 15]) { const g = [mid[0] + 0.75 * Math.cos(up / 57.3), mid[1] + 0.75 * Math.sin(up / 57.3), mid[2]]; run(g); console.log(String(up).padStart(4), 'deg up:', lids(0, g), '|', lids(1, g)) }
