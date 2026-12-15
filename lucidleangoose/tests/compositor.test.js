import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import {
  COMPOSITOR_VERSION,
  FINISH_TIERS,
  NODE_TYPES,
  PANEL_TIERS,
  PRESETS,
  VOCAB,
  chainOf,
  fromShort,
  graphFromQuery,
  lint,
  normalise,
  panelBudget,
  plan,
  presetGraph,
  socketsOf,
  toJsonLd,
  toShort,
} from '../src/engine/compositor.js'
import { relief, telephoto, topdown } from '../src/compositor-view.js'
import { underGeometry } from '../src/worlds/moglob-under.js'
import fs from 'node:fs'

test('every preset plans, lints clean and round-trips through the short form', () => {
  for (const id of Object.keys(PRESETS)) {
    const g = presetGraph(id)
    const p = plan(g)
    assert.equal(p.outputs.filter((o) => o.type === 'main').length, 1, id)
    assert.deepEqual(lint(g).filter((x) => x.level === 'error'), [], id)
    const short = toShort(g)
    assert.equal(toShort(fromShort(short)), short, id)
  }
  assert.equal(toShort(presetGraph('default')), 'default')
})

test('the nine looks the owner asked for are presets', () => {
  for (const id of ['default', 'pixel', 'lines', 'vectrex', 'paint', 'ghost', 'under', 'minimap', 'agent']) assert.ok(PRESETS[id], id)
})

test('short forms: camera ops, styles, panels and drones', () => {
  const g = fromShort('main@person.vz:3.pixel:4~minimap@person.top~inset@drone:boat')
  const p = plan(g)
  const main = p.outputs.find((o) => o.type === 'main')
  assert.equal(main.camera.relief.vz, 3)
  assert.equal(main.style.type, 'pixel')
  assert.equal(main.style.px, 4)
  assert.ok(p.outputs.find((o) => o.type === 'minimap').camera.topdown)
  assert.equal(p.outputs.find((o) => o.type === 'inset').source.drone, 'boat')
  assert.equal(graphFromQuery('#moglob?comp=pixel', '').preset, 'pixel')
  assert.equal(graphFromQuery('#moglob?view=area', ''), null)
})

test('normalise refuses bad graphs with a plain reason', () => {
  assert.throws(() => normalise({ nodes: [] }), /exactly one main/)
  assert.throws(() => normalise({ nodes: [{ id: 'm', type: 'main', in: ['x'] }] }), /not in the graph/)
  assert.throws(() => normalise({ nodes: [{ id: 'c', type: 'camera' }, { id: 'p', type: 'pixel', in: ['c'], px: 99 }, { id: 'm', type: 'main', in: ['p'] }] }), /pixel.px must be/)
  assert.throws(
    () => normalise({ nodes: [{ id: 'c', type: 'camera' }, { id: 'p', type: 'pixel', in: ['c'] }, { id: 'v', type: 'relief', in: ['p'] }, { id: 'm', type: 'main', in: ['v'] }] }),
    /camera operations come first/,
  )
  assert.throws(() => normalise({ version: COMPOSITOR_VERSION + 1, nodes: [] }), /newer than this runtime/)
})

test('typed sockets and the linter', () => {
  assert.deepEqual(socketsOf('camera'), { in: ['layers'], out: 'view' })
  assert.equal(socketsOf('pixel').out, 'image')
  for (const type of Object.keys(NODE_TYPES)) assert.ok(socketsOf(type), type)
  const bad = lint({ nodes: [{ id: 'a', type: 'layers' }, { id: 'm', type: 'main', in: ['a'] }] })
  assert.match(bad[0].message, /gives layers; main takes view or image/)
  const many = lint(fromShort('main@person~inset@person~minimap@person.top'), { tier: 'quest' })
  assert.ok(many.some((x) => x.level === 'warning' && /quest tier draws 1/.test(x.message)))
})

test('JSON-LD uses an inline @vocab only', () => {
  const j = toJsonLd(presetGraph('minimap'))
  assert.deepEqual(Object.keys(j['@context']), ['@vocab'])
  assert.equal(j['@context']['@vocab'], VOCAB)
  assert.equal(j.version, COMPOSITOR_VERSION)
  assert.equal(normalise(j).nodes.length, j.nodes.length)
})

test('panel budget: one small slow panel on Quest and phones, none in XR or past the tier', () => {
  const q = panelBudget({ tier: 'quest' })
  assert.equal(q.on, true)
  assert.ok(q.width <= PANEL_TIERS.quest.width && q.hz <= 1)
  assert.equal(panelBudget({ tier: 'quest', index: 1 }).on, false)
  assert.equal(panelBudget({ tier: 'desktop', xr: true }).on, false)
  assert.ok(panelBudget({ tier: 'desktop', software: true }).hz <= 1)
  assert.equal(panelBudget({ tier: 'phone', pressure: 'high' }).on, true)
  assert.equal(panelBudget({ tier: 'phone', pressure: 'over' }).paused, true)
  assert.equal(FINISH_TIERS.quest.ao, 0)
})

test('camera operations: telephoto narrows, top-down looks straight down, relief scales y', () => {
  const cam = new PerspectiveCamera(55, 0.5, 0.1, 5000)
  cam.position.set(0, 50, 100)
  const target = new Vector3(0, 0, 0)
  cam.lookAt(target)
  telephoto(cam, target, { pitch: 30, snap: 90, offset: 45, factor: 10 })
  assert.ok(cam.fov < 10)
  assert.ok(cam.position.distanceTo(target) > 1000)
  topdown(cam, target, { height: 1500, fov: 40 }, 0.1)
  cam.updateMatrixWorld()
  const dir = cam.getWorldDirection(new Vector3())
  assert.ok(dir.y < -0.999)
  cam.position.set(0, 10, 10)
  cam.lookAt(0, 0, 0)
  cam.updateMatrixWorld()
  relief(cam, 3)
  assert.equal(cam.matrixAutoUpdate, false)
})

test('below ground geometry from the built under.json, and a cut removes features', () => {
  const data = JSON.parse(fs.readFileSync(new URL('../public/moglob/under.json', import.meta.url)))
  const all = underGeometry(data, 60)
  const cut = underGeometry(data, -10)
  assert.ok(all.triangles > 10000)
  assert.ok(cut.triangles < all.triangles)
})

test('typed links and the cost budget in the linter', () => {
  const g = { nodes: [{ id: 's', type: 'layers' }, { id: 'c', type: 'camera', in: { layers: ['s', 'out'] } }, { id: 'm', type: 'main', in: { view: ['c', 'out'] } }] }
  assert.deepEqual(lint(g), [])
  assert.deepEqual(normalise(g).nodes.map((n) => n.in), [[], ['s'], ['c']])
  const wrong = lint({ nodes: [{ id: 's', type: 'layers' }, { id: 'c', type: 'camera', in: { image: ['s', 'out'] } }, { id: 'm', type: 'main', in: ['c'] }] })
  assert.ok(wrong.some((x) => /Socket image/.test(x.message)))
  assert.ok(lint(presetGraph('paint'), { tier: 'quest' }).some((x) => /tier affords 1/.test(x.message)))
  assert.deepEqual(lint(presetGraph('default'), { tier: 'quest' }), [])
})
