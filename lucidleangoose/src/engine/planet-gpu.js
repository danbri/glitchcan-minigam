import {
  cache,
  probe,
  terrainCache,
  GRID,
  SIDE,
  LEVELS,
  ROCKS,
  TREES,
  ICE_CAPACITY,
} from './planet-cache.js'
import { optics, surfaces } from './planet-light.js'
import { objects } from './planet-bodies.js'
import { depthCompare } from './depth.js'

const R = 2575000
export const lensScale = (w, h) => Math.max(0.58, Math.min(1.02, (0.49 * h) / w))
const metadata = (site, lots) => {
  const u = site.U,
    point = u.map((x) => x * R),
    high = point.map((x) => Math.round(x / 4096) * 4096)
  const low = point.map((v, i) => v - high[i])
  const seed = Math.fround(Math.abs(u[0] * 931 + u[1] * 83 + u[2] * 175) + 0.21)
  const count = ROCKS + (site.mode === 3 ? lots.length : site.mode === 5 || site.mode === 2 ? TREES : 0)
  const light = site.mode === 3 || site.mode === 5 ? [-0.69, 0.34, -0.64] : [-0.726, 0.453, 0.516]
  return { high, low, count, seed, light }
}

// Allocate once, including all bind groups. No GPU draw data come back to JS.
// The two small readbacks are the datum/sensor record and the indirect header.
export async function planetGPU(canvas, site, lots, fail, createMarket, host = null) {
  if (!navigator.gpu) throw Error('WebGPU is unavailable in this browser.')
  const adapter = host || await navigator.gpu.requestAdapter()
  if (!adapter) throw Error('No WebGPU adapter found.')
  const device = host?.device ?? await adapter.requestDevice()
  if (!host) device.lost.then((info) => fail('The graphics device stopped. ' + info.message))
  if (!host) device.onuncapturederror = (e) => fail(e.error.message)
  if (!host) device.pushErrorScope('validation')
  const format = host?.format ?? navigator.gpu.getPreferredCanvasFormat()
  const context = host?.context ?? canvas.getContext('webgpu')
  if (!host) context.configure({ device, format, alphaMode: 'opaque' })
  const U = GPUBufferUsage
  const buffers = []
  function make(label, size, usage = U.STORAGE) {
    const b = device.createBuffer({ label, size, usage })
    buffers.push(b)
    return b
  }
  let { high, low, count, seed, light } = metadata(site, lots)
  const uniform = make('planet frame', 192, U.UNIFORM | U.COPY_DST)
  const layer = make('level origins', LEVELS * 16, U.STORAGE | U.COPY_DST)
  const cells = make('splat lattice', SIDE * SIDE * LEVELS * 16)
  const bodies = make('stones and buildings', (ROCKS + Math.max(TREES, lots.length)) * 48)
  const buildings = make('Drift footprints', Math.max(1, lots.length) * 48, U.STORAGE | U.COPY_DST)
  const glacier = make('ice surfels', ICE_CAPACITY * 32)
  const draw = make('indirect count', 16, U.STORAGE | U.INDIRECT | U.COPY_SRC | U.COPY_DST)
  const measurement = make('sensor', 80, U.STORAGE | U.COPY_DST | U.COPY_SRC)
  const readback = make('probe readback', 96, U.MAP_READ | U.COPY_DST)
  const write = (b, data) => device.queue.writeBuffer(b, 0, data)
  if (lots.length)
    write(
      buildings,
      Float32Array.from(
        lots.flatMap((b) => [
          b.x,
          b.height * 0.5,
          b.z,
          [4, 3, 7, 5, 6][b.kind],
          b.rx,
          b.height * 0.5 + 0.5,
          b.rz,
          b.kind,
          ...b.color,
          1,
        ]),
      ),
    )
  write(draw, new Uint32Array([4, 0, 0, 0]))
  const sources = { cache, probe, optics, surfaces, objects }
  const modules = {}
  await Promise.all(
    Object.entries(sources).map(async ([label, code]) => {
      const mod = device.createShaderModule({ code, label })
      const messages = (await mod.getCompilationInfo()).messages.filter((x) => x.type === 'error')
      if (messages.length) throw Error(label + ' ' + messages[0].lineNum + ' ' + messages[0].message)
      modules[label] = mod
    }),
  )
  const run = {}
  const register = async (group, entry, bound, fragment = null, sky = false) => {
    const module = modules[group]
    const options = { label: entry, layout: 'auto' }
    const pipeline = fragment
      ? await device.createRenderPipelineAsync({
          ...options,
          vertex: { module, entryPoint: entry },
          fragment: {
            module,
            entryPoint: fragment,
            targets: [
              {
                format,
                ...(entry === 'plain'
                  ? {
                      blend: {
                        color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha' },
                        alpha: {},
                      },
                    }
                  : {}),
              },
            ],
          },
          primitive: { topology: sky ? 'triangle-list' : 'triangle-strip' },
          depthStencil: {
            depthWriteEnabled: !sky || !!host,
            depthCompare: sky ? 'always' : depthCompare('less'),
            format: 'depth32float',
          },
        })
      : await device.createComputePipelineAsync({ ...options, compute: { module, entryPoint: entry } })
    const entries = bound.flatMap((buffer, binding) => (buffer ? [{ binding, resource: { buffer } }] : []))
    const bind = device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries })
    run[entry] = (pass, ...args) => {
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, bind)
      if (!fragment) pass.dispatchWorkgroups(...args)
      else if (entry === 'crystal') pass.drawIndirect(draw, 0)
      else pass.draw(...args)
    }
  }
  await Promise.all([
    register('cache', 'ground', [uniform, layer, cells]),
    register('cache', 'scenery', [uniform, null, null, bodies, buildings]),
    register('cache', 'glacier', [uniform, null, null, null, null, glacier, draw]),
    register('probe', 'probe', [uniform, bodies, measurement]),
    register('probe', 'resolve', [null, null, measurement]),
    register('optics', 'screen', [uniform], 'heavens', true),
    register('surfaces', 'plain', [uniform, layer, cells], 'shadeDisc'),
    register('surfaces', 'crystal', [uniform, null, null, glacier], 'shadeDisc'),
    register('objects', 'bodyVS', [uniform, bodies], 'bodyFS'),
  ])
  const issue = !host && await device.popErrorScope()
  if (issue) throw Error(issue.message)
  const stats = {
    adapter: adapter.info?.description || adapter.info?.architecture || 'WebGPU',
    bytes: buffers.reduce((s, b) => s + b.size, 0),
    bodies: count,
    levels: 0,
    updates: 0,
    ice: 0,
    frames: 0,
  }
  let datum = 0,
    depth,
    prepared = false,
    priorCells = [],
    lotsReady = false
  let market
  const inMarket = (frame) => site.mode === 6 && Math.hypot(...frame.eye) < 125
  const lens = (frame, w, h) =>
    frame.f ?? (inMarket(frame) ? Math.min(0.83, Math.max(0.426, (0.456 * h) / w)) : lensScale(w, h))
  const clear = new Uint32Array(20)
  clear[16] = clear[17] = 0xffffffff
  function constants(frame, prev, w, h, mask = 0, fillLots = false, output = uniform) {
    const { eye, fw, rt, up } = frame
    const f = lens(frame, w, h)
    write(
      output,
      new Float32Array([
        ...eye,
        frame.time ?? 0,
        ...fw,
        f,
        ...rt,
        w / h,
        ...up,
        0,
        ...site.U,
        site.mode,
        ...site.E,
        seed,
        ...site.S,
        inMarket(frame) ? 0 : count,
        ...high,
        datum,
        ...low,
        0,
        ...light,
        0,
        ...prev,
        0,
        1 / w,
        1 / h,
        mask,
        Number(fillLots),
      ]),
    )
  }
  let plan = terrainCache()
  function levels(eye, agl) {
    const { n, dirty, changed, rows } = plan(eye, agl)
    if (changed) write(layer, new Float32Array(rows))
    stats.levels = n
    stats.updates += dirty
    stats.lastUpdates = dirty
    return { n, dirty }
  }
  // Several callers may ask for measurements. Serialize ownership of the
  // single MAP_READ buffer so no submission races a pending mapping.
  let available = Promise.resolve()
  function sense(frame, previous = frame.eye, init = false) {
    const result = available.then(() => measure(frame, previous, init))
    available = result.catch(() => {})
    return result
  }
  // Reuse the pipelines, not data sampled in another tangent frame.
  function relocate(next) {
    const result = available.then(async () => {
      site = next
      ;({ high, low, count, seed, light } = metadata(site, lots))
      if (site.mode === 6 && !market) {
        market = await createMarket({ device, format, measurement, uniform, make, write })
        stats.market = market.summary
      }
      stats.bodies = count
      plan = terrainCache()
      prepared = false
      lotsReady = false
      priorCells = []
      write(draw, new Uint32Array([4, 0, 0, 0]))
      const first = { eye: [0, 2, 0], fw: [0, 0, -1], rt: [1, 0, 0], up: [0, 1, 0] }
      await measure(first, first.eye, true)
      return measure(first, first.eye, false)
    })
    available = result.catch(() => {})
    return result
  }
  // The interactive player may already have one small sensor record
  // in flight. Still populate visible cells, without mapping twice.
  async function measure(frame, previous, init, download = true) {
    const p = frame.eye
    // Anchor each size class to its own grid. Distant objects and buildings
    // do not need rebuilding each time we cross a 64 mm stone cell.
    let mask = 0
    const local = inMarket(frame)
    const fillLots = !local && !init && !lotsReady
    if (!local && !init && p[1] < 8000 && Math.hypot(...p) < 390000) {
      for (let i = 0; i < 5; i++) {
        const size = Math.fround(0.064 * 4 ** i)
        const key = [p[0], p[2]].map((v) => Math.floor(Math.fround(Math.fround(v) / size))).join(':')
        if (key !== priorCells[i]) {
          priorCells[i] = key
          mask |= 1 << i
        }
      }
    }
    stats.bodies = local ? 0 : count
    stats.stoneBands = mask
    constants(frame, previous, canvas.width, canvas.height, mask, fillLots)
    write(measurement, clear)
    const cmd = device.createCommandEncoder()
    const pass = cmd.beginComputePass()
    if (mask || fillLots) {
      run.scenery(pass, Math.ceil(count / 64))
      lotsReady = true
    }
    if (!init && !prepared && site.mode === 4) {
      run.glacier(pass, 40, 19, 25)
      prepared = true
    }
    run.probe(pass, local ? 1 : Math.ceil(count / 64))
    if (!init && local)
      market.sense(
        cmd,
        pass,
        frame,
        previous,
        lens(frame, canvas.width, canvas.height),
        canvas.width,
        canvas.height,
      )
    run.resolve(pass, 1)
    pass.end()
    if (!download) {
      device.queue.submit([cmd.finish()])
      return
    }
    cmd.copyBufferToBuffer(measurement, 0, readback, 0, 80)
    cmd.copyBufferToBuffer(draw, 0, readback, 80, 16)
    device.queue.submit([cmd.finish()])
    await readback.mapAsync(GPUMapMode.READ)
    const raw = readback.getMappedRange().slice(0)
    readback.unmap()
    const m = new Float32Array(raw)
    if (init) {
      datum = m[0]
      priorCells = []
      lotsReady = false
    }
    stats.ice = new Uint32Array(raw)[21]
    return {
      datum: m[0],
      altitude: m[1],
      ice: m[2],
      ground: m[3],
      bed: m[4],
      landing: m[5],
      gallery: m[6],
      gap: m[8],
      step: m[9],
      object: m[10],
      range: m[11],
      blocked: m[12] !== 0,
      propGap: m[13],
      nearest: m[14],
    }
  }
  function render(frame, agl) {
    const w = canvas.width,
      h = canvas.height
    constants(frame, frame.eye, w, h)
    if (inMarket(frame)) {
      const cmd = device.createCommandEncoder()
      const marketDepth = market.render(
        cmd,
        context.getCurrentTexture().createView(),
        frame,
        lens(frame, w, h),
        w,
        h,
        constants,
      )
      device.queue.submit([cmd.finish()])
      stats.frames++
      return marketDepth
    }
    if (!depth || depth.width !== w || depth.height !== h) {
      depth?.destroy()
      depth = device.createTexture({
        size: [w, h],
        format: 'depth32float',
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
      })
    }
    const cmd = device.createCommandEncoder()
    const place = frame.eye[1] < 115000 && Math.hypot(...frame.eye) < 390000
    if (place) {
      const { n, dirty } = levels(frame.eye, agl)
      if (dirty) {
        const pass = cmd.beginComputePass()
        run.ground(pass, Math.ceil(SIDE / 8), Math.ceil(SIDE / 8), n)
        pass.end()
      }
    }
    const pass = cmd.beginRenderPass({
      colorAttachments: [
        {
          view: context.getCurrentTexture().createView(),
          loadOp: 'clear',
          storeOp: 'store',
          clearValue: [0, 0, 0, 1],
        },
      ],
      depthStencilAttachment: {
        view: depth.createView(),
        depthClearValue: 0,
        depthLoadOp: 'clear',
        depthStoreOp: host ? 'store' : 'discard',
      },
    })
    run.screen(pass, 3)
    if (place) {
      run.plain(pass, 4, GRID * GRID * stats.levels)
      if (site.mode === 4 && Math.hypot(...frame.eye) < 4100) run.crystal(pass)
      if (agl < 6100) run.bodyVS(pass, 4, count)
    }
    pass.end()
    device.queue.submit([cmd.finish()])
    stats.frames++
    return depth
  }
  // For an attached player after relocate(). Queue compute before draw.
  // Unlike the stand-alone flight controller, the player needn't wait on
  // this sample to decide whether movement is safe.
  const populate = (frame, download) => measure(frame, frame.eye, false, download)
  return { sense, render, relocate, stats, device, populate }
}
