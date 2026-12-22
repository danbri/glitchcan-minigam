// How far the picture of each person is from the contact shapes of the solver, in the rest pose. node surface.mjs
// For each part: median and 90th percentile of (distance from mesh point to the capsule surface) in mm; plus = the picture is outside.
import fs from 'node:fs'
import { shape } from '../../docs/studies/rummage/figure.js'
import { EVERYONE as PEOPLE } from '../../docs/studies/rummage/people.js'
import { dressSource } from '../../scripts/heath-wardrobe.mjs'
const at = new URL('../../docs/studies/', import.meta.url), w = (await WebAssembly.instantiate(fs.readFileSync(new URL('rummage/ana.wasm', at)), {})).instance.exports
const PARTS = [['pelvis', [0]], ['chest', [1]], ['upper arms', [2, 8]], ['forearms', [3, 9]], ['thighs', [10, 13]], ['shanks', [11, 14]], ['head', [16]]], q = (v, p) => v.sort((a, b) => a - b)[Math.floor(p * (v.length - 1))] ?? NaN
console.log('| Person | ' + PARTS.map(p => p[0]).join(' | ') + ' | hand joints: wrist, finger tips |\n|---|' + '---|'.repeat(PARTS.length + 1))
for (const [i, who] of PEOPLE.entries()) {
  w.bin_who(i); const rest = Array.from({ length: 17 }, (_, b) => [0, 1, 2].map(k => w.bin_rest(b, k))), caps = Array.from({ length: w.bin_caps() }, (_, c) => Array.from({ length: 8 }, (_, k) => w.bin_cap(c, k)))
  const raw = fs.readFileSync(new URL(`picture-house/heath-human-${who.form}.bin`, at)), data = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length), [, n, m] = new Uint32Array(data, 0, 4)
  const { bytes, indices } = who.look ? dressSource(data, who.form, who.look, who.name.toLowerCase()) : { bytes: new Uint8Array(data, 16, n * 24), indices: new Uint32Array(data.slice(16 + n * 24, 16 + n * 24 + m * 4)) }, s = shape(who, rest, bytes, indices), used = new Set(indices), far = {}
  for (const v of used) { let b = s.bone[6 * v]; if (s.wt[6 * v] < .25) continue; if (b >= 17) b = [2, 8, 3, 9][Math.floor((b - 17) / 7)]; const p = [0, 1, 2].map(k => s.pos[3 * v + k] - rest[b][k]); let d = 1e9
    for (const c of caps) if (c[0] === b) { const a = c.slice(1, 4), e = c.slice(4, 7).map((x, k) => x - a[k]), l = e.reduce((t, x) => t + x * x, 0); const t0 = p.reduce((t, x, k) => t + (x - a[k]) * e[k], 0) / l; if (![0, 1, 16].includes(b) && (t0 < 0 || t0 > 1)) continue; const t = Math.min(1, Math.max(0, t0)); d = Math.min(d, Math.hypot(...p.map((x, k) => x - a[k] - t * e[k])) - c[7]) }
    if (d < 1e8) (far[b] ??= []).push(d * who.len * 1e3) }
  let low = 1e9; const ring = [0, 0, 0, 0]; for (const v of used) { const [x, y, z] = [0, 1, 2].map(k => s.pos[3 * v + k]); if (z > .1 && s.bone[6 * v] >= 4 && s.bone[6 * v] <= 6) low = Math.min(low, y); if (z > .1 && Math.abs(y - rest[4][1]) < .015 && [3, 4].includes(s.bone[6 * v]) | s.bone[6 * v] >= 31) { ring[0]++; ring[1] += x; ring[3] += z } }
  const tip = rest[5][1] - .065 * who.shape[1] / .957 - .0085, off = [ring[1] / ring[0] - rest[4][0], ring[3] / ring[0] - rest[4][2]].map(v => (v * who.len * 1e3).toFixed(0)); console.log(`| ${who.name} | ` + PARTS.map(([, bs]) => { const v = bs.flatMap(b => far[b] ?? []); return `${q(v, .5).toFixed(0)}, ${q(v, .9).toFixed(0)}` }).join(' | ') + ` | ${off.join(', ')} (x, z); ${((low - tip) * who.len * 1e3).toFixed(0)} |`)
}
