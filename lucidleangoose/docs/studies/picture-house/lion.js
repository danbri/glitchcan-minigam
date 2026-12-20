import { gallop, period, stride, unpackLion } from './lion-gait.js'

const canvas = document.querySelector('#lion')
const status = document.querySelector('#status')
const pause = document.querySelector('#pause')
const speed = document.querySelector('#speed')
const details = document.querySelector('#details')
const query = new URLSearchParams(location.search)
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const get = (k, init) => (query.has(k) && Number.isFinite(+query.get(k)) ? +query.get(k) : init)

async function load(file) {
  const res = await fetch(new URL(file, import.meta.url))
  if (!res.ok) throw Error('Could not load ' + file)
  return res
}
function showFailure(message) {
  status.hidden = false
  status.textContent = message + ' '
  status.append(details.querySelector('a[download]').cloneNode(true))
}
async function boot() {
  const adapter = await navigator.gpu?.requestAdapter()
  if (!adapter) throw Error('Open this study in a browser with WebGPU enabled.')
  const device = await adapter.requestDevice()
  let running = true
  const fail = (message) => {
    running = false
    showFailure(message)
  }
  device.lost.then(() => fail('The graphics device was lost. Reload to resume.'))
  device.addEventListener('uncapturederror', (event) => fail(event.error.message))
  const context = canvas.getContext('webgpu')
  const format = navigator.gpu.getPreferredCanvasFormat()
  context.configure({ device, format, alphaMode: 'opaque' })
  const [binary, code] = await Promise.all([
    load('lion.bin').then((r) => r.arrayBuffer()),
    load('lion.wgsl').then((r) => r.text()),
  ])
  const mesh = unpackLion(binary)
  const module = device.createShaderModule({ code })
  const errors = (await module.getCompilationInfo()).messages.filter((m) => m.type === 'error')
  if (errors.length) throw Error(errors.map((m) => m.lineNum + ' ' + m.message).join(' '))
  const attributes = ['sint16x4', 'snorm8x4', 'snorm8x4', 'unorm16x2', 'uint8x4', 'unorm16x4'].map(
    (format, shaderLocation) => ({
      format,
      shaderLocation,
      offset: [0, 8, 12, 16, 20, 24][shaderLocation],
    }),
  )
  const buffers = [{ arrayStride: 32, attributes }]
  const depthStencil = { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' }
  const draw = (entryPoint, fragment, vertexBuffers) =>
    device.createRenderPipelineAsync({
      layout: 'auto',
      vertex: { module, entryPoint, buffers: vertexBuffers },
      fragment: fragment ? { module, entryPoint: fragment, targets: [{ format }] } : undefined,
      depthStencil,
      multisample: { count: fragment ? 4 : 1 },
    })
  const [caster, floor, coat] = await Promise.all([
    draw('shadow', null, buffers),
    draw('stage', 'ground', []),
    draw('skin', 'animal', buffers),
  ])
  const frame = new Float32Array(32 + 16 * 48)
  const uniform = device.createBuffer({
    size: frame.byteLength,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  })
  function upload(bytes, usage) {
    const b = device.createBuffer({ size: bytes.byteLength, usage, mappedAtCreation: true })
    new Uint8Array(b.getMappedRange()).set(bytes)
    b.unmap()
    return b
  }
  const vertex = upload(mesh.vertices, GPUBufferUsage.VERTEX)
  const index = upload(mesh.indices, GPUBufferUsage.INDEX)
  const maps = await Promise.all(
    mesh.textures.map(async (data, i) => {
      const image = await createImageBitmap(new Blob([data], { type: 'image/png' }), {
        colorSpaceConversion: 'none',
      })
      const size = [image.width, image.height]
      const map = device.createTexture({
        size,
        format: i ? 'rgba8unorm' : 'rgba8unorm-srgb',
        usage:
          GPUTextureUsage.COPY_DST | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT,
      })
      device.queue.copyExternalImageToTexture({ source: image }, { texture: map }, size)
      image.close()
      return map.createView()
    }),
  )
  const light = device
    .createTexture({
      size: [1024, 1024],
      format: 'depth24plus',
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    })
    .createView()
  const filters = { minFilter: 'linear', magFilter: 'linear' }
  const resources = [
    { buffer: uniform },
    device.createSampler(filters),
    ...maps,
    light,
    device.createSampler({ ...filters, compare: 'less-equal' }),
  ]
  const bind = (pipeline, bindings) =>
    device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: bindings.map((binding) => ({ binding, resource: resources[binding] })),
    })
  const sunGroup = bind(caster, [0]),
    floorGroup = bind(floor, [0, 5, 6]),
    coatGroup = bind(coat, [0, 1, 2, 3, 4, 5, 6])

  let color, depth
  function resize() {
    const scale = Math.min(devicePixelRatio, 2, 1650 / Math.max(innerWidth, innerHeight))
    const size = [
      Math.max(1, Math.round(innerWidth * scale)),
      Math.max(1, Math.round(innerHeight * scale)),
    ]
    if (color && canvas.width === size[0] && canvas.height === size[1]) return
    canvas.width = size[0]
    canvas.height = size[1]
    color?.destroy()
    depth?.destroy()
    const attachment = { size, sampleCount: 4, usage: GPUTextureUsage.RENDER_ATTACHMENT }
    color = device.createTexture({ ...attachment, format })
    depth = device.createTexture({ ...attachment, format: 'depth24plus' })
  }
  let yaw = get('yaw', 0.335),
    pitch = clamp(get('pitch', 0.115), 0.015, 1.5),
    zoom = clamp(get('zoom', 1), 0.55, 4)
  let time = get('phase', 0.912) * period
  let paused = !!get('paused', matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0)
  for (const option of speed.options)
    if (Number(option.value) === get('speed', 1)) speed.value = option.value
  function render() {
    resize()
    const { feet, matrices } = gallop(mesh.rest, time)
    const { cos, sin } = Math
    const x = sin(yaw) * cos(pitch),
      y = sin(pitch),
      z = cos(yaw) * cos(pitch)
    const aspect = canvas.width / canvas.height
    const distance = 5.1
    const focus = Math.max(1.6 / aspect, 0.89) / zoom / distance
    frame.set([
      distance * x - 0.053,
      distance * y + 0.509,
      distance * z,
      ((time / period) * stride) % 1000,
      cos(yaw),
      0,
      -sin(yaw),
      focus * aspect,
      -sin(yaw) * y,
      cos(pitch),
      -cos(yaw) * y,
      focus,
      -x,
      -y,
      -z,
      0,
    ])
    feet.forEach(({ paw: [x, y, z] }, i) => frame.set([x, y - 0.0695, z, 0], 16 + i * 4))
    frame.set(matrices, 32)
    device.queue.writeBuffer(uniform, 0, frame)
    const encoder = device.createCommandEncoder()
    const clear = { depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'store' }
    function model(pass, pipeline, group) {
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, group)
      pass.setVertexBuffer(0, vertex)
      pass.setIndexBuffer(index, 'uint32')
      pass.drawIndexed(mesh.indices.byteLength / 4)
      pass.end()
    }
    const shadows = encoder.beginRenderPass({
      colorAttachments: [],
      depthStencilAttachment: { view: light, ...clear },
    })
    model(shadows, caster, sunGroup)
    const pass = encoder.beginRenderPass({
      colorAttachments: [
        {
          view: color.createView(),
          resolveTarget: context.getCurrentTexture().createView(),
          loadOp: 'clear',
          storeOp: 'discard',
        },
      ],
      depthStencilAttachment: { view: depth.createView(), ...clear, depthStoreOp: 'discard' },
    })
    pass.setPipeline(floor)
    pass.setBindGroup(0, floorGroup)
    pass.draw(3)
    model(pass, coat, coatGroup)
    device.queue.submit([encoder.finish()])
  }

  let last,
    dirty = true
  function tick(now) {
    if (!running) return
    if (!paused && last !== undefined) time += Math.min(0.05, (now - last) / 1000) * Number(speed.value)
    if (!paused || dirty) render()
    dirty = false
    last = now
    requestAnimationFrame(tick)
  }
  function setPause(value) {
    paused = value
    pause.textContent = paused ? 'Resume' : 'Pause'
  }
  setPause(paused)
  pause.onclick = () => setPause(!paused)
  document.querySelector('#info').onclick = () => details.showModal()
  addEventListener('resize', () => (dirty = true))
  addEventListener('keydown', (e) => {
    if (details.open || e.target.matches('select') || (e.target.matches('button') && e.code === 'Space'))
      return
    if (e.code === 'Space') setPause(!paused)
    else if (e.key === ',' || e.key === '.') {
      setPause(true)
      time += ((e.key === ',' ? -1 : 1) * period) / 48
    } else if (e.key === 'ArrowLeft') yaw -= 0.12
    else if (e.key === 'ArrowRight') yaw += 0.12
    else return
    dirty = true
    e.preventDefault()
  })
  const touches = new Map()
  const span = () => {
    const [a, b] = touches.values()
    return Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY))
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    touches.set(e.pointerId, e)
  }
  canvas.onlostpointercapture = (e) => touches.delete(e.pointerId)
  canvas.onpointermove = (e) => {
    const old = touches.get(e.pointerId)
    if (!old) return
    const start = touches.size === 2 ? span() : 0
    touches.set(e.pointerId, e)
    if (start) zoom = clamp((zoom * span()) / start, 0.55, 4)
    else {
      yaw -= (e.clientX - old.clientX) * 0.007
      pitch = clamp(pitch + (e.clientY - old.clientY) * 0.005, 0.015, 1.5)
    }
    dirty = true
  }
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      zoom = clamp(zoom * Math.exp(-0.0014 * e.deltaY), 0.55, 4)
      dirty = true
    },
    { passive: false },
  )
  document.querySelector('#tools').hidden = false
  if (running) status.hidden = true
  requestAnimationFrame(tick)
}
boot().catch((e) => {
  showFailure(e.message)
  console.error(e)
})
