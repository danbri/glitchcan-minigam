// Clay pictures of the bare right foot without a GPU: node scripts/sdf-body/foot-look.mjs <out.png> [form|fine|coarse] [height of a picture] [views]
// form: the functions of foot-form.js. fine: as the app draws it, the stored skin up to SEAM and ana-feet.bin from there on (while the stored skin is older than the form, its cells of 4 mm are made here). coarse: the stored skin alone.
// Views: above, sole, inner, outer, front, back, quarter, toes. Record: docs/people-body/feet.md.
import { readFileSync, writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'
import { readBricks } from '../../src/engine/brick-sdf.js'
import { readHeadSdf } from '../../src/engine/characters/skin-shell.js'

const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l) }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
/** Views of the right foot: way of the ray, up in the picture, middle (mm), half height (mm), width by height. */
export const VIEWS = {
  above: [[0, -1, 0], [1, 0, 0], [58, 0, 92], 140, 0.62], sole: [[0, 1, 0], [1, 0, 0], [58, 0, 92], 140, 0.62], inner: [[0, 0, 1], [0, 1, 0], [58, 62, 90], 78, 1.85], outer: [[0, 0, -1], [0, 1, 0], [58, 62, 90], 78, 1.85],
  front: [[-1, -0.12, 0], [0, 1, 0], [100, 48, 92], 72, 1], back: [[1, -0.1, 0], [0, 1, 0], [-40, 62, 82], 78, 0.9], quarter: [[-0.72, -0.5, -0.5], [0, 1, 0], [95, 26, 95], 72, 1.35], toes: [[-0.8, -0.6, 0.12], [0, 1, 0], [135, 14, 95], 46, 1.55],
}
/** field(p in mm) => mm; colour(p) => 0..1 for a nail. Returns { w, h, rgb }. */
export function look(field, view, H, { colour = () => 0, reach = 14, bones = null } = {}) {
  const [d0, up0, aim, half, wide] = VIEWS[view], d = unit(d0), x = unit(cross(d, up0)), y = cross(x, d), W = Math.round(H * wide), rgb = new Uint8Array(3 * W * H).fill(236), s = (2 * half) / H, key = unit([...x.map((v, k) => -0.55 * v + 0.75 * y[k] - 0.75 * d[k])]), fill = unit(x.map((v, k) => 0.8 * v + 0.1 * y[k] - 0.6 * d[k]))
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const u = (i + 0.5 - W / 2) * s, v = (H / 2 - j - 0.5) * s, o = [0, 1, 2].map((k) => aim[k] + u * x[k] + v * y[k] - 260 * d[k]), at = (t) => [o[0] + t * d[0], o[1] + t * d[1], o[2] + t * d[2]]; let t = 260 - (Math.abs(d[2]) > 0.9 ? 62 : view === 'above' ? 125 : 160), f = field(at(t))
    if (f < 0) { rgb.fill(170, 3 * (i + W * j), 3 * (i + W * j) + 3); continue } // cut through the shin
    for (let n = 0; n < 400 && t < 460; n++) { f = field(at(t)); if (f < 0.03) break; t += Math.max(0.04, Math.min(f * 0.8, reach * 0.5)) }
    if (t >= 460) continue
    const p = at(t), e = 0.6, n = unit([0, 1, 2].map((k) => { const q = [...p]; q[k] += e; const a = field(q); q[k] -= 2 * e; return a - field(q) })), hollow = [2, 5, 10].reduce((m, r) => m * Math.min(1, Math.max(0, 0.45 + (0.55 * field(p.map((c, k) => c + n[k] * r))) / r)), 1), lit = 0.2 + 0.72 * Math.max(0, dot(n, key)) + 0.2 * Math.max(0, dot(n, fill)), nail = colour(p), c = [200, 160, 138].map((c, k) => c * (1 - nail) + [226, 188, 172][k] * nail)
    const shine = nail * 40 * Math.max(0, dot(n, unit(key.map((q, k) => q - d[k])))) ** 40; for (let k = 0; k < 3; k++) rgb[3 * (i + W * j) + k] = Math.min(255, c[k] * lit * (0.35 + 0.65 * hollow) * 1.12 + shine)
  }
  return { w: W, h: H, rgb }
}
/** Pictures side by side as PNG. */
export function png(list) {
  const h = Math.max(...list.map((p) => p.h)), w = list.reduce((s, p) => s + p.w, 0), raw = Buffer.alloc(h * (3 * w + 1), 236); let x = 0
  for (let j = 0; j < h; j++) raw[j * (3 * w + 1)] = 0
  for (const p of list) { for (let j = 0; j < p.h; j++) Buffer.from(p.rgb.buffer, 3 * p.w * j, 3 * p.w).copy(raw, j * (3 * w + 1) + 1 + 3 * x); x += p.w }
  const table = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0 }), crc = (b) => { let c = 0xffffffff; for (const v of b) c = table[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
  const chunk = (name, data) => { const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length, 0); b.write(name, 4, 'latin1'); data.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + data.length)), 8 + data.length); return b }, head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head.set([8, 2, 0, 0, 0], 8)
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}
export const stored = async (name) => (await readHeadSdf(readFileSync(new URL('../../public/characters/' + name, import.meta.url)))).bodies[0]
/** A field from a grid of a function: cells of h mm. */
export function gridOf(f, h, lo, hi) {
  const n = lo.map((v, k) => Math.round((hi[k] - v) / h) + 1), G = new Float32Array(n[0] * n[1] * n[2]); for (let k = 0, o = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) G[o++] = f([lo[0] + h * i, lo[1] + h * j, lo[2] + h * k])
  return (p) => { let s = 0, off = 0; const c = p.map((v, k) => { const g = (v - lo[k]) / h, w = Math.min(n[k] - 1.001, Math.max(0, g)); off = Math.max(off, h * Math.abs(g - w)); return w }), i = c.map(Math.floor), f = c.map((v, k) => v - i[k]); if (off > 0) return off + 3 + Math.max(0, 6 - off)
    for (let q = 0; q < 8; q++) { const a = q & 1, b = (q >> 1) & 1, d = q >> 2; s += G[i[0] + a + n[0] * (i[1] + b + n[1] * (i[2] + d))] * (a ? f[0] : 1 - f[0]) * (b ? f[1] : 1 - f[1]) * (d ? f[2] : 1 - f[2]) } return s }
}
if (process.argv[1]?.endsWith('foot-look.mjs')) {
  const [out, kind = 'fine', H = '420', views = 'above,sole,inner,front'] = process.argv.slice(2), { SEAM, footForm } = await import('../../src/engine/characters/foot-form.js'), { skinShapes } = await import('../../src/engine/characters/skin-shapes.js'), { markOf } = await import('../../src/engine/ana/suit-body.js')
  const file = await readHeadSdf(readFileSync(new URL('../../public/characters/ana-skin.bin', import.meta.url))), old = (p) => 1000 * readBricks(file.bodies[0], p.map((v) => v / 1000)); let field = old, colour
  if (kind !== 'coarse') {
    const form = footForm(skinShapes().limbs[0].parts), box = [[-88, -8, 28], [200, 160, 148]]; colour = form.nail
    if (kind === 'form') field = gridOf(form.at, 1, ...box)
    else { const f = await stored('ana-feet.bin'), hi = f.lo.map((v, k) => 1000 * (v + f.size[k] * 8 * f.h)), back = file.mark === markOf('skin') ? old : gridOf(form.at, 4, ...box); field = (p) => { if (p[0] < SEAM || p[1] > 57) return back(p); const off = Math.max(...p.map((v, k) => Math.max(1000 * f.lo[k] - v, v - hi[k]))); const v = off > 0 ? 4 : 1000 * readBricks(f, p.map((v) => v / 1000)); return v > 3.8 ? Math.max(3.8, back(p)) : v } }
  }
  writeFileSync(out, png(views.split(',').map((v) => look(field, v, +H, { colour, reach: 6 }))))
}
