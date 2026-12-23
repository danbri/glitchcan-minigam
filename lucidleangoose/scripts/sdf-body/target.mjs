// The dressed mesh of Ana and the joints of her solver as an outer limit for the analytic body: node scripts/sdf-body/target.mjs <folder>
// Writes body.json (joints, counts, colour groups) and pos.f32, tri.u32, layer.i8, flesh.f32, tint.f32, bone.u8, wt.f32. Metres, x forward, y up, z to her right.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { fileURLToPath } from 'node:url'
registerHooks({ resolve: (s, c, next) => next(s.split('?')[0], c), load: (u, c, next) => next(u, { ...c, format: u.endsWith('.js') ? 'module' : c.format }) })
globalThis.fetch = async (u) => { const b = readFileSync(fileURLToPath(new URL(String(u).split('?')[0]))); return new Response(b) }
globalThis.createImageBitmap = async () => ({ width: 1, height: 1 })
globalThis.OffscreenCanvas = class { constructor(w, h) { this.width = w; this.height = h } getContext() { return new Proxy({}, { get: (o, k) => k === 'getImageData' ? (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(4 * w * h).fill(128) }) : o[k] ?? (() => {}), set: () => true }) } } // no pictures here, only the shape
const root = new URL('../../', import.meta.url), out = process.argv[2]; mkdirSync(out, { recursive: true })
const w = (await WebAssembly.instantiate(readFileSync(new URL('docs/studies/ana-push/ana.wasm', root)), {})).instance.exports; w.ana_who(0); w.ana_stand(1); w.ana_steps(1); w.ana_tick(0)
const rest = Array.from({ length: 17 }, (_, b) => [0, 1, 2].map((k) => w.ana_rest(b, k)))
const { PEOPLE } = await import(new URL('docs/studies/rummage/people.js', root)), who = PEOPLE.find((p) => p.name === 'Ana')
let a = null; const { shape, figure } = await import(new URL('docs/studies/rummage/figure.js', root)); let mesh
try { mesh = await figure(who, rest) } catch (e) { console.log(e.stack); process.exit(1) }
a = mesh.userData; const tris = [], group = []; a.lists.forEach(([l, v]) => { for (const i of v) tris.push(i); for (let i = 0; i < v.length; i += 3) group.push(l) })
const save = (k, v) => writeFileSync(out + '/' + k, Buffer.from(v.buffer, v.byteOffset, v.byteLength))
save('pos.f32', Float32Array.from(a.pos)); save('nor.f32', Float32Array.from(a.nor)); save('tri.u32', Uint32Array.from(tris)); save('group.i8', Int8Array.from(group)); save('flesh.f32', Float32Array.from(a.flesh)); save('tint.f32', Float32Array.from(a.tint)); save('bone.u8', Uint8Array.from(a.bone)); save('wt.f32', Float32Array.from(a.wt))
writeFileSync(out + '/body.json', JSON.stringify({ who, rest, n: a.n })); console.log(a.n, tris.length / 3, JSON.stringify(who), JSON.stringify(rest.map((r) => r.map((v) => +v.toFixed(3)))))
