// The broad back muscle in poses, before and after broad-back.js: node scripts/layers/back-check.mjs <folder before> <folder after> [muscles.bin]
// The folders come from CORNERS=1 node scripts/layers/muscles-posed.mjs, the first one with BACK=0. For each pose and side: cells turned over, how much the cells are longer along the fibre (median, 95 %, most) and
// thinner (volume), and how deep its points lie in the ribs and the shoulder blade. Record: docs/people-body/body-sdf.md.
import { existsSync, readFileSync } from 'node:fs'
import { readBricks } from '../../src/engine/brick-sdf.js'
import { ownCorners, shareOfWay } from '../../src/engine/characters/broad-back.js'
import { boneIndex } from '../../src/engine/characters/layer-rig.js'
import { readHeadSdf } from '../../src/engine/characters/skin-shell.js'
const root = new URL('../../', import.meta.url), bytes = (f) => { const b = readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }, floats = (f) => new Float32Array(bytes(f)), [before, after, muscles] = process.argv.slice(2)
const m = ownCorners(await readHeadSdf(bytes(muscles ?? new URL('public/characters/ana-body-muscles.bin', root)))), bones = await readHeadSdf(bytes(new URL('public/characters/ana-body-bones.bin', root))), g = m.muscles.groups.find((q) => q.name === 'broad back'), { cell, bricks } = m.a, band = m.muscles.band
const sub = (a, b) => a.map((v, k) => v - b[k]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], rank = (l, q) => l[Math.min(l.length - 1, Math.floor(q * l.length))]
const at = (P, n, wide) => (k) => [0, 1, 2].map((r) => P[wide * cell[8 * n + k] + r]), full = []; for (let n = g.first; n < g.first + g.count; n++) { let q = 0; for (let k = 0; k < 729; k++) q += bricks[729 * n + k] < 0; if (q > 20) full.push(n) }
console.log('cells with muscle:', full.length, 'of', g.count)
for (const pose of 'arm0 arm90 arm120 arm150 arm160 overhead bend sit'.split(' ')) for (const l of [0, 1]) { const say = []
  for (const folder of [before, after]) { if (!existsSync(`${folder}/${pose}-corners${l}.f32`)) continue
    const P = floats(`${folder}/${pose}-corners${l}.f32`), R = floats(`${folder}/rest${l}.raw`), M = floats(`${folder}/${pose}-matrices.f32`), long = [], size = [], deep = []; let turned = 0
    for (const n of full) {
      const p = at(P, n, 4), r = at(R, n, 3), J = (c) => [1, 2, 4].map((k) => [0, 2, 4, 6, 1, 3, 5].filter((b) => !(b & k)).slice(0, 4).map((b) => sub(c(b | k), c(b))).reduce((a, v) => a.map((x, q) => x + v[q] / 4), [0, 0, 0])), a = J(p), b = J(r), v = dot(a[0], cross(a[1], a[2])) / dot(b[0], cross(b[1], b[2])); size.push(v)
      let least = 9; for (let k = 0; k < 8; k++) { const e = [1, 2, 4].map((s) => (k & s ? sub(p(k), p(k ^ s)) : sub(p(k | s), p(k)))), f = [1, 2, 4].map((s) => (k & s ? sub(r(k), r(k ^ s)) : sub(r(k | s), r(k)))); least = Math.min(least, dot(e[0], cross(e[1], e[2])) / dot(f[0], cross(f[1], f[2]))) } if (least < 0.02) turned++
      const mid = [0, 1, 2].map((q) => [0, 1, 2, 3, 4, 5, 6, 7].reduce((t, k) => t + r(k)[q] / 8, 0)), side = l ? -1 : 1, w = (q) => shareOfWay([q[0], q[1], side * q[2]]), grad = [0, 1, 2].map((q) => { const u = [...mid], t = [...mid]; u[q] += 0.002; t[q] -= 0.002; return w(u) - w(t) }), len = Math.hypot(...grad) || 1, h = Math.abs(b[0][0]) || 0.016
      long.push(Math.hypot(...[0, 1, 2].map((q) => ((grad[0] * a[0][q]) / b[0][0] + (grad[1] * a[1][q]) / b[1][1] + (grad[2] * a[2][q]) / b[2][2]) / len)))
      for (let k = 0; k < 729; k += 4) { if (Math.abs(bricks[729 * n + k]) * band > 0.0008 * 127) continue; const u = [k % 9, Math.floor(k / 9) % 9, Math.floor(k / 81)].map((t) => t / 8), x = [0, 0, 0]; for (let c = 0; c < 8; c++) { const f = (c & 1 ? u[0] : 1 - u[0]) * (c & 2 ? u[1] : 1 - u[1]) * (c & 4 ? u[2] : 1 - u[2]), q = p(c); for (let e = 0; e < 3; e++) x[e] += f * q[e] }
        let d = 9; for (const s of bones.bodies) { if (!['chest', 'scapula'].includes(s.name) || s.kind === 'cartilage') continue; const o = 12 * boneIndex(s.name, l), v0 = [0, 1, 2].map((q) => x[q] - M[o + 4 * q + 3]), y = [0, 1, 2].map((q) => M[o + q] * v0[0] + M[o + 4 + q] * v0[1] + M[o + 8 + q] * v0[2]); if (s.pair && l) y[2] *= -1; const e = readBricks(s, y); if (e < 0 && l && process.env.WHERE) { const c = [0, 1, 2, 3, 4, 5, 6, 7].map((q) => (q & 1 ? u[0] : 1 - u[0]) * (q & 2 ? u[1] : 1 - u[1]) * (q & 4 ? u[2] : 1 - u[2])); console.log('BONE', s.name, [0, 1, 2].map((t) => Math.round(1000 * c.reduce((h, v, q) => h + v * r(q)[t], 0))).join(' '), (1000 * e).toFixed(1)) } d = Math.min(d, e) } deep.push(d) }
    }
    for (const q of [long, size, deep]) q.sort((a, b) => a - b); const bad = deep.filter((d) => d < 0).length
    say.push(`turned ${turned}; longer ${[0.5, 0.95, 1].map((q) => rank(long, q).toFixed(2)).join(' ')}; volume ${[0.05, 0.5, 0.95].map((q) => rank(size, q).toFixed(2)).join(' ')}; in bone ${((100 * bad) / deep.length).toFixed(1)} %, ${(1000 * -Math.min(0, deep[0])).toFixed(1)} mm`)
  } console.log(pose.padEnd(9), l ? 'left ' : 'right', say.join('  ->  ')) }
