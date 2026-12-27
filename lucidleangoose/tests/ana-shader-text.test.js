// The text of Ana's shaders, for browsers that we cannot test here. In WGSL "--" and "++" are one sign each, and there is no "+5": a negative
// number that goes into a text after a minus makes "x--15.", which Chromium accepts and another browser can refuse. Put such numbers in brackets.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { codes } from '../scripts/ana-shaders.mjs'
import { LAYER, LIGHT, layered, personPasses } from '../src/engine/ana/look.js'
import { encodeWGSL, lightWGSL, shadowWGSL } from '../src/engine/ana/light.js'
import { readHeadSdf } from '../src/engine/characters/skin-shell.js'
import { boneBodies } from '../src/engine/characters/bone-bodies.js'
import { muscleBodies } from '../src/engine/characters/muscle-bodies.js'
import { boneIndex } from '../src/engine/characters/layer-rig.js'
import { breathField } from '../src/engine/characters/breathing.js'
import { resolveFigure } from '../src/engine/person-layers.js'

const file = async (name) => { const b = readFileSync(new URL('../public/characters/' + name, import.meta.url)); return readHeadSdf(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }
/** A device that draws nothing and keeps the text of each shader. */
function deaf(texts) {
  const bits = new Proxy({}, { get: () => 1 }); for (const k of ['GPUBufferUsage', 'GPUTextureUsage', 'GPUShaderStage']) globalThis[k] ??= bits
  globalThis.GPUBuffer ??= class { constructor(d) { Object.assign(this, d) } destroy() {} getMappedRange() { return new ArrayBuffer(this.size) } unmap() {} }; globalThis.GPUSampler ??= class {}; globalThis.GPUTexture ??= class { constructor(d) { Object.assign(this, d) } createView() { return {} } destroy() {} }
  const pipeline = () => ({ getBindGroupLayout: () => ({}) }), pass = () => new Proxy({}, { get: () => () => {} })
  const own = { limits: { maxTextureDimension3D: 2048 }, queue: pass(), createShaderModule({ label = '', code }) { texts.push([label, code]); return { getCompilationInfo: async () => ({ messages: [] }) } }, createBuffer: (d) => new GPUBuffer(d), createTexture: (d) => new GPUTexture(d), createSampler: () => new GPUSampler(), createCommandEncoder: () => ({ beginRenderPass: pass, beginComputePass: pass, finish() {} }) }
  return new Proxy(own, { get: (o, k) => o[k] ?? (/Async$/.test(k) ? async () => pipeline() : pipeline) })
}
export const wrongSigns = (code) => [...code.replace(/\/\*[^]*?\*\//g, ' ').replace(/\/\/.*/g, ' ').matchAll(/.{0,40}((--|\+\+)\s*[\w.(]|[-*\/(=,<>]\s*\+(?![+=])).{0,30}/g)].map((m) => m[0].trim())

test('the search finds a double sign and lets the usual text through', () => {
  for (const t of ['let c=(p.x--15.)/2.;', 'a- -b; let c=x--(3.);', 'f(+5.)', 'a++b']) assert.equal(wrongSigns(t).length, 1, t)
  for (const t of ['for(var i=0;i<4;i++){ x-=1.; }', 'i--;', 'let a=b*-c; let d=e- -5.;', 'let e=1e-3+2e+4;', '// a--b', 'x+=1.;', 'a>-1.']) assert.deepEqual(wrongSigns(t), [], t)
})

test('no shader of Ana has two signs in a row before a value', async () => {
  const texts = Object.entries(codes), device = deaf(texts), asset = (label, d, usage) => new GPUBuffer({ label, size: d.byteLength, usage }), light = { wgsl: lightWGSL, shadowWgsl: shadowWGSL, layout: {}, shadowLayout: {}, bindGroup: {} }, host = { device, asset, light, format: 'bgra8unorm' }
  const own = { wgsl: layered(3), layout: {}, targets: [{ format: LIGHT }, { format: LAYER }] }, count = () => texts.length; let was = count()
  const more = (what) => { assert.ok(count() > was, what + ' made no shader'); was = count() }
  const bones = await file('ana-body-bones.bin'), breath = breathField(bones.rest), b = await boneBodies({ ...host, data: bones, index: boneIndex, breath }); await b.paintWith(own); more('bones')
  for (const name of ['ana-body-muscles.bin', 'ana-organs.bin']) { const m = await muscleBodies({ ...host, breath, data: await file(name) }); await m.paintWith(own); if (/muscles/.test(name)) { await m.joinSkin(); await m.mendCells() } more(name) }
  const passes = personPasses(device, encodeWGSL), live = { heart: 'live', skin: 'live' }
  for (const linear of [false, true]) { passes.set(resolveFigure('ana', { skin: { blur: {}, glow: {} }, heart: { show: { clear: 1 }, glow: {} } }, { live })); const t = passes.targets(64, 64); passes.finish(device.createCommandEncoder(), new GPUTexture({ format: 'bgra8unorm' }), new GPUTexture({}), { linear, draw() {} }) } more('passes')
  const bad = texts.flatMap(([k, c]) => wrongSigns(c).map((t) => k + ': ' + t))
  assert.deepEqual(bad, []); assert.ok(texts.length > 40, String(texts.length))
})
