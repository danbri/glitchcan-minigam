import { fixedLayer } from '../fixed-layer.js'
import { Vector3 } from 'three'
import { company, viewMatrix } from './company.js'
import { district, wildlife } from './wharf-layout.js'
import { optics } from './wharf-light.js'
import { lighting, tideHeight } from './thames-clock.js'

export function reflect(frame, h) {
  const flip = ([x, y, z]) => [x, -y, z]
  const eye = flip(frame.eye)
  eye[1] += 2 * h
  return { ...frame, eye, fw: flip(frame.fw), rt: flip(frame.rt), up: flip(frame.up) }
}

// A narrow third view of the same posed fields for shadows on the landing.
function lightCamera(frame, day, centre) {
  const focus = new Vector3(centre[12], 4.38, centre[14])
  const key = new Vector3(...frame.key)
  key.y = Math.max(0.16, key.y)
  const fw = key
    .normalize()
    .lerp(new Vector3(-2.3, 1.42, -1.12).normalize(), Math.max(0, 1 - day * 2))
    .normalize()
    .negate()
  const rt = fw
    .clone()
    .cross(new Vector3(0, 1, 0))
    .normalize()
  const up = rt.clone().cross(fw)
  return {
    ...frame,
    fw: fw.toArray(),
    rt: rt.toArray(),
    up: up.toArray(),
    eye: focus.addScaledVector(fw, -24).toArray(),
    f: 0.094,
  }
}
export async function renderer(canvas, fail, host = null) {
  const adapter = host || await navigator.gpu?.requestAdapter()
  if (!adapter) throw Error('WebGPU unavailable')
  const device = host?.device ?? await adapter.requestDevice()
  if (!host) device.addEventListener('uncapturederror', (e) => fail(e.error))
  if (!host) device.lost.then((info) => fail(Error(info.message || 'WebGPU device lost')))
  const context = host?.context ?? canvas.getContext('webgpu'),
    format = host?.format ?? navigator.gpu.getPreferredCanvasFormat()
  if (!host) context.configure({ device, format, alphaMode: 'opaque' })
  const U = GPUBufferUsage,
    T = GPUTextureUsage,
    hdr = 'rgba16float'
  const make = (size, usage) => device.createBuffer({ size, usage: usage | U.COPY_DST })
  const put = (buf, a) => device.queue.writeBuffer(buf, 0, a)
  const store = (a, usage = U.VERTEX) => {
    const b = make(a.byteLength, usage)
    put(b, a)
    return b
  }
  const bind = (pipeline, list) =>
    device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: list.flatMap((r, binding) =>
        r ? [{ binding, resource: r instanceof GPUBuffer ? { buffer: r } : r }] : [],
      ),
    })
  const module = device.createShaderModule({ label: 'Thames', code: optics })
  const errors = (await module.getCompilationInfo()).messages.filter((x) => x.type === 'error')
  if (errors.length) throw Error('Thames ' + errors[0].lineNum + ' ' + errors[0].message)
  const frames = [make(192, U.UNIFORM), make(192, U.UNIFORM)]
  const clock = make(32, U.UNIFORM)
  const measurement = make(96, U.STORAGE | U.COPY_SRC)
  const actors = wildlife()
  host?.addActors?.(actors)
  const loads = [district(host?.london), company(device, hdr, measurement, actors)]
  const sample = device.createSampler({ minFilter: 'linear', magFilter: 'linear' })
  const cube = device.createTexture({
    size: [256, 256, 6],
    format: hdr,
    usage: T.TEXTURE_BINDING | T.STORAGE_BINDING,
  })
  const sky = cube.createView({ dimension: 'cube' })
  const blank = device
    .createTexture({ size: [1, 1], format: 'rgba8unorm', usage: T.TEXTURE_BINDING })
    .createView()
  const mix = { operation: 'add', srcFactor: 'one', dstFactor: 'one' }
  function pipe(vs, fs, attrs = [], depth = true) {
    const lamp = vs === 'lampVS'
    const buffers = attrs.map((n, i) => ({
      arrayStride: n * 4,
      stepMode: lamp ? 'instance' : 'vertex',
      attributes: [{ shaderLocation: i, offset: 0, format: 'float32x' + n }],
    }))
    return device.createRenderPipelineAsync({
      layout: 'auto',
      label: fs,
      vertex: { module, entryPoint: vs, buffers },
      fragment: {
        module,
        entryPoint: fs,
        targets: [
          {
            format: fs === 'finish' ? format : hdr,
            ...(lamp ? { blend: { color: mix, alpha: mix } } : {}),
          },
        ],
      },
      ...(lamp ? { primitive: { topology: 'triangle-strip' } } : {}),
      ...(depth
        ? {
            depthStencil: {
              format: 'depth32float',
              depthWriteEnabled: fs === 'river' || (!lamp && vs !== 'full'),
              depthCompare: vs === 'full' ? 'always' : 'greater',
            },
          }
        : {}),
    })
  }
  const [city, cast, bake, back, walls, tops, outer, bank, lamps, river, glare, finish] = await Promise.all(
    [
      ...loads,
      device.createComputePipelineAsync({ layout: 'auto', compute: { module, entryPoint: 'bakeSky' } }),
      pipe('full', 'sky'),
      pipe('panelVS', 'panelFS', [3, 3, 4, 4]),
      pipe('roofVS', 'roofFS', [3, 3]),
      pipe('roofVS', 'outerFS', [3, 3]),
      pipe('bankVS', 'bankFS', [4]),
      pipe('lampVS', 'lampFS', [4]),
      ...['river', 'glare', 'finish'].map((fs) => pipe('full', fs, [], fs === 'river')),
    ],
  )
  const skyGroup = bind(bake, [
    frames[0],
    null,
    null,
    null,
    null,
    null,
    cube.createView({ dimension: '2d-array' }),
  ])
  const atlas = device.createTexture({
    size: [2048, 2048],
    format: 'rgba8unorm',
    usage: T.TEXTURE_BINDING | T.RENDER_ATTACHMENT | T.COPY_DST,
  })
  device.queue.copyExternalImageToTexture({ source: city.atlas }, { texture: atlas }, [2048, 2048])
  const a = atlas.createView()
  const skyViews = frames.map((u) => bind(back, [u, null, sample, sky]))
  function mesh(pipeline, arrays, index, resources) {
    const attrs = arrays.map((ar) => store(ar)),
      ib = store(new Uint32Array(index), U.INDEX)
    const groups = frames.map((u) => bind(pipeline, [u, ...resources]))
    return (pass, i) => {
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, groups[i])
      attrs.forEach((b, j) => pass.setVertexBuffer(j, b))
      pass.setIndexBuffer(ib, 'uint32')
      pass.drawIndexed(index.length)
    }
  }
  function geometry(pipe, geo, attrs, resources) {
    return mesh(
      pipe,
      attrs.map((n) => {
        const v = geo.attributes[n].array
        return v instanceof Uint8Array ? Float32Array.from(v, (x) => x / 255) : v
      }),
      geo.index.array,
      resources,
    )
  }
  const shadowSize = 288
  const shadowView = make(64, U.UNIFORM)
  const local = (format) =>
    device
      .createTexture({
        size: [shadowSize, shadowSize],
        format,
        usage: T.TEXTURE_BINDING | T.RENDER_ATTACHMENT,
      })
      .createView()
  const occlusion = local('depth32float'),
    emptyDepth = local('depth32float'),
    shadowColor = local(hdr)
  const draws = [
    mesh(bank, [city.shore.points], city.shore.indices, [
      a,
      sample,
      sky,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      occlusion,
      shadowView,
    ]),
    geometry(walls, city.walls, ['position', 'color', 'wall', 'panel'], [a, sample, sky, clock, blank]),
    geometry(tops, city.tops, ['position', 'color'], [a, sample, sky, null, blank]),
    geometry(outer, city.outer, ['position', 'color'], [null, sample, sky]),
  ]
  const lights = store(new Float32Array(city.shore.lights))
  const lampGroups = frames.map((u) => bind(lamps, [u]))
  const fixed = [0, 1].map(() => fixedLayer(device, hdr, { maxShift: 0.65 }))
  const stats = {
    layers: fixed.map(layer => layer.stats),
    ...city.counts,
    frames: 0,
    skyUpdates: 0,
    adapter: adapter.info?.architecture,
    fields: actors.map((a) => a.program.visibleGroups.length),
  }
  let views,
    post,
    textures = [],
    size,
    lastHour
  function target(w, h, depth = false, copy = false) {
    const tex = device.createTexture({
      size: [w, h],
      format: depth ? 'depth32float' : hdr,
      usage: T.TEXTURE_BINDING | T.RENDER_ATTACHMENT | T.COPY_DST | (copy ? 0 : T.COPY_SRC),
    })
    textures.push(tex)
    return { tex, view: tex.createView() }
  }
  function resize(w, h) {
    if (size === w + ':' + h) return
    size = w + ':' + h
    textures.forEach((t) => t.destroy())
    textures = []
    views = [1, 0.66].map((s) => {
      const x = Math.ceil(w * s),
        y = Math.ceil(h * s)
      return { w: x, h: y, c: target(x, y), z: target(x, y, true), other: target(x, y, true, true) }
    })
    const soaked = target(w, h),
      glow = target(Math.ceil(w / 4), Math.ceil(h / 4))
    const [main, mirror] = views
    const group = (p, source, extra = []) =>
      bind(p, [frames[0], null, sample, null, null, null, null, source.view, ...extra])
    post = [
      // All opaque passes are finished. Reuse the main occlusion scratch for
      // the visible river plane and the rest of the scene's depth.
      [river, group(river, main.c, [mirror.c.view, main.z.view]), soaked.view, main.other],
      [glare, group(glare, soaked), glow.view],
      [finish, group(finish, soaked, [null, null, glow.view])],
    ]
  }
  function open(cmd, view, z, loadOp = 'clear') {
    return cmd.beginRenderPass({
      colorAttachments: [{ view, loadOp, storeOp: 'store', clearValue: [0, 0, 0, 1] }],
      ...(z
        ? {
            depthStencilAttachment: {
              view: z.view,
              depthClearValue: 0,
              depthLoadOp: loadOp,
              depthStoreOp: 'store',
            },
          }
        : {}),
    })
  }
  const run = (pass, p, g) => {
    pass.setPipeline(p)
    pass.setBindGroup(0, g)
    pass.draw(3)
  }
  const empty = new Uint32Array(24)
  empty[16] = empty[17] = 0xffffffff
  function render(frame, { hour, phase, wind, t }) {
    const w = canvas.width,
      h = canvas.height
    resize(w, h)
    const { key, sun, moon, windows, daylight: day, warmth: warm, river: silt } = lighting(hour)
    const sea = tideHeight(phase)
    const tint = [0.092 + 0.7 * day, 0.129 + 0.528 * day, 0.22 + 0.31 * day, 0.084 + 0.168 * day]
    const primary = { ...frame, key, tint, lamp: 0.205 - 0.199 * day, time: t }
    const cameras = [primary, reflect(primary, sea)]
    const f = frame.f
    for (const [i, c] of cameras.entries()) {
      put(
        frames[i],
        new Float32Array([
          ...c.eye,
          t,
          ...c.fw,
          f,
          ...c.rt,
          w / h,
          ...c.up,
          sea,
          day,
          warm,
          wind,
          i,
          ...moon,
          0,
          ...silt,
          0,
          -748,
          sea,
          -42 + ((t * 6.3 + 98) % 464) - 98,
          0,
          0,
          0,
          0,
          0,
          ...sun,
          0,
          ...c.eye,
          0,
          w,
          h,
          0,
          0,
        ]),
      )
    }
    const cmd = device.createCommandEncoder()
    const pass = cmd.beginComputePass()
    if (lastHour !== hour) {
      put(clock, new Float32Array([...windows.slice(0, 3), 0, ...windows.slice(3), 0]))
      pass.setPipeline(bake)
      pass.setBindGroup(0, skyGroup)
      pass.dispatchWorkgroups(32, 32, 6)
      lastHour = hour
      stats.skyUpdates++
    }
    const near = Math.hypot(frame.eye[0] + 913, frame.eye[1] - 5, frame.eye[2] - 20) < 135
    put(measurement, empty)
    if (near) {
      cast.beginSweep()
      cast.update(cmd, pass, primary, primary.eye, t, f, w, h)
    }
    pass.end()
    const shadow = open(cmd, shadowColor, { view: occlusion })
    if (near) {
      const fox = actors[0].matrix.elements
      const dog = actors.find(a => a.name === 'Claudio')?.matrix.elements
      // F.low is free on the river. Share live contact centres between views.
      const centres = new Float32Array([fox[12], fox[14], dog?.[12] ?? 0, dog?.[14] ?? 0])
      for (const buffer of frames) device.queue.writeBuffer(buffer, 32 * 4, centres)
      const light = lightCamera(primary, day, fox)
      put(shadowView, new Float32Array(viewMatrix(light, light.f, 1).elements))
      cast.render(shadow, 2, light, light.f, shadowSize, shadowSize, emptyDepth)
    }
    shadow.end()
    for (const [i, v] of views.entries()) {
      // Windows, roofs and sky depend on the light, camera and water plane.
      // Boat, lamps, bank shadows and wildlife remain live in both cameras.
      const original = host?.mode?.() === 'source'
      if (!original) {
        const frame = { ...cameras[i], lens: [h / (w * f), 1 / f, 0, 0] }
        fixed[i].draw(cmd, frame, v.c.tex, v.z.tex, [hour, sea, wind], () => {
          const buildings = open(cmd, v.c.view, v.z)
          run(buildings, back, skyViews[i])
          for (let j = 1; j < draws.length; j++) draws[j](buildings, i)
          buildings.end()
        }, (host?.mode?.() ?? 'live') === 'live')
      }
      const front = open(cmd, v.c.view, v.z, original ? 'clear' : 'load')
      if (original) {
        run(front, back, skyViews[i])
        for (const draw of draws) draw(front, i)
      } else draws[0](front, i)
      if (day < 1) {
        front.setPipeline(lamps)
        front.setBindGroup(0, lampGroups[i])
        front.setVertexBuffer(0, lights)
        front.draw(4, city.shore.lights.length / 4)
      }
      front.end()
      if (near) {
        cmd.copyTextureToTexture({ texture: v.z.tex }, { texture: v.other.tex }, [v.w, v.h])
        const fields = open(cmd, v.c.view, v.z, 'load')
        cast.render(fields, i, cameras[i], f, v.w, v.h, v.other.view)
        fields.end()
      }
    }
    for (const [pipe, group, output, z] of post) {
      const screen = open(cmd, output || context.getCurrentTexture().createView(), z)
      run(screen, pipe, group)
      screen.end()
    }
    device.queue.submit([cmd.finish()])
    stats.frames++
    stats.level = sea
    return views[0].other.tex
  }
  async function probe() {
    const read = device.createBuffer({ size: 96, usage: U.COPY_DST | U.MAP_READ })
    const enc = device.createCommandEncoder()
    enc.copyBufferToBuffer(measurement, 0, read, 0, 96)
    device.queue.submit([enc.finish()])
    await read.mapAsync(GPUMapMode.READ)
    const code = new Uint32Array(read.getMappedRange())[17]
    read.unmap()
    read.destroy()
    return code === 0xffffffff
      ? null
      : { actor: actors.find(a => a.code === (code & 15))?.name, range: (code >>> 4) / 1000 }
  }
  return { render, probe, stats, device, clearLayers: () => fixed.forEach(layer => layer.invalidate()) }
}
