// The census and the performance gate of the bench (scripts/bench.mjs --census, --gate).
// One fixed view per scenario (src/bench/scenarios.json "census"), at a governor tier, the
// Rendering option fixed: it counts what a frame asks of the GPU and the CPU.
//   COUNTS (exact, device-independent): render and compute passes with their sizes, draws,
//   triangles, SDF field fragments, march steps and shape evaluations (field-gpu.js profile
//   counters), buffer and texture uploads, readbacks, the governor's bytes, the JS heap.
//   TIMES (software renderer, relative only): CPU self time per system from a sampling
//   profile, and allocated bytes per system from a sampling heap profile, both mapped to
//   source files through the build's source maps.
// Budgets: src/engine/budgets.js. Docs: docs/performance-audit-20261215.md.
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { BUDGETS, checkCensus, censusRow } from '../src/engine/budgets.js'

const require = createRequire(import.meta.url)

// Installed before the page's own scripts: wraps the WebGPU prototypes so that every
// pass, draw, dispatch, upload and readback of a frame is counted (window.__census).
export const INSTRUMENT = () => {
  if (!globalThis.GPUDevice) return
  const C = (window.__census = { frames: [], frame: null, keep: 0 })
  const fresh = () => ({ passes: [], computePasses: 0, workgroups: 0, writeBuffer: 0, writeTexture: 0, writes: 0, submits: 0, readbacks: 0, uploads: {} })
  C.frame = fresh()
  C.next = () => {
    if (C.keep > 0) {
      C.frames.push(C.frame)
      C.keep--
    }
    C.frame = fresh()
  }
  const topo = new WeakMap(),
    bufferless = new WeakSet(),
    viewTex = new WeakMap(),
    rec = new WeakMap()
  const D = GPUDevice.prototype
  const crp = D.createRenderPipeline,
    crpa = D.createRenderPipelineAsync
  const tag = (p, d) => {
    if (p && typeof p === 'object') {
      topo.set(p, d?.primitive?.topology ?? 'triangle-list')
      // no vertex buffers: a pipeline whose draw(3) is a full-screen triangle (gpu-lucid.js, the compositor)
      if (!d?.vertex?.buffers?.length) bufferless.add(p)
    }
    return p
  }
  D.createRenderPipeline = function (d) {
    return tag(crp.call(this, d), d)
  }
  D.createRenderPipelineAsync = function (d) {
    return crpa.call(this, d).then((p) => tag(p, d))
  }
  // Live GPU memory: textures (size x format bytes x layers x mips x samples) and buffers, less destroyed ones.
  C.memory = { texture: 0, buffer: 0, textures: 0, buffers: 0 }
  const bytesOf = new WeakMap()
  const BPP = { r8unorm: 1, r16float: 2, rg8unorm: 2, r32float: 4, rg16float: 4, rgba8unorm: 4, 'rgba8unorm-srgb': 4, bgra8unorm: 4, 'bgra8unorm-srgb': 4, rgb10a2unorm: 4, rg11b10ufloat: 4, depth16unorm: 2, depth24plus: 4, 'depth24plus-stencil8': 4, depth32float: 4, rg32float: 8, rgba16float: 8, rgba32float: 16, r32uint: 4, rgba32uint: 16, rgba16uint: 8, rg32uint: 8 }
  const ct = D.createTexture
  D.createTexture = function (d) {
    const t = ct.call(this, d)
    const sz = Array.isArray(d.size) ? d.size : [d.size.width, d.size.height ?? 1, d.size.depthOrArrayLayers ?? 1]
    const mips = d.mipLevelCount ?? 1
    const b = (sz[0] ?? 1) * (sz[1] ?? 1) * (sz[2] ?? 1) * (BPP[d.format] ?? (/bc|etc|astc/.test(d.format) ? 1 : 4)) * (mips > 1 ? 4 / 3 : 1) * (d.sampleCount ?? 1)
    bytesOf.set(t, b)
    C.memory.texture += b
    C.memory.textures++
    return t
  }
  const td = GPUTexture.prototype.destroy
  GPUTexture.prototype.destroy = function () {
    const b = bytesOf.get(this)
    if (b) {
      C.memory.texture -= b
      C.memory.textures--
      bytesOf.delete(this)
    }
    return td.call(this)
  }
  const cb = D.createBuffer
  D.createBuffer = function (d) {
    const buf = cb.call(this, d)
    bytesOf.set(buf, d.size)
    C.memory.buffer += d.size
    C.memory.buffers++
    return buf
  }
  const bd = GPUBuffer.prototype.destroy
  GPUBuffer.prototype.destroy = function () {
    const b = bytesOf.get(this)
    if (b) {
      C.memory.buffer -= b
      C.memory.buffers--
      bytesOf.delete(this)
    }
    return bd.call(this)
  }
  const cv = GPUTexture.prototype.createView
  GPUTexture.prototype.createView = function (d) {
    const v = cv.call(this, d)
    viewTex.set(v, this)
    return v
  }
  const size = (att) => {
    const t = att && viewTex.get(att.view)
    return t ? [t.width, t.height, t.format] : null
  }
  const E = GPUCommandEncoder.prototype
  const brp = E.beginRenderPass
  E.beginRenderPass = function (desc) {
    const pass = brp.call(this, desc)
    const colors = (desc.colorAttachments ?? []).filter(Boolean)
    const s = size(colors[0]) ?? size(desc.depthStencilAttachment)
    const r = {
      label: desc.label ?? '',
      w: s?.[0] ?? 0,
      h: s?.[1] ?? 0,
      format: s?.[2] ?? '',
      colors: colors.length,
      depth: !!desc.depthStencilAttachment,
      clear: colors.some((a) => a.loadOp === 'clear') || desc.depthStencilAttachment?.depthLoadOp === 'clear',
      draws: 0,
      triangles: 0,
      indirect: 0,
      topology: null,
      bufferless: false,
      screen: 0,
      screenArea: 0,
      scissor: null,
    }
    C.frame.passes.push(r)
    rec.set(pass, r)
    return pass
  }
  const bcp = E.beginComputePass
  E.beginComputePass = function (desc) {
    C.frame.computePasses++
    return bcp.call(this, desc)
  }
  const P = GPURenderPassEncoder.prototype
  const tri = (t, v, n) => (t === 'triangle-strip' ? Math.max(0, v - 2) * n : t === 'triangle-list' || t == null ? Math.floor(v / 3) * n : 0)
  const sp = P.setPipeline
  P.setPipeline = function (p) {
    const r = rec.get(this)
    if (r) {
      r.topology = topo.get(p) ?? null
      r.bufferless = bufferless.has(p)
    }
    return sp.call(this, p)
  }
  const ssr = P.setScissorRect
  P.setScissorRect = function (x, y, w, h) {
    const r = rec.get(this)
    if (r) r.scissor = x === 0 && y === 0 && w === r.w && h === r.h ? null : [w, h]
    return ssr.call(this, x, y, w, h)
  }
  for (const name of ['draw', 'drawIndexed']) {
    const f = P[name]
    P[name] = function (v, n = 1, ...rest) {
      const r = rec.get(this)
      if (r) {
        r.draws++
        const triangles = tri(r.topology, v, n ?? 1)
        r.triangles += triangles
        if (C.caster && r.label === 'Sun shadow map') {
          const casters = (r.casters ??= Object.create(null))
          const item = (casters[C.caster] ??= { draws: 0, triangles: 0 })
          item.draws++
          item.triangles += triangles
          C.caster = null
        }
        // a full-screen triangle: every pixel of the pass runs the fragment shader once
        if (name === 'draw' && v === 3 && (n ?? 1) === 1 && r.bufferless) {
          r.screen++
          r.screenArea += r.scissor ? r.scissor[0] * r.scissor[1] : r.w * r.h
        }
      }
      return f.call(this, v, n, ...rest)
    }
  }
  for (const name of ['drawIndirect', 'drawIndexedIndirect']) {
    const f = P[name]
    P[name] = function (...a) {
      const r = rec.get(this)
      if (r) {
        r.draws++
        r.indirect++
      }
      return f.apply(this, a)
    }
  }
  const CP = GPUComputePassEncoder.prototype
  const dw = CP.dispatchWorkgroups
  CP.dispatchWorkgroups = function (x, y = 1, z = 1) {
    C.frame.workgroups += x * y * z
    return dw.call(this, x, y, z)
  }
  const Q = GPUQueue.prototype
  const wb = Q.writeBuffer
  Q.writeBuffer = function (buffer, offset, data, dataOffset = 0, sz) {
    const bpe = data?.BYTES_PER_ELEMENT ?? 1
    const n = sz != null ? sz * bpe : (data?.byteLength ?? 0) - dataOffset * bpe
    C.frame.writeBuffer += n
    C.frame.writes++
    // by buffer label (unlabelled: by its size), to find who uploads
    const key = buffer?.label || 'unlabelled ' + (buffer?.size ?? '?') + ' B'
    C.frame.uploads[key] = (C.frame.uploads[key] ?? 0) + n
    return wb.apply(this, arguments)
  }
  const wt = Q.writeTexture
  Q.writeTexture = function (dest, data) {
    C.frame.writeTexture += data?.byteLength ?? 0
    C.frame.writes++
    return wt.apply(this, arguments)
  }
  const sub = Q.submit
  Q.submit = function (b) {
    C.frame.submits++
    return sub.apply(this, arguments)
  }
  const ma = GPUBuffer.prototype.mapAsync
  GPUBuffer.prototype.mapAsync = function () {
    C.frame.readbacks++
    return ma.apply(this, arguments)
  }
}

// Which system a source file belongs to (CPU and allocation profiles).
const SYSTEMS = [
  ['traffic', /engine\/traffic\/|traffic|robotaxi|vehicle/],
  ['crowd and people', /characters\/(crowd|gait|body|xpbd)|crowd|street-crowd|titan-crowd/],
  ['minds', /mind/],
  ['contact', /contact/],
  ['flock', /flock|gull|fliers/],
  ['physics', /physics|cannon/],
  ['characters', /characters\/|field-character|tetrapod|loris|fox|crumble|parkie|spar|dragon|squibb/],
  ['field upload', /field-(gpu|actors|fleet|plan|residency|schedule|program|portable)/],
  ['mesh layers (gpu-world)', /gpu-(world|mesh|facade|shadow|ocean|splats|drift|lucid|rooks|finish|style)|mesh-batch|mirror-portal|draw-count/],
  ['streaming and tiles', /moglob-(cells|roads|trees|greens|gap|under|compact)|terrain|streaming|tile-plan|world-relief|cache/],
  ['titan city', /titan-|drift-|life-board|lantern/],
  ['compositor and looks', /compositor|looks|sun-sky|gpu-timing/],
  ['three.js', /node_modules\/three\//],
  ['world and player', /engine\/(world|player|resolution|governor|floating-origin|globe-camera|cameras|nav-)|main\.js|webmcp/],
]
export function systemOf(file) {
  if (!file) return '(no source: native, GC, idle)'
  for (const [name, re] of SYSTEMS) if (re.test(file)) return name
  return 'other'
}

function mapper(dist) {
  let SourceMapConsumer = null
  try {
    ;({ SourceMapConsumer } = require('source-map-js'))
  } catch {}
  const cache = new Map()
  return (url, line, column, withLine = false) => {
    if (!url) return null
    let consumer = cache.get(url)
    if (consumer === undefined) {
      consumer = null
      try {
        const file = path.join(dist, new URL(url).pathname)
        const map = file + '.map'
        if (SourceMapConsumer && fs.existsSync(map)) consumer = new SourceMapConsumer(JSON.parse(fs.readFileSync(map, 'utf8')))
      } catch {}
      cache.set(url, consumer)
    }
    if (!consumer) return new URL(url).pathname
    const o = consumer.originalPositionFor({ line: line + 1, column })
    return o.source ? o.source.replace(/^(\.\.\/)+/, '') + (withLine && o.line ? ':' + o.line : '') : new URL(url).pathname
  }
}

const short = (f) => String(f ?? '?').replace(/^.*lucidleangoose\//, '').replace(/^.*node_modules\//, '')

// Self time per source file and per system from a CDP CPU profile.
function cpuBySystem(profile, map) {
  const self = new Map()
  const byId = new Map(profile.nodes.map((n) => [n.id, n]))
  for (let i = 0; i < profile.samples.length; i++) {
    const n = byId.get(profile.samples[i])
    const dt = (profile.timeDeltas[i + 1] ?? 0) / 1000
    self.set(n, (self.get(n) ?? 0) + dt)
  }
  const files = new Map(),
    systems = new Map(),
    functions = new Map()
  for (const [n, ms] of self) {
    const cf = n.callFrame
    const special = ['(idle)', '(program)', '(garbage collector)'].includes(cf.functionName) ? cf.functionName : null
    const file = special ?? map(cf.url, cf.lineNumber, cf.columnNumber)
    const sys = special ?? systemOf(file)
    files.set(file ?? '(native)', (files.get(file ?? '(native)') ?? 0) + ms)
    systems.set(sys, (systems.get(sys) ?? 0) + ms)
    if (!special && cf.url) {
      const fn = short(map(cf.url, cf.lineNumber, cf.columnNumber, true))
      functions.set(fn, (functions.get(fn) ?? 0) + ms)
    }
  }
  return { files, systems, functions }
}

// Allocated bytes per source file and per system from a CDP sampling heap profile.
function allocBySystem(head, map) {
  const files = new Map(),
    systems = new Map(),
    functions = new Map()
  const walk = (n, parent) => {
    if (n.selfSize) {
      const cf = n.callFrame
      const file = map(cf.url, cf.lineNumber, cf.columnNumber) ?? '(native ' + (cf.functionName || '?') + ')'
      files.set(file, (files.get(file) ?? 0) + n.selfSize)
      // a native allocation (Array.prototype.map, ...) is charged to the script function that called it
      const owner = cf.url ? n : parent
      if (owner?.callFrame.url) {
        const of = owner.callFrame
        const fn = short(map(of.url, of.lineNumber, of.columnNumber, true)) + (cf.url ? '' : ' > ' + (cf.functionName || 'native'))
        functions.set(fn, (functions.get(fn) ?? 0) + n.selfSize)
      }
      const sys = systemOf(cf.url ? file : null)
      systems.set(sys, (systems.get(sys) ?? 0) + n.selfSize)
    }
    for (const c of n.children ?? []) walk(c, n.callFrame.url ? n : parent)
  }
  walk(head, null)
  return { files, systems, functions }
}

const top = (m, k = 12, scale = 1) =>
  Object.fromEntries(
    [...m]
      .sort((a, b) => b[1] - a[1])
      .slice(0, k)
      .map(([f, v]) => [f, Math.round(v * scale * 100) / 100]),
  )

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// Count differences against the last CPU write at this GPU address. Does not read
// back the GPU or infer what a subsequent skinning pass wrote to storage.
export function traceFieldWrites() {
  const C = window.__census, Q = GPUQueue.prototype, prior = Q.writeBuffer
  const copies = new WeakMap()
  let id = 0
  Q.writeBuffer = function (buffer, offset, data, start = 0, size) {
    const stride = buffer.label === 'Lucid field parameters' ? 24 : buffer.label === 'Field rest frames' ? 8 : 0
    if (stride) {
      const bytes = data.BYTES_PER_ELEMENT ?? 1
      const length = size == null ? data.byteLength - start * bytes : size * bytes
      if (length % (4 * stride) || offset % (4 * stride)) throw Error('Partial field record')
      const src = new Uint32Array(data.buffer ?? data, (data.byteOffset ?? 0) + start * bytes, length / 4)
      if (!copies.has(buffer)) copies.set(buffer, {
        id: ++id, words: new Uint32Array(buffer.size / 4), known: new Uint8Array(buffer.size / (4 * stride)),
      })
      const dst = copies.get(buffer)
      const frames = C.frame.field_records ??= {}
      const row = frames[dst.id] ??= {
        stride, capacity: dst.known.length, writes: 0, rows: 0, first: 0, changed: 0, vectors: Array(stride / 4).fill(0),
      }
      row.writes++
      row.rows += src.length / stride
      for (let i = 0; i < src.length; i += stride) {
        const at = offset / 4 + i, r = at / stride
        if (!dst.known[r]) {
          dst.known[r] = 1
          row.first++
        } else {
          let changed = false
          for (let j = 0; j < stride; j += 4) {
            for (let k = j; k < j + 4; k++) if (src[i + k] !== dst.words[at + k]) {
              row.vectors[j / 4]++
              changed = true
              break
            }
          }
          if (changed) row.changed++
        }
      }
      dst.words.set(src, offset / 4)
    }
    return prior.apply(this, arguments)
  }
  C.stopFieldTrace = () => {
    Q.writeBuffer = prior
    delete C.stopFieldTrace
  }
}

// Optional street probe. The number of visible fields and the number of
// world physics bodies do not tell us how many anatomy solvers are running.
// Follow identities between consecutive presented frames. A fresh solver
// can have hundreds of preparation steps before we first see it.
export function traceAnatomy() {
  const C = window.__census, next = C.next
  const last = new WeakMap()
  let frame = 0
  C.next = () => {
    frame++
    const w = window.player.world
    const s = w?.characterSystem?.system
    const people = s?.people
    let assigned = 0, active = 0, steps = 0, unseen = 0
    if (people) for (let i = 0; i < people.length; i++) {
      const sim = people[i].nearBody?.sim
      if (!sim) continue
      assigned++
      const n = sim.stats.steps
      let old = last.get(sim)
      if (old && old.frame === frame - 1 && n >= old.steps) {
        if (n > old.steps) active++
        steps += n - old.steps
      } else {
        unseen++
        if (!old) last.set(sim, old = {})
      }
      old.frame = frame
      old.steps = n
    }
    const c = w?.crumble?.sim
    let crumble = null
    if (c) {
      const n = c.stats.steps
      let old = last.get(c)
      if (old && old.frame === frame - 1 && n >= old.steps) crumble = n - old.steps
      if (!old) last.set(c, old = {})
      old.steps = n
      old.frame = frame
    }
    if (C.keep > 0) C.frame.anatomy = {
      people: people?.length ?? null, near: s?.stats?.near ?? null, assigned, active, steps, unseen,
      crumble_present: !!c, crumble_steps: crumble,
    }
    next()
  }
}

// Match uploaded or copied vertex and index buffers to the slab that actually draws.
// Track the previous bind across warmup, culling, and individual frame counts.
export function traceGeometry(match) {
  const C = window.__census, world = window.player.world
  const Q = GPUQueue.prototype, E = GPUCommandEncoder.prototype, P = GPURenderPassEncoder.prototype
  const write = Q.writeBuffer, copy = E.copyBufferToBuffer, vertex = P.setVertexBuffer, index = P.setIndexBuffer
  const log = world.drawLog, next = C.next
  const ids = new WeakMap(), previous = new WeakMap(), pending = new WeakMap()
  let serial = 0, frame = 0, source, row
  const largest = [], largestCopies = []
  function id(buffer) {
    if (!ids.has(buffer)) ids.set(buffer, ++serial)
    return ids.get(buffer)
  }
  function transfer(buffer) {
    if (!buffer?.label?.includes(match) || !/^Mesh (vertex|index) · /.test(buffer.label)) return
    let rec = pending.get(buffer)
    if (rec?.frame !== frame) {
      rec = { frame, bytes: 0, writes: 0 }
      pending.set(buffer, rec)
    }
    return rec
  }
  function take(buffer) {
    const rec = pending.get(buffer)
    pending.delete(buffer)
    return rec?.frame === frame ? rec : undefined
  }
  Q.writeBuffer = function (buffer, offset, data, start = 0, size) {
    const rec = transfer(buffer)
    if (rec) {
      const stride = data.BYTES_PER_ELEMENT ?? 1
      rec.bytes += size == null ? data.byteLength - start * stride : size * stride
      rec.writes++
    }
    return write.apply(this, arguments)
  }
  E.copyBufferToBuffer = function (from, fromOffset, to, toOffset, bytes) {
    const rec = bytes > 0 ? transfer(to) : undefined
    if (rec) {
      rec.copyBytes = (rec.copyBytes ?? 0) + bytes
      ;(rec.copies ??= []).push({ source_buffer: id(from), source_offset: fromOffset, destination_offset: toOffset, bytes })
    }
    return copy.apply(this, arguments)
  }
  world.drawLog = function (mesh, mirrored, shadow) {
    log?.call(this, mesh, mirrored, shadow)
    source = mesh.geometry?.userData?.partial ? mesh : null
  }
  P.setVertexBuffer = function (slot, buffer) {
    if (slot === 0) {
      row = null
      if (source && buffer?.label?.startsWith('Mesh vertex · ') && buffer.label.includes(match)) {
        const g = source.geometry, p = g.userData.partial
        const before = previous.get(g)
        const now = { buffer: id(buffer), capacity: buffer.size, base: p.base, version: p.version }
        previous.set(g, now)
        const v = take(buffer)
        row = { frame, mesh: source.id, name: buffer.label.slice('Mesh vertex · '.length),
          before: before ?? null, now, floor: p.floor, span: p.vertexCount ?? null,
          vertex_bytes: v?.bytes ?? 0, vertex_writes: v?.writes ?? 0,
          index_count: p.indexCount }
        if (v?.copyBytes) {
          row.vertex_copy_bytes = v.copyBytes
          row.vertex_copies = v.copies
        }
      }
      source = null
    }
    return vertex.apply(this, arguments)
  }
  P.setIndexBuffer = function (buffer) {
    if (row) {
      const i = take(buffer)
      row.index_buffer = id(buffer)
      row.index_capacity = buffer.size
      row.index_bytes = i?.bytes ?? 0
      row.bytes = row.vertex_bytes + row.index_bytes
      const copyBytes = (row.vertex_copy_bytes ?? 0) + (i?.copyBytes ?? 0)
      if (copyBytes) {
        row.copy_bytes = copyBytes
        row.index_copy_bytes = i?.copyBytes ?? 0
        row.index_copies = i?.copies ?? []
        row.vertex_copy_bytes ??= 0
        row.vertex_copies ??= []
      }
      if (row.bytes || row.copy_bytes) (C.frame.geometry ??= []).push(row)
      row = null
    }
    return index.apply(this, arguments)
  }
  C.next = () => {
    if (C.frame.geometry) {
      largest.push(...C.frame.geometry.filter((r) => r.bytes))
      largest.sort((a, b) => b.bytes - a.bytes)
      if (largest.length > 16) largest.length = 16
      largestCopies.push(...C.frame.geometry.filter((r) => r.copy_bytes))
      largestCopies.sort((a, b) => b.copy_bytes - a.copy_bytes)
      if (largestCopies.length > 16) largestCopies.length = 16
    }
    frame++
    next()
  }
  C.stopGeometry = () => {
    world.drawLog = log
    Q.writeBuffer = write
    E.copyBufferToBuffer = copy
    P.setVertexBuffer = vertex
    P.setIndexBuffer = index
    C.next = next
    delete C.stopGeometry
    return { match, frames: frame, largest, ...(largestCopies.length && { largest_copies: largestCopies }) }
  }
}

// Optional trace for instanced geometry. A label can name several GPU buffers. Associate
// writes with the buffer actually bound at slot 1, then read the source versions at draw.
export function traceInstances({ match, refresh }) {
  const C = window.__census, ids = new WeakMap()
  let next = 0
  const entry = buffer => {
    if (!C.keep || !buffer?.label?.startsWith('Mesh instance') || !buffer.label.includes(match)) return
    if (!ids.has(buffer)) ids.set(buffer, ++next)
    const id = ids.get(buffer)
    const trace = C.frame.instances ??= {}
    return trace[id] ??= { label: buffer.label, capacity_bytes: buffer.size, writes: [] }
  }
  const Q = GPUQueue.prototype, write = Q.writeBuffer
  if (match) Q.writeBuffer = function (buffer, offset, data, start = 0, size) {
    const item = entry(buffer)
    if (item) {
      const stride = data.BYTES_PER_ELEMENT ?? 1
      item.writes.push([offset, size == null ? data.byteLength - start * stride : size * stride])
    }
    return write.apply(this, arguments)
  }
  const world = window.player.world, log = world.drawLog
  let source
  world.drawLog = function (mesh, mirrored, shadow) {
    log?.call(this, mesh, mirrored, shadow)
    if (refresh && shadow) C.caster = mesh.name || mesh.material?.name || mesh.parent?.name || 'unnamed mesh'
    source = mesh.isInstancedMesh ? mesh : null
  }
  const P = GPURenderPassEncoder.prototype, bind = P.setVertexBuffer
  if (match) P.setVertexBuffer = function (slot, buffer) {
    if (slot === 1) {
      const item = entry(buffer)
      if (item && source) {
        item.mesh = source.id
        item.source_count = source.count
        item.matrix_version = source.instanceMatrix.version
        item.colour_version = source.instanceColor?.version ?? null
      }
      source = null
    }
    return bind.apply(this, arguments)
  }
  C.stopTrace = () => {
    world.drawLog = log
    P.setVertexBuffer = bind
    Q.writeBuffer = write
    delete C.stopTrace
  }
}

// Count `n` frames (window.__census), at most `cap` seconds.
async function countFrames(page, n, cap, refresh = false, match = null) {
  if (refresh || match) await page.evaluate(traceInstances, { match, refresh })
  await page.evaluate(({ n, refresh }) => {
    if (refresh) {
      const world = window.player.world
      if (!world.shadowRedraw) throw new Error('No sun shadow map to refresh')
      world.shadowRedraw()
    }
    window.__census.frames = []
    window.__census.keep = n
  }, { n, refresh })
  const end = Date.now() + cap * 1000
  while (Date.now() < end) {
    const got = await page.evaluate(() => window.__census.frames.length)
    if (got >= n) break
    await sleep(500)
  }
  return page.evaluate(() => {
    window.__census.stopTrace?.()
    return window.__census.frames
  })
}

async function waitFrames(page, n, cap) {
  await countFrames(page, n, cap)
}

// Streaming settles when the live GPU buffers stop changing (no tile created or freed) and the drawn triangles of a
// frame stop moving (the governor's controller has converged): three samples in a row within 2%, two frames apart.
// Returns the seconds waited, or null at the cap.
export async function waitQuiet(page, cap) {
  const t0 = Date.now()
  let last = null,
    still = 0
  while (Date.now() - t0 < cap * 1000) {
    const f = await countFrames(page, 2, Math.max(1, cap - (Date.now() - t0) / 1000))
    const tris = f.length ? f[f.length - 1].passes.reduce((t, p) => t + p.triangles, 0) : 0
    const mem = await page.evaluate(() => ({ ...window.__census.memory }))
    const now = { buffers: mem.buffers, bytes: mem.buffer + mem.texture, tris }
    const near = (a, b) => Math.abs(a - b) <= 0.02 * Math.max(a, b, 1)
    if (last && now.buffers === last.buffers && near(now.bytes, last.bytes) && near(now.tris, last.tris)) still++
    else still = 0
    last = now
    if (still >= 2) return Math.round((Date.now() - t0) / 1000)
    await sleep(3000)
  }
  return null
}

const median = (a) => {
  const s = [...a].sort((x, y) => x - y)
  return s.length ? s[Math.floor((s.length - 1) / 2)] : 0
}

// Per-frame GPU counts: passes (each with size, draws, triangles), the totals, and the main pass.
export function frameSummary(frames, width, height, samples = false) {
  const per = frames.map((f) => {
    const px = width * height || 1
    let draws = 0,
      triangles = 0,
      indirect = 0,
      pixelPasses = 0,
      fullscreen = 0,
      screenDraws = 0,
      shadowTexels = 0,
      screenPx = 0,
      depthOnly = 0,
      main = null
    for (const p of f.passes) {
      draws += p.draws
      triangles += p.triangles
      indirect += p.indirect
      // A shadow map (depth only, square, a power of two) has a fixed size: its texels are counted apart
      // (shadow_mtexels), not as passes over the view, whose size the census scales.
      if (!p.colors && p.depth && p.w === p.h && (p.w & (p.w - 1)) === 0 && p.w >= 256) shadowTexels += p.w * p.h
      else pixelPasses += (p.w * p.h) / px
      if (p.draws === 1 && p.triangles <= 2) fullscreen++
      screenDraws += p.screen ?? 0
      screenPx += (p.screenArea ?? (p.screen ?? 0) * p.w * p.h) / px
      if (!p.colors && p.depth) depthOnly++
      if (!main || p.draws > main.draws) main = p
    }
    return {
      passes: f.passes.length,
      compute_passes: f.computePasses,
      workgroups: f.workgroups,
      draws,
      triangles,
      indirect,
      pixel_passes: pixelPasses,
      fullscreen_passes: fullscreen,
      screen_draws: screenDraws,
      shadow_mtexels: shadowTexels / 1048576,
      screen_px: screenPx,
      depth_only_passes: depthOnly,
      main_draws: main?.draws ?? 0,
      main_triangles: main?.triangles ?? 0,
      upload_bytes: f.writeBuffer + f.writeTexture,
      writes: f.writes,
      submits: f.submits,
      readbacks: f.readbacks,
      uploads: f.uploads,
      list: f.passes.map((p) => `${p.label || '-'} ${p.w}x${p.h}${p.colors ? '' : ' depth'} d${p.draws} t${p.triangles}${p.screen ? ` s${p.screen}` : ''}`),
    }
  })
  const keys = Object.keys(per[0] ?? {}).filter((k) => k !== 'list' && k !== 'uploads')
  const out = {}
  for (const k of keys) {
    const v = per.map((p) => p[k])
    out[k] = { median: Math.round(median(v) * 100) / 100, max: Math.round(Math.max(...v) * 100) / 100 }
  }
  // The pass list of the frame with the median draw count.
  const pick = per.length ? per.slice().sort((a, b) => a.draws - b.draws)[Math.floor((per.length - 1) / 2)] : null
  out.pass_list = pick?.list ?? []
  // The peak can include a periodic pass absent from the median frame. Keep its
  // actual pass list so we never combine maxima from different frames.
  const peak = per.find((p) => p.triangles === out.triangles.max)
  out.peak_triangle_pass_list = peak?.list ?? []
  if (peak) {
    const casters = frames[per.indexOf(peak)].passes.find((p) => p.casters)?.casters
    if (casters) out.peak_shadow_casters = casters
  }
  if (frames.some(f => f.anatomy)) out.anatomy_frames = frames.map(f => f.anatomy ?? null)
  if (frames.some(f => f.geometry)) out.geometry_frames = frames.map(f => f.geometry ?? [])
  if (frames.some(f => f.instances)) out.instance_frames = frames.map(f => f.instances ?? {})
  // The largest uploads of the median draw frame, KiB.
  out.uploads_kb = Object.fromEntries(
    Object.entries(pick?.uploads ?? {})
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([k, v]) => [k, Math.round(v / 102.4) / 10]),
  )
  // The median draw frame can omit the writes that set the upload budget.
  // Keep exact bytes in frame order, separating texture data from buffer labels.
  if (samples) out.upload_frames = frames.map((f, i) => ({
    draws: per[i].draws, triangles: per[i].triangles, bytes: per[i].upload_bytes,
    texture_bytes: f.writeTexture, buffers: f.uploads ?? {},
  }))
  if (frames.some(f => f.field_records)) out.field_records = frames.map(f => f.field_records ?? {})
  out.n = per.length
  return out
}

/**
 * One census run: open the route at the tier, run the steps, settle, then count.
 * o: { frames, cap, profile (CPU and allocation profiles), scale, viewport }
 */
export async function censusOne(browser, dist, serve, scenario, tier, o = {}) {
  const [w, h] = (o.viewport || '960x600').split('x').map(Number)
  const context = await browser.newContext({ viewport: { width: w, height: h } })
  await context.addInitScript(INSTRUMENT)
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e.message || e)))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 300)))
  await serve(page, dist)
  const url = 'https://goose.test/?offscreen&tier=' + tier + scenario.route
  const t0 = Date.now()
  const cap = Number(o.cap) || 600
  const result = { scenario: scenario.id, tier, route: scenario.route }
  const log = (m) => o.verbose && console.log('  ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s ' + m)
  try {
    await page.goto(url, { timeout: 300_000 }) // a loaded machine can take minutes to load the page
    await page.waitForFunction(() => window.ready && window.player?.world && window.lucidGoose?.bench && window.__census, null, { timeout: cap * 1000, polling: 1000 })
    await page.evaluate((scale) => {
      const s = document.getElementById('resolution')
      if (s && [...s.options].some((x) => x.value === scale)) {
        s.value = scale
        s.dispatchEvent(new Event('change'))
      }
      const P = window.player
      const prev = P.afterFrame
      P.afterFrame = (dt, p) => {
        prev?.(dt, p)
        window.__census.next()
      }
    }, String(o.scale ?? '0.5'))
    if (o['trace-fields']) await page.evaluate(traceFieldWrites)
    if (o['trace-anatomy']) await page.evaluate(traceAnatomy)
    if (o['trace-geometry']) await page.evaluate(traceGeometry, o['trace-geometry'])
    log('loaded')
    for (const step of scenario.steps ?? []) {
      try {
        // each go_to waits for its flight to arrive (get_flight): a duration_s is a minimum, and the next go_to
        // would replace a flight still under way (docs/flight-20261215.md)
        if (step.go_to)
          await page.evaluate(async (a) => {
            const t = window.lucidGoose.tools
            await t.call('go_to', a)
            for (let k = 0; k < 1200 && (await t.call('get_flight', {})).status === 'moving'; k++) await new Promise((r) => setTimeout(r, 100))
          }, step.go_to)
        else if (step.set_time) await page.evaluate((a) => window.lucidGoose.tools.call('set_time', a), step.set_time)
      } catch (e) {
        errors.push('step: ' + String(e.message || e).split('\n')[0])
      }
    }
    log('steps done')
    await waitFrames(page, scenario.settle_frames ?? 12, Number(o['settle-cap']) || cap)
    const quiet = await waitQuiet(page, Number(o['settle-cap']) || cap)
    result.quiet_s = quiet
    log(quiet == null ? 'settled (still streaming at the cap)' : 'settled, quiet after ' + quiet + ' s')
    if (o['refresh-shadow']) result.refresh_shadow = true
    const frames = await countFrames(page, Number(o.frames) || 4, cap, !!result.refresh_shadow, o['trace-instances'])
    if (o['trace-geometry']) result.geometry_trace = await page.evaluate(() => window.__census.stopGeometry())
    if (o['trace-fields']) await page.evaluate(() => window.__census.stopFieldTrace())
    if (result.refresh_shadow && !frames[0]?.passes.some((p) => p.label === 'Sun shadow map'))
      throw Error('No sun shadow pass on the requested frame. Check the sun and shadow layer.')
    const canvas = await page.evaluate(() => [window.player.outputCanvas.width, window.player.outputCanvas.height])
    result.canvas = canvas
    result.gpu = frameSummary(frames, canvas[0], canvas[1], o.samples)
    log('counted ' + frames.length + ' frames')
    result.page = await page.evaluate(() => window.lucidGoose.bench.census({ profile: true, frames: 3 }))
    // GPU objects never destroyed (left to the garbage collector) stay in these sums: an upper bound.
    result.gpu_memory = await page.evaluate(() => {
      const m = window.__census.memory
      return { texture_mb: Math.round((m.texture / 1048576) * 10) / 10, buffer_mb: Math.round((m.buffer / 1048576) * 10) / 10, textures: m.textures, buffers: m.buffers }
    })
    log('page census')
    if (o.profile !== false) {
      const cdp = await context.newCDPSession(page)
      const map = mapper(dist)
      const n = Number(o.profileFrames) || 4
      await cdp.send('Profiler.enable')
      await cdp.send('Profiler.setSamplingInterval', { interval: 250 })
      await cdp.send('Profiler.start')
      const t = Date.now()
      const cpuFrames = await countFrames(page, n, cap)
      const got = cpuFrames.length
      const { profile } = await cdp.send('Profiler.stop')
      const cpu = cpuBySystem(profile, map)
      log('cpu profile')
      const perFrame = 1 / Math.max(1, got)
      result.cpu = {
        note: 'software, relative only: ms of main-thread self time per frame',
        frames: got,
        wall_ms_per_frame: Math.round(((Date.now() - t) / Math.max(1, got)) * 10) / 10,
        systems: top(cpu.systems, 20, perFrame),
        files: top(new Map([...cpu.files].map(([f, v]) => [short(f), v])), 15, perFrame),
        functions: top(cpu.functions, 15, perFrame),
      }
      if (o['trace-anatomy']) result.cpu.anatomy_frames = cpuFrames.map(f => f.anatomy)
      await cdp.send('HeapProfiler.enable')
      await cdp.send('HeapProfiler.startSampling', { samplingInterval: 16384, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true })
      const heap0 = await page.evaluate(() => performance.memory?.usedJSHeapSize ?? 0)
      const heapFrames = await countFrames(page, n, cap)
      const got2 = heapFrames.length
      const { profile: hp } = await cdp.send('HeapProfiler.stopSampling')
      const alloc = allocBySystem(hp.head, map)
      const total = [...alloc.systems.values()].reduce((a, b) => a + b, 0)
      const kb = 1 / 1024 / Math.max(1, got2)
      result.alloc = {
        note: 'sampled allocations (16 KB interval, collected objects included): KB per frame',
        frames: got2,
        kb_per_frame: Math.round(total * kb * 10) / 10,
        systems: top(alloc.systems, 20, kb),
        files: top(new Map([...alloc.files].map(([f, v]) => [short(f), v])), 15, kb),
        functions: top(alloc.functions, 15, kb),
        heap_delta_mb: Math.round((((await page.evaluate(() => performance.memory?.usedJSHeapSize ?? 0)) - heap0) / 1048576) * 10) / 10,
      }
      if (o['trace-anatomy']) result.alloc.anatomy_frames = heapFrames.map(f => f.anatomy)
      await cdp.detach()
    }
  } catch (e) {
    result.error = String(e.message || e).split('\n')[0]
  }
  result.page_errors = errors.slice(0, 10)
  result.wall_s = Math.round((Date.now() - t0) / 100) / 10
  await context.close()
  if (!result.error) {
    result.row = censusRow(result)
    result.check = checkCensus(result, tier)
  }
  return result
}

// Per address, a first write has no previous CPU value. Keep it out of
// both the changed and the unchanged columns, even on the first frame.
export function fieldWriteTotals(frames) {
  const byBuffer = new Map()
  for (const frame of frames) for (const [id, r] of Object.entries(frame)) {
    if (!byBuffer.has(id)) byBuffer.set(id, {
      id, stride: r.stride, capacity: r.capacity, writes: 0, rows: 0,
      first: 0, changed: 0, same: 0, bytes: 0, vectors: Array(r.vectors.length).fill(0),
    })
    const b = byBuffer.get(id)
    b.bytes += 4 * r.stride * r.rows
    b.same += r.rows - r.changed - r.first
    for (const key of ['writes', 'rows', 'first', 'changed']) b[key] += r[key]
    r.vectors.forEach((n, j) => { b.vectors[j] += n })
  }
  return [...byBuffer.values()].sort((a, b) => b.bytes - a.bytes)
}

function fieldTable(r) {
  const frames = r.gpu?.field_records
  if (!frames?.length) return []
  return [
    '## Field writes · ' + r.scenario + ' · ' + r.tier + ' · ' + frames.length + ' frames',
    '',
    'Changes compare CPU writes to the same address. A later GPU skinning pass can modify that address.',
    '',
    '| Buffer | Record | Capacity | Calls | Bytes | First | Changed | Same | Changed vectors in storage order |',
    '| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |',
    ...fieldWriteTotals(frames).map(b => [
      '', b.id, b.stride === 8 ? 'Rest' : 'Pose', b.capacity, b.writes, b.bytes,
      b.first, b.changed, b.same, b.vectors.join(' / '), '',
    ].join(' | ').trim()),
    '',
  ]
}

/** Markdown of a census file: one row per scenario and tier, then the over-budget lines. */
export function censusMarkdown(file) {
  const head =
    '| Scenario | Tier | Canvas | Passes | Pixel passes | Screen draws (px) | Shadow Mtexels | Draws (main) | Triangles (main) | Field batches / inst. | Field frag./px | Field steps/px | Shape evals/px | Upload KB | Readbacks | Gov. MB | GPU tex/buf MB | Heap MB | CPU ms* | Alloc KB* |'
  const rows = file.results.map((r) => {
    if (r.error) return `| ${r.scenario} | ${r.tier} | ERROR ${r.error} |`
    const x = r.row
    return `| ${r.scenario} | ${r.tier} | ${r.canvas.join('x')} | ${x.passes} | ${x.pixel_passes} | ${x.screen_draws ?? 0} (${x.screen_px ?? 0}) | ${x.shadow_mtexels ?? 0} | ${x.draws} (${x.main_draws}) | ${x.triangles} (${x.main_triangles}) | ${x.field_batches} / ${x.field_instances} | ${x.field_fragments_px} | ${x.field_steps_px} | ${x.shape_evals_px} | ${x.upload_kb} | ${x.readbacks} | ${x.governor_mb} | ${x.texture_mb}/${x.buffer_mb} | ${x.heap_mb} | ${x.cpu_ms ?? '-'} | ${x.alloc_kb ?? '-'} |`
  })
  const over = file.results.flatMap((r) => (r.check?.over ?? []).map((o) => `- ${r.scenario} [${r.tier}]: ${o.key} ${o.value} > ${o.budget}${o.known ? ' (known: ' + o.known + ')' : ''}`))
  return [
    '# Census ' + String(file.date).slice(0, 10) + ' · commit ' + file.commit,
    '',
    '**Counts are exact and device-independent. Columns with * are software times (SwiftShader, loaded VM): relative only.**',
    '',
    head,
    '|' + ' --- |'.repeat(20),
    ...rows,
    '',
    '## Over budget',
    '',
    ...(over.length ? over : ['- none']),
    '',
    ...file.results.flatMap(fieldTable),
  ].join('\n')
}

export { BUDGETS }
