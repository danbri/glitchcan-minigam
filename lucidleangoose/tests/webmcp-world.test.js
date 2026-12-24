import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3, Group } from 'three'
import {
  worldTools,
  installWorldTools,
  checkArgs,
  docklandsFrame,
  GEO_WORLDS,
} from '../src/engine/webmcp-world.js'
import { AgentControls } from '../src/engine/agent-control.js'

const WORLDS = [
  { id: 'london', name: 'Docklands', place: 'London' },
  { id: 'moglob', name: 'Moglob', place: 'London' },
  { id: 'dragon', name: 'Squibb', place: 'Guarding' },
  { id: 'expedition', name: 'Drift City', place: 'Titan' },
]

// A stub world in the Docklands frame: one landmark pin, Crumble and Bramble
// through the real AgentControls, day and night, two viewpoints.
function stubWorld({ geoCharacters = true } = {}) {
  let clock = 1000
  const controls = new AgentControls({ now: () => clock })
  const sent = []
  const preset = { night: false }
  const world = {
    pins: [{ title: 'One Canada Square', detail: 'tower', position: [0, 10, 0] }],
    objects: new Map(),
    layers: new Map([['buildings', new Set([{ visible: true }])]]),
    preset,
    setNight(lit) {
      world.preset = { night: lit }
    },
    controls,
  }
  controls.register('crumble', {
    cueName: 'stomp',
    cue: () => sent.push('stomp'),
    sense: () => ({ state: 'Walking', position: geoCharacters ? [50, 4, -200] : undefined }),
  })
  controls.register('bramble', {
    sense: () => ({ state: 'Listening', position: [40, 4, -180] }),
    look: (x, y) => sent.push(['look', x, y]),
    say: (t) => sent.push(['say', t]),
    emotion: (e) => sent.push(['emotion', e]),
    gesture: (g) => sent.push(['gesture', g]),
  })
  return { world, controls, sent, tick: (ms) => (clock += ms) }
}

function stubHost(id = 'london', w = stubWorld()) {
  const camera = new PerspectiveCamera(45, 1.5, 0.1, 9000)
  camera.position.set(0, 30, 60)
  const target = new Vector3(0, 0, 0)
  camera.lookAt(target)
  camera.updateMatrixWorld()
  const controls = {
    target,
    minDistance: 1,
    maxDistance: 200,
    update() {
      camera.lookAt(target)
      camera.updateMatrixWorld()
    },
  }
  const viewpoints = [
    { label: 'Skyline', camera: [-104, 20, -18], target: [0, 7.6, 1] },
    { label: 'Aerial', camera: [-67, 68, -84], target: [0, 5, 1] },
  ]
  const player = {
    camera,
    controls,
    world: w.world,
    view: { ...viewpoints[0], viewpoints },
    trackingCamera: null,
    home() {
      camera.position.fromArray(this.view.camera)
      controls.target.fromArray(this.view.target)
      controls.update()
    },
  }
  let t = 0
  const frames = []
  const routes = []
  let current = { id }
  const host = {
    player,
    worlds: WORLDS,
    current: () => current,
    navigate(route) {
      routes.push(route)
      // Load a fresh world under the requested id.
      current = { id: route.slice(1).split('?')[0] }
      player.world = stubWorld().world
    },
    ready: () => true,
    name: (x) => ({ crumble: 'Crumble', bramble: 'Bramble' })[x] ?? x,
    now: () => t,
    frame: (cb) => frames.push(cb),
    sleep: async () => {},
    reducedMotion: () => false,
    // no knowledge graph files in these tests (tests/knowledge-graph.test.js has them)
    fetchJSON: async (url) => {
      throw new Error('no graph file in this test: ' + url)
    },
  }
  const run = (ms) => {
    t += ms
    const due = frames.splice(0)
    due.forEach((cb) => cb())
  }
  return { host, player, run, routes, stub: w }
}

test('every tool has a valid object schema, a description and a read-only flag', () => {
  const { host } = stubHost()
  const api = worldTools(host)
  const names = api.tools.map((t) => t.name)
  assert.deepEqual(names, [
    'list_worlds',
    'list_places',
    'get_view',
    'describe_view',
    'find_places',
    'features_at',
    'go_to',
    'fly_to',
    'get_flight',
    'gaze_flight',
    'stop_flight',
    'set_time',
    'control_scene',
    'get_story_vars',
    'set_story_var',
    'cross_gateway',
    'list_layers',
    'list_sources',
    'set_layer',
    'list_characters',
    'select_character',
    'select_character',
    'steer_character',
    'list_cameras',
    'create_camera',
    'remove_camera',
    'set_camera',
    'set_camera_markers',
  ])
  for (const t of api.tools) {
    assert.equal(t.inputSchema.type, 'object', t.name)
    assert.equal(t.inputSchema.additionalProperties, false, t.name)
    assert.equal(typeof t.readOnly, 'boolean', t.name)
    assert.ok(t.description.length > 20, t.name)
    for (const r of t.inputSchema.required) assert.ok(t.inputSchema.properties[r], t.name + ' ' + r)
    for (const [k, p] of Object.entries(t.inputSchema.properties)) {
      assert.ok(['string', 'number', 'integer', 'boolean', 'array'].includes(p.type), t.name + '.' + k)
      assert.ok(p.description, t.name + '.' + k)
    }
    // The schema survives JSON (what a WebMCP client receives).
    assert.deepEqual(JSON.parse(JSON.stringify(t.inputSchema)), t.inputSchema)
  }
  const ro = Object.fromEntries(api.tools.map((t) => [t.name, t.readOnly]))
  assert.deepEqual(ro, {
    list_worlds: true,
    list_places: true,
    get_view: true,
    describe_view: true,
    find_places: true,
    features_at: true,
    go_to: false,
    fly_to: false,
    get_flight: true,
    gaze_flight: false,
    stop_flight: false,
    set_time: false,
    control_scene: false,
    get_story_vars: true,
    set_story_var: false,
    cross_gateway: false,
    list_layers: true,
    list_sources: true,
    set_layer: false,
    list_characters: true,
    select_character: false,
    steer_character: false,
    list_cameras: true,
    create_camera: false,
    remove_camera: false,
    set_camera: false,
    set_camera_markers: false,
  })
})

test('checkArgs refuses bad input with a plain reason', () => {
  const schema = {
    type: 'object',
    properties: {
      n: { type: 'number', minimum: 0, maximum: 1 },
      e: { type: 'string', enum: ['a', 'b'] },
      v: { type: 'array', minItems: 2, maxItems: 2, items: { type: 'number' } },
    },
    required: ['n'],
    additionalProperties: false,
  }
  assert.equal(checkArgs(schema, { n: 0.5 }), null)
  assert.match(checkArgs(schema, {}), /missing n/)
  assert.match(checkArgs(schema, { n: 2 }), /at most 1/)
  assert.match(checkArgs(schema, { n: NaN }), /finite/)
  assert.match(checkArgs(schema, { n: 0, e: 'c' }), /one of a, b/)
  assert.match(checkArgs(schema, { n: 0, x: 1 }), /unknown argument x/)
  assert.match(checkArgs(schema, { n: 0, v: [1] }), /at least 2/)
  assert.match(checkArgs(schema, []), /object/)
})

test('the Docklands frame round-trips model metres and WGS84', () => {
  const f = docklandsFrame()
  for (const [lon, lat] of [
    [-0.0195, 51.5049],
    [-0.05, 51.49],
    [0.02, 51.52],
  ]) {
    const xyz = f.toLocal(lon, lat, 45.448)
    const g = f.toGeodetic(xyz)
    assert.ok(Math.abs(g.lon - lon) < 1e-8 && Math.abs(g.lat - lat) < 1e-8)
    assert.ok(Math.abs(g.h - 45.448) < 1e-3)
  }
  // Heading round trip, and true north is about 1.55 degrees off grid north.
  for (const h of [0, 45, 90, 200, 359]) {
    const [dx, dz] = f.direction(h)
    assert.ok(Math.abs(((f.heading(dx, dz) - h + 540) % 360) - 180) < 1e-6)
  }
  const [dx] = f.direction(0)
  assert.ok(Math.abs(dx + Math.sin((1.55 * Math.PI) / 180)) < 0.001)
})

test('list_worlds, get_view and describe_view read the open world', async () => {
  const { host } = stubHost()
  const api = worldTools(host)
  const list = await api.call('list_worlds')
  assert.equal(list.worlds.find((w) => w.current).id, 'london')
  assert.equal(list.worlds.find((w) => w.id === 'moglob').geo_referenced, true)
  assert.equal(list.worlds.find((w) => w.id === 'dragon').geo_referenced, false)

  const view = await api.call('get_view')
  assert.equal(view.crs, 'EPSG:4326') // WGS 84 is the default
  assert.equal(typeof view.eye.lon, 'number')
  const local = await api.call('get_view', { crs: 'local' })
  assert.equal(local.crs, 'local')
  assert.deepEqual(local.eye, { x: 0, y: 300, z: 600 }) // 0.1 world unit a metre
  const bng = await api.call('get_view', { crs: 'bng' })
  assert.equal(bng.crs, 'EPSG:27700')
  assert.deepEqual([bng.target.easting, bng.target.northing], [537550, 180300])
  assert.equal(bng.eye.northing, 180300 - 600)
  await assert.rejects(api.call('get_view', { crs: 'EPSG:9999' }), /Unknown crs/)
  assert.equal(view.viewpoint, 'Skyline')
  assert.deepEqual(view.time, {
    time_system: 'lighting',
    value: 'day',
    instant: null,
    reason: 'a look, not an instant',
    look: 'day',
  })
  assert.ok(Math.abs(view.target.lon - -0.0195) < 0.001 && Math.abs(view.target.lat - 51.5049) < 0.001)
  // Looking from +z (south) toward the origin: heading about north.
  assert.ok(
    view.camera.heading_deg < 3 || view.camera.heading_deg > 357,
    String(view.camera.heading_deg),
  )
  assert.ok(view.camera.pitch_deg > 20 && view.camera.pitch_deg < 30)

  const d = await api.call('describe_view', { maxItems: 4 })
  assert.match(d.text, /In Docklands \(London\), Skyline view, by day/)
  assert.match(d.text, /One Canada Square ahead/)
  assert.equal(d.units, 'metres')
  const tower = d.in_view.find((x) => x.name === 'One Canada Square')
  assert.ok(Math.abs(tower.distance - Math.hypot(300 - 100, 600)) < 1)
  assert.equal(d.characters.length, 2)
  assert.ok(d.characters.every((c) => typeof c.at.lon === 'number'))
  assert.deepEqual(d.layers, [{ id: 'buildings', on: true }])
})

test('go_to glides, stops on stop_flight, and refuses bad destinations', async () => {
  const { host, player, run } = stubHost()
  const api = worldTools(host)
  const r = await api.call('go_to', {
    lon: -0.0195,
    lat: 51.5049,
    range_m: 400,
    heading_deg: 90,
    pitch_deg: 30,
  })
  assert.equal(r.motion, 'moving')
  // 3 s asked (the default); the flight system lengthens it when 3 s would break its comfort limits
  assert.ok(r.duration_s >= 3, String(r.duration_s))
  assert.equal(r.flight.status, 'moving')
  const start = player.camera.position.clone()
  run(16)
  run(1500)
  assert.equal(api.motion.status, 'moving')
  const mid = player.camera.position.clone()
  assert.ok(mid.distanceTo(start) > 0)
  assert.ok((await api.call('get_flight')).progress > 0)
  run(r.duration_s * 1000)
  assert.equal(api.motion.status, 'arrived')
  const v = await api.call('get_view')
  assert.ok(Math.abs(v.camera.range - 400) < 0.5, String(v.camera.range))
  assert.ok(Math.abs(v.camera.heading_deg - 90) < 0.5)
  assert.ok(Math.abs(v.camera.pitch_deg - 30) < 0.5)
  assert.ok(Math.abs(v.target.lon - -0.0195) < 1e-5)

  // A second glide, stopped halfway.
  await api.call('go_to', { view: 'Aerial', duration_s: 2 })
  run(16)
  run(500)
  assert.equal((await api.call('stop_flight')).motion, 'stopped')
  const held = player.camera.position.clone()
  run(3000)
  assert.ok(player.camera.position.equals(held))

  // A jump.
  const j = await api.call('go_to', { view: 'aerial', animate: false })
  assert.equal(j.motion, 'arrived')
  assert.deepEqual(player.camera.position.toArray(), [-67, 68, -84])

  await assert.rejects(api.call('go_to', { lon: 2.35, lat: 48.85 }), /km from Canary Wharf/)
  await assert.rejects(api.call('go_to', { lon: 0 }), /both lon and lat/)
  await assert.rejects(
    api.call('go_to', { view: 'Moon' }),
    /Unknown view "Moon". Views here: Skyline, Aerial/,
  )
  await assert.rejects(api.call('go_to', { place: 'Big Ben' }), /Unknown place/)
  await assert.rejects(api.call('go_to', { pitch_deg: 120, lon: 0, lat: 51.5 }), /at most 89/)
  await assert.rejects(api.call('go_to', { warp: 9 }), /unknown argument warp/)
  await assert.rejects(api.call('teleport', {}), /Unknown tool teleport/)
})

test('go_to with a place, and refusal while the camera follows a character', async () => {
  const { host, player, run } = stubHost()
  const api = worldTools(host)
  await api.call('go_to', { place: 'Crumble', range_m: 30, animate: false })
  run(16)
  assert.deepEqual(
    player.controls.target.toArray().map((v) => Math.round(v * 10) / 10),
    [5, 0.4, -20],
  )
  player.world.crumble = { camera: { follow() {}, companion: false } }
  player.trackingCamera = player.world.crumble.camera
  await assert.rejects(api.call('go_to', { place: 'One Canada Square' }), /follows Crumble/)
  const v = await api.call('get_view')
  assert.equal(v.follows, 'crumble')
})

test('go_to opens another world through the route hash', async () => {
  const { host, routes } = stubHost()
  const api = worldTools(host)
  const r = await api.call('go_to', { world: 'moglob', view: 'aerial' })
  assert.deepEqual(routes, ['#moglob?view=aerial'])
  assert.equal(r.opened, true)
  assert.equal(r.world.id, 'moglob')
  // Already open: a view applies in place, no navigation.
  const again = await api.call('go_to', { world: 'moglob', view: 'Skyline', animate: false })
  assert.equal(routes.length, 1)
  assert.equal(again.viewpoint, 'Skyline')
  await assert.rejects(api.call('go_to', { world: 'atlantis' }), /Unknown world "atlantis"/)
})

test('set_time switches day and night where the world has them, and refuses elsewhere', async () => {
  const { host, player } = stubHost()
  const api = worldTools(host)
  const night = await api.call('set_time', { time: 'night' })
  assert.equal(night.time_system, 'lighting')
  assert.equal(night.instant, null)
  assert.equal(night.reason, 'a look, not an instant')
  assert.equal(night.look, 'night')
  assert.equal((await api.call('get_view')).time.look, 'night')
  await assert.rejects(api.call('set_time', { time: 'dusk' }), /day or night/)
  // An ISO 8601 instant: the sun at the looked-at point (One Canada Square here).
  const noon = await api.call('set_time', { time: '2026-06-21T12:00Z' })
  assert.equal(noon.time_system, 'iso8601')
  assert.equal(noon.instant, '2026-06-21T12:00:00Z')
  assert.ok(Math.abs(noon.sun_elevation_deg - 61.93) < 0.05, noon.sun_elevation_deg)
  assert.ok(Math.abs(noon.sun_azimuth_deg - 179.07) < 0.05, noon.sun_azimuth_deg)
  assert.equal(noon.look, 'day')
  assert.equal(player.world.preset.night, false)
  // A wall-clock time of the place (Europe/London, GMT in December): 17:00 is after dark.
  const evening = await api.call('set_time', { time: '2026-12-14T17:00' })
  assert.equal(evening.instant, '2026-12-14T17:00:00Z')
  assert.equal(evening.time_zone, 'Europe/London')
  assert.ok(evening.sun_elevation_deg < -6)
  assert.equal(evening.look, 'night')
  assert.equal(player.world.preset.night, true)
  // British Summer Time: 13:00 on the wall clock is 12:00 UTC.
  assert.equal((await api.call('set_time', { time: '2026-06-21T13:00' })).instant, '2026-06-21T12:00:00Z')
  assert.equal((await api.call('set_time', { time: '2026-06-21T13:00', time_zone: 'UTC' })).instant, '2026-06-21T13:00:00Z')
  // Twilight in a world with day and night only: day, with the reason.
  const twilight = await api.call('set_time', { time: '2026-12-14T15:58Z' })
  assert.ok(twilight.sun_elevation_deg < 0 && twilight.sun_elevation_deg > -6, twilight.sun_elevation_deg)
  assert.equal(twilight.look, 'day')
  assert.match(twilight.look_reason, /day and night only/)
  const view = await api.call('get_view')
  assert.equal(view.time.instant, '2026-12-14T15:58:00Z')
  assert.equal(typeof view.time.sun_elevation_deg, 'number')
  assert.match((await api.call('describe_view')).text, /at 2026-12-14T15:58:00Z \(sun -?\d+° below the horizon, by day\)/)
  await assert.rejects(api.call('set_time', { time: 'night', time_system: 'iso8601' }), /a look, not an ISO 8601 time/)
  await assert.rejects(api.call('set_time', { time: 'teatime' }), /Not an ISO 8601 time/)
  await assert.rejects(api.call('set_time', { time: '2026-02-30T10:00Z' }), /Not a valid date/)
  await assert.rejects(api.call('set_time', { time: 'now', time_zone: 'Mars/Olympus' }), /Unknown time_zone/)
  await assert.rejects(api.call('set_time', { time: 'Pangaea', time_system: 'geologic' }), /geologic is known, but no world here has data for deep time/)
  await assert.rejects(api.call('set_time', { time: 'the night of the flood', time_system: 'narrative' }), /narrative is known, but no world here has named story moments/)
  await assert.rejects(api.call('set_time', { time: '2026-12-14T15:30Z', time_system: 'titan-utc' }), /this world is not on Titan/)
  await assert.rejects(api.call('set_time', { time: 'year 12', time_system: 'titan-settler' }), /titan-settler is known, but .*story clock/)
  await assert.rejects(api.call('set_time', { time: 'now', time_system: 'stardate' }), /must be one of/)
  const now = await api.call('set_time', { time: 'now' })
  assert.ok(Math.abs(Date.parse(now.instant) - Date.now()) < 5000)
  delete player.world.setNight
  await assert.rejects(api.call('set_time', { time: 'day' }), /no time of day/)
})

test('list_characters and steer_character use the creature packets', async () => {
  const { host, stub } = stubHost()
  const api = worldTools(host)
  const list = await api.call('list_characters')
  assert.deepEqual(
    list.characters.map((c) => [c.id, c.name, c.cues]),
    [
      ['crumble', 'Crumble', ['stomp']],
      ['bramble', 'Bramble', []],
    ],
  )
  assert.ok(list.characters[0].intents.includes('cue'))
  const r = await api.call('steer_character', {
    id: 'Bramble',
    mood: 'playful',
    say: 'Is that a carrot?',
    duration_s: 1,
  })
  assert.deepEqual(r.sent, { emotion: 'happy', say: 'Is that a carrot?' })
  stub.controls.update(0.016)
  assert.deepEqual(stub.sent, [
    ['say', 'Is that a carrot?'],
    ['emotion', 'happy'],
  ])
  assert.equal(r.status.mode, 'remote')
  // Sequence numbers keep rising across calls.
  const r2 = await api.call('steer_character', { id: 'crumble', cue: 'stomp' })
  assert.equal(r2.sent.cue, 'stomp')
  stub.controls.update(0.016)
  assert.ok(stub.sent.includes('stomp'))
  await assert.rejects(
    api.call('steer_character', { id: 'crumble', cue: 'swoop' }),
    /takes the cue stomp/,
  )
  await assert.rejects(api.call('steer_character', { id: 'crumble', say: 'hi' }), /does not take say/)
  await assert.rejects(api.call('steer_character', { id: 'nessie', say: 'hi' }), /Unknown character/)
  await assert.rejects(api.call('steer_character', { id: 'bramble', lon: 0, lat: 51 }), /Goal positions/)
  await assert.rejects(
    api.call('steer_character', { id: 'bramble', duration_s: 60, say: 'x' }),
    /at most 5/,
  )
  await assert.rejects(api.call('steer_character', { id: 'bramble' }), /at least one/)
  const back = await api.call('steer_character', { id: 'bramble', action: 'stop' })
  assert.equal(back.released, true)
  assert.equal(back.status.mode, 'local')
})

test('a world that is not geo-referenced reports world units and refuses lon and lat', async () => {
  const { host, player } = stubHost('dragon', stubWorld({ geoCharacters: false }))
  const dragon = new Group()
  dragon.position.set(2, 0, -3)
  player.world.objects.set('crumble', dragon)
  delete player.world.setNight
  const api = worldTools(host)
  const v = await api.call('get_view')
  assert.equal(v.crs, 'local')
  assert.deepEqual(v.eye, { x: 0, y: 30, z: 60 })
  await assert.rejects(api.call('get_view', { crs: 'wgs84' }), /not geo-referenced/)
  await assert.rejects(api.call('go_to', { lon: 0, lat: 51.5 }), /not geo-referenced/)
  const d = await api.call('describe_view')
  assert.equal(d.units, 'world units')
  assert.ok(Object.values(d.characters.find((c) => c.id === 'crumble').at).every(Number.isFinite))
  await assert.rejects(api.call('set_time', { time: 'night' }), /no time of day/)
  assert.ok(!GEO_WORLDS.dragon)
})

test('Drift City delegates the shared names to its own tools', async () => {
  const calls = []
  const { host, player } = stubHost('expedition')
  player.world.expedition = {
    api: { call: (name, args) => (calls.push([name, args]), { app: 'drift', name }) },
  }
  const api = worldTools(host)
  assert.equal((await api.call('get_view')).titan.app, 'drift')
  assert.equal((await api.call('describe_view')).app, 'drift')
  await api.call('set_time', { time: 'dusk' })
  await assert.rejects(api.call('set_time', { time: '2026-12-14T15:30Z' }), /not reported where the camera is/)
  await assert.rejects(
    api.call('set_time', { time: '2026-12-14T15:30Z', time_system: 'iso8601' }),
    /Drift City is on Titan/,
  )
  await assert.rejects(
    api.call('set_time', { time: 'year 12', time_system: 'titan-settler' }),
    /titan-settler is known, but/,
  )
  await api.call('go_to', { place: 'harbour' })
  assert.deepEqual(
    calls.map((c) => c[0]),
    ['get_view', 'describe_view', 'set_time', 'get_view', 'go_to'],
  )
  assert.deepEqual(calls[4][1], { place: 'harbour', instant: false })
})

test('WebMCP registration: feature-detected, results and refusals in MCP form, removed on dispose', async () => {
  // No modelContext: nothing registered, no error.
  const none = installWorldTools(stubHost().host, null)
  assert.equal(await none.webmcp.ready, false)
  assert.equal(none.webmcp.error, null)

  const registry = new Map()
  const context = {
    registerTool(tool, { signal }) {
      registry.set(tool.name, tool)
      signal.addEventListener('abort', () => registry.delete(tool.name), { once: true })
    },
  }
  const installed = installWorldTools(stubHost().host, context)
  assert.equal(await installed.webmcp.ready, true)
  assert.equal(installed.webmcp.available, true)
  assert.equal(registry.size, 27)
  const get = registry.get('get_view')
  assert.equal(get.annotations.readOnlyHint, true)
  assert.equal(registry.get('go_to').annotations.readOnlyHint, false)
  const ok = await get.execute({})
  assert.equal(ok.isError, undefined)
  assert.deepEqual(JSON.parse(ok.content[0].text), ok.structuredContent)
  assert.equal(ok.structuredContent.app, 'lucid-goose')
  const bad = await registry.get('go_to').execute({ lon: 'east' })
  assert.equal(bad.isError, true)
  assert.match(bad.content[0].text, /^Error: lon must be a finite number/)
  installed.webmcp.dispose()
  installed.dispose()
  assert.equal(registry.size, 0)
})

test('Drift City speaks IAU_2015:60600: get_view, go_to, features_at, titan-utc and the titan_ tools', async () => {
  const { titanWebmcpTools } = await import('../src/engine/webmcp-world.js')
  const calls = []
  const at = {
    crs: 'IAU_2015:60600',
    lat: 58,
    lon: 42,
    lonW: 318,
    alt: 120,
    iau: [0, 0, 0],
    view: { az: 90, el: -10, enu: [1, 0, 0], iau: [0, 0, 0] },
  }
  const tools = [
    { name: 'get_view', readOnly: true, description: 'view', inputSchema: { type: 'object', properties: {} } },
    {
      name: 'go_to',
      description: 'go',
      inputSchema: {
        type: 'object',
        properties: { place: { type: 'string' }, lat: { type: 'number' }, lon: { type: 'number' }, instant: { type: 'boolean' } },
      },
    },
    { name: 'features_at', readOnly: true, description: 'what', inputSchema: { type: 'object', properties: { lat: { type: 'number' }, lon: { type: 'number' } } } },
    { name: 'set_time', description: 'light', inputSchema: { type: 'object', properties: {} } },
  ]
  const { host, player } = stubHost('expedition')
  player.world.expedition = {
    api: {
      tools,
      call: (name, args) => {
        calls.push([name, args])
        if (name === 'get_view') return { app: 'drift', time: 'day', at, local: { x: 10, y: 120, z: -5, anchor: 'home' } }
        if (name === 'features_at') return { crs: 'IAU_2015:60600', region: 'Drift city', features: [] }
        return { app: 'drift', name }
      },
    },
  }
  const api = worldTools(host)
  const v = await api.call('get_view')
  assert.equal(v.crs, 'IAU_2015:60600')
  assert.equal(v.body, 'titan')
  assert.deepEqual(v.eye, { lon: 42, lat: 58, height_m: 120 })
  assert.deepEqual(v.camera, { heading_deg: 90, pitch_deg: 10 })
  assert.equal(v.time.time_system, 'lighting')
  assert.equal(v.titan.app, 'drift')
  assert.deepEqual((await api.call('get_view', { crs: 'local' })).eye, { x: 10, y: 120, z: -5, anchor: 'home' })
  assert.equal((await api.call('get_view', { crs: 'titan' })).crs, 'IAU_2015:60600')
  await assert.rejects(api.call('get_view', { crs: 'wgs84' }), /Drift City is on Titan; EPSG:4326 is a coordinate system of Earth/)
  // go_to with lon and lat: a point on Titan.
  await api.call('go_to', { lon: 167.7, lat: -10.3, animate: false })
  assert.deepEqual(calls.at(-1), ['go_to', { lat: -10.3, lon: 167.7, instant: true }])
  await assert.rejects(api.call('go_to', { easting: 537550, northing: 180300 }), /Drift City is on Titan/)
  // features_at at a point and under the view.
  const f = await api.call('features_at', { lon: 42, lat: 58 })
  assert.equal(f.crs_name, 'Titan (2015) - Sphere / Ocentric')
  assert.deepEqual(calls.at(-1), ['features_at', { lat: 58, lon: 42 }])
  await api.call('features_at', {})
  assert.deepEqual(calls.at(-1), ['features_at', {}])
  await assert.rejects(api.call('features_at', { point: [0, 0, 0] }), /IAU_2015:60600/)
  // titan-utc: the Sun at the point under the camera, from Titan's orbit; the look from its elevation.
  const t = await api.call('set_time', { time: '2026-12-14T12:00Z' })
  assert.equal(t.time_system, 'titan-utc')
  assert.equal(t.instant, '2026-12-14T12:00:00Z')
  assert.ok(Math.abs(t.saturn_azimuth_deg - 226.7) < 0.2 && Math.abs(t.saturn_elevation_deg - 23.2) < 0.2)
  assert.equal(t.look, t.sun_elevation_deg > 6 ? 'day' : t.sun_elevation_deg > -6 ? 'dusk' : 'night')
  const sent = calls.at(-1)
  assert.equal(sent[0], 'set_time')
  assert.equal(sent[1].look, t.look)
  assert.ok(Math.abs(Math.hypot(...sent[1].sun_iau) - 1) < 1e-12)
  assert.equal((await api.call('set_time', { time: '2026-12-14T12:00Z', time_system: 'titan-utc' })).time_system, 'titan-utc')
  await assert.rejects(api.call('set_time', { time: 'year 12', time_system: 'titan-settler' }), /owner's answer on which Titan year/)
  // The titan_ names are the same surface: checked, delegated, refused outside Drift City.
  await api.call('titan_go_to', { place: 'kraken' })
  assert.deepEqual(calls.at(-1), ['go_to', { place: 'kraken' }])
  await assert.rejects(api.call('titan_go_to', { place: 3 }), /place/)
  await assert.rejects(api.call('titan_fly_away', {}), /Unknown tool titan_fly_away/)
  const mcp = titanWebmcpTools(api, tools)
  assert.deepEqual(
    mcp.map((t) => t.name),
    ['titan_get_view', 'titan_go_to', 'titan_features_at', 'titan_set_time'],
  )
  assert.equal(mcp[0].annotations.readOnlyHint, true)
  const r = await mcp[0].execute({})
  assert.ok(!r.isError && /"app":"drift"/.test(r.content[0].text))
  delete player.world.expedition
  await assert.rejects(api.call('titan_get_view', {}), /works in Drift City only/)
  await assert.rejects(api.call('get_view', { crs: 'titan' }), /coordinate system of Titan/)
})

test('a mirrored Heath link loads the Earth tile and samples ground at the reflected view point', async () => {
  const { globeFrame, localFrame, DOCKLANDS } = await import('../src/engine/geo-frame.js')
  const w = stubWorld()
  const G = w.world.globe = globeFrame(localFrame(DOCKLANDS), { scale: 0.1 })
  const lat = 51.5615, lon = 0.1658
  const source = G.point(-lon, lat, 0), view = G.point(lon, lat, 0)
  w.world.body = 'earth-1'
  w.world.mirror = { on: true }
  const tiles = [], samples = []
  w.world.moglob = { terrain: { ensure: async (...xy) => tiles.push(xy) } }
  w.world.groundAt = (x,z) => { samples.push([x,z]); return (source[1]+98)*G.scale }
  const { host, player } = stubHost('moglob', w)
  await worldTools(host).call('go_to', { lon, lat, range_m: 46, animate: false })
  assert.deepEqual(tiles, [[-lon,lat]])
  assert.ok(samples.some(([x,z]) => Math.hypot(x-view[0]*G.scale,z-view[2]*G.scale)<.01))
  assert.ok(player.controls.target.distanceTo(new Vector3(...G.point(lon,lat,98)).multiplyScalar(G.scale))<.01)
})

test('set_time in a globe world: the instant stays for the whole globe, get_view reports the sun of the view now', async () => {
  const { globeFrame, localFrame, DOCKLANDS } = await import('../src/engine/geo-frame.js')
  const w = stubWorld()
  w.world.globe = globeFrame(localFrame(DOCKLANDS), { scale: 0.1 })
  const { host, player } = stubHost('moglob', w)
  const api = worldTools(host)
  // 01:50 UTC: night in London, about noon in Sydney.
  const t = await api.call('set_time', { time: '2026-12-14T01:50Z' })
  assert.equal(t.look, 'night')
  assert.equal(player.world.sunInstant, Date.parse('2026-12-14T01:50:00Z'))
  const v = (await api.call('get_view')).time
  assert.ok(Math.abs(v.subsolar.lon - 151.11) < 0.01 && Math.abs(v.subsolar.lat + 23.2) < 0.01, JSON.stringify(v.subsolar))
  assert.ok(v.sun_elevation_deg < -6)
  assert.match(v.look_reason, /looked-at point/)
  // The looked-at point moves to Sydney (as go_to does): the report follows.
  const syd = w.world.globe.point(151.2093, -33.8688, 0).map((x) => x * 0.1)
  player.controls.target.set(...syd)
  const s = (await api.call('get_view')).time
  assert.ok(s.sun_elevation_deg > 75, String(s.sun_elevation_deg))
  assert.ok(Math.abs(s.place.lon - 151.2093) < 0.01)
  // A lighting name ends the instant.
  await api.call('set_time', { time: 'day' })
  assert.equal(player.world.sunInstant, null)
})

test('list_sources: the credits of the open world for an agent to give in text', async () => {
  const { host } = stubHost()
  host.player.world.worldId = 'london'
  const api = worldTools(host)
  const out = await api.call('list_sources')
  assert.equal(out.world, 'london')
  const osm = out.sources.find((s) => s.id === 'osm')
  assert.equal(osm.attribution, '© OpenStreetMap contributors')
  assert.equal(osm.licence, 'ODbL 1.0')
  assert.deepEqual(out.visible_on_screen, ['© OpenStreetMap'])
  assert.ok(out.sources.every((s) => s.licence && s.attribution))
})
