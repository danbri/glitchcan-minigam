import { headOrigin } from './model.js'
// The head of Ana from distance functions: about 31 ellipsoids and round cones, joined and cut with soft edges, two lids, a mouth and some soft bumps.
// The numbers are data (public/characters/ana-head.json, made by scripts/sdf-head); there is no mesh and no stored distance in this file's picture.
// A compute pass sorts the parts into cells of 8 mm, so that a ray adds only the parts that it can feel. Record: docs/people-body/sdf-head.md.
// Distance to an ellipsoid and to a round cone and the smooth minimum: Inigo Quilez, https://iquilezles.org/articles/distfunctions/ (MIT). All shapes and numbers are our own.
import { MARKS, chooseMarks, moveMarks } from './face-marks.js'
import file from '../../../public/characters/ana-head.json?url&no-inline'
import colour from '../../../public/characters/ana-head-colour.jpg?url&no-inline'
import roots from '../../../public/characters/ana-head-roots.jpg?url&no-inline'
import { pictures } from './textures.js'
import { headWGSL, sortWGSL, GRID } from './analytic-head-wgsl.js'
import { layered } from './look.js'
import { faceWGSL } from './skin.js'
import { pack, NUMBERS } from './analytic-head-data.js'

const picture = async (url) => { const r = await fetch(url); if (!r.ok) throw Error('The picture of the head did not load.'); return createImageBitmap(await r.blob()) }

/** host: { device, format, light, make }. surface: { shape, textures, uniform } of person.js. face: the face muscles (face.js), only its state is read. chest: () => matrix of the chest in the frame of the head. */
export async function createAnalyticHead({ device, format, light, make, samples = 4 }, surface, face, chest) {
  const r = await fetch(file); if (!r.ok) throw Error('The numbers of the head did not load.')
  let data = await r.json()
  const [map, hair] = await Promise.all([picture(colour), picture(roots)]), U = GPUBufferUsage, { VERTEX: V, FRAGMENT: S, COMPUTE: C } = GPUShaderStage
  let parts = pack(data)
  const start = data, cells = GRID.size[0] * GRID.size[1] * GRID.size[2]
  const store = make('Head · parts', parts.values.byteLength, U.STORAGE), list = make('Head · cells', cells * 44, U.STORAGE), view = make('Head · view', 48 + 32 * MARKS, U.UNIFORM)
  const code = async (label, text) => { const m = device.createShaderModule({ label, code: text }), e = (await m.getCompilationInfo()).messages.find((x) => x.type === 'error'); if (e) throw Error(label + ' ' + e.lineNum + ':' + e.linePos + ' ' + e.message); return m }
  const origin = headOrigin
  // ---------- colours: the same skin shader as the mesh, with masks on a cylinder in place of the places in the picture
  const own = new Map([[7, pictures(device, [map], { label: 'Head · colour' })], [8, pictures(device, [hair], { label: 'Head · hair roots' })]])
  const textures = surface.textures.map(([b, t]) => [b, own.get(b) ?? t]), kind = (b, t) => (t instanceof GPUSampler ? { sampler: {} } : { texture: { viewDimension: b === 11 ? '3d' : '2d' } })
  const skinLayout = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: V | S, buffer: {} }, ...textures.map(([binding, t]) => ({ binding, visibility: S, ...kind(binding, t) }))] })
  const skin = device.createBindGroup({ layout: skinLayout, entries: [{ binding: 0, resource: { buffer: surface.uniform } }, ...textures.map(([binding, resource]) => ({ binding, resource }))] })
  const layout = device.createBindGroupLayout({ entries: [store, list].map((_, binding) => ({ binding, visibility: V | S, buffer: { type: 'read-only-storage' } })).concat({ binding: 2, visibility: V | S, buffer: {} }, { binding: 3, visibility: S, texture: { viewDimension: '3d' } }, { binding: 4, visibility: S, sampler: {} }, { binding: 5, visibility: S, buffer: { type: 'read-only-storage' } }, { binding: 6, visibility: S, buffer: {} }) })
  // The stored body for the join at the neck: { texture, sampler, map, numbers } of suit-body.js. Before the body is there, small stand-ins that no picture reads (P.whole).
  const none = { texture: device.createTexture({ label: 'Head · no body', size: [1, 1, 1], dimension: '3d', format: 'r8snorm', usage: GPUTextureUsage.TEXTURE_BINDING }).createView(), sampler: device.createSampler({ magFilter: 'linear', minFilter: 'linear' }), map: make('Head · no map', 16, U.STORAGE), numbers: make('Head · no numbers', 48, U.UNIFORM) }
  const bound = (b) => device.createBindGroup({ layout, entries: [...[store, list, view].map((buffer, binding) => ({ binding, resource: { buffer } })), { binding: 3, resource: b.texture }, { binding: 4, resource: b.sampler }, { binding: 5, resource: { buffer: b.map } }, { binding: 6, resource: { buffer: b.numbers, size: 48 } }] })
  let group = bound(none), body = null
  const sortLayout = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: C, buffer: { type: 'read-only-storage' } }, { binding: 1, visibility: C, buffer: { type: 'storage' } }] })
  const sortGroup = device.createBindGroup({ layout: sortLayout, entries: [store, list].map((buffer, binding) => ({ binding, resource: { buffer } })) })
  const pipe = async (label, text, layouts, targets) => { const module = await code(label, text); return device.createRenderPipelineAsync({ label, layout: device.createPipelineLayout({ bindGroupLayouts: [light.layout, skinLayout, layout, ...layouts] }), vertex: { module, entryPoint: 'boxVertex' }, fragment: { module, entryPoint: 'headFragment', targets }, primitive: { cullMode: 'front' }, multisample: { count: samples }, depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'greater' } }) }
  const [plain, sort] = await Promise.all([
    pipe('Head · analytic', headWGSL(faceWGSL(light.wgsl, surface.shape), origin, parts), [], [{ format }]),
    code('Head · cells', sortWGSL(parts)).then((module) => device.createComputePipelineAsync({ label: 'Head · cells', layout: device.createPipelineLayout({ bindGroupLayouts: [sortLayout] }), compute: { module, entryPoint: 'sort' } })),
  ])
  let painted = null
  // The chest in the frame of the head, for mm from the middle between the eyes.
  const state = { q: {}, open: 0, eyes: null, chest: null }, rowsOf = (e) => [0, 1, 2].flatMap((r) => [e[r], e[4 + r], e[8 + r], 1000 * (e[r] * origin[0] + e[4 + r] * origin[1] + e[8 + r] * origin[2] + e[12 + r] - origin[r])])
  const shown = new Float32Array(12), marks = new Uint32Array(shown.buffer, 32, 4), last = new Float32Array(parts.values.length)
  let stale = true
  const marked = chooseMarks(face.rest, face.n, (i) => face.common.a.part[i] === 0, face.eyes.map((e) => e.at), origin), went = new Float32Array(8 * MARKS)
  const head = {
    get data() { return data }, get parts() { return parts }, get store() { return store }, start, shows: 1, numbers: NUMBERS(data), bytes: parts.values.byteLength + cells * 44,
    /** Other numbers for the same list of parts (head-doc.js), seen in the next picture without a new pipeline. The pipelines hold the number of parts. */
    setData(next) {
      const made = pack(next)
      if (made.n !== parts.n || made.m !== parts.m || made.nostril !== parts.nostril || made.features.some((f, i) => f !== parts.features[i])) throw Error('The head must keep its list of parts: only the numbers can change.')
      if (!made.values.every(Number.isFinite)) throw Error('These numbers do not make a head.')
      data = next; parts = made; stale = true
    },
    /** Two points in the world, m -> a ray in the frame of the head: { from, way }, mm. */
    ray(a, b) {
      const { rows: e, size } = surface.head, into = (p) => { const q = [0, 1, 2].map((k) => p[k] / size - e[12 + k]); return [0, 1, 2].map((c) => 1000 * (e[4 * c] * q[0] + e[4 * c + 1] * q[1] + e[4 * c + 2] * q[2] - origin[c])) }
      const from = into(a), way = into(b).map((x, k) => x - from[k]), l = Math.hypot(...way); return { from, way: way.map((x) => x / l) }
    },
    /** Marks parts of the head in the picture, or nothing. { shapes: [numbers in the list], bumps: [first, count], lids, mouth }, from headTree(). */
    mark(what) {
      marks.fill(0)
      for (const i of what?.shapes ?? []) marks[i >> 5] |= 1 << (i & 31)
      if (what?.bumps) marks[2] = what.bumps[0] | (what.bumps[1] << 16)
      marks[3] = (what?.lids ? 1 : 0) | (what?.mouth ? 2 : 0); device.queue.writeBuffer(view, 0, shown)
    },
    /** steps: the number of field values of each ray as a colour (blue 0, red 64 and more). parts: a colour for each shape. */
    look({ steps = false, parts: each = false } = {}) { shown[0] = steps ? 1 : 0; shown[4] = each ? 1 : 0; device.queue.writeBuffer(view, 0, shown) },
    /** The pipeline of the picture by layers. table: { layout, targets } of look.js. */
    async paintWith({ layout: table, targets }) { painted ??= await pipe('Head · analytic, layers', headWGSL(faceWGSL(light.wgsl, surface.shape, layered(3)), origin, parts, true), [table], targets) },
    /** Before the passes: new numbers when the face moved. */
    update(cmd) {
      const e = chest(), C = rowsOf(e)
      for (const { m, i } of face.pull) state.q[m.id] = [face.q[2 * i], face.q[2 * i + 1]]
      state.open = face.jaw.open; state.eyes = face.eyes; state.chest = C; parts.pose(state); const v = parts.values
      if (!stale) for (let i = 0; i < v.length && !stale; i++) stale = Math.abs(v[i] - last[i]) > 1e-4
      if (!stale) return
      stale = false; last.set(v); device.queue.writeBuffer(store, 0, v); device.queue.writeBuffer(view, 48, moveMarks(went, marked, face.rest, face.pos, origin))
      const pass = cmd.beginComputePass({ label: 'Head · cells' }); pass.setPipeline(sort); pass.setBindGroup(0, sortGroup); pass.dispatchWorkgroups(...GRID.size.map((n) => Math.ceil(n / 4))); pass.end()
    },
    /** The stored body that the neck joins (field of suit-body.js), or null. */
    join(field) { if (field !== body) { body = field; group = bound(field ?? none) } },
    /** table: the bind group of the layers, else the usual picture. */
    render(pass, table) { if (table && !painted) return; pass.setPipeline(table ? painted : plain); if (table) pass.setBindGroup(3, table); pass.setBindGroup(0, light.bindGroup); pass.setBindGroup(1, skin); pass.setBindGroup(2, group); pass.draw(36) },
  }
  head.look()
  return head
}
