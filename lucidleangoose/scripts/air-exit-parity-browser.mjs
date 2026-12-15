// Parity of airExit: the WGSL of field-shader.js (taken from the shader source itself, with its spin and Shape)
// runs in a compute pass in headless Chromium (WebGPU on SwiftShader), and the CPU copy (field-sample.js airExit,
// the march of the field programs off the GPU) runs in Node, on the same 2,000 rays into random cut regions
// (ellipsoids, sharp and rounded boxes, rotated) and on rays from the chamber of Squibb's home
// (public/places/stromboli-hearth.json). Pass: every result agrees within 1e-3 x (1 + t) (f32 against f64).
//   node scripts/air-exit-parity-browser.mjs
// Env: CHROMIUM. docs/squibb-chamber-20261215.md section 2a; lean/AirExit.lean.
import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
import { Quaternion, Vector3 } from 'three'
import { airExit } from '../src/engine/field-sample.js'
import { compileField } from '../src/engine/field-program.js'
import { fieldShaderSource } from '../src/engine/field-shader.js'

function findChromium() {
  if (process.env.CHROMIUM) return process.env.CHROMIUM
  const base = '/opt/pw-browsers'
  for (const d of fs.readdirSync(base).sort().reverse()) {
    const f = path.join(base, d, 'chrome-headless-shell-linux64/chrome-headless-shell')
    if (d.startsWith('chromium_headless_shell-') && fs.existsSync(f)) return f
  }
}
function rng(seed) {
  let a = seed >>> 0
  return () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296)
}
const r = rng(31)
const shape = (type, extra = {}) => ({
  type,
  center: new Vector3((r() - 0.5) * 4, (r() - 0.5) * 4, (r() - 0.5) * 4),
  quat: new Quaternion().setFromAxisAngle(new Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), r() * 6.28),
  size: new Vector3(0.4 + r() * 2, 0.4 + r() * 2, 0.4 + r() * 2),
  ...extra,
})
const cases = []
for (let n = 0; n < 2000; n++) {
  const body = { type: 'box', center: new Vector3(), quat: new Quaternion(), size: new Vector3(4, 4, 4) }
  const cutters = Array.from({ length: 1 + Math.floor(r() * 4) }, () => {
    const u = r()
    return u < 0.45 ? shape('ellipsoid') : u < 0.85 ? shape('box') : shape('box', { round: 0.2 })
  })
  const g = { op: 'subtract', k: 0, shapes: [body, ...cutters] }
  const c = cutters[Math.floor(r() * cutters.length)]
  const ro = c.center.clone().add(new Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.3 * Math.min(c.size.x, c.size.y, c.size.z)))
  cases.push({ g, ro, rd: new Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), start: r() * 0.2, limit: 20 })
}
const hearth = compileField(JSON.parse(fs.readFileSync(new URL('../public/places/stromboli-hearth.json', import.meta.url), 'utf8')))
const rock = hearth.groups.find((g) => g.op.endsWith('ubtract'))
const chamber = rock.shapes.find((s, i) => i > 0 && s.type === 'ellipsoid')
for (let n = 0; n < 200; n++)
  cases.push({ g: rock, ro: chamber.center.clone().add(new Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(4)), rd: new Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), start: 0, limit: 500 })

// Pack as field-gpu.js does for ellipsoids and boxes (centre, quaternion, size, round in profile.x, kind in origin.w).
const KIND = { ellipsoid: 0, taper: 1, membrane: 2, box: 3, torus: 4, sweep: 5, cone: 6, bell: 7 }
const shapes = [],
  rows = []
for (const c of cases) {
  const first = shapes.length / 24
  for (const s of c.g.shapes) {
    const rec = new Array(24).fill(0)
    ;(s.center ?? new Vector3()).toArray(rec, 0)
    rec[3] = KIND[s.type]
    ;(s.quat ?? new Quaternion()).toArray(rec, 4)
    ;(s.size ?? new Vector3()).toArray(rec, 8)
    rec[16] = s.round ?? 0
    shapes.push(...rec)
  }
  rows.push(first, c.g.shapes.length, 2, c.g.k ?? 0, c.ro.x, c.ro.y, c.ro.z, c.start, c.rd.x, c.rd.y, c.rd.z, c.limit)
}
const cpu = cases.map((c) => airExit(c.g, c.ro, c.rd, c.start, c.limit))

const src = fieldShaderSource()
const struct = src.match(/struct Shape \{[\s\S]*?\n\}/)[0]
const spin = src.match(/fn spin\(q:vec4f,v:vec3f\)->vec3f \{[\s\S]*?\n\}/)[0]
const air = src.slice(src.indexOf('fn airExit'), src.indexOf('fn slab'))
const wgsl = `${struct}
@group(0) @binding(0) var<storage,read> fields:array<Shape>;
struct Case { info:vec4f, ro:vec4f, rd:vec4f }
@group(0) @binding(1) var<storage,read> rays:array<Case>;
@group(0) @binding(2) var<storage,read_write> out:array<f32>;
${spin}
${air}
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id:vec3u){
 if(id.x>=arrayLength(&rays)){return;}
 let c=rays[id.x];
 out[id.x]=airExit(c.info,c.ro.xyz,c.rd.xyz,c.ro.w,c.rd.w);
}`

const browser = await chromium.launch({ executablePath: findChromium(), args: ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await browser.newPage()
await page.route('**/*', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>airExit</title>' }))
await page.goto('https://goose.test/')
const gpu = await page.evaluate(
  async ({ wgsl, shapes, rows, n }) => {
    const adapter = await navigator.gpu?.requestAdapter()
    if (!adapter) return { error: 'no WebGPU adapter' }
    const device = await adapter.requestDevice()
    const module = device.createShaderModule({ code: wgsl })
    const info = await module.getCompilationInfo()
    const errors = info.messages.filter((m) => m.type === 'error').map((m) => m.message)
    if (errors.length) return { error: errors.join('; ') }
    const buffer = (data, usage) => {
      const b = device.createBuffer({ size: Math.max(16, data.byteLength), usage, mappedAtCreation: true })
      new Float32Array(b.getMappedRange()).set(data)
      b.unmap()
      return b
    }
    const fields = buffer(new Float32Array(shapes), GPUBufferUsage.STORAGE)
    const rays = buffer(new Float32Array(rows), GPUBufferUsage.STORAGE)
    const out = device.createBuffer({ size: n * 4, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC })
    const read = device.createBuffer({ size: n * 4, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST })
    const pipeline = device.createComputePipeline({ layout: 'auto', compute: { module, entryPoint: 'main' } })
    const bind = device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [fields, rays, out].map((buffer, binding) => ({ binding, resource: { buffer } })) })
    const enc = device.createCommandEncoder()
    const pass = enc.beginComputePass()
    pass.setPipeline(pipeline)
    pass.setBindGroup(0, bind)
    pass.dispatchWorkgroups(Math.ceil(n / 64))
    pass.end()
    enc.copyBufferToBuffer(out, 0, read, 0, n * 4)
    device.queue.submit([enc.finish()])
    await read.mapAsync(GPUMapMode.READ)
    return { values: [...new Float32Array(read.getMappedRange())], adapter: adapter.info?.description ?? adapter.info?.vendor ?? '' }
  },
  { wgsl, shapes, rows, n: cases.length },
)
await browser.close()
if (gpu.error) {
  console.error('FAIL ' + gpu.error)
  process.exit(1)
}
let worst = 0,
  bad = 0,
  jumped = 0
for (let i = 0; i < cases.length; i++) {
  const a = cpu[i],
    b = gpu.values[i]
  const err = Math.abs(a - b) / (1 + Math.abs(a))
  worst = Math.max(worst, err)
  if (err > 1e-3) {
    bad++
    if (bad <= 5) console.error('differ', i, a, b)
  }
  if (a > cases[i].start) jumped++
}
console.error(JSON.stringify({ rays: cases.length, jumped, differ: bad, worst_relative: worst, adapter: gpu.adapter }))
console.error(bad ? 'FAIL' : 'all agree')
process.exit(bad ? 1 : 0)
