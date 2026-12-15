// Deep links into every scene and the multiverse map's model: open a link with go_to link,
// read get_view, and the link comes back the same. docs/multiverse-20261215.md.
// The browser check and captures: scripts/multiverse-browser.mjs.
import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { worldTools, checkArgs } from '../src/engine/webmcp-world.js'
import { AgentControls } from '../src/engine/agent-control.js'
import { formatParams, parseParams, readShare, shareHash, shareOf } from '../src/time-place.js'
import {
  BODIES,
  LAYOUT,
  MAP_ROUTE,
  clusterSites,
  mapFlight,
  mapSites,
  multiversePlaces,
  orthographic,
  siteOf,
} from '../src/multiverse.js'

const WORLDS = [
  { id: 'london', name: 'Docklands', place: 'London' },
  { id: 'moglob', name: 'Moglob', place: 'London' },
  { id: 'titancity', name: 'Drift City', place: 'Titan' },
  { id: 'titan', name: 'Kraken Mare', place: 'Titan' },
  { id: 'dragon', name: 'Squibb', place: 'Guarding' },
  { id: 'donkey', name: 'Bramble', place: 'Curious' },
]
const LUCID = [
  { slug: 'csg/demo', title: 'CSG demo', category: 'CSG' },
  { slug: 'nature/sunflower', title: 'Sunflower', category: 'Nature' },
]

// A world with Crumble and Bramble (AgentControls), and for lucid/ routes a Lucid artwork's state.
function stubWorld(route) {
  const controls = new AgentControls({ now: () => 0 })
  const pos = { crumble: [50, 4, -200], bramble: [40, 4, -180] }
  for (const id of ['crumble', 'bramble'])
    controls.register(id, { sense: () => ({ state: 'Walking', position: pos[id].slice() }) })
  const world = { pins: [{ title: 'Tower', position: [0, 10, 0] }], objects: new Map(), layers: new Map(), preset: {}, controls }
  if (route.startsWith('lucid/')) {
    const doc = { params: { radius: { value: 1 }, tint: { value: [0.1, 0.2, 0.3] }, label: { value: 'x' } } }
    const state = {
      params: { radius: 1, tint: [0.1, 0.2, 0.3], label: 'x' },
      set(k, v) {
        if (!(k in doc.params) || Array.isArray(v) !== Array.isArray(doc.params[k].value)) throw Error('Invalid Lucid parameter ' + k)
        this.params[k] = v
      },
    }
    world.objects.set('sdf', { lucidDocument: doc, lucidState: state })
  }
  return { world, pos }
}

function stubHost(route = 'london') {
  const camera = new PerspectiveCamera(45, 1.5, 0.1, 90000)
  camera.position.set(0, 30, 60)
  const target = new Vector3()
  camera.lookAt(target)
  const controls = {
    target,
    minDistance: 0.1,
    maxDistance: 9000,
    update() {
      camera.lookAt(target)
      camera.updateMatrixWorld()
    },
  }
  let cur = stubWorld(route)
  const player = { camera, controls, world: cur.world, view: { camera: [0, 30, 60], target: [0, 0, 0], viewpoints: [] } }
  let hash = '#' + route
  let t = 0
  const frames = []
  const host = {
    player,
    worlds: WORLDS,
    current: () => {
      const r = hash.slice(1).split('?')[0]
      return { id: r.startsWith('lucid/') ? 'lucid' : ['fox', 'gull', 'patrol', 'crumble'].includes(r) ? 'london' : r }
    },
    route: () => hash,
    places: () => multiversePlaces(WORLDS, LUCID),
    navigate(next) {
      hash = next.startsWith('#') ? next : '#' + next
      if (hash.slice(1).split('?')[0] === MAP_ROUTE) return
      cur = stubWorld(hash.slice(1).split('?')[0])
      player.world = cur.world
    },
    ready: () => true,
    now: () => t,
    frame: (cb) => frames.push(cb),
    sleep: async () => {
      t += 100
    },
    reducedMotion: () => false,
    fetchJSON: async () => {
      throw new Error('no files')
    },
  }
  const run = () => frames.splice(0).forEach((cb) => cb())
  return { host, player, run, pos: () => cur.pos }
}

async function roundTrip(link, from = 'london') {
  const { host } = stubHost(from)
  const api = worldTools(host)
  const r = await api.call('go_to', { link })
  assert.deepEqual(r.link.refused, [], link)
  const v = await api.call('get_view')
  return { r, v, api, host }
}

test('Deep links: a scene-frame pose in a world with no geo reference round-trips', async () => {
  const link = '#dragon?range=40&heading=30&pitch=20&point=1,2.5,-3'
  const { v, r } = await roundTrip(link)
  assert.equal(r.opened, true)
  assert.equal(v.crs, 'local')
  assert.equal(v.share_hash, link)
  // the same link again: applied in place, nothing reopened
  const again = await roundTrip(link, 'dragon')
  assert.equal(again.r.opened, false)
  assert.equal(again.v.share_hash, link)
})

test('Deep links: a WGS 84 pose and a time in Docklands round-trip', async () => {
  const link = '#london?lon=-0.0195&lat=51.5049&range=300&heading=250&pitch=35'
  const { v } = await roundTrip(link, 'dragon')
  assert.equal(v.share_hash, link)
  // get_view in another CRS still gives the WGS 84 link
  const { api } = await roundTrip(link)
  const bng = await api.call('get_view', { crs: 'EPSG:27700' })
  assert.equal(bng.share_hash, link)
  assert.ok(bng.target.easting > 0)
})

test('Deep links: place frames a character, follow keeps it in view as it moves', async () => {
  const focus = '#london?place=crumble&range=50&heading=90&pitch=30'
  const a = await roundTrip(focus)
  assert.equal(a.v.focus, 'crumble')
  assert.equal(a.v.share_hash, focus)

  const follow = '#london?follow=bramble&range=60&heading=180&pitch=25'
  const { host, player, run, pos } = stubHost('dragon')
  const api = worldTools(host)
  const r = await api.call('go_to', { link: follow })
  assert.deepEqual(r.link.refused, [])
  let v = await api.call('get_view')
  assert.equal(v.follows, 'bramble')
  assert.equal(v.follow_set, true)
  assert.equal(v.share_hash, follow)
  // Bramble walks 10 m east: the eye and the target move with her
  const eye0 = player.camera.position.clone()
  run()
  pos().bramble[0] += 10
  run()
  assert.ok(Math.abs(player.camera.position.x - eye0.x - 1) < 1e-9, 'moved 10 m = 1 world unit east')
  v = await api.call('get_view')
  assert.equal(v.share_hash, follow)
  // go_to refuses while following; follow none frees the view
  await assert.rejects(api.call('go_to', { place: 'Tower', animate: false }), /follow.*none/)
  await api.call('go_to', { follow: 'none' })
  assert.equal((await api.call('get_view')).follows, null)
})

test('Deep links: a Lucid scene with changed parameters round-trips; bad parameters are refused, the rest applies', async () => {
  const link = '#lucid/csg/demo?fit&range=5&pitch=20&point=0,0.5,0&params=radius:1.5,tint:0.4;0.2;0.3'
  const { v } = await roundTrip(link)
  assert.deepEqual(v.params, { radius: 1.5, tint: [0.4, 0.2, 0.3] })
  assert.equal(v.share_hash, '#lucid/csg/demo?fit&range=5&heading=0&pitch=20&point=0,0.5,0&params=radius:1.5,tint:0.4;0.2;0.3')
  const { host } = stubHost()
  const api = worldTools(host)
  const r = await api.call('go_to', { link: '#lucid/csg/demo?params=radius:2,nothing:3' })
  assert.deepEqual(r.link.applied, [])
  assert.match(r.link.refused[0], /nothing/)
  assert.deepEqual((await api.call('get_view')).params, { radius: 2 })
})

test('Deep links: a full page URL works as a link; the map route opens the map; agents need the grant to change scene', async () => {
  const { host } = stubHost()
  const api = worldTools(host)
  const r = await api.call('go_to', { link: 'https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#dragon?range=10&heading=0&pitch=30&point=0,0,0' })
  assert.equal(r.share_hash, '#dragon?range=10&heading=0&pitch=30&point=0,0,0')
  const m = await api.call('go_to', { link: '#multiverse' })
  assert.equal(m.map, true)
  await assert.rejects(api.call('go_to', { link: '#london', lon: 1, lat: 2 }), /alone/)
  const agent = api.session('Test agent')
  await assert.rejects(agent.call('go_to', { link: '#donkey' }), /not-granted/)
})

test('Share keys: params, place and follow read and write; shareOf keeps the route of the scene', () => {
  assert.equal(formatParams({ a: 1.23456, b: [1, 2], c: true, 'bad key': 1, s: 'text' }), 'a:1.2346,b:1;2,c:true')
  assert.deepEqual(parseParams('a:1.5,b:1;2,c:true,d:,e:x,:3'), { a: 1.5, b: [1, 2], c: true })
  const h = shareHash({ route: 'fox', place: 'redFox', range: 12, heading: 10, pitch: 20 }, '#fox?senses')
  assert.equal(h, '#fox?senses&place=redFox&range=12&heading=10&pitch=20')
  const r = readShare(h)
  assert.equal(r.route, 'fox')
  assert.equal(r.go, null)
  assert.deepEqual(r.frame, { range_m: 12, heading_deg: 10, pitch_deg: 20 })
  // A world's own follow camera (Squibb on patrol): the route and the time, no pose
  const patrol = shareOf({ route: '#patrol?act=1', follows: 'squibb', target: { x: 1, y: 2, z: 3 }, camera: { range: 5 } }, 'london')
  assert.equal(shareHash(patrol, '#patrol?act=1'), '#patrol?act=1')
  // A Lucid view: the scene's route, not "lucid"
  const lucid = shareOf({ route: '#lucid/nature/sunflower', target: { x: 0, y: 1, z: 0 }, camera: { range: 4, heading_deg: 0, pitch_deg: -10 } }, 'lucid')
  assert.equal(shareHash(lucid), '#lucid/nature/sunflower?range=4&heading=0&pitch=5&point=0,1,0')
})

test('list_places: every world, route and Lucid artwork is a place with a link that go_to takes', async () => {
  const { host } = stubHost()
  const api = worldTools(host)
  const out = await api.call('list_places')
  assert.equal(out.map, '#multiverse')
  const ids = out.places.map((p) => p.id)
  for (const w of WORLDS) assert.ok(ids.includes(w.id), w.id)
  // #patrol is #moglob's placed scene squibb-patrol now (its route redirects there)
  for (const r of ['placed/squibb-patrol', 'crumble', 'fox', 'gull', 'lucid/csg/demo']) assert.ok(ids.includes(r), r)
  assert.ok(!ids.includes('patrol'))
  const by = Object.fromEntries(out.places.map((p) => [p.id, p]))
  assert.equal(by.london.body, 'earth')
  assert.equal(by.london.crs, 'EPSG:4326')
  assert.equal(by.titancity.body, 'titan')
  assert.equal(by.titancity.crs, 'IAU_2015:60600')
  assert.equal(by.titancity.lon, 42)
  assert.equal(by.dragon.body, 'pocket')
  assert.equal(by.dragon.host, 'moglob')
  assert.equal(by.london.current, true)
  for (const p of out.places) assert.equal(checkArgs(api.tools.find((t) => t.name === 'go_to').inputSchema, { link: p.link }), null)
  const titan = await api.call('list_places', { body: 'titan' })
  assert.ok(titan.places.every((p) => p.body === 'titan'))
  // Drift's 54 addresses (Drift's city map and places list), the four rooms among them, each a #titancity view
  const drift = titan.places.filter((p) => p.site === 'drift-city' && p.id.startsWith('titancity@'))
  assert.equal(drift.length, 54)
  assert.deepEqual(drift.filter((p) => p.kind === 'room').map((p) => p.id), ['titancity@cold_tap', 'titancity@low_orbit_bar', 'titancity@lantern_cellar', 'titancity@warmhouse_club'])
  assert.equal(by['titancity@market_1'].link, '#titancity?place=market_1')
  assert.ok(Math.abs(by['titancity@market_1'].lat - 58) < 0.05 && Math.abs(by['titancity@market_1'].lon - 42) < 0.05)
})

test('The map: sites on the discs, pocket sites on the ring, clusters and the flight', () => {
  const all = multiversePlaces(WORLDS, LUCID)
  const sites = mapSites(all)
  const cw = sites.find((s) => s.id === 'canary-wharf')
  assert.ok(cw.places.some((p) => p.id === 'fox'))
  assert.ok(Math.hypot(cw.x - LAYOUT.earth.x, cw.y - LAYOUT.earth.y) < LAYOUT.earth.r)
  const drift = sites.find((s) => s.id === 'drift-city')
  assert.ok(Math.hypot(drift.x - LAYOUT.titan.x, drift.y - LAYOUT.titan.y) < LAYOUT.titan.r)
  // north up: Canary Wharf (51.5 N) is above the Earth centre of projection (48 N)
  assert.ok(cw.y < LAYOUT.earth.y)
  const gallery = sites.find((s) => s.id === 'lucid-gallery')
  assert.equal(gallery.places.length, 2)
  assert.equal(siteOf(sites, '#lucid/nature/sunflower?fit').id, 'lucid-gallery')
  assert.equal(siteOf(sites, '#gull').id, 'canary-wharf')
  const o = orthographic(BODIES.earth.centre.lon, BODIES.earth.centre.lat, BODIES.earth.centre.lon, BODIES.earth.centre.lat)
  assert.ok(Math.abs(o.x) < 1e-12 && Math.abs(o.y) < 1e-12 && o.front)
  assert.equal(orthographic(180, 0, 0, 0).front, false)
  // at a small zoom the Titan sites share one marker, at a large one they part
  const titanSites = sites.filter((s) => s.body === 'titan' && !s.orbit)
  assert.equal(clusterSites(titanSites, (s) => [s.x * 0.3, s.y * 0.3]).length, 1)
  // (Drift City, Kraken Mare and Drift's twelve destinations, titan-sites.js)
  const parted = clusterSites(titanSites, (s) => [s.x * 6, s.y * 6])
  assert.ok(parted.length >= 2)
  assert.notEqual(
    parted.find((c) => c.sites.some((s) => s.id === 'drift-city')),
    parted.find((c) => c.sites.some((s) => s.id === 'kraken-mare')),
  )
  // Drift's destinations: a site each, linked to #titancity, the far side marked
  const ontario = sites.find((s) => s.id === 'titan-ontario')
  assert.equal(ontario.places[0].link, '#titancity?place=ontario')
  assert.equal(ontario.far, true)
  assert.equal(sites.find((s) => s.id === 'titan-kraken').far, undefined)
  // Drift's space destinations (titan-space.js): one site out beside Titan's disc, ten places, each a #titancity view
  const saturn = sites.find((s) => s.id === 'saturn-system')
  assert.equal(saturn.orbit, true)
  assert.deepEqual(saturn.places.map((p) => p.id.split('@')[1]), ['saturn', 'rings', 'clouds', 'mimas', 'enceladus', 'tethys', 'dione', 'rhea', 'hyperion', 'iapetus'])
  assert.equal(saturn.places[0].link, '#titancity?place=saturn')
  assert.notEqual(saturn.x, sites.find((s) => s.id === 'titan-orbit').x)
  // the flight starts and ends where asked and zooms out between Earth and Titan
  const a = { x: cw.x, y: cw.y, k: 2 },
    b = { x: drift.x, y: drift.y, k: 2 }
  const f = mapFlight(a, b, 400)
  assert.deepEqual(f(0), a)
  const end = f(1)
  assert.ok(Math.abs(end.x - b.x) < 1e-9 && Math.abs(end.k - 2) < 1e-9)
  assert.ok(f(0.5).k < 0.6)
})
