// Cameras as agents' views (docs/cameras-20261214.md): the registry, owners and
// grants, an agent's look camera that leaves the person's view alone, the
// headset as one stereo camera, markers and the inset budget.
import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import {
  BROWSER_AGENT,
  INSET_TIERS,
  PERSON,
  agentCaller,
  createCameraRegistry,
  frustumGlyph,
  insetBudget,
  insetBytes,
  markerOption,
  markerSize,
  personFollows,
} from '../src/engine/cameras.js'
import { installWorldTools, worldTools } from '../src/engine/webmcp-world.js'
import { AgentControls } from '../src/engine/agent-control.js'

const WORLDS = [
  { id: 'london', name: 'Docklands', place: 'London' },
  { id: 'dragon', name: 'Squibb', place: 'Guarding' },
]

function stubWorld() {
  const controls = new AgentControls({ now: () => 1000 })
  const world = {
    pins: [{ title: 'One Canada Square', detail: 'tower', position: [0, 10, 0] }],
    objects: new Map(),
    layers: new Map(),
    preset: { night: false },
    setNight() {},
    controls,
  }
  controls.register('crumble', { cueName: 'stomp', cue() {}, sense: () => ({ state: 'Walking', position: [50, 4, -200] }) })
  return world
}

// The person looks at the origin from the south; One Canada Square (the pin) is in view.
function stubHost() {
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
  const viewpoints = [{ label: 'Skyline', camera: [-104, 20, -18], target: [0, 7.6, 1] }]
  const player = {
    camera,
    controls,
    world: stubWorld(),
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
  let current = { id: 'london' }
  const host = {
    player,
    worlds: WORLDS,
    current: () => current,
    navigate(route) {
      current = { id: route.slice(1).split('?')[0] }
      player.world = stubWorld()
    },
    ready: () => true,
    name: (x) => ({ crumble: 'Crumble' })[x] ?? x,
    now: () => t,
    frame: (cb) => frames.push(cb),
    sleep: async () => {},
    reducedMotion: () => false,
    fetchJSON: async (url) => {
      throw new Error('no graph file in this test: ' + url)
    },
  }
  const run = (ms) => {
    t += ms
    frames.splice(0).forEach((cb) => cb())
  }
  return { host, player, run }
}
const snap = (p) => [...p.camera.position.toArray(), ...p.controls.target.toArray()].map((v) => Math.round(v * 1000) / 1000)

test('registry: the person, created cameras with owners, limits, look camera at first use, removal', () => {
  const { player } = stubHost()
  const reg = createCameraRegistry({ player: () => player, unitsPerMetre: () => 0.1 })
  assert.deepEqual(reg.list().map((e) => e.id), ['person'])
  const person = reg.get('person')
  assert.equal(person.owner, PERSON)
  assert.equal(person.object, player.camera)
  assert.equal(person.purpose, 'view')
  const a = agentCaller('a1', 'Agent one')
  const look = reg.lookFor(a)
  assert.equal(look.id, 'look:a1')
  assert.equal(look.purpose, 'look')
  assert.equal(reg.lookFor(a), look, 'one look camera for each agent')
  assert.ok(look.object.position.distanceTo(player.camera.position) < 1e-9, 'starts at the person\'s view')
  assert.notEqual(look.object, player.camera)
  for (let i = 0; i < 3; i++) reg.create({ owner: a })
  assert.throws(() => reg.create({ owner: a }), /limit/)
  assert.throws(() => reg.create({ owner: a, purpose: 'view' }), /cannot be made/)
  assert.throws(() => reg.create({ owner: a, purpose: 'record' }), /cannot be made/)
  const story = reg.create({ owner: { kind: 'story', id: 'hampstead', label: 'Hampstead' }, purpose: 'inset' })
  assert.equal(reg.inset(), story)
  assert.equal(reg.markerList().length, 5)
  assert.equal(reg.remove(story.id), true)
  assert.equal(reg.inset(), null)
  assert.throws(() => agentCaller('bad id with spaces'), /agent id/)
})

test('character follow cameras: owned by the character, a pose only while they drive the screen', () => {
  const { player } = stubHost()
  const tracker = { companion: false }
  player.world.crumble = { camera: tracker }
  player.trackingCamera = tracker
  player.world.moglob = null
  const reg = createCameraRegistry({ player: () => player })
  assert.equal(personFollows(player), 'crumble')
  const crumble = reg.get('follow:crumble')
  assert.equal(crumble.owner.kind, 'character')
  assert.equal(crumble.owner.id, 'crumble')
  assert.equal(crumble.active, true)
  assert.equal(crumble.object, player.camera)
  const bramble = reg.get('follow:bramble')
  assert.equal(bramble.active, false)
  assert.equal(bramble.object, null)
  assert.match(reg.mayMove(BROWSER_AGENT, crumble), /belongs to crumble/)
  assert.match(reg.mayMove(PERSON, crumble), /belongs to crumble/)
  // Moglob's aerial view: Crumble walks, the camera is free.
  player.world.moglob = { options: { view: 'aerial' } }
  assert.equal(personFollows(player), null)
  assert.equal(reg.get('follow:crumble').active, false)
  // #moglob's patrol (worlds/moglob-patrol.js): listed while it has the focus, active only while the person rides
  player.world = { patrol: { riding: false } }
  player.trackingCamera = null
  assert.equal(reg.get('follow:squibb').active, false)
  player.world.patrol.riding = true
  assert.equal(reg.get('follow:squibb').active, true)
})

test('XR: the two eyes are one stereo camera of the person, moved only by the head', () => {
  const { player } = stubHost()
  const eye = new PerspectiveCamera()
  eye.position.set(1, 2, 3)
  eye.updateMatrixWorld()
  player.xr = { eye }
  player.immersive = true
  const reg = createCameraRegistry({ player: () => player })
  const xr = reg.list().filter((e) => e.id === 'xr')
  assert.equal(xr.length, 1, 'one entry, not one for each eye')
  assert.equal(xr[0].stereo, true)
  assert.equal(xr[0].views, 2)
  assert.equal(xr[0].owner, PERSON)
  assert.equal(xr[0].object, eye)
  assert.match(reg.mayMove(PERSON, xr[0]), /head/)
  assert.match(reg.mayMove(BROWSER_AGENT, xr[0]), /head/)
  player.xr = null
  assert.equal(reg.get('xr'), null)
})

test('an agent\'s look camera describes another place while the person\'s view stays unchanged', async () => {
  const { host, player } = stubHost()
  const api = worldTools(host)
  const before = snap(player)
  const agent = api.session('Guide')
  // Its first call makes its look camera at the person's view.
  const v0 = await agent.call('get_view')
  assert.equal(v0.camera.id, 'look:' + agent.caller.id)
  assert.equal(v0.camera.owner.label, 'Guide')
  assert.equal(v0.camera.purpose, 'look')
  // Look away: south-east of the tower, from 400 m.
  const moved = await agent.call('go_to', { point: [800, 0, 800], range_m: 400, pitch_deg: 30, heading_deg: 90 })
  assert.equal(moved.camera.id, 'look:' + agent.caller.id)
  assert.equal(moved.motion, 'arrived', 'a look camera jumps (nothing is drawn)')
  assert.deepEqual(snap(player), before, 'the person\'s view did not move')
  const mine = await agent.call('get_view', { crs: 'local' })
  assert.deepEqual([mine.target.x, mine.target.z], [800, 800])
  assert.equal(mine.camera.heading_deg, 90)
  // The person's view is still readable by id, and is where it was.
  const theirs = await agent.call('get_view', { camera: 'person', crs: 'local' })
  assert.equal(theirs.camera.id, 'person')
  assert.deepEqual([theirs.target.x, theirs.target.z], [0, 0])
  // describe_view from the look camera: One Canada Square is not in its view; from the person's it is.
  const d = await agent.call('describe_view')
  assert.equal(d.drawn, false)
  assert.match(d.text, /This is camera look:agent-1 of Guide \(look\); the person's view is not changed\./)
  assert.ok(!d.in_view.some((x) => x.name === 'One Canada Square'))
  agent.call('go_to', { place: 'One Canada Square', range_m: 300, heading_deg: 200, pitch_deg: 35 })
  const d2 = await agent.call('describe_view')
  assert.ok(d2.in_view.some((x) => x.name === 'One Canada Square'), d2.text)
  const p = await api.call('describe_view')
  assert.equal(p.camera.id, 'person')
  assert.ok(p.in_view.some((x) => x.name === 'One Canada Square'))
  assert.deepEqual(snap(player), before)
  // Two agents at once: each has its own camera.
  const other = api.session('Second')
  const o = await other.call('get_view')
  assert.equal(o.camera.id, 'look:agent-2')
  const list = await api.call('list_cameras', { crs: 'local' })
  assert.deepEqual(list.cameras.map((c) => c.id), ['person', 'look:agent-1', 'look:agent-2'])
  assert.equal(list.your_camera, 'person')
})

test('grants: an agent moves the person\'s view or opens a world only with move_view; ownership', async () => {
  const { host, player, run } = stubHost()
  const api = worldTools(host)
  const a = api.session('A'),
    b = api.session('B')
  const before = snap(player)
  await assert.rejects(a.call('go_to', { camera: 'person', point: [10, 0, 10] }), /not-granted: moving the person's view/)
  await assert.rejects(a.call('go_to', { world: 'dragon' }), /not-granted: opening a world/)
  assert.deepEqual(snap(player), before)
  await a.call('get_view') // makes look:agent-1
  await b.call('get_view')
  await assert.rejects(b.call('go_to', { camera: 'look:agent-1', point: [10, 0, 10] }), /belongs to A/)
  await assert.rejects(b.call('remove_camera', { camera: 'look:agent-1' }), /belongs to A/)
  await assert.rejects(a.call('remove_camera', { camera: 'person' }), /part of the page/)
  await assert.rejects(a.call('set_camera', { camera: 'person', fov_deg: 30 }), /set by the page/)
  // Stopping the person's glide is always allowed.
  assert.equal((await a.call('stop_flight', { camera: 'person' })).camera.id, 'person')
  // The person grants; the flight keeps the comfort rules (3 s at least, longer when the limits need it; input
  // stops it).
  api.cameras.grant(a.caller.id, 'move_view')
  const r = await a.call('go_to', { camera: 'person', point: [10, 0, 10], range_m: 50 })
  assert.equal(r.camera.id, 'person')
  assert.equal(r.motion, 'moving')
  assert.ok(r.duration_s >= 3, String(r.duration_s))
  run(500)
  assert.equal((await api.call('stop_flight')).motion, 'stopped')
  api.cameras.revoke(a.caller.id)
  await assert.rejects(a.call('go_to', { camera: 'person', point: [0, 0, 0] }), /not-granted/)
  // B still may not; the person may always.
  await assert.rejects(b.call('go_to', { camera: 'person', point: [0, 0, 0] }), /not-granted/)
  const mine = await api.call('go_to', { point: [0, 0, 0], animate: false })
  assert.equal(mine.camera.id, 'person')
  // Reduced motion: a granted move of the person's view is a jump.
  host.reducedMotion = () => true
  api.cameras.grant(a.caller.id, 'move_view')
  const api2 = worldTools({ ...host, cameras: api.cameras })
  const j = await api2.call('go_to', { camera: 'person', point: [5, 0, 5] }, a.caller)
  assert.equal(j.motion, 'arrived')
})

test('WebMCP callers are a browser agent with a look camera; the person keeps their view', async () => {
  const tools = new Map()
  const context = { registerTool: (t) => tools.set(t.name, t) }
  const { host, player } = stubHost()
  const api = installWorldTools(host, context)
  await api.webmcp.ready
  const before = snap(player)
  const r = await tools.get('go_to').execute({ point: [300, 0, -300], range_m: 200 })
  assert.equal(r.isError, undefined, r.content[0].text)
  assert.equal(r.structuredContent.camera.id, 'look:browser-agent')
  assert.deepEqual(snap(player), before)
  const refused = await tools.get('go_to').execute({ camera: 'person', point: [300, 0, -300] })
  assert.equal(refused.isError, true)
  assert.match(refused.content[0].text, /^Error: not-granted/)
  api.webmcp.dispose()
  api.dispose()
})

test('a camera that follows a character; markers: option, glyph, size; only the person turns markers off', async () => {
  const { host } = stubHost()
  const api = worldTools(host)
  const a = api.session('A')
  const c = await a.call('create_camera', { name: 'Crumble watch', follows: 'crumble', offset_m: [0, 30, 60], crs: 'local' })
  assert.equal(c.follows.id, 'crumble')
  // Crumble is at [50, 4, -200] m; the eye at +[0, 30, 60] m.
  assert.deepEqual([c.pose.eye.x, c.pose.eye.y, c.pose.eye.z], [50, 34, -140])
  await assert.rejects(a.call('go_to', { camera: c.id, point: [0, 0, 0] }), /follows Crumble/)
  await a.call('set_camera', { camera: c.id, follows: 'none' })
  assert.equal((await a.call('go_to', { camera: c.id, point: [0, 0, 0] })).camera.id, c.id)

  assert.deepEqual(markerOption('?cammarkers=1', ''), { on: true, xr: false })
  assert.deepEqual(markerOption('', '#moglob?view=aerial&cammarkers=xr'), { on: true, xr: true })
  assert.deepEqual(markerOption('?cammarkers=off', ''), { on: false, xr: false })
  assert.deepEqual(markerOption('', '#london'), { on: false, xr: false })
  const g = frustumGlyph(45, 16 / 9)
  assert.equal(g.attributes.position.count, 10 * 4 * 6, '10 edges, 4 sides, 2 triangles each')
  assert.ok(g.boundingSphere.radius > 0.5 && g.boundingSphere.radius < 1.5)
  assert.equal(markerSize([0, 0, 0], [0, 0, 1000], 0.1), 40)
  assert.equal(markerSize([0, 0, 0], [0, 0, 1], 0.1), 0.30000000000000004)

  await assert.rejects(a.call('set_camera_markers', { on: false }), /Only the person/)
  const on = await a.call('set_camera_markers', { on: true })
  assert.equal(on.markers.on, true)
  assert.deepEqual(on.shown.map((s) => s.id), ['look:agent-1', c.id])
  const off = await api.call('set_camera_markers', { on: false })
  assert.equal(off.markers.on, false)
})

test('insets: one at a time, size and rate by tier, paused under memory pressure, off in XR', async () => {
  assert.deepEqual(insetBudget({ tier: 'desktop' }), { on: true, width: 320, height: 180, hz: 2, reason: 'Tier desktop.' })
  assert.equal(insetBudget({ tier: 'desktop-low' }).hz, 1)
  for (const tier of ['quest', 'phone', 'ios-phone', 'phone-low']) assert.equal(insetBudget({ tier }).on, false, tier)
  assert.equal(insetBudget({ tier: 'desktop', xr: true }).on, false)
  assert.match(insetBudget({ tier: 'desktop', xr: true }).reason, /off in XR/)
  assert.equal(insetBudget({ tier: 'desktop', xr: true, allowXR: true }).on, true)
  const high = insetBudget({ tier: 'desktop', pressure: 'high' })
  assert.equal(high.on, false)
  assert.equal(high.paused, true)
  assert.equal(insetBudget({ tier: 'mac', quality: 1 }).on, false)
  assert.deepEqual(insetBudget({ tier: 'desktop', software: true }).width, 192)
  assert.equal(insetBytes({ width: 320, height: 180 }), 320 * 180 * 12)
  assert.ok(Object.values(INSET_TIERS).filter(Boolean).every((b) => b.width * b.height <= 320 * 180 && b.hz <= 2))
  const { host } = stubHost()
  const api = worldTools(host)
  const a = api.session('A')
  const inset = await a.call('create_camera', { purpose: 'inset', name: 'Picture' })
  assert.equal(inset.purpose, 'inset')
  assert.equal(inset.drawn, true)
  await assert.rejects(a.call('create_camera', { purpose: 'inset' }), /One inset at a time/)
  assert.equal(api.cameras.inset().id, inset.id)
  await a.call('remove_camera', { camera: inset.id })
  assert.equal(api.cameras.inset(), null)
})
