// The frame budgets (src/engine/budgets.js) and the census check the gate uses (scripts/bench.mjs --gate).
import test from 'node:test'
import merged from '../docs/perf-census-20261216/2026-12-16-2d3a384-gate-merged-views.json' with { type: 'json' }
import { runInNewContext } from 'node:vm'
import assert from 'node:assert/strict'
import { BUDGETS, GATED, censusRow, checkCensus } from '../src/engine/budgets.js'
import { TIERS } from '../src/engine/governor.js'
import { QUEST } from '../src/engine/quest-xr.js'
import { censusMarkdown, fieldWriteTotals, frameSummary, systemOf, traceAnatomy, traceFieldWrites, traceGeometry, traceInstances } from '../scripts/bench-census.mjs'

test('the quest budgets are Meta numbers and the governor reads them', () => {
  assert.equal(BUDGETS.quest.draws, QUEST.draws)
  assert.equal(BUDGETS.quest.triangles, QUEST.trianglesPerEye)
  assert.equal(BUDGETS.quest.textureMB, QUEST.textureMB)
  assert.equal(TIERS.quest.triangles, BUDGETS.quest.governorTriangles)
  assert.equal(TIERS.quest.total, BUDGETS.quest.governorMB)
  assert.ok(BUDGETS.quest.governorTriangles < BUDGETS.quest.triangles)
  for (const t of ['phone', 'ios-phone', 'phone-low']) assert.equal(TIERS[t].triangles, BUDGETS.phone.governorTriangles)
  for (const tier of ['quest', 'phone', 'desktop']) for (const k of Object.values(GATED)) assert.ok(Number.isFinite(BUDGETS[tier][k]), tier + ' ' + k)
})

const frame = (draws, triangles) => ({
  passes: [
    { label: 'shadow', w: 1024, h: 1024, colors: 0, depth: true, draws: 10, triangles: 1000, indirect: 0 },
    { label: '', w: 100, h: 100, colors: 1, depth: true, draws, triangles, indirect: 0, screen: 2 },
    { label: 'finish', w: 100, h: 100, colors: 1, depth: false, draws: 1, triangles: 1, indirect: 0, screen: 1 },
  ],
  computePasses: 0,
  workgroups: 0,
  writeBuffer: 2048,
  writeTexture: 0,
  writes: 3,
  submits: 1,
  readbacks: 1,
})

test('frameSummary counts passes, draws, triangles and pixel passes per frame', () => {
  const s = frameSummary([frame(20, 5000), frame(30, 9000), frame(25, 7000)], 100, 100)
  assert.equal(s.n, 3)
  assert.equal(s.passes.median, 3)
  assert.equal(s.draws.median, 36)
  assert.equal(s.main_draws.max, 30)
  assert.equal(s.triangles.median, 8001)
  assert.equal(s.depth_only_passes.median, 1)
  assert.equal(s.fullscreen_passes.median, 1)
  // the 1024 x 1024 shadow map is counted in texels, not as passes over the 100 x 100 view
  assert.equal(s.pixel_passes.median, 2)
  assert.equal(s.shadow_mtexels.median, 1)
  assert.equal(s.pass_list.length, 3)
  // two field meshes drawn as full-screen triangles in the main pass, and the finish
  assert.equal(s.screen_draws.median, 3)
  assert.equal(s.screen_px.median, 3)
})

test('frameSummary keeps the passes from the highest triangle frame, even with fewer draws', () => {
  const refresh = frame(15, 4000)
  refresh.passes[0].triangles = 8000
  refresh.passes[0].casters = { towers: { draws: 10, triangles: 8000 } }
  const s = frameSummary([frame(25, 7000), refresh, frame(30, 9000)], 100, 100)
  assert.equal(s.triangles.max, 12001)
  assert.match(s.pass_list[1], /d25 t7000/)
  assert.deepEqual(s.peak_shadow_casters, refresh.passes[0].casters)
  assert.match(s.peak_triangle_pass_list[0], /shadow .*t8000/)
  assert.match(s.peak_triangle_pass_list[1], /d15 t4000/)
  assert.deepEqual(frameSummary([], 100, 100).peak_triangle_pass_list, [])
})

test('sampled uploads stay in frame order when draw and upload medians differ', () => {
  const frames = [frame(25, 2000), frame(30, 4000), frame(15, 3000)]
  for (const [i, f] of frames.entries()) {
    f.writeTexture = i * 512
    f.uploads = { ['batch' + i]: f.writeBuffer }
  }
  const plain = frameSummary(frames, 100, 100)
  const { upload_frames, ...rest } = frameSummary(frames, 100, 100, true)
  assert.deepEqual(rest, plain)
  assert.deepEqual(plain.uploads_kb, { batch0: 2 })
  assert.equal(plain.upload_bytes.median, 2560)
  assert.deepEqual(upload_frames.map(f => f.bytes), [2048, 2560, 3072])
  assert.deepEqual(upload_frames[1], { draws: 41, triangles: 5001, bytes: 2560, texture_bytes: 512, buffers: { batch1: 2048 } })
  assert.deepEqual(frameSummary([], 100, 100, true).upload_frames, [])
})

test('checkCensus: over budget fails, a known ceiling holds, half fields are required on quest', () => {
  const result = {
    scenario: 's',
    canvas: [100, 100],
    gpu: frameSummary([frame(200, 5000)], 100, 100),
    page: { field: { batches: 1, instances: 1, invoked: 10000, steps: 50000, shape_evals: 500000 }, half_fields: true, governor: { used_mb: 10 }, heap_mb: 50 },
  }
  const row = censusRow(result)
  assert.equal(row.draws, 211)
  assert.equal(row.field_steps_px, 5)
  assert.equal(row.readbacks, 0)
  let c = checkCensus({ ...result, row }, 'quest')
  assert.deepEqual(c.fail.map((o) => o.key).sort(), ['draws'])
  c = checkCensus({ ...result, row }, 'quest', { 's/quest': { draws: { ceiling: 220, why: 'test' }, pixel_passes: { ceiling: 200, why: 'test' } } })
  assert.equal(c.fail.length, 0)
  assert.equal(c.over.length, 1)
  c = checkCensus({ ...result, row: { ...row, half_fields: false } }, 'quest', { 's/quest': { draws: { ceiling: 220, why: 't' }, pixel_passes: { ceiling: 200, why: 't' } } })
  assert.deepEqual(c.fail.map((o) => o.key), ['half_fields'])
  assert.ok(!checkCensus({ ...result, row: { ...row, half_fields: false } }, 'desktop').fail.some((o) => o.key === 'half_fields'))
})

test('systemOf groups source files into systems', () => {
  assert.equal(systemOf('src/engine/traffic/traffic.js'), 'traffic')
  assert.equal(systemOf('src/engine/characters/crowd.js'), 'crowd and people')
  assert.equal(systemOf('src/engine/characters/mind.js'), 'minds')
  assert.equal(systemOf('node_modules/three/build/three.core.js'), 'three.js')
  assert.equal(systemOf(null), '(no source: native, GC, idle)')
})

test('budget tiers: phones and the Quest have no planar mirror, computers keep it', async () => {
  const { budgetTier, budgetsOf } = await import('../src/engine/budgets.js')
  assert.equal(budgetTier('quest'), 'quest')
  for (const t of ['phone', 'phone-low', 'ios-phone']) assert.equal(budgetTier(t), 'phone')
  for (const t of ['desktop', 'desktop-low', 'mac', 'ios-tablet', undefined]) assert.equal(budgetTier(t), 'desktop')
  assert.equal(budgetsOf('quest').planarMirror, false)
  assert.equal(budgetsOf('ios-phone').planarMirror, false)
  assert.equal(budgetsOf('desktop').planarMirror, true)
})

test('Canary Wharf street has no exception to the Quest triangle or upload budgets', () => {
  const street = (triangles, upload_kb) => checkCensus({ scenario: 'cw-street', row: { triangles, upload_kb } }, 'quest')
  assert.equal(street(750000, 512).fail.length, 0)
  assert.deepEqual(street(750001, 512).fail.map((o) => o.key), ['triangles'])
  assert.deepEqual(street(750000, 513).fail.map((o) => o.key), ['upload_kb'])
})

test('Both integrated Wharf views pass the normal Quest gate with no upload allowance', () => {
  assert.deepEqual(merged.results.map(r => r.scenario), ['cw-street', 'moglob-aerial'])
  for (const r of merged.results) {
    assert.deepEqual(checkCensus(r, 'quest').over, [])
    assert.equal(r.row.upload_kb, censusRow(r).upload_kb)
    const over = checkCensus({ scenario: r.scenario, row: { upload_kb: 513 } }, 'quest')
    assert.deepEqual(over.fail.map(o => o.key), ['upload_kb'])
  }
})

test('instance trace distinguishes buffers with one label and keeps version and byte offsets on the bound mesh', () => {
  class GPUQueue { writeBuffer() {} }
  class GPURenderPassEncoder { setVertexBuffer() {} }
  const world = { drawLog() {} }, prior = world.drawLog, write = GPUQueue.prototype.writeBuffer
  const C = { frame: frame(1, 1), keep: 2 }
  runInNewContext('(' + traceInstances + ')({match:"boxes",refresh:true})', {
    GPUQueue, GPURenderPassEncoder, window: { __census: C, player: { world } },
  })
  const a = { label: 'Mesh instance · boxes', size: 400 }, b = { ...a }
  const q = new GPUQueue(), pass = new GPURenderPassEncoder(), data = new Float32Array(80)
  q.writeBuffer(a, 80, data, 20, 40)
  q.writeBuffer(b, 0, data, 20)
  q.writeBuffer({ label: 'Mesh instance · traffic' }, 0, data)
  const draw = () => {
    world.drawLog({ id: 17, name: 'tower', isInstancedMesh: true, count: 5, instanceMatrix: { version: 9 } }, false, true)
    pass.setVertexBuffer(0, {})
    pass.setVertexBuffer(1, a)
  }
  draw()
  const first = C.frame
  C.frame = frame(1, 1)
  draw()
  const [f, repeat] = JSON.parse(JSON.stringify(frameSummary([first, C.frame], 100, 100).instance_frames))
  assert.deepEqual(Object.keys(f), ['1', '2'])
  assert.deepEqual(f[1].writes, [[80, 160]])
  assert.deepEqual(f[2].writes, [[0, 240]])
  assert.equal(f[1].mesh, 17)
  assert.equal(f[1].matrix_version, 9)
  assert.deepEqual(repeat[1], { ...f[1], writes: [] })
  assert.equal(C.caster, 'tower')
  C.stopTrace()
  assert.equal(world.drawLog, prior)
  assert.equal(GPUQueue.prototype.writeBuffer, write)
})

test('field trace compares row contents per buffer with byte offsets and float source slices', () => {
  let calls = 0
  class GPUQueue { writeBuffer() { calls++ } }
  const C = { frame: frame(1, 1) }
  const write = GPUQueue.prototype.writeBuffer
  runInNewContext('(' + traceFieldWrites + ')()', { GPUQueue, window: { __census: C } })
  const q = new GPUQueue(), buffer = { label: 'Lucid field parameters', size: 96 * 5 }
  const data = new Float32Array(100).subarray(4)
  q.writeBuffer(buffer, 96, data, 24, 72)
  const first = C.frame
  C.frame = frame(1, 1)
  data[24] = -0
  data[28] = 4
  data[95] = 1
  q.writeBuffer(buffer, 96, data, 24)
  q.writeBuffer({ ...buffer }, 96, data, 24)
  q.writeBuffer({ label: 'Field rest frames', size: 32 }, 0, data, 0, 8)
  q.writeBuffer({ label: 'Other' }, 0, data)
  const [a, b] = JSON.parse(JSON.stringify(frameSummary([first, C.frame], 100, 100).field_records))
  assert.equal(a[1].first, 3)
  assert.equal(b[1].changed, 2)
  assert.deepEqual(b[1].vectors, [1, 1, 0, 0, 0, 1])
  assert.equal(b[2].first, 3)
  assert.equal(b[3].stride, 8)
  const summary = fieldWriteTotals([a, {}, b])
  assert.deepEqual(summary[0], {
    id: '1', stride: 24, capacity: 5, writes: 2, rows: 6, first: 3, changed: 2, same: 1,
    bytes: 576, vectors: [1, 1, 0, 0, 0, 1],
  })
  assert.equal(summary[1].first, 3)
  assert.equal(summary[2].bytes, 32)
  const md = censusMarkdown({ results: [{
    scenario: 'street', tier: 'quest', row: {}, canvas: [100, 100], gpu: { field_records: [a, {}, b] },
  }] })
  assert.match(md, /Field writes · street · quest · 3 frames/)
  assert.ok(md.includes('| 1 | Pose | 5 | 2 | 576 | 3 | 2 | 1 | 1 / 1 / 0 / 0 / 0 / 1 |'))
  assert.equal(calls, 5)
  C.stopFieldTrace()
  assert.equal(GPUQueue.prototype.writeBuffer, write)
})

test('slab trace associates writes with bound buffers and retains the previous base through gaps', () => {
  class GPUQueue { writeBuffer() {} }
  class GPUCommandEncoder { copyBufferToBuffer() {} }
  class GPURenderPassEncoder { setVertexBuffer() {} setIndexBuffer() {} }
  const world = { drawLog() {} }, prior = world.drawLog, write = GPUQueue.prototype.writeBuffer
  const frames = [], C = { frame: frame(1, 1), next: () => { frames.push(C.frame); C.frame = frame(1, 1) } }
  const next = C.next, vertex = GPURenderPassEncoder.prototype.setVertexBuffer
  runInNewContext('(' + traceGeometry + ')("blocks")', {
    GPUQueue, GPUCommandEncoder, GPURenderPassEncoder, window: { __census: C, player: { world } },
  })
  const q = new GPUQueue(), pass = new GPURenderPassEncoder(), data = new Float32Array(512)
  const a = { label: 'Mesh vertex · blocks', size: 2240 }, b = { ...a }
  const idx = { label: 'Mesh index · blocks', size: 400 }
  const g = { userData: { partial: { base: 2, version: 4, floor: 0, vertexCount: 12, indexCount: 18 } } }
  function draw(v, geometry, id) {
    world.drawLog({ id, geometry })
    pass.setVertexBuffer(0, v)
    pass.setVertexBuffer(1, {})
    pass.setIndexBuffer(idx)
  }
  q.writeBuffer(b, 0, data, 0, 84)
  q.writeBuffer(a, 0, data, 0, 280)
  q.writeBuffer(a, 1120, data, 456)
  q.writeBuffer(idx, 0, data, 0, 18)
  draw(a, g, 15)
  draw(a, g, 15)
  draw(b, { userData: { partial: { ...g.userData.partial } } }, 16)
  C.next()
  C.next()
  const c = { ...a, size: 3360 }
  Object.assign(g.userData.partial, { base: 3, version: 9, floor: 8, vertexCount: 15 })
  q.writeBuffer(c, 0, data, 0, 420)
  draw(c, g, 15)
  C.next()
  const result = C.stopGeometry()
  const r = frameSummary(frames, 80, 80)
  assert.equal(result.frames, 3)
  assert.equal(result.largest.length, 3)
  assert.equal(result.largest[0].bytes, 1680)
  const [old, empty, updated] = r.geometry_frames
  assert.equal(old.length, 2)
  assert.equal(old[0].bytes, 1344 + 72)
  assert.equal(old[0].vertex_writes, 2)
  assert.equal(old[1].bytes, 336)
  assert.notEqual(old[0].now.buffer, old[1].now.buffer)
  assert.equal(empty.length, 0)
  assert.equal(updated[0].before.buffer, old[0].now.buffer)
  assert.equal(updated[0].before.base, 2)
  assert.equal(updated[0].now.base, 3)
  assert.equal(updated[0].span, 15)
  assert.equal(updated[0].index_bytes, 0)
  assert.equal(world.drawLog, prior)
  assert.equal(C.next, next)
  assert.equal(GPUQueue.prototype.writeBuffer, write)
  assert.equal(GPURenderPassEncoder.prototype.setVertexBuffer, vertex)
})

test('slab trace separates GPU copy bytes from uploads and identifies their source buffers', () => {
  const calls = []
  class GPUQueue { writeBuffer() {} }
  class GPUCommandEncoder { copyBufferToBuffer(...args) { calls.push(args) } }
  class GPURenderPassEncoder { setVertexBuffer() {} setIndexBuffer() {} }
  const world = { drawLog() {} }
  const frames = [], C = { frame: frame(1, 1), next: () => { frames.push(C.frame); C.frame = frame(1, 1) } }
  const copy = GPUCommandEncoder.prototype.copyBufferToBuffer
  runInNewContext('(' + traceGeometry + ')("blocks")', {
    GPUQueue, GPUCommandEncoder, GPURenderPassEncoder, window: { __census: C, player: { world } },
  })
  const q = new GPUQueue(), encoder = new GPUCommandEncoder(), pass = new GPURenderPassEncoder()
  const v = { label: 'Mesh vertex · blocks', size: 320 }, i = { label: 'Mesh index · blocks', size: 80 }
  const v2 = { ...v, size: 640 }, i2 = { ...i, size: 160 }, v3 = { ...v2, size: 1280 }
  const mesh = { id: 15, geometry: { userData: { partial: { base: 1, version: 1, indexCount: 12 } } } }
  function draw(vertex, index) {
    world.drawLog(mesh)
    pass.setVertexBuffer(0, vertex)
    pass.setIndexBuffer(index)
  }
  q.writeBuffer(v, 0, new Uint8Array(48))
  draw(v, i)
  C.next()

  encoder.copyBufferToBuffer(v, 0, v2, 0, 144)
  encoder.copyBufferToBuffer(v, 160, v2, 200, 48)
  encoder.copyBufferToBuffer(i, 4, i2, 0, 20)
  encoder.copyBufferToBuffer(v, 0, { label: 'Mesh vertex · traffic' }, 0, 100)
  q.writeBuffer(v2, 240, new Uint8Array(32))
  draw(v2, i2)
  draw(v2, i2)
  C.next()

  encoder.copyBufferToBuffer(v2, 0, v3, 0, 240)
  draw(v3, i2)
  C.next()
  const { largest, largest_copies } = C.stopGeometry()
  const summary = frameSummary(frames, 80, 80)
  const [[old], [updated], [copyOnly]] = JSON.parse(JSON.stringify(summary.geometry_frames))
  assert.equal(frames[1].geometry.length, 1)
  assert.equal(updated.before.buffer, old.now.buffer)
  assert.equal(updated.bytes, 32)
  assert.equal(updated.copy_bytes, 212)
  assert.equal(updated.vertex_copy_bytes, 192)
  assert.equal(updated.index_copy_bytes, 20)
  assert.deepEqual(updated.vertex_copies, [
    { source_buffer: old.now.buffer, source_offset: 0, destination_offset: 0, bytes: 144 },
    { source_buffer: old.now.buffer, source_offset: 160, destination_offset: 200, bytes: 48 },
  ])
  assert.deepEqual(updated.index_copies, [
    { source_buffer: old.index_buffer, source_offset: 4, destination_offset: 0, bytes: 20 },
  ])
  assert.equal(copyOnly.bytes, 0)
  assert.equal(copyOnly.copy_bytes, 240)
  assert.equal(copyOnly.vertex_copies[0].source_buffer, updated.now.buffer)
  assert.equal(largest.length, 2)
  assert.equal(largest[0].bytes, 48)
  assert.equal(largest_copies.length, 2)
  assert.equal(largest_copies[0].copy_bytes, 240)
  assert.equal(summary.upload_bytes.median, 2048)
  assert.equal(calls.length, 5)
  assert.deepEqual(calls[2], [i, 4, i2, 0, 20])
  assert.equal(GPUCommandEncoder.prototype.copyBufferToBuffer, copy)
})

test('Anatomy samples separate active walkers, new solvers, paused bodies and re-entry', () => {
  const sim = steps => ({ stats: { steps } })
  const a = { sim: sim(500) }, b = { sim: sim(600) }
  const world = { characterSystem: { system: { people: [{ nearBody: a }, {}, { nearBody: b }], stats: { near: 3 } } }, crumble: { sim: sim(1440) } }
  const C = { frame: {}, keep: 0, next() {} }
  runInNewContext('(' + traceAnatomy + ')()', { window: { player: { world }, __census: C } })
  C.next()
  assert.equal(C.frame.anatomy, undefined)
  C.keep = 1
  const read = () => {
    C.next()
    return { ...C.frame.anatomy }
  }
  a.sim.stats.steps += 12
  world.crumble.sim.stats.steps += 36
  assert.deepEqual(read(), { people: 3, near: 3, assigned: 2, active: 1, steps: 12, unseen: 0, crumble_present: true, crumble_steps: 36 })
  const people = world.characterSystem.system.people
  people[0].nearBody = { sim: sim(2000) }
  b.sim.stats.steps = 0
  assert.deepEqual(read(), { people: 3, near: 3, assigned: 2, active: 0, steps: 0, unseen: 2, crumble_present: true, crumble_steps: 0 })
  const old = world.crumble
  world.crumble = null
  world.characterSystem = null
  assert.deepEqual(read(), { people: null, near: null, assigned: 0, active: 0, steps: 0, unseen: 0, crumble_present: false, crumble_steps: null })
  world.crumble = old
  world.characterSystem = { system: { people: [{ nearBody: a }], stats: { near: 1 } } }
  a.sim.stats.steps += 192
  assert.deepEqual(read(), { people: 1, near: 1, assigned: 1, active: 0, steps: 0, unseen: 1, crumble_present: true, crumble_steps: null })
})
