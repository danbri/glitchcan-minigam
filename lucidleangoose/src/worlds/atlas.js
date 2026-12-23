// The same renderers are also used by the stand-alone studies. In the app
// they borrow the Player's device, output format and retained surface.
// Scope ownership of allocations to a visit (including failed/cancelled loads).
function borrow(world, stage, route) {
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
    mode: () => stage.atlas.mode,
    info: stage.adapter?.info,
    london: './london/',
    context: { getCurrentTexture: () => route.output },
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
const number = (v, d, max) => (v != null && Number.isFinite(+v) ? Math.max(0, Math.min(max, +v)) : d)
const read = (obj, key, d) => (Object.hasOwn(obj, key) ? obj[key] : d)

async function river(canvas, host, q, route, world) {
  const { renderer } = await import('../engine/atlas/wharf-render.js')
  const { views: riverViews, deck } = await import('../engine/atlas/wharf-layout.js')
  const views = { ...riverViews }
  const anatomy = ['stifle', 'structure'].includes(q.get('view'))
  if (['laps', 'delivery', 'gallop'].includes(q.get('view'))) {
    const { pierVisit, visitViews, gallopCamera } = await import('./claudio-visit.js')
    Object.assign(views, visitViews)
    host.addActors = (actors) => {
      route.claudio = pierVisit(actors, q)
      route.gallopCamera = gallopCamera(route.claudio, () => world.time)
    }
    route.replay = world => { world.time = .85 }
  } else if (anatomy || ['claudio', 'lookout', 'profile', 'tail'].includes(q.get('view'))) {
    const { pierDog, dogViews, legViews } = await import('./claudio.js')
    Object.assign(views, anatomy ? legViews : dogViews)
    host.addActors = (actors) => { route.claudio = pierDog(actors, deck, anatomy) }
  }
  const { times } = await import('../engine/atlas/thames-clock.js')
  const gpu = await renderer(canvas, null, host)
  const water = { glass: 0.025, ripple: 0.42, chop: 1 }
  const params = new URLSearchParams(q)
  const state = (route.river = {
    hour: number(params.get('hour'), read(times, params.get('light'), times.night), 23.99),
    wind: read(water, params.get('water'), water.ripple),
    phase: number(params.get('tide'), 0.1, 1),
  })
  route.view = Object.hasOwn(views, q.get('view')) ? q.get('view') : 'river'
  route.pose = () => {
    if (route.gallopCamera) world.sceneCamera = route.view === 'gallop' ? route.gallopCamera : null
    const [camera, target] = views[route.view]
    return { camera, target }
  }
  route.views = Object.keys(views)
  route.lensFor = (a) => {
    // Hold both arcs of the visit inside the narrow side of a phone screen.
    if (route.view === 'gallop') return views.gallop[2] * Math.max(1, Math.min(3.15, 0.94 / a))
    const laps = route.view === 'laps'
    return views[route.view][2] * Math.max(1, Math.min(laps ? 3.15 : 2.15, (laps ? 1.23 : 0.92) / a))
  }
  route.stats = gpu.stats
  if (route.claudio) route.stats.claudio = route.claudio.stats
  route.clearLayers = gpu.clearLayers
  route.render = (frame) => gpu.render(frame, { ...state, t: frame.time })
  return route.pose()
}

async function titan(canvas, host, q, route) {
  const { planetGPU, lensScale } = await import('../engine/planet-gpu.js')
  const { locate, stopsFor, sites } = await import('../../docs/studies/titan-atlas/pilot.js')
  const { driftLots } = await import('./drift-splat-sites.js')
  if (route.id === 'orchid') q = new URLSearchParams({ site: 'market', view: q.get('view') || 'land' })
  const site = locate(q)
  async function market(options) {
    const { nightMarket } = await import('../../docs/studies/titan-atlas/market.js')
    const { default: anaURL } =
      await import('../../docs/studies/picture-house/heath-human-F.bin?url&inline')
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
  let pending = false,
    error = null
  route.render = (frame) => {
    if (error) throw error
    const download = !pending
    if (download) pending = true
    gpu.populate(frame, download).then(
      (sample) => {
        if (download) {
          route.reading = { ...sample, height: frame.eye[1] }
          pending = false
        }
      },
      (e) => {
        if (!route.closed) error = e
      },
    )
    // Only the LOD estimate uses the previous sample. Visibility and
    // sensing both use the current camera. Never wait on mapAsync here.
    const r = route.reading
    return gpu.render(frame, frame.eye[1] + (r ? r.altitude - r.height : 0))
  }
  route.pose = () => ({ camera: stops[route.view].eye, target: stops[route.view].target })
  return route.pose()
}
export async function open(world, id, q, stage, canvas) {
  world.worldId = id
  const route = (world.atlas = { id, closed: false })
  const host = borrow(world, stage, route)
  const viewport = { width: canvas.width, height: canvas.height }
  const renderer = id === 'orchard' ? (await import('./orchard.js')).orchard : id === 'ana' ? (await import('./ana.js')).anaWorld : id === 'thames' ? river : titan
  const view = await renderer(viewport, host, q, route, world)
  // light: a texture for linear light, when the finish node draws the last step (field-gpu.js); route.finishes says that the world can do it.
  route.draw = (camera, output, light = null) => {
    viewport.width = output.width
    viewport.height = output.height
    route.output = output
    route.light = light
    try {
      route.lens = route.lensFor(output.width / output.height)
      return route.render(axes(camera, world.time, route.lens))
    } finally {
      route.output = route.light = null
    }
  }
  if (id === 'orchard' || id === 'ana') world.sourceIds = new Set(['ana-kana', 'ict-facekit'])
  if (route.site?.mode === 6) world.sourceIds = new Set(['ana-kana'])
  world.time = number(q.get('time'), 0.9, 1e6)
  return {
    ...view,
    free: true,
    near: 0.018,
    far: 12000000,
    min: id === 'ana' ? 0.2 : 0.025,
    max: id === 'thames' ? 5000 : id === 'ana' ? 12 : 10000000,
  }
}
