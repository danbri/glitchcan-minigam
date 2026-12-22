// The same renderers are also used by the stand-alone studies. In the app
// they borrow the Player's device, output format and retained surface.
// Scope ownership of allocations to a visit (including failed/cancelled loads).
function borrow(world, stage, canvas, route) {
  const resources = new Set()
  const device = new Proxy(stage.device, {
    get(d, key) {
      const value = d[key]
      if (key === 'createBuffer' || key === 'createTexture')
        return (descriptor) => {
          const resource = value.call(d, descriptor)
          resources.add(resource)
          return resource
        }
      return typeof value === 'function' ? value.bind(d) : value
    },
  })
  world.cleanup(() => {
    route.closed = true
    // A readback in progress may still reference the route's resources.
    for (const resource of resources) resource.destroy()
    resources.clear()
  })
  return {
    device,
    format: stage.format,
    info: stage.adapter?.info,
    london: './london/',
    context: { getCurrentTexture: () => stage.atlas.target(canvas.width, canvas.height) },
  }
}

function axes(camera, time, f) {
  const e = camera.matrixWorld.elements
  return {
    eye: e.slice(12, 15),
    rt: e.slice(0, 3),
    up: e.slice(4, 7),
    fw: e.slice(8, 11).map((x) => -x),
    time,
    f,
  }
}
const number = (q, k, d, max) =>
  q.has(k) && Number.isFinite(+q.get(k)) ? Math.max(0, Math.min(max, +q.get(k))) : d
const read = (obj, key, d) => (Object.hasOwn(obj, key) ? obj[key] : d)

async function river(canvas, host, q, route) {
  const { renderer } = await import('../../docs/studies/titan-atlas/wharf-render.js')
  const { views } = await import('../../docs/studies/titan-atlas/wharf-layout.js')
  const { times } = await import('../../docs/studies/titan-atlas/thames-clock.js')
  const gpu = await renderer(canvas, null, host)
  const water = { glass: 0.025, ripple: 0.42, chop: 1 }
  const state = (route.river = {
    hour: number(q, 'hour', read(times, q.get('light'), times.night), 23.99),
    wind: read(water, q.get('water'), water.ripple),
    phase: number(q, 'tide', 0.1, 1),
  })
  route.view = Object.hasOwn(views, q.get('view')) ? q.get('view') : 'river'
  const [camera, target, f] = views[route.view]
  route.views = Object.keys(views)
  route.lensFor = (a) => f * Math.max(1, Math.min(2.15, 0.92 / a))
  route.stats = gpu.stats
  let frame
  route.prepare = async (c, time) => {
    route.lens = route.lensFor(c.aspect)
    frame = axes(c, time, route.lens)
  }
  route.draw = () => gpu.render(frame, { ...state, t: frame.time })
  return { camera, target }
}

async function titan(canvas, host, q, route) {
  const { planetGPU, lensScale } = await import('../engine/planet-gpu.js')
  const { locate, stopsFor, sites } = await import('../../docs/studies/titan-atlas/pilot.js')
  const { driftLots } = await import('./drift-splat-sites.js')
  if (route.id === 'orchid') q = new URLSearchParams({ site: 'market', view: q.get('view') || 'land' })
  const site = locate(q)
  async function market(options) {
    const { nightMarket } = await import('../../docs/studies/titan-atlas/market.js')
    const { default: anaURL } = await import('../../docs/studies/picture-house/heath-human-F.bin?url&inline')
    return nightMarket({ ...options, anaURL })
  }
  const gpu = await planetGPU(canvas, site, driftLots(), null, market, host)
  const sample = await gpu.relocate(site)
  const stops = stopsFor(site, sample)
  route.views = Object.keys(stops).filter((k) => site.mode === 4 || !['cave', 'exit'].includes(k))
  route.view = route.views.includes(q.get('view')) ? q.get('view') : 'land'
  route.sites = sites
  route.site = site
  route.lensFor = (a) =>
    site.mode === 6 && !['rim', 'orbit'].includes(route.view)
      ? Math.min(0.83, Math.max(0.426, 0.456 / a))
      : lensScale(a, 1)
  route.stats = gpu.stats
  let frame
  route.prepare = async (c, time) => {
    route.lens = route.lensFor(c.aspect)
    frame = axes(c, time, route.lens)
    route.reading = await gpu.sense(frame)
  }
  route.draw = () => gpu.render(frame, route.reading.altitude)
  return { camera: stops[route.view].eye, target: stops[route.view].target }
}
export async function open(world, id, q, stage, canvas) {
  world.worldId = id
  const route = (world.atlas = { id, closed: false })
  const host = borrow(world, stage, canvas, route)
  const view = await (id === 'thames' ? river : titan)(canvas, host, q, route)
  if (route.site?.mode === 6) world.sourceIds = new Set(['ana-kana'])
  world.time = number(q, 'time', 0.9, 1e6)
  return {
    ...view,
    free: true,
    near: 0.018,
    far: 12000000,
    min: 0.025,
    max: id === 'thames' ? 5000 : 10000000,
  }
}
