// The entities and their tools (docs/people-body/entity-tools.md): one registry for Ana, the foxes, Squibb and
// Crumble; list, select, layers with revision and undo, Ana's own requests, pictures, the grant, and the rule about
// underwear in a shipped app.
import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { Group, Mesh, BoxGeometry, PerspectiveCamera, Vector3 } from 'three'
import { entityRegistry, treeOwner } from '../src/entities.js'
import { anaEntity } from '../src/engine/ana/entity.js'
import { createMix, NAMES } from '../src/engine/ana/expression-mix.js'
import { WARDROBE } from '../src/engine/ana/wardrobe.js'
import { compositorTools, pictureSize, result } from '../src/compositor-tools.js'
import { pageAnatomy } from '../src/engine/characters/anatomy-view.js'
import { BROWSER_AGENT, PERSON } from '../src/engine/cameras.js'
import { worldTools } from '../src/engine/webmcp-world.js'
import { AgentControls } from '../src/engine/agent-control.js'
import { plan, presetGraph, setPart, toShort, fromShort } from '../src/engine/compositor.js'
import { resolveFigure } from '../src/engine/person-layers.js'
import { createModelAPI } from '../src/engine/live-model.js'

/** Ana as the page has her, without a picture: the real mix and wardrobe. */
function stubAna() {
  const log = [], mix = createMix(), wearing = { shirt: 'navy', trousers: 'brown', shoes: 'black' }
  let size = 20
  const ana = {
    mix, wearing, pivot: () => [0, 1, 0],
    state: { name: 'push', says: 'She stands', actions: [{ id: 'push', label: () => 'Push', run: () => log.push('push') }], settings: [{ id: 'size', label: 'Push, N·s', range: [4, 70, 1], get: () => size, set: (v) => (size = v) }, { id: 'limp', label: 'Muscles off', run: () => log.push('limp') }] },
  }
  const route = {
    ana, view: 'whole', views: ['whole', 'face'], tasks: [['push', 'Push'], ['dance', 'Dance'], ['pick', 'Pick']], place: 'room', places: [['room', 'Room'], ['orchard', 'Orchard']], wardrobe: WARDROBE, expressions: NAMES,
    frame: (view) => ({ target: [0, view === 'face' ? 1.6 : 1, 0], eye: [view === 'face' ? 0.9 : 3.5, 1.6, 0] }),
    onAsk: (view) => { route.view = view; log.push('view ' + view) },
    choose: async (t) => { if (t === 'pick') return log.push('move'); ana.state.name = t },
    move: (p) => log.push('move ' + p), wear: async (c) => Object.assign(wearing, c), express: (c) => mix.set({ ...mix.held, ...c }),
  }
  return { route, log, ana }
}
function anaWorld() {
  const { route, log, ana } = stubAna(), world = { layers: new Map(), objects: new Map(), atlas: route }
  world.entities = [anaEntity(route, { object: new Mesh(), needs: { pick: 'orchard' } })]
  return { world, route, log, ana }
}
/** Two fighting foxes, each with one field in two parts, and anatomy on the red one. */
function foxWorld() {
  const controls = new AgentControls({ now: () => 1000 }), objects = new Map(), layers = new Map(), actors = []
  for (const id of ['redFox', 'silverFox']) {
    const g = new Group(), m = new Mesh(new BoxGeometry(1, 1, 1)), parts = [{ id: 'head', name: 'Head', visible: true, children: [{ id: 'ears', name: 'Ears', visible: true }] }]
    g.position.set(id === 'redFox' ? -2 : 2, 0, 0); g.add(m); g.updateMatrixWorld(true)
    m.definitionLayers = { layerTree: parts, setLayerVisible: (k, on) => { for (const p of [parts[0], parts[0].children[0]]) if (p.id === k) p.visible = on } }
    objects.set(id, g); layers.set(id, new Set([g])); actors.push({ id }); controls.register(id, { cueName: 'spar', cue: () => {}, sense: () => ({ position: g.position.toArray() }) })
  }
  const world = { controls, objects, layers, show: (id, on) => { for (const o of layers.get(id)) o.visible = on }, sparring: { actors, select: (i) => (world.character = actors[i]) }, character: actors[0] }
  const state = { character: 'redFox', name: 'Red fox', bones: [{ id: 'skull', name: 'Skull', kind: 'bone', a: [0, 1, 0], b: [0, 1, 0.4], length: 0.4 }], joints: [], muscles: [], tendons: [], fat: [], volumes: [] }
  world.anatomy = new Map([['redFox', { id: 'redFox', name: 'Red fox', height: 1, object: objects.get('redFox'), read: () => state }]])
  return { world, actors }
}
const registry = (world, page) => entityRegistry({ world: () => world, name: (id) => ({ redFox: 'Red fox', silverFox: 'Silver fox' })[id] ?? id, page })
/** The state and history of the compositor without a page (compositor-view.js set, record). */
function stubCompositor() {
  let graph = presetGraph('default'), revision = 0; const past = [], future = [], stills = []
  const c = {
    graph: () => graph, get revision() { return revision }, get: () => ({ short: toShort(graph), revision, people: {}, tier: 'desktop' }),
    set(x, record = true) { const from = graph; graph = typeof x === 'string' ? fromShort(x) : x.graph; if (record) c.record({ undo: () => c.set({ graph: from }, false), redo: () => c.set({ graph }, false) }); else revision++; return c.get() },
    record(e) { past.push(e); future.length = 0; revision++ },
    undo() { const e = past.pop(); e.undo(); future.push(e); revision++; return c.get() }, redo() { const e = future.pop(); e.redo(); past.push(e); revision++; return c.get() },
    person: (f, shipped = false) => resolveFigure(f, plan(graph).figures[f] ?? {}, { shipped, live: f === 'ana' ? { skin: 'live', underwear: 'live', shirt: 'live', trousers: 'live', hair: 'live' } : null }),
    setPart: (f, l, op, v) => c.set({ graph: setPart(graph, f, l, op, v) }), presets: () => [],
    size: () => ({ width: 800, height: 600 }), stillLimit: () => 2.5e6, capture: async (o) => ({ image: 'data:image/jpeg;base64,AAAA', o }), still: async (o) => { stills.push(o); return { image: 'data:image/png;base64,QUJD', width: o.width, height: o.height } },
  }
  return { c, stills }
}
const grants = (on) => ({ holds: () => on, get: (id) => (id === 'person' ? { object: new PerspectiveCamera() } : null) })
function toolsFor(world, { grant = true, shipped = false, page = {} } = {}) {
  const entities = registry(world, page), { c, stills } = stubCompositor()
  return { entities, stills, compositor: c, tools: compositorTools({ compositor: c, cameras: grants(grant), entities, shipped }) }
}
function world_(world, page = {}) {
  const camera = new PerspectiveCamera(45, 1.5, 0.1, 100), target = new Vector3(); camera.position.set(0, 2, 8)
  const player = { world, camera, controls: { target, minDistance: 0.1, maxDistance: 100, update() {} }, view: {}, canvas: null }
  const entities = registry(world, page)
  return { entities, player, tools: worldTools({ player, worlds: [{ id: 'x', name: 'X' }], current: () => ({ id: 'x' }), navigate() {}, entities, reducedMotion: () => true, frame: () => {} }) }
}

test('the registry joins steering, anatomy, trees and own abilities into one list', () => {
  const { world } = foxWorld(), r = registry(world)
  assert.deepEqual(r.list().map((e) => [e.id, e.name, !!e.provider, e.tree]), [['redFox', 'Red fox', true, 'now'], ['silverFox', 'Silver fox', false, 'select']])
  assert.equal(r.selected().id, 'redFox'); assert.equal(r.find('silver fox').id, 'silverFox'); assert.throws(() => r.need('owl'), /Here: redFox, silverFox/)
  const a = registry(anaWorld().world); assert.deepEqual(a.list().map((e) => [e.id, e.tree]), [['ana', 'load']]); assert.ok(a.opens(a.find('ANA')))
  assert.deepEqual(registry(null).list(), [])
})
test('each kind of world names the owner of its tree', () => {
  const c = {}
  assert.equal(treeOwner({ dragon: c, character: c }), 'squibb'); assert.equal(treeOwner({ character: c, wildlife: { focus: 'gull' } }), 'gull'); assert.equal(treeOwner({ character: c, speaker: {} }), 'bramble')
  assert.equal(treeOwner({ character: c, crumble: { camera: { companion: true } }, bramble: {} }), 'bramble'); assert.equal(treeOwner({ character: c, crumble: { camera: { companion: false } }, bramble: {} }), 'crumble')
  assert.equal(treeOwner({ character: { editKey: 'cab' } }), null)
})
test('a dragon of the flight studio is Squibb, once', () => {
  const c = {}, r = registry({ dragon: c, character: c, anatomy: new Map([['dragon', { id: 'dragon', name: 'Squibb', object: new Group() }]]) })
  assert.deepEqual(r.list().map((e) => [e.id, !!e.provider, e.tree]), [['squibb', true, 'now']])
})
test('select gives the tree to the other fox and opens the sheet that the page has', async () => {
  const { world, actors } = foxWorld(), seen = [], r = registry(world, { refresh: () => seen.push('refresh'), anatomy: (id) => seen.push('anatomy ' + id), selected: (e) => seen.push('selected ' + e.id), layers: () => seen.push('layers'), nodes: () => seen.push('nodes') })
  const got = await r.select('silverFox', { open: 'layers' }); assert.equal(world.character, actors[1]); assert.equal(got.selected, true); assert.equal(got.has.tree, 'now')
  assert.deepEqual(seen, ['selected silverFox', 'refresh', 'anatomy silverFox'], 'a fox has its layers in the Anatomy sheet')
  const a = registry(anaWorld().world, { layers: () => seen.push('layers'), nodes: () => seen.push('nodes') }); await a.select('ana', { open: 'layers' }); await a.select('ana', { open: 'nodes' }); assert.deepEqual(seen.slice(3), ['layers', 'nodes'])
})
test('a hit on any part of a character gives the entity', () => {
  const { world } = foxWorld(), r = registry(world); assert.equal(r.of({ object: world.objects.get('silverFox').children[0] }).id, 'silverFox'); assert.equal(r.of({ object: new Mesh() }), null)
  const a = anaWorld().world; assert.equal(registry(a).of({ object: a.entities[0].object }).id, 'ana')
})
test('a camera for a character holds all of it, and goes to a bone', () => {
  const { world } = foxWorld(), r = registry(world), e = r.find('silverFox'), f = r.frame(e, { shape: 1.5, fov: 40 })
  const cam = new PerspectiveCamera(40, 1.5, 0.01, 100); cam.position.set(...f.eye); cam.lookAt(...f.target); cam.updateMatrixWorld()
  for (const x of [-0.5, 0.5]) for (const y of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) { const v = new Vector3(2 + x, y, z).project(cam); assert.ok(Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1) }
  const far = (g) => Math.hypot(...g.eye.map((v, i) => v - g.target[i])); assert.ok(Math.abs(far(r.frame(e, { shape: 1.5, fov: 40, zoom: 2 })) - far(f) / 2) < 1e-9)
  const skull = r.frame(r.find('redFox'), { part: 'skull' }); assert.ok(Math.abs(skull.target[1] - 1) < 1e-9 && Math.abs(skull.target[0] + 2) < 1e-9)
  assert.throws(() => r.frame(e, { part: 'skull' }), /no parts/); assert.throws(() => r.frame(r.find('redFox'), { part: 'wing' }), /no part/)
})

test('list_characters: Ana with her state, search and pages', async () => {
  const { tools } = world_(anaWorld().world), all = await tools.call('list_characters', {}, BROWSER_AGENT); assert.equal(all.characters[0].id, 'ana'); assert.equal(all.selected, 'ana'); assert.equal(all.page.total, 1); assert.deepEqual(all.characters[0].cues, ['push', 'limp'])
  const one = await tools.call('list_characters', { id: 'Ana' }, BROWSER_AGENT); assert.equal(one.state.task, 'push'); assert.deepEqual(one.state.wardrobe.trousers, ['brown', 'jeans']); assert.equal(one.state.settings[0].max, 70)
  const f = world_(foxWorld().world).tools; assert.deepEqual((await f.call('list_characters', { search: 'silver' })).characters.map((c) => c.id), ['silverFox']); assert.equal((await f.call('list_characters', { limit: 1 })).page.next, 1)
  await assert.rejects(f.call('list_characters', { id: 'owl' }), /Unknown character/)
})
test('select_character needs the grant of the person', async () => {
  const { world, actors } = foxWorld(), { tools } = world_(world); await assert.rejects(tools.call('select_character', { id: 'silverFox' }, BROWSER_AGENT), /not-granted/); assert.equal(world.character, actors[0])
  tools.cameras.grant('browser-agent', 'move_view'); assert.equal((await tools.call('select_character', { id: 'Silver fox' }, BROWSER_AGENT)).selected, true); assert.equal(world.character, actors[1])
  await assert.rejects(tools.call('select_character', { id: 'owl' }), /Unknown character/); await assert.rejects(tools.call('select_character', { id: 'redFox', open: 'cellar' }), /must be one of/)
})
test('steer_character: Ana takes a task, clothes and expressions; a wrong value changes nothing', async () => {
  const { world, ana, log } = anaWorld(), { tools } = world_(world), go = (a, who = BROWSER_AGENT) => tools.call('steer_character', { id: 'ana', ...a }, who)
  const r = await go({ task: 'dance', wear: { shirt: 'linen' }, expressions: { Smile: 0.5 }, expression: 'Wink', size: 0.4 }); assert.equal(r.state.task, 'dance'); assert.equal(r.state.wears.shirt, 'linen'); assert.deepEqual(r.state.expressions.held, { Smile: 0.5 }); assert.ok(ana.mix.busy)
  await go({ expressions: { Smile: 0, Frown: 1 } }); assert.deepEqual(ana.mix.held, { Frown: 1 })
  await assert.rejects(go({ wear: { trousers: 'jeans', shirt: 'none' } }), /Unknown shirt/); assert.equal(ana.wearing.trousers, 'brown')
  await assert.rejects(go({ wear: { underwear: 'none' } }), /Unknown garment/); await assert.rejects(go({ expressions: { Smile: 2 } }), /0 to 1/); await assert.rejects(go({ look: [0, 1] }), /does not take look/); await assert.rejects(go({}), /Ana takes/)
  await go({ settings: { size: 40 } }); assert.equal((await tools.call('list_characters', { id: 'ana' })).state.settings[0].value, 40); await assert.rejects(go({ settings: { size: 400 } }), /4 to 70/)
  await go({ cue: 'push' }); assert.deepEqual(log, ['push']); await go({ emotion: 'happy' })
  await assert.rejects(go({ place: 'orchard' }), /not-granted/); await assert.rejects(go({ task: 'pick' }), /not-granted/); assert.deepEqual(log, ['push']); await go({ place: 'orchard' }, PERSON); assert.deepEqual(log, ['push', 'move orchard'])
  const f = world_(foxWorld().world).tools; await assert.rejects(f.call('steer_character', { id: 'redFox', task: 'dance' }), /not for redFox/); await assert.rejects(f.call('steer_character', { id: 'redFox', cue: 'stomp' }), /takes the cue spar/)
})
test('go_to: a character or a part of it, with the own camera of the agent or, with the grant, the view of the person', async () => {
  const { world, route } = anaWorld(), { tools, player } = world_(world), before = player.camera.position.toArray()
  const r = await tools.call('go_to', { place: 'ana', part: 'face' }, BROWSER_AGENT); assert.equal(r.camera.id, 'look:browser-agent'); assert.deepEqual(tools.cameras.get('look:browser-agent').object.position.toArray(), [0.9, 1.6, 0]); assert.deepEqual(player.camera.position.toArray(), before)
  await assert.rejects(tools.call('go_to', { place: 'ana', part: 'face', camera: 'person' }, BROWSER_AGENT), /not-granted|grant/); assert.equal(route.view, 'whole')
  await tools.call('go_to', { place: 'ana', part: 'face' }); assert.equal(route.view, 'face'); await assert.rejects(tools.call('go_to', { place: 'ana', part: 'wing' }), /Unknown part/); await assert.rejects(tools.call('go_to', { point: [0, 0, 0], part: 'face' }), /part goes with/)
  const f = world_(foxWorld().world); const g = await f.tools.call('go_to', { place: 'redFox', part: 'skull' }, BROWSER_AGENT); assert.equal(g.part, 'skull'); assert.ok(Math.abs(f.tools.cameras.get('look:browser-agent').target.y - 1) < 1e-6)
})

test('layers: the parts of a fox, with revision, undo and redo', async () => {
  const { world } = foxWorld(), { tools } = toolsFor(world), read = (a = {}) => tools.call('get_person_layers', { person: 'silverFox', ...a }, BROWSER_AGENT), set = (a, who = BROWSER_AGENT) => tools.call('set_person_layer', { person: 'silverFox', operation: 'show', ...a }, who)
  const r = await read(); assert.deepEqual(r.parts.list.map((p) => [p.part, p.on]), [['all', true], ['head', true], ['ears', true]]); assert.equal(r.figure, null); assert.deepEqual((await read({ search: 'ear' })).parts.list.map((p) => p.part), ['ears']); assert.equal((await read({ limit: 1 })).parts.next, 1)
  const s = await set({ layer: 'ears', values: { clear: 0 }, revision: r.revision }); assert.equal(s.on, false); await assert.rejects(set({ layer: 'ears', values: { clear: 1 }, revision: r.revision }), /revision is/)
  const on = async () => (await read({ search: 'ear' })).parts.list[0].on; await tools.call('set_compositor', { undo: true }); assert.equal(await on(), true); await tools.call('set_compositor', { redo: true }); assert.equal(await on(), false)
  await assert.rejects(set({ layer: 'ears', values: { clear: 0.5 } }), /0 or 1/); await assert.rejects(set({ layer: 'wing', values: { clear: 0 } }), /no layer or part/); await assert.rejects(read({ person: 'owl' }), /Unknown character/); await assert.rejects(set({ layer: 'ears', values: { clear: 0 }, extra: 1 }), /unknown argument/)
  const red = await tools.call('get_person_layers', { person: 'redFox' }); assert.equal(red.figure, 'character'); assert.ok(red.layers.some((l) => l.layer === 'bones'))
})
test('a character of a placed scene, which has no layer in the world, still has its parts', async () => {
  const { world } = foxWorld(); world.layers = new Map(); const { tools } = toolsFor(world); assert.equal((await tools.call('get_person_layers', { person: 'silverFox' })).parts.total, 3)
  const set = (layer, clear) => tools.call('set_person_layer', { person: 'silverFox', layer, operation: 'show', values: { clear } }); assert.equal((await set('ears', 0)).on, false); assert.equal((await set('all', 0)).on, false); assert.equal(world.objects.get('silverFox').visible, false); await tools.call('set_compositor', { undo: true }); assert.equal(world.objects.get('silverFox').visible, true)
})
test('a layer of the character goes on the one that the sheet shows', async () => {
  const seen = [], { tools } = toolsFor(foxWorld().world, { page: { panel: (id) => seen.push(id) } }); const r = await tools.call('set_person_layer', { person: 'redFox', layer: 'bones', operation: 'show', values: { clear: 1 } }); assert.equal(r.clear, 1); assert.deepEqual(seen, ['redFox'])
})
test('no tool changes layers without the grant', async () => {
  const { tools, compositor } = toolsFor(anaWorld().world, { grant: false }); for (const [n, a] of [['set_person_layer', { layer: 'hair', operation: 'show', values: { clear: 0 } }], ['set_compositor', { preset: 'lines' }], ['set_compositor', { undo: true }]]) await assert.rejects(tools.call(n, a, BROWSER_AGENT), /move_view/); assert.equal(compositor.revision, 0)
})
test('in a shipped app no tool takes the underwear away; in development it is a layer as any other', async () => {
  const layer = (layer, clear) => ({ person: 'ana', layer, operation: 'show', values: { clear } })
  const s = toolsFor(anaWorld().world, { shipped: true }); await assert.rejects(s.tools.call('set_person_layer', layer('underwear', 0)), /underwear stays/i); await assert.rejects(s.tools.call('set_person_layer', { ...layer('underwear', 0), person: 'ANA' }), /underwear stays/i); assert.equal(s.compositor.revision, 0)
  const d = toolsFor(anaWorld().world); assert.equal((await d.tools.call('set_person_layer', layer('underwear', 0))).clear, 0)
})
test('a build with SHIPPED=1: layers, graphs, short forms and undo all keep the garment', () => {
  // The rule reads the build, so this runs in a process of its own.
  const code = `
    import assert from 'node:assert/strict'
    import { DRESSED } from './src/engine/shipped.js'
    import { compositorTools } from './src/compositor-tools.js'
    import { presetGraph, setPart, plan, toShort, fromShort } from './src/engine/compositor.js'
    import { resolveFigure } from './src/engine/person-layers.js'
    assert.equal(DRESSED, true)
    let graph = presetGraph('default'); const past = [], live = { skin: 'live', fat: 'part', underwear: 'live', shirt: 'live', trousers: 'live', shoes: 'live' }
    const person = () => resolveFigure('ana', plan(graph).figures.ana ?? {}, { live })
    const c = { graph: () => graph, revision: 0, get: () => ({ short: toShort(graph), people: {} }), presets: () => [], person, set(x) { past.push(graph); graph = typeof x === 'string' ? fromShort(x) : x.graph }, setPart: (f, l, o, v) => c.set({ graph: setPart(graph, f, l, o, v) }), undo() { graph = past.pop() } }
    const t = compositorTools({ compositor: c, cameras: null }), worn = () => person().find((l) => l.id === 'underwear').clear
    for (const l of ['shirt', 'trousers', 'shoes', 'belt', 'hair']) await t.call('set_person_layer', { layer: l, operation: 'show', values: { clear: 0 } }); assert.equal(worn(), 1)
    for (const operation of ['show', 'cut', 'push', 'blur', 'glow']) await assert.rejects(t.call('set_person_layer', { layer: 'underwear', operation, values: {} }), /underwear stays/i)
    await t.call('set_person_layer', { layer: 'underwear', operation: 'grade', values: { warm: .3 } })
    assert.equal(person().find((l) => l.id === 'underwear').ops.grade.warm, .3)
    const bare = setPart(graph, 'ana', 'underwear', 'show', { clear: 0 })
    await t.call('set_compositor', { graph: bare }); assert.equal(worn(), 1); await t.call('set_compositor', { short: toShort(bare) }); assert.equal(worn(), 1); await t.call('set_compositor', { undo: true }); assert.equal(worn(), 1)
    assert.equal(person().find((l) => l.id === 'skin').clear, 1)`
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', code], { cwd: new URL('..', import.meta.url), env: { ...process.env, SHIPPED: '1' }, encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr)
})

test('capture_view: the size stays inside the limits in the same shape', () => {
  assert.deepEqual(pictureSize({}, { width: 800, height: 600 }, 2.5e6), { width: 800, height: 600, limited: false }); assert.deepEqual(pictureSize({ width: 400 }, { width: 800, height: 600 }, 2.5e6), { width: 400, height: 300, limited: false })
  const big = pictureSize({ width: 2048, height: 2048 }, { width: 8, height: 6 }, 1e6); assert.ok(big.limited && big.width === big.height && big.width * big.height <= 1e6); assert.ok(pictureSize({ width: 2048 }, { width: 300, height: 900 }, 1e9).height <= 2048)
})
test('capture_view: a character, a part, a camera, a look; without the grant, because nothing on the page changes', async () => {
  const { tools, stills, compositor } = toolsFor(anaWorld().world, { grant: false }), shot = (a) => tools.call('capture_view', a, BROWSER_AGENT)
  assert.equal((await shot({ character: 'ana', part: 'face', width: 512, height: 512, format: 'png', look: 'lines' })).part, 'face'); assert.deepEqual(stills[0].target, [0, 1.6, 0]); assert.equal(stills[0].look, 'lines'); assert.equal(stills[0].format, 'png')
  await shot({ camera: 'person', width: 320 }); assert.deepEqual([stills[1].width, stills[1].height], [320, 240]); assert.ok(stills[1].camera.isPerspectiveCamera); assert.deepEqual((await shot({ quality: 0.5 })).o, { quality: 0.5, format: 'jpeg' }); assert.equal(stills.length, 2)
  await assert.rejects(shot({ character: 'ana', camera: 'person' }), /not both/); await assert.rejects(shot({ part: 'face' }), /go with a character/); await assert.rejects(shot({ camera: 'cam-9' }), /Unknown camera/); await assert.rejects(shot({ width: 9000 }), /at most 2048/); await assert.rejects(shot({ character: 'owl' }), /Unknown character/); assert.equal(compositor.revision, 0)
})
test('a picture goes to WebMCP as image content, and its text has no data URL unless it is asked for', () => {
  const data = { image: 'data:image/png;base64,QUJD', width: 4 }, r = result(data); assert.deepEqual(r.content[1], { type: 'image', data: 'QUJD', mimeType: 'image/png' }); assert.deepEqual(r.structuredContent, { width: 4 }); assert.equal(result(data, { url: true }).structuredContent.image, data.image); assert.equal(result({ a: 1 }).content.length, 1)
})
test('get_anatomy: search and pages count all lists as one', () => {
  const s = { character: 'x', bones: [{ id: 'b1', name: 'Femur left' }, { id: 'b2', name: 'Skull' }], joints: [{ id: 'j1', name: 'Hip left' }] }
  const p = pageAnatomy(s, { offset: 1, limit: 1 }); assert.deepEqual([p.bones.length, p.bones[0].id, p.joints.length, p.page.next, p.page.total], [1, 'b2', 0, 2, 3]); const q = pageAnatomy(s, { search: 'LEFT' }); assert.deepEqual([q.bones.length, q.joints.length, q.page.next], [1, 1, null])
})
test('a tree that is made at its first use: prepare runs before a read, and with write only for a current revision', async () => {
  let doc = null; const calls = []
  const api = createModelAPI({ read: () => (doc ? { id: 'ana', name: 'Ana', key: doc, version: doc, document: () => doc } : { id: null, name: 'No model', key: null }), apply: (next) => (doc = next), models: [], prepare: async (write) => { calls.push(write); doc ??= { title: 'Ana', params: { r: { type: 'scalar', value: 1 } }, root: { type: 'sphere', params: { r: { var: 'r' } } } } } })
  await api.request('GET', '/models'); assert.deepEqual(calls, []); const m = await api.request('GET', '/model'); assert.ok(m.editable); await assert.rejects(api.request('PUT', '/slot', { path: '/scene/params/r/value', value: 2, revision: 99 }), { status: 409 }); await api.request('PUT', '/slot', { path: '/scene/params/r/value', value: 2, revision: m.revision }); assert.deepEqual(calls, [false, false, true])
})
