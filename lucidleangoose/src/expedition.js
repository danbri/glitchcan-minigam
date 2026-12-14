// Host the city in the same world lifecycle, GPU queue and XR compositor as
// the gallery. Only its DOM and lexical state are isolated, per visit.
import { createPyramidPlan } from './expedition/pyramid.js'
const path = './titan/expedition.js'
export async function prepareCity(world) {
  const mod = await import(
    /* @vite-ignore */ window.meridianResource?.(path) || new URL(path, document.baseURI).href
  )
  world.expedition = { mod }
  return { camera: [0, 1.65, 3], target: [0, 1.65, 0], free: true }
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
        resource.destroy = () => {
          allocated.delete(resource)
          destroy()
        }
        allocated.add(resource)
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
      host.remove()
    }
  }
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
  Object.assign(city, {
    device,
    format,
    adapter,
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
      city.surface = surface
      city.draw(ms)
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
    dispose()
  })
  city.mod.mount(city)
  const mc = document.modelContext ?? navigator.modelContext
  for (const tool of city.api.tools) {
    if (!mc?.registerTool) break
    const name = 'titan_' + tool.name
    const ctrl = new AbortController()
    try {
      const pending = mc.registerTool(
        {
          name,
          description: tool.description,
          inputSchema: tool.inputSchema,
          annotations: { readOnlyHint: !!tool.readOnly },
          execute: async (args) => JSON.stringify(city.api.call(tool.name, args)),
        },
        { signal: ctrl.signal },
      )
      Promise.resolve(pending).catch(() => {})
      world.cleanup(() => {
        ctrl.abort()
        try {
          mc.unregisterTool?.(name)
        } catch {}
      })
    } catch {}
  }
}
