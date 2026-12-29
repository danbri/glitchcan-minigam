// Bake the front of Ana's right foot, with free toes, to bricks of distance in cells of 1 mm: public/characters/ana-feet.bin (format LGS1: docs/people-body/body-sdf.md). The left foot is its mirror image.
// node scripts/sdf-body/feet.mjs, after cage.mjs skin: next to the seam the numbers of the stored skin go over into these, so that no line shows. Record: docs/people-body/feet.md.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync, gzipSync } from 'node:zlib'
import { packBricks, readBricks } from '../../src/engine/brick-sdf.js'
import { readHeadSdf } from '../../src/engine/characters/skin-shell.js'
import { SEAM, footForm, footMark } from '../../src/engine/characters/foot-form.js'
import { skinShapes } from '../../src/engine/characters/skin-shapes.js'
import { SKIN, markOf } from '../../src/engine/ana/suit-body.js'

const root = new URL('../../', import.meta.url), form = footForm(skinShapes().limbs[0].parts), H = 1, BAND = 4, lo = [SEAM - 4, -4, 40], size = [12, 7, 13], n = size.map((v) => 8 * v + 1), smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const file = process.env.ANA_SKIN ?? new URL('public/characters/ana-skin.bin', root), b = readFileSync(file), stored = await readHeadSdf(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), same = stored.mark === markOf('skin')
if (!same) console.log('ana-skin.bin is older than the body numbers: no soft change at the seam. Run cage.mjs skin first.')
// One row more on each side, for the slope: the values become true distances near the surface (value through the length of the slope).
const m = n.map((v) => v + 2), F = new Float32Array(m[0] * m[1] * m[2]), at = (i, j, k) => i + m[0] * (j + m[1] * k)
for (let k = 0; k < m[2]; k++) for (let j = 0; j < m[1]; j++) for (let i = 0; i < m[0]; i++) F[at(i, j, k)] = form.at([lo[0] + (i - 1) * H, lo[1] + (j - 1) * H, lo[2] + (k - 1) * H])
const whole = new Float32Array(n[0] * n[1] * n[2])
for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) {
  const o = at(i + 1, j + 1, k + 1), g = Math.hypot(F[o + 1] - F[o - 1], F[o + m[0]] - F[o - m[0]], F[o + m[0] * m[1]] - F[o - m[0] * m[1]]) / (2 * H), p = [lo[0] + i * H, lo[1] + j * H, lo[2] + k * H]; let d = F[o] / Math.max(g, 0.6)
  if (same && p[0] < SEAM + 10 && Math.abs(d) < 8) d += (1000 * readBricks(stored.bodies[0], p.map((v) => v / 1000)) - d) * (1 - smooth(SEAM + 1, SEAM + 10, p[0]))
  whole[i + n[0] * (j + n[1] * k)] = d / 1000 }
// Kept: what is nearer than a cell to the skin, and to the fat 2 mm under it.
const q = packBricks(whole, { lo: lo.map((v) => v / 1000), h: H / 1000, band: BAND / 1000, size }, (low, high) => low < H / 1000 && high > -(SKIN + H) / 1000), bricks = new Int8Array(729 * q.kept.length), arrays = {}, blob = []; let to = 0; q.kept.forEach((v, i) => bricks.set(v, 729 * i))
for (const [k, v] of [['map0', q.map], ['bricks0', bricks]]) { const d = Buffer.from(v.buffer, v.byteOffset, v.byteLength), pad = (8 - (d.length % 8)) % 8; arrays[k] = [to, v.length, v.constructor.name]; blob.push(d, Buffer.alloc(pad)); to += d.length + pad }
const head = Buffer.from(JSON.stringify({ bodies: [{ name: 'feet', matrix: 0, pair: true, lo: q.lo, h: q.h, band: q.band, size, count: q.kept.length }], mark: footMark(form), seam: same, arrays })), pad = Buffer.alloc((8 - (head.length % 8)) % 8, 32), start = Buffer.alloc(8); start.write('LGS1', 0, 'latin1'); start.writeUInt32LE(head.length + pad.length, 4)
const out = gzipSync(Buffer.concat([start, head, pad, ...blob]), { level: 9 }); writeFileSync(process.env.ANA_FEET ?? new URL('public/characters/ana-feet.bin', root), out); console.log('bricks', q.kept.length, 'of', q.map.length, 'file', out.length, 'bytes, open', to)
