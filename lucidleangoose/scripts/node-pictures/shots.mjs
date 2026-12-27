// Pictures of Ana without a browser and without a build: scripts/node-pictures/run.sh <out folder> [--phone] [--variants file.json] '<name>|<hash query>|<seconds>|<yaw,pitch,distance,half lens deg,down m,width,height>/...|<mix json or empty>'
// Variants change the shader text: [{"name":"x","patch":[["from","to"]]}]. --phone: the direct path of the phones; without it the layered path. Why and limits: skill goose-visual-studies. An eighth number of a view, 2 or more: look at this bone (3, 9 forearms, 16 head) from a direction of the world. A "push":[70,0,-1] in the mix pushes her first, then <seconds> go by.
// Dawn on the software Vulkan of Chromium; the sources go through Vite, so no build is necessary.
import { create, globals } from 'webgpu'
import jpeg from 'jpeg-js'
import { PNG } from 'pngjs'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createRequire } from 'node:module'
const args = process.argv.slice(2), on = (k) => { const i = args.indexOf(k); if (i >= 0) args.splice(i, 1); return i >= 0 }, flag = (k) => { const i = args.indexOf(k); return i < 0 ? null : args.splice(i, 2)[1] }
const phone = on('--phone'), vfile = flag('--variants'), variants = vfile ? JSON.parse(readFileSync(vfile)) : [{ name: '', patch: [] }]
const [root0, out0, ...shots] = args, root = resolve(root0), out = resolve(out0); mkdirSync(out, { recursive: true }); process.chdir(root)
const { createServer } = await import(createRequire(root + '/package.json').resolve('vite').replace(/index\.cjs$/, 'dist/node/index.js'))
Object.assign(globalThis, globals)
// ---------- pictures
class Bitmap { constructor(w, h, data) { this.width = w; this.height = h; this.data = data } close() {} }
const scaled = (s, w, h) => { if (s.width === w && s.height === h) return s.data; const o = new Uint8Array(4 * w * h), fx = s.width / w, fy = s.height / h
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const x0 = Math.floor(x * fx), x1 = Math.max(x0 + 1, Math.floor((x + 1) * fx)), y0 = Math.floor(y * fy), y1 = Math.max(y0 + 1, Math.floor((y + 1) * fy)), t = [0, 0, 0, 0]; for (let b = y0; b < y1; b++) for (let a = x0; a < x1; a++) for (let k = 0; k < 4; k++) t[k] += s.data[4 * (b * s.width + a) + k]; const n = (x1 - x0) * (y1 - y0); for (let k = 0; k < 4; k++) o[4 * (y * w + x) + k] = Math.round(t[k] / n) } return o }
globalThis.createImageBitmap = async (blob, o = {}) => { const b = Buffer.from(await blob.arrayBuffer()); let m; if (b[0] === 0xff) { const j = jpeg.decode(b, { useTArray: true, maxMemoryUsageInMB: 2000 }); m = new Bitmap(j.width, j.height, j.data) } else if (b[0] === 0x89) { const p = PNG.sync.read(b); m = new Bitmap(p.width, p.height, p.data) } else throw Error('picture type ' + b.subarray(0, 12).toString('latin1')); if (o.resizeWidth) m = new Bitmap(o.resizeWidth, o.resizeHeight, scaled(m, o.resizeWidth, o.resizeHeight)); return m }
class Canvas { constructor(w = 1, h = 1) { this.width = w; this.height = h } getContext() { const c = this; return { canvas: c, drawImage(s, x, y, w = s.width, h = s.height) { c.data = scaled(s.image ?? s, w, h) }, getImageData: () => ({ data: new Uint8ClampedArray(c.data) }), clearRect() {} } } }
globalThis.OffscreenCanvas = Canvas; globalThis.ImageBitmap = Bitmap
globalThis.document = { createElement: () => new Canvas(), addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], documentElement: { dataset: {} }, baseURI: 'http://localhost/' }
globalThis.matchMedia = (s) => ({ matches: phone && /coarse/.test(s), addEventListener() {} }); globalThis.history = { replaceState() {} }; globalThis.location = { hash: '#ana', search: '' }; globalThis.addEventListener ??= () => {}
globalThis.self ??= globalThis
// ---------- files
const vite = await createServer({ root, configFile: root + '/vite.config.js', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] }, cacheDir: process.env.PACKAGES + '/vite' })
const net = globalThis.fetch
globalThis.fetch = async (u) => { let p = decodeURIComponent(String(u).replace(/^file:\/\//, '').replace(/^http:\/\/localhost(:\d+)?/, '').split('?')[0]); if (p.startsWith('/@fs/')) p = p.slice(4); for (const f of [p, join(root, p), join(root, 'public', p), join(root, '..', p)]) try { return new Response(readFileSync(f)) } catch {} ; console.error('no file', p); return new Response(null, { status: 404 }) }
const { anaWorld } = await vite.ssrLoadModule('/src/worlds/ana.js'), { sharedGovernor } = await vite.ssrLoadModule('/src/engine/governor.js')
const gpu = create([]), adapter = await gpu.requestAdapter()
const keep = [gpu, adapter]
for (const v of variants) {
  const device = await (await gpu.requestAdapter()).requestDevice(); keep.push(device); device.addEventListener('uncapturederror', (e) => console.error('GPU', e.error.message.slice(0, 900)))
  const hits = (v.patch ?? []).map(() => 0), make = device.createShaderModule.bind(device); device.createShaderModule = (d) => { let code = d.code; (v.patch ?? []).forEach(([a, b], i) => { if (code.includes(a)) { hits[i]++; code = code.replaceAll(a, b) } }); return make({ ...d, code }) }
  device.queue.copyExternalImageToTexture = ({ source }, to, [w, h]) => device.queue.writeTexture(to, scaled(source, w, h), { bytesPerRow: 4 * w }, [w, h])
  const worlds = new Map()
  for (const shot of shots) {
    const [name, hash, until = '1', views = '0,0,2,10,0,416,624', mix = ''] = shot.split('|'), format = 'rgba8unorm'; let w = worlds.get(hash)
    if (!w) {
      const canvas = { width: 416, height: 624 }, route = {}, world = { time: 0, revision: 0, scene: { add() {} }, cleanup() {}, animate(f) { this.f = f }, atlas: route }; if (phone) route.simple = true
      const t = performance.now(); route.pose0 = await anaWorld(canvas, { device, format, context: { getCurrentTexture: () => route.output } }, new URLSearchParams(hash), route, world); w = { canvas, route, world, at: 0 }; worlds.set(hash, w); console.log(v.name, hash, 'open', Math.round(performance.now() - t), 'ms')
    }
    const { canvas, route, world } = w; const { push, ...faces } = JSON.parse(mix || '{}'); route.ana.mix.set(faces); if (push) route.ana.push(push[0], push.slice(1))
    const step = (dt) => { world.time += dt; world.f(world.time, dt) }
    const until_ = Math.max(+until, push ? w.at + +until : 0, mix && w.at >= +until - .1 ? w.at + 1.5 : 0)
    const view = (one) => { if (one[7] > 1) { const [yaw, pitch, r, half, down, , , bone] = one, e = [...route.ana.point(bone, [0, 0, 0])], d = [Math.cos(pitch) * Math.cos(yaw), Math.sin(pitch), Math.cos(pitch) * Math.sin(yaw)], unit = (v) => v.map((q) => q / Math.hypot(...v)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; e[1] -= down; const eye = e.map((q, k) => q + r * d[k]), fw = d.map((q) => -q), rt = unit(cross(fw, [0, 1, 0])); return { eye, fw, rt, up: cross(rt, fw), time: world.time, f: Math.tan(half * Math.PI / 180) } } const [yaw, pitch, r, half, down] = one, at = (x, y, z) => route.ana.point(16, [x, y, z]), sub = (a, b) => a.map((q, k) => q - b[k]), o = at(0, 0, 0), ax = [at(1, 0, 0), at(0, 1, 0), at(0, 0, 1)].map((q) => sub(q, o)), e = [...route.ana.eyesAt()], h = route.ana.heading, head = one[7] !== 1, d = [Math.cos(pitch) * Math.cos(yaw), Math.sin(pitch), Math.cos(pitch) * Math.sin(yaw)], len = (a) => Math.hypot(...a), unit = (a) => a.map((q) => q / len(a)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
      e[1] -= down; const dir = [0, 1, 2].map((k) => ax[0][k] * d[0] + ax[1][k] * d[1] + ax[2][k] * d[2]); if (down > 0.05) { dir[1] = d[1]; } const eye = e.map((q, k) => q + r * unit(dir)[k]), fw = unit(sub(e, eye)), rt = unit(cross(fw, [0, 1, 0])), up = cross(rt, fw); return { eye, fw, rt, up, time: world.time, f: Math.tan(half * Math.PI / 180) } }
    const list = views.split('/').map((s) => s.split(',').map(Number)); while (w.at < until_ - 1e-6) { step(1 / 30); w.at += 1 / 30 }
    for (const [n, one] of list.entries()) {
      canvas.width = one[5] ?? 416; canvas.height = one[6] ?? 624; const tex = route.output = device.createTexture({ size: [canvas.width, canvas.height], format, usage: 0x10 | 0x1 })
      step(1 / 60); route.render(view(one)); await route.layersReady?.(); const t = performance.now(); for (let k = 0; k < 1; k++) { step(1 / 60); route.render(view(one)); await device.queue.onSubmittedWorkDone() } const ms = (performance.now() - t)
      const W = canvas.width, H = canvas.height, row = Math.ceil(4 * W / 256) * 256, b = device.createBuffer({ size: row * H, usage: 1 | 8 }), c = device.createCommandEncoder(); c.copyTextureToBuffer({ texture: tex }, { buffer: b, bytesPerRow: row }, [W, H]); device.queue.submit([c.finish()]); await b.mapAsync(1); const src = new Uint8Array(b.getMappedRange()), png = new PNG({ width: W, height: H }); for (let y = 0; y < H; y++) png.data.set(src.subarray(y * row, y * row + 4 * W), 4 * y * W); for (let i = 3; i < png.data.length; i += 4) png.data[i] = 255
      const file = `${out}/${name}${list.length > 1 ? '-' + n : ''}${v.name ? '.' + v.name : ''}.png`; writeFileSync(file, PNG.sync.write(png)); keep.push(b, tex); console.log(file, Math.round(ms), 'ms', hits.length ? 'patched ' + hits : '', route.stats.layersError ?? '')
    }
  }
}
process.exit(0)
