// The clothes mesh of Ana in Node, without a browser: figure() of docs/studies/rummage and fitClothes() of the app. Used by mesh.mjs, mesh-file.mjs, holes.mjs, hem-check.mjs and the tests of the clothes. moves(): her links in a task of the app.
import { existsSync, readFileSync } from 'node:fs'
import { createRequire, registerHooks } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

export const root = new URL('../../', import.meta.url)
const file = (name) => (process.env.FIT && /fit/.test(name) ? pathToFileURL(resolve(process.env.FIT)) : new URL('public/characters/' + name, root)) // FIT: another fit, to try it
const study = (table) => Object.fromEntries(Object.entries(table).map(([k, f]) => [k, new URL('docs/studies/' + f, root).href]))
// files.js holds the table of the bundler; here the addresses are enough.
registerHooks({ load: (url, context, next) => (url.endsWith('/engine/ana/files.js') ? { format: 'module', source: `export const ANA_FILES = ${JSON.stringify(Object.fromEntries(['ana-clothes-mesh.bin', 'ana-clothes-fit.bin', 'ana-arms.bin'].map((name) => [name, file(name).href])))}, solvers = ${JSON.stringify(study({ controller: '../../src/engine/ana/controller.wasm', tune: '../../src/engine/ana/tune.wasm' }))}, networks = ${JSON.stringify(study({ pick: 'rummage/orchard-policy.bin', bin: 'rummage/people-policy.bin', dance: 'dance/dance-policy.bin' }))}`, shortCircuit: true } : url.includes('?url') ? { format: 'module', source: `export default ${JSON.stringify(url.split('?')[0])}`, shortCircuit: true } : next(url, context)) })
const web = globalThis.fetch
globalThis.fetch = async (url, ...more) => (String(url).startsWith('file:') ? (existsSync(new URL(url)) ? new Response(readFileSync(new URL(url))) : new Response('', { status: 404 })) : web(url, ...more))
// The shirt patches take their colour from the picture of the clothes. Playwright, which the tests need anyway, brings a JPEG decoder.
const require = createRequire(import.meta.url), { jpegjs } = require(join(dirname(require.resolve('playwright-core/package.json')), 'lib/utilsBundle.js'))
globalThis.createImageBitmap = async (blob) => { const bytes = Buffer.from(await blob.arrayBuffer()); return { ...jpegjs.decode(bytes, { useTArray: true }), bytes } }
globalThis.OffscreenCanvas = class {
  constructor(w, h) { this.width = w; this.height = h }
  getContext() { return this }
  /** Whole steps down only: the mean of each block of points. */
  drawImage(image, x, y, w, h) { const s = image.width / w, out = new Uint8ClampedArray(4 * w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) for (let k = 0; k < 4; k++) { let v = 0; for (let b = 0; b < s; b++) for (let a = 0; a < s; a++) v += image.data[4 * ((j * s + b) * image.width + i * s + a) + k]; out[4 * (j * w + i) + k] = v / (s * s) } this.data = out }
  getImageData() { return { data: this.data } }
}
const { figure } = await import(new URL('docs/studies/rummage/figure.js', root)), { PEOPLE } = await import(new URL('docs/studies/rummage/people.js', root)), { computed } = await import(new URL('src/engine/ana/clothes-mesh.js', root))
const solver = async (path) => (await WebAssembly.instantiate(readFileSync(new URL(path, root)), {})).instance.exports, joints = (f, n) => Array.from({ length: n }, (_, b) => [0, 1, 2].map((k) => f(b, k)))

export const who = PEOPLE[0]
/** The rest joints of the solver: body 2 (push), or body 3 with real hands. */
export async function rest(real = false) {
  if (real) {
    // Match the unified actor's primary skinning palette (grasp.js).
    const w = await solver('src/engine/ana/controller.wasm')
    w.ana_who(0)
    w.ana_body(2)
    if (!w.gpu_stand(1, 0, 0)) throw Error('Failed to initialise the articulated rest pose')
    return joints(w.ana_rest, 49)
  }
  const w = await solver('docs/studies/ana-push/ana.wasm'); w.ana_who(0); w.ana_stand(1); return joints(w.ana_rest, 17)
}
/** The mesh before the fit, and after it. */
export const plain = async (real = false) => figure(who, await rest(real), real)
export const dressed = async (real = false) => computed(who, await rest(real), real)
/** The links of a task, one state for each picture: 'push', 'reach' or 'dance'. pushes: [[time, N s, [x, z]], ...]. steps: false, she cannot step. The dance has no pushes. */
export async function moves(name, seconds, rate, pushes = [], steps = true, { recovery = true } = {}) {
  // The music comes from Math.random(); here it is the same song each time.
  const random = Math.random; if (name === 'dance') { let n = 1; Math.random = () => { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 2 ** 32 } }
  try { return await record(name, seconds, rate, pushes, steps, recovery) } finally { Math.random = random }
}
async function record(name, seconds, rate, pushes, steps, recovery) {
  const mode = name === 'reach' ? 'push' : name
  const options = name === 'reach' ? { walk: true, drill: 'reach' } : { steps }
  const task = await (await import(new URL('src/engine/ana/' + mode + '.js', root)))[mode](who, options)
  // Isolate cloth settling after landing in the hem decay test.
  if (mode === 'push' && !recovery) task.settings.find(s => s.id === 'recovery').set(false)
  const out = [Float32Array.from(task.links)], todo = [...pushes]
  // She dances only to sound: music goes to her ears, 12 s to find the beat, then one step of the network at a time. Between two steps the links are mixed, as in the app.
  if (name === 'dance') { const each = Math.sqrt(who.len) / 30, step = () => { task.feed(1e-6); return Float32Array.from(task.links) }; task.feed(12); let a = step(), b = step(), at = 0; out.length = 0; for (let i = 0; i <= seconds * rate; i++) { for (; i / rate >= at + each; at += each) { a = b; b = step() } const t = (i / rate - at) / each; out.push(a.map((v, k) => v + (b[k] - v) * t)) } return { links: out, rest: task.rest, says: task.says } }
  let fell = false
  for (let i = 1; i <= seconds * rate; i++) {
    if (todo.length && (i - 1) / rate >= todo[0][0] - 1e-9) {
      const [, size, way] = todo.shift()
      task.push(size, way)
    }
    task.advance(1 / rate)
    if (task.says === 'The calculation failed' || !task.links.every(Number.isFinite))
      throw Error('Invalid ' + name + ' frame ' + i)
    fell ||= task.fallen
    out.push(Float32Array.from(task.links))
  }
  return { links: out, rest: task.rest, says: task.says, fell }
}
