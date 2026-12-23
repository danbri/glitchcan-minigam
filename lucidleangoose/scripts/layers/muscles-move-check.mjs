// Volume of the muscles of Ana in motion: node scripts/layers/muscles-move-check.mjs <poses.json> [muscles.bin]
// poses.json: as for bones-check.mjs. For each group: volume of its cells against rest (weighted by the flesh in each cell), with and without the change of width,
// the length from the moment arms, and the cells that are turned inside out. Record: docs/people-body/body-sdf.md, "Muscles and tendons".
import { readFileSync } from 'node:fs'
import { readHeadSdf } from '../../src/engine/characters/skin-shell.js'
import { handShift, layerRig } from '../../src/engine/characters/layer-rig.js'
import { cellVolume, muscleShapes } from '../../src/engine/characters/muscle-shapes.js'
const root = new URL('../../', import.meta.url), read = (f) => { const b = readFileSync(f); return readHeadSdf(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }
const bones = await read(new URL('public/characters/ana-body-bones.bin', root)), file = await read(process.argv[3] ?? new URL('public/characters/ana-body-muscles.bin', root)), { groups, lean } = file.muscles, { cell, bricks } = file.a
const { rest, real, poses } = JSON.parse(readFileSync(process.argv[2])), move = layerRig(bones.rest, rest), shapes = muscleShapes({ groups, lean, a: file.a }), out = new Float32Array(8 * shapes.corners)
const fill = Float32Array.from({ length: cell.length / 8 }, (_, q) => { let n = 0; for (let k = 0; k < 729; k++) if (bricks[729 * q + k] < 0) n++; return n / 729 })
const still = new Float32Array(12 * 110); for (let i = 0; i < 110; i++) still[12 * i] = still[12 * i + 5] = still[12 * i + 10] = 1
const volumes = (P) => groups.map((g) => [0, 1].map((side) => { let v = 0, all = 0; const n = { turned: 0 }; for (let q = g.first; q < g.first + g.count; q++) { if (!fill[q]) continue; v += fill[q] * cellVolume(P, cell, q, side * shapes.corners, side ? -1 : 1, n); all += 6 } return [v, n.turned / all] }))
const first = volumes(shapes.place(move(still), out)), worst = groups.map(() => ({ low: 9, high: 0, turned: 0, plain: 9, short: 1, long: 1 }))
for (const pose of poses) {
  const M = move(Float32Array.from(pose)); if (!real) handShift(M, rest)
  const size = Math.hypot(M[12], M[16], M[20]) ** 3, a = volumes(shapes.place(M, out)) , wide = shapes.bellies.map((b) => [b.name, [...b.wide]]), b = volumes(shapes.place(M, out, false))
  groups.forEach((g, i) => { for (const s of [0, 1]) { const w = worst[i], r = a[i][s][0] / first[i][s][0] / size, q = b[i][s][0] / first[i][s][0] / size; w.low = Math.min(w.low, r); w.high = Math.max(w.high, r); w.turned = Math.max(w.turned, a[i][s][1]); w.plain = Math.min(w.plain, q); const l = wide.find((x) => x[0] === g.name); if (l) { w.short = Math.min(w.short, l[1][s]); w.long = Math.max(w.long, l[1][s]) } } })
}
console.log('volume against rest in', poses.length, 'poses, both sides')
groups.forEach((g, i) => { const w = worst[i]; console.log(g.name.padEnd(16), 'volume', w.low.toFixed(3), 'to', w.high.toFixed(3), '| without the change of width, least', w.plain.toFixed(3), shapes.bellies.some((b) => b.name === g.name) ? `| width ${w.short.toFixed(2)} to ${w.long.toFixed(2)}` : '| follows the bones only', '| cells turned over, most', (100 * w.turned).toFixed(2), '%') })
