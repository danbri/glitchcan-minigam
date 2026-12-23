// The present mesh head of Ana as fitting data for the analytic head: node scripts/sdf-head/target.mjs <folder>
// Writes target.json (counts, eyes, hinge) and little-endian arrays: rest points, triangles, uv, part, jaw share, and the points in each pose of poses.json.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
registerHooks({ resolve: (s, c, next) => next(s.split('?')[0], c), load: (u, c, next) => next(u, { ...c, format: u.endsWith('.js') ? 'module' : c.format }) })
const root = new URL('../../', import.meta.url), out = process.argv[2]; mkdirSync(out, { recursive: true })
const get = (f) => { const b = readFileSync(new URL(f, root)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
const { Face, unpack } = await import(new URL('docs/studies/faces/face.js', root)), { STYLES, frameOf, heal, scalp } = await import(new URL('docs/studies/faces/hair.js', root)), { RESTING, STARTS } = await import(new URL('docs/studies/faces/expressions.js', root))
// The options are those of docs/studies/faces/head.js for Ana.
const make = () => { const f = Object.assign(new Face(unpack(get('docs/studies/faces/face.bin')), unpack(get('docs/studies/faces/ana.bin')), { uneven: 0, age: 0.06, wide: 1.045, soft: 1 }), { openLook: true }); heal(f); return f }
const face = make(), a = face.common.a, n = face.n, id = (i) => (i < n ? i : a.dup[i - n])
const save = (k, v) => writeFileSync(out + '/' + k, Buffer.from(v.buffer, v.byteOffset, v.byteLength))
/** Points after 1.2 s with constant muscle activation. */
const hold = (set, open = null) => { const f = make(); for (const [k, v] of Object.entries(set)) { const p = [v].flat(); f.set(k, p[0], 0); f.set(k, p.at(-1), 1) } if (!('levatorPalpebrae' in set)) f.set('levatorPalpebrae', 0.5); if (open !== null) f.jaw.held = open; for (let i = 0; i < 120; i++) f.step(0.01); f.pose(); return f }
save('tri.u32', Uint32Array.from(a.tri, id)); save('triuv.u32', Uint32Array.from(a.tri)); save('uv.f32', Float32Array.from(a.uv, (v) => v / 65535)); save('part.u8', Uint8Array.from(a.part)); save('jaw.f32', face.W); save('hold.u8', Uint8Array.from(face.hold)); save('dup.u32', Uint32Array.from(a.dup)); save('shade.u8', Uint8Array.from(a.shade))
{ const frame = frameOf(face.person), r = face.rest; save('roots.f32', Float32Array.from({ length: n }, (_, i) => scalp(STYLES.Ana, ...frame.cm([r[3 * i], r[3 * i + 1], r[3 * i + 2]])))) }
save('mirror.u32', Uint32Array.from(a.mirror)); save('base.f32', face.rest)
const poses = { rest: [{}], relaxed: [RESTING.Ana] }; for (const m of face.common.muscles) for (const s of [0]) poses['m:' + m.id] = [{ [m.id]: [1, 0] }]
poses.jaw10 = [{}, 0.1]; poses.jaw25 = [{}, 0.25]; poses.jaw45 = [{}, 0.45]; for (const [k, v] of Object.entries(STARTS)) poses['x:' + k] = [v]
const info = {}; for (const [k, [set, open]] of Object.entries(poses)) { const f = hold(set, open ?? null), name = 'pose_' + k.replace(/[^a-zA-Z0-9]/g, '_') + '.f32'; save(name, f.pos.slice(0, 3 * n)); info[k] = { file: name, set, open: f.jaw.open, q: Object.fromEntries(f.pull.map(({ m, i }) => [m.id, [f.q[2 * i], f.q[2 * i + 1]]])), R: Array.from(f.jaw.R), t: Array.from(f.jaw.t), eyes: f.eyes.map((e) => ({ up: e.up, low: e.low, yaw: e.yaw, pitch: e.pitch })) } }
writeFileSync(out + '/target.json', JSON.stringify({ n, all: face.all, eyes: face.eyes.map(({ at, r, gap, top, base }) => ({ at, r, gap, top, base })), condyle: face.condyle, size: face.size, muscles: face.common.muscles.map((m) => m.id), lipU: Array.from(a.lipU), lipL: Array.from(a.lipL), lashU: Array.from(a.lashU), lashL: Array.from(a.lashL), foldA: a.foldA.length, poses: info }))
console.log(n, face.all, a.tri.length / 3, JSON.stringify(face.eyes[0]).slice(0, 300), face.condyle, face.size)
