// Bake the body in the plain suit: distance functions in the rest pose -> bricks of distance and a cage of prisms, scripts/sdf-body/ana-suit.bin (format LGS1: docs/people-body/body-sdf.md).
// node scripts/sdf-body/cage.mjs [edge of the cage, mm] [suit|skin|underwear]. skin: her skin, complete from the neck to the feet, public/characters/ana-skin.bin; underwear: a plain top and shorts over it, ana-underwear.bin. Run all three again when skin-shapes.js changes: tests/suit-body.test.js compares the mark. Needs Python with numpy, scipy, scikit-image and pymeshlab.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { POSES } from './poses.mjs'
import { packBricks } from '../../src/engine/brick-sdf.js'
import { markOf, PARTS, UNDERWEAR } from '../../src/engine/ana/suit-body.js'
import { SEAM } from '../../src/engine/characters/foot-form.js'

const here = fileURLToPath(new URL('.', import.meta.url)), dir = mkdtempSync(join(tmpdir(), 'suit-')), run = (c, ...a) => execFileSync(c, a, { stdio: ['ignore', 'inherit', 'inherit'], cwd: here })
run('node', here + 'shapes.mjs', dir + '/rest.json', 'rest'); const poses = Object.keys(POSES).map((p) => { run('node', here + 'shapes.mjs', `${dir}/${p}.json`, p); return `${dir}/${p}.json` })
const kind = process.argv[3] ?? 'suit', output = process.argv[4]
if (kind !== 'skin') run('node', here + 'target.mjs', dir + '/clothes')
run(process.env.PYTHON || 'python3', here + 'cage.py', dir + '/rest.json', dir, process.argv[2] ?? '34', ...poses, ...(kind === 'suit' ? [] : [JSON.stringify({ kind, ...(kind === 'underwear' ? UNDERWEAR : {}) })]))
const c = JSON.parse(readFileSync(dir + '/cage.json')), grid = readFileSync(dir + '/grid.f32'), whole = new Float32Array(grid.buffer.slice(grid.byteOffset, grid.byteOffset + grid.length)).map((v) => v / 1000)
const b = packBricks(whole, { lo: c.lo.map((v) => v / 1000), h: c.h / 1000, band: c.band / 1000, size: c.size }); rmSync(dir, { recursive: true })
// Which triangles are drawn for which garment that is away (PARTS), in one order, so that each picture draws a run of them.
const Y = (i) => c.rest[3 * i + 1], tri = []
for (let t = 0; t < c.cage.length; t += 3) {
  const q = c.cage.slice(t, t + 3), high = Math.max(...q.map(Y)), low = Math.min(...q.map(Y)), share = Math.max(...q.map((i) => c.share[i])), limb = share > 0.5 ? c.limb[q[0]] : 'trunk', front = kind === 'skin' && limb === 'leg' && high < 57 && Math.min(...q.map((i) => c.rest[3 * i])) > SEAM + 14, part = front ? 4 : PARTS.of(limb, low, high, kind) // 4: the front of the feet, which feet.js draws
  if (part >= 0) tri.push([part, limb === 'arm' ? 1 : limb === 'leg' ? 2 : 0, q])
}
tri.sort((x, y) => x[0] - y[0])
const used = [...new Set(tri.flatMap((t) => t[2]))].sort((x, y) => c.sure[x] - c.sure[y] || (c.limb[x] > c.limb[y] ? 1 : c.limb[x] < c.limb[y] ? -1 : 0) || Y(x) - Y(y)), now = new Map(used.map((v, i) => [v, i])) // points that a triangle needs: neighbours in the list do the same work
const ends = (kind === 'skin' ? [0, 1, 2, 3, 4] : [0, 1, 2, 3]).map((p) => tri.filter((t) => t[0] <= p).length), arrays = {}, blob = []; let size = 0
const put = (k, v) => { const d = Buffer.from(v.buffer, v.byteOffset, v.byteLength), pad = (8 - (d.length % 8)) % 8; arrays[k] = [size, v.length, v.constructor.name]; blob.push(d, Buffer.alloc(pad)); size += d.length + pad }
const n = b.kept.length, bricks = new Int8Array(729 * n), points = new Float32Array(used.length * 12); b.kept.forEach((k, j) => bricks.set(k, 729 * j))
used.forEach((i, j) => { const r = (v) => Math.round(v * 1e3) / 1e3; points.set([...c.rest.slice(3 * i, 3 * i + 3).map(r), r(c.share[i]), ...c.normal.slice(3 * i, 3 * i + 3).map(r), (c.limb[i] === 'arm' ? 2 : 0) + (c.rest[3 * i + 2] < 0 ? 1 : 0) + (c.sure[i] ? 4 : 0), r(c.level[i]), r(c.inside[i]), 0, 0], 12 * j) })
put('map0', b.map); put('bricks0', bricks); put('points', points); put('thick', Float32Array.from(used.flatMap((i) => [c.out[i], c.into[i]]))); put('cage', Uint16Array.from(tri.flatMap((t) => t[2].map((v) => now.get(v)).sort((x, y) => x - y)))); put('kind', Uint16Array.from(tri, (t) => t[1]))
const head = Buffer.from(JSON.stringify({ bodies: [{ name: kind, matrix: 0, lo: b.lo, h: b.h, band: b.band, size: b.size, count: n }], ends, ...(c.fine.length && { fine: c.fine }), mark: markOf(kind), arrays })), pad = Buffer.alloc((8 - (head.length % 8)) % 8, 32), start = Buffer.alloc(8); start.write('LGS1', 0, 'latin1'); start.writeUInt32LE(head.length + pad.length, 4)
const out = gzipSync(Buffer.concat([start, head, pad, ...blob]), { level: 9 }); writeFileSync(output ?? new URL((kind === 'suit' ? '' : '../../public/characters/') + `ana-${kind}.bin`, import.meta.url), out); console.log('bricks', n, 'triangles', tri.length, 'points', used.length, 'parts', ends, 'file', out.length, 'bytes, open', size)
if (!output && kind === 'skin') { run('node', here + 'feet.mjs'); run('node', here + 'fat.mjs') } // the front of the feet goes over into this skin; the thickness of the fat, from the muscles and bones of the day
