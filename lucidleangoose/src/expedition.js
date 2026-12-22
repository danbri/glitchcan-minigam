// Host the city in the same world lifecycle, GPU queue and XR compositor as
// the gallery. Only its DOM and lexical state are isolated, per visit.
import { createPyramidPlan } from './expedition/pyramid.js'
// The engine conventions the city takes (docs/drift-convergence-20261214.md): one depth convention, the shared
// draw counting and performance report, and the memory governor's pools for its GPU resources.
import { DEPTH_CLEAR, DEPTH_FORMAT, REVERSED_Z, depthCompare } from './engine/depth.js'
import { countDraws, tagTopology } from './engine/draw-count.js'
import { sharedGovernor } from './engine/governor.js'
import { atlasCity } from './engine/atlas-city.js'
const path = './titan/expedition.js'
export async function prepareCity(world) {
  const mod = await import(
    /* @vite-ignore */ window.meridianResource?.(path) || new URL(path, document.baseURI).href
  )
  world.expedition = { mod }
  return { camera: [0, 1.65, 3], target: [0, 1.65, 0], free: true }
}

const TEXEL_BYTES = {
  rgba32float: 16,
  rgba32uint: 16,
  rg32uint: 8,
  rg32float: 8,
  rgba16float: 8,
  r32float: 4,
  r32uint: 4,
  rgba8unorm: 4,
  bgra8unorm: 4,
  'rgba8unorm-srgb': 4,
  'bgra8unorm-srgb': 4,
  depth32float: 4,
  depth24plus: 4,
  'depth24plus-stencil8': 4,
  r8unorm: 1,
  rg8unorm: 2,
}
/** GPU bytes of a texture descriptor, all mip levels (4 bytes a texel for formats not in the table). */
export function textureBytes(desc) {
  const size = Array.isArray(desc.size)
    ? desc.size
    : [desc.size?.width, desc.size?.height, desc.size?.depthOrArrayLayers]
  let w = size[0] ?? 1,
    h = size[1] ?? 1
  const layers = size[2] ?? 1,
    texel = TEXEL_BYTES[desc.format] ?? 4
  let bytes = 0
  for (let level = 0; level < (desc.mipLevelCount ?? 1); level++) {
    bytes += w * h * layers * texel
    w = Math.max(1, w >> 1)
    h = Math.max(1, h >> 1)
  }
  return bytes * (desc.sampleCount ?? 1)
}

function mountScope(host, shadow, bridge) {
  const abort = new AbortController()
  const signal = abort.signal
  const functions = new Set(),
    timers = new Set(),
    loops = new Set()
  const on =
    (target) =>
    (key, fn, opts = {}) => {
      const options = typeof opts === 'boolean' ? { capture: opts } : opts
      const listener = key.startsWith('key')
        ? (e) => {
            if (!document.querySelector('dialog[open]')) fn(e)
          }
        : fn
      target.addEventListener(key, listener, { ...options, signal })
    }
  Object.assign(bridge, {
    document: {
      get baseURI() {
        return document.baseURI
      },
      get hidden() {
        return document.hidden
      },
      body: shadow.querySelector('.city'),
      head: shadow,
      getElementById: (id) => shadow.getElementById(id),
      querySelector: (s) => shadow.querySelector(s),
      querySelectorAll: (s) => shadow.querySelectorAll(s),
      createElement: (name) => document.createElement(name),
      elementFromPoint: (x, y) => shadow.elementFromPoint?.(x, y),
      addEventListener: on(document),
    },
    window,
    addEventListener: on(window),
    requestAnimationFrame(fn) {
      if (signal.aborted) return
      const id = requestAnimationFrame((t) => {
        functions.delete(id)
        fn(t)
      })
      functions.add(id)
      return id
    },
    setTimeout(fn, ms, ...args) {
      if (signal.aborted) return
      const id = setTimeout(() => {
        timers.delete(id)
        fn(...args)
      }, ms)
      timers.add(id)
      return id
    },
    setInterval(fn, ms, ...args) {
      if (signal.aborted) return
      const id = setInterval(fn, ms, ...args)
      loops.add(id)
      return id
    },
  })
  const gpu = bridge.device
  const allocated = new Set()
  // The governor's view of the city's GPU memory: its data windows and tables (kind field: cells, terrain and its
  // pyramid, trees, shadow maps, uniform tables) and its render targets (kind texture). Nothing here is evictable
  // (no idle list): the city allocates once per visit and per resize. The pools count against the page's budget, so
  // other layers see the pressure.
  const gov = bridge.governor
  const pools = gov && {
    field: gov.pool('drift-city', { kind: 'field' }),
    texture: gov.pool('drift-city-targets', { kind: 'texture' }),
  }
  const held = { field: 0, texture: 0 }
  const account = (kind, bytes) => {
    held[kind] += bytes
    pools?.[kind].report({ bytes: held[kind] })
  }
  // Own only the city's new graphics resources. The stage and other worlds
  // can keep using their pipelines and textures after a city visit.
  bridge.device = new Proxy(gpu, {
    get(target, prop) {
      const fn = Reflect.get(target, prop, target)
      if (typeof fn !== 'function') return fn
      if (!['createTexture', 'createBuffer', 'createQuerySet'].includes(prop)) return fn.bind(target)
      return (desc) => {
        if (bridge.closed) throw Error('This visit ended')
        const resource = fn.call(target, desc)
        const destroy = resource.destroy.bind(resource)
        const isTexture = prop === 'createTexture'
        const kind = isTexture && desc.usage & GPUTextureUsage.RENDER_ATTACHMENT ? 'texture' : 'field'
        const bytes = isTexture ? textureBytes(desc) : prop === 'createBuffer' ? desc.size : 0
        resource.destroy = () => {
          if (allocated.delete(resource)) account(kind, -bytes)
          destroy()
        }
        allocated.add(resource)
        account(kind, bytes)
        return resource
      }
    },
  })
  // A GPUDevice passed across a WebIDL boundary must be the branded object.
  bridge.sharedDevice = gpu
  return () => {
    bridge.closed = true
    abort.abort()
    functions.forEach((id) => cancelAnimationFrame(id))
    timers.forEach((id) => clearTimeout(id))
    loops.forEach((id) => clearInterval(id))
    try {
      bridge.teardown?.()
    } finally {
      bridge.context?.unconfigure()
      for (const resource of allocated) resource.destroy()
      pools?.field.dispose()
      pools?.texture.dispose()
      host.remove()
    }
  }
}

// ?offscreen on a software adapter (the stage's readback mode, field-gpu.js): the city draws into a texture that is
// copied to a 2D canvas over its own, because a headless software adapter cannot present a WebGPU canvas.
function offscreenSurface(shadow, device) {
  const view = document.createElement('canvas')
  view.className = 'offscreen'
  view.style.pointerEvents = 'none' // placed and sized by the city's canvas rule (head.html)
  const holder = shadow.querySelector('.city')
  holder?.insertBefore(view, holder.querySelector('#c')?.nextSibling ?? null)
  const ctx = view.getContext('2d')
  let texture = null,
    buffer = null,
    pitch = 0,
    busy = false
  const out = {
    current: null,
    surface() {
      const w = Math.max(
        64,
        Math.round(innerWidth * Math.min(1, Math.sqrt(110000 / (innerWidth * innerHeight)))),
      )
      const h = Math.max(64, Math.round((w * innerHeight) / innerWidth))
      if (!texture || texture.width !== w || texture.height !== h) {
        texture?.destroy()
        buffer?.destroy()
        texture = device.createTexture({
          size: [w, h],
          format: 'rgba8unorm',
          usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
        })
        pitch = Math.ceil((w * 4) / 256) * 256
        buffer = device.createBuffer({
          size: pitch * h,
          usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
        })
        view.width = w
        view.height = h
      }
      out.current = { texture, width: w, height: h }
      return out.current
    },
    present() {
      if (busy) return
      busy = true
      const { width: w, height: h } = out.current
      const enc = device.createCommandEncoder()
      enc.copyTextureToBuffer({ texture }, { buffer, bytesPerRow: pitch }, [w, h])
      device.queue.submit([enc.finish()])
      const b = buffer
      b.mapAsync(GPUMapMode.READ)
        .then(() => {
          const px = new Uint8ClampedArray(b.getMappedRange())
          const image = new ImageData(w, h)
          for (let y = 0; y < h; y++)
            image.data.set(px.subarray(y * pitch, y * pitch + w * 4), y * w * 4)
          b.unmap()
          ctx.putImageData(image, 0, 0)
        })
        .catch(() => {})
        .finally(() => (busy = false))
    },
    dispose() {
      texture?.destroy()
      buffer?.destroy()
      view.remove()
    },
  }
  return out
}

export function enterCity(world, player, openScenes) {
  const { device, format, software, adapter } = player.stage
  const city = world.expedition
  const location = new URL('titan/city.html', document.baseURI)
  location.search = window.location.hash.split('?')[1] ?? ''
  const options = location.searchParams
  const tier =
    options.get('graphics') ||
    (software || player.quality.headset || /Android/i.test(navigator.userAgent)
      ? 'compact'
      : player.economy
        ? 'lite'
        : 'full')
  const host = document.createElement('section')
  host.id = 'titan-city'
  host.setAttribute('aria-label', 'Drift City')
  const shadow = host.attachShadow({ mode: 'open' })
  shadow.innerHTML = city.mod.html
  document.body.appendChild(host)
  const vr = document.querySelector('#world-xr')
  const previous = player.paused
  player.paused = false
  let busy = 0,
    since = 0,
    count = 0
  function tierChange(value) {
    if (city.closed) return
    options.set('graphics', value)
    const dest = city.api?.call('get_view')
    if (dest?.mode === 'surface') options.set('place', dest.site)
    window.location.hash = 'expedition?' + options
  }
  // The performance report (gpu-timing.js) gets the city's numbers in the page channel, or the headset channel when
  // the XR compositor supplies the surface. The old samples of the previous world are dropped.
  const timing = player.stage.timing
  timing?.reset('page')
  let channel = 'page'
  tagTopology(device)
  const offscreen = player.stage.readback ? offscreenSurface(shadow, device) : null
  Object.assign(city, {
    device,
    format,
    adapter,
    depth: {
      format: DEPTH_FORMAT,
      clear: DEPTH_CLEAR,
      compare: depthCompare('less'),
      reversed: REVERSED_Z,
    },
    governor: sharedGovernor(),
    countDraws,
    frameStats(counts, encodeMs) {
      const c = timing?.channel(channel)
      if (!c) return
      c.draws.add(counts.draws)
      c.triangles.add(counts.triangles)
      c.indirect += counts.indirect
      c.encode.add(encodeMs)
    },
    // per-pass GPU ms of one measured frame (passNames in main.js: 3 scene, 4-8 anti-aliasing, bloom, composite)
    gpuStats(ms, ran) {
      const c = timing?.channel(channel)
      if (!c) return
      let total = 0,
        after = 0
      for (let i = 0; i < ms.length; i++) if (ran[i]) total += ms[i]
      for (let i = 4; i <= 8; i++) after += ms[i]
      if (total > 0) c.submit.add(total)
      if (ran[3]) c.scene.add(ms[3])
      if (after > 0) c.after.add(after)
    },
    software,
    location,
    createPyramidPlan,
    compact: tier === 'compact',
    lite: tier === 'lite',
    immersive: player.immersive,
    stop: 0,
    frames: 0,
    quality: tierChange,
    headset: player.quality.headset,
    preparing: (part) => {
      shadow.getElementById('fps').textContent = part + '…'
    },
    retry: () => tierChange('compact'),
    scenes: openScenes,
    vr: vr.hidden ? null : () => vr.click(),
    start(draw, context) {
      if (city.closed) return
      shadow.getElementById('fps').textContent = '— FPS'
      if (city.gpu?.lite && !city.compact) shadow.getElementById('tier').textContent = 'Lite'
      city.draw = draw
      city.context = context
    },
    frame(ms, surface) {
      if (
        !city.draw ||
        city.closed ||
        city.error ||
        busy >= (software || player.quality.headset ? 1 : 2)
      )
        return
      if (!surface && document.hidden) return
      channel = surface ? 'headset' : 'page'
      city.xr = !!surface
      if (!surface && offscreen) surface = offscreen.surface()
      city.surface = surface
      city.draw(ms)
      if (offscreen && surface === offscreen.current) offscreen.present()
      city.frames++
      if (!since) since = ms
      count++
      if (ms - since > 600) {
        shadow.getElementById('fps').textContent = Math.round((1000 * count) / (ms - since)) + ' FPS'
        since = ms
        count = 0
      }
      busy++
      device.queue
        .onSubmittedWorkDone()
        .catch(() => {})
        .finally(() => busy--)
      return true
    },
    waiting() {
      return !city.draw || busy > 0
    },
  })
  const dispose = mountScope(host, shadow, city)
  world.cleanup(() => {
    player.paused = previous
    city.atlas?.dispose()
    dispose()
    offscreen?.dispose()
  })
  if (player.stage.atlas) city.atlas = atlasCity(city.device, player.stage.atlas, player.camera)
  city.mod.mount(city)
  // Its titan_* WebMCP tools are registered by main.js through webmcp-world.js (installTitanTools).
}
