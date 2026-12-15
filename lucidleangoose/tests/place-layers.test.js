import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { DOMParser } from '@xmldom/xmldom'
import { Group } from 'three'
import {
  STATUSES,
  normaliseStatus,
  statusLabel,
  readKml,
  readJsonLd,
  readHostedManifest,
  readLayer,
  gate,
  boundMs,
  sameOrigin,
  creditLine,
} from '../src/engine/place-layers.js'
import { attachPlaceLayers, placeOptions } from '../src/engine/place-layers-scene.js'
import { docklandsFrame } from '../src/engine/webmcp-world.js'

const PAGE = 'https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/'
const MANIFEST_URL = 'https://danbri.github.io/londat/docklands/model-layers/proposals.json'
// Same shape as Moglob's manifest version 1 (londat docklands/model-layers/proposals.json).
const MANIFEST = {
  version: 1,
  models: [
    {
      id: 'tower',
      name: 'A tower (proposed)',
      status: 'proposed',
      announced: '2026-12-10',
      architect: 'An architect',
      longitude: -0.026583,
      latitude: 51.504111,
      altitudeMode: 'relativeToGround',
      altitude: 0,
      heading: 0,
      height: 265,
      model: 'tower.gltf',
      source: 'https://example.org/',
      estimates: 'Footprint and floor bands are estimates.',
    },
    {
      id: 'elsewhere',
      name: 'Off-site model',
      longitude: 0,
      latitude: 51,
      model: 'https://other.example/x.gltf',
    },
    { id: 'bad', name: 'No position', model: 'x.gltf' },
  ],
}

const KML = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
<Document>
  <name>Walk of the old docks</name>
  <ExtendedData>
    <Data name="status"><value>historical</value></Data>
    <Data name="licence"><value>CC BY 4.0</value></Data>
    <Data name="credit"><value>A local history group</value></Data>
    <Data name="sponsor"><value>Somebody's name</value></Data>
  </ExtendedData>
  <Folder>
    <name>Stops</name>
    <Placemark id="gate">
      <name>Old dock gate</name>
      <description><![CDATA[<p>Stood here until <b>1980</b>.</p><script>alert(1)</script>]]></description>
      <TimeSpan><begin>1802</begin><end>1980</end></TimeSpan>
      <LookAt><longitude>-0.02</longitude><latitude>51.505</latitude><altitude>0</altitude><heading>30</heading><tilt>60</tilt><range>400</range></LookAt>
      <Point><coordinates>-0.0201,51.5052,0</coordinates></Point>
    </Placemark>
    <Placemark>
      <name>Quay line</name>
      <ExtendedData><Data name="status"><value>reconstruction</value></Data>
        <Data name="memorial_text"><value>never read</value></Data></ExtendedData>
      <LineString><coordinates>-0.021,51.505 -0.019,51.5055
        -0.018,51.506</coordinates></LineString>
    </Placemark>
    <Placemark>
      <name>Basin</name>
      <Polygon><outerBoundaryIs><LinearRing><coordinates>-0.02,51.504 -0.019,51.504 -0.019,51.5045 -0.02,51.5045 -0.02,51.504</coordinates></LinearRing></outerBoundaryIs>
      <innerBoundaryIs><LinearRing><coordinates>-0.0196,51.5041 -0.0194,51.5041 -0.0194,51.5043 -0.0196,51.5041</coordinates></LinearRing></innerBoundaryIs></Polygon>
    </Placemark>
    <Placemark><name>A story place</name><description>Only in the story.</description>
      <ExtendedData><Data name="status"><value>fictional</value></Data></ExtendedData></Placemark>
    <Placemark><name>Bad point</name><Point><coordinates>200,95</coordinates></Point></Placemark>
  </Folder>
</Document>
</kml>`

test('status names, aliases and labels', () => {
  assert.deepEqual(STATUSES, [
    'existing',
    'proposal',
    'historical',
    'reconstruction',
    'artistic',
    'fictional',
    'memory',
  ])
  assert.equal(normaliseStatus('proposed'), 'proposal')
  assert.equal(normaliseStatus('Historical'), 'historical')
  assert.equal(normaliseStatus('demolished'), 'historical')
  assert.equal(normaliseStatus('made up'), null)
  assert.equal(statusLabel('existing'), null) // existing is not labelled
  for (const s of STATUSES.slice(1)) assert.equal(statusLabel(s), s)
})

test('Moglob hosted model manifest v1: status, geometry, same-origin model, time interval', () => {
  const layer = readHostedManifest(MANIFEST, MANIFEST_URL, {
    id: 'riverside-south',
    label: 'Proposed buildings (hosted models)',
    note: 'Indicative geometry, not measured or approved',
  })
  assert.equal(layer.items.length, 1) // the off-site model and the one with no position are dropped
  const [it] = layer.items
  assert.equal(it.status, 'proposal')
  assert.equal(it.status_label, 'proposal')
  assert.deepEqual(it.geometry, {
    type: 'Point',
    crs: 'EPSG:4326',
    coordinates: [-0.026583, 51.504111, 0],
  })
  assert.equal(it.model, 'https://danbri.github.io/londat/docklands/model-layers/tower.gltf')
  assert.equal(it.height_m, 265)
  assert.equal(it.note, 'Indicative geometry, not measured or approved')
  assert.equal(it.source, 'https://example.org/')
  assert.match(it.text, /An architect.*265 m reported height/)
  assert.deepEqual(it.when.start, '2026')
  assert.equal(it.when.time_system, 'iso8601')
  assert.throws(() => readHostedManifest({ version: 2, models: [] }, MANIFEST_URL), /Unsupported/)
  assert.match(
    creditLine(layer),
    /^Proposed buildings \(hosted models\) \(proposal\)\. Indicative geometry, not measured or approved\..*Licence: not stated\.$/,
  )
})

test(
  'the real riverside-south manifest from londat, when a checkout is beside this one',
  { skip: !fs.existsSync('/home/user/londat/docklands/model-layers/proposals.json') },
  () => {
    const json = JSON.parse(
      fs.readFileSync('/home/user/londat/docklands/model-layers/proposals.json', 'utf8'),
    )
    const layer = readLayer('moglob-models-v1', JSON.stringify(json), MANIFEST_URL, {
      id: 'riverside-south',
    })
    assert.equal(layer.items.length, 1)
    assert.equal(layer.items[0].status_label, 'proposal')
    assert.match(layer.items[0].model, /\/londat\/docklands\/model-layers\/riverside-south\.gltf$/)
  },
)

test('KML: Placemark points, lines, polygons with holes, LookAt, TimeSpan, no geometry; forbidden fields dropped', () => {
  const layer = readKml(KML, PAGE + 'walk.kml', { id: 'walk' }, DOMParser)
  assert.equal(layer.label, 'Walk of the old docks')
  assert.equal(layer.status, 'historical')
  assert.equal(layer.licence, 'CC BY 4.0')
  assert.equal(layer.credit, 'A local history group')
  assert.ok(!JSON.stringify(layer).includes("Somebody's name"), 'sponsor data must not enter a layer')
  assert.ok(!JSON.stringify(layer).includes('never read'), 'memorial data must not enter a layer')
  const by = Object.fromEntries(layer.items.map((i) => [i.name, i]))
  assert.deepEqual(Object.keys(by), [
    'Old dock gate',
    'Quay line',
    'Basin',
    'A story place',
    'Bad point',
  ])
  const g = by['Old dock gate']
  assert.equal(g.id, 'gate')
  assert.equal(g.status, 'historical') // from the Document
  assert.deepEqual(g.geometry.coordinates, [-0.0201, 51.5052, 0])
  assert.deepEqual(g.when, { time_system: 'iso8601', start: '1802', end: '1980' })
  assert.equal(g.look_at.heading_deg, 30)
  assert.equal(g.look_at.range_m, 400)
  assert.ok(g.text.includes('Stood here until') && g.text.includes('1980'))
  assert.equal(by['Quay line'].status, 'reconstruction')
  assert.equal(by['Quay line'].geometry.type, 'LineString')
  assert.equal(by['Quay line'].geometry.coordinates.length, 3)
  assert.equal(by['Basin'].geometry.type, 'Polygon')
  assert.equal(by['Basin'].geometry.coordinates.length, 2) // outer ring and one hole
  assert.equal(by['A story place'].geometry, null)
  assert.equal(by['A story place'].status_label, 'fictional')
  assert.equal(by['Bad point'].geometry, null) // out-of-range coordinates are dropped
  assert.throws(() => readKml('<gpx/>', PAGE, {}, DOMParser), /Not a KML document/)
})

test('JSON-LD manifest: inline @vocab only, items with status, CRS and interval', () => {
  const doc = {
    '@context': { '@vocab': 'https://danbri.github.io/glitchcan-minigam/lucidleangoose/vocab/place#' },
    '@type': 'PlaceLayer',
    id: 'stories',
    name: 'Places in the stories',
    licence: 'CC0 1.0',
    credit: 'Lucid Goose',
    items: [
      {
        '@type': 'PlaceItem',
        name: "Crumble's bench",
        status: 'fictional',
        geometry: { type: 'Point', crs: 'EPSG:4326', coordinates: [-0.0195, 51.5049] },
        when: { time_system: 'narrative', start: 'the first walk' },
      },
      {
        name: 'A sculpture',
        status: 'artistic',
        geometry: { type: 'Point', coordinates: [-0.02, 51.505] },
        model: 'art.gltf',
      },
      {
        name: 'Grid point',
        geometry: { type: 'Point', crs: 'EPSG:27700', coordinates: [537550, 180300] },
      },
      {
        name: 'Off-site',
        geometry: { type: 'Point', coordinates: [0, 51] },
        model: 'https://elsewhere.example/a.gltf',
      },
    ],
  }
  const layer = readJsonLd(doc, PAGE + 'places/stories.jsonld')
  assert.equal(layer.id, 'stories')
  assert.equal(layer.licence, 'CC0 1.0')
  assert.equal(layer.items.length, 3) // the National Grid item is not drawn in this step
  assert.equal(layer.items[0].status_label, 'fictional')
  assert.equal(layer.items[0].when.time_system, 'narrative')
  assert.equal(layer.items[1].model, PAGE + 'places/art.gltf')
  assert.equal(layer.items[2].model, null) // another origin: not loaded
  assert.equal(readLayer(null, JSON.stringify(doc), PAGE + 'x.jsonld').items.length, 3)
  for (const ctx of [
    'https://schema.org/',
    ['https://example.org/context.jsonld'],
    { '@vocab': 'https://x.example/#', name: 'https://schema.org/name' },
    { '@vocab': 'relative#' },
  ])
    assert.throws(() => readJsonLd({ ...doc, '@context': ctx }, PAGE), /@vocab/)
})

test('time gate: intervals in iso8601 against the instant, or today for a look', () => {
  const from2026 = { time_system: 'iso8601', start: '2026' }
  assert.equal(gate(from2026, { instant: Date.UTC(2025, 11, 31, 23) }).shown, false)
  assert.match(gate(from2026, { instant: Date.UTC(2025, 5, 1) }).why, /before 2026 \(the set instant\)/)
  assert.equal(gate(from2026, { instant: Date.UTC(2026, 0, 1) }).shown, true)
  assert.equal(gate(from2026, { instant: null }, Date.UTC(2026, 11, 14)).shown, true)
  assert.match(gate(from2026, { instant: null }, Date.UTC(2026, 11, 14)).why, /today/)
  assert.equal(gate(from2026, { instant: null }, Date.UTC(2020, 0, 1)).shown, false)
  const docks = { time_system: 'iso8601', start: '1802', end: '1980' }
  assert.equal(gate(docks, { instant: Date.UTC(1980, 11, 31) }).shown, true) // a year end is inclusive
  assert.equal(gate(docks, { instant: Date.UTC(1981, 0, 1) }).shown, false)
  assert.equal(gate(null, { instant: 0 }).shown, true)
  assert.match(gate({ time_system: 'narrative', start: 'x' }, { instant: 0 }).why, /cannot compare/)
  assert.equal(boundMs('2026-12'), Date.UTC(2026, 11, 1))
  assert.equal(boundMs('2026-12-14', true), Date.UTC(2026, 11, 15) - 1)
})

test('same-origin rule', () => {
  assert.ok(sameOrigin('/londat/docklands/model-layers/proposals.json', PAGE))
  assert.ok(sameOrigin('https://danbri.github.io/londat/x.json', PAGE))
  assert.ok(!sameOrigin('https://moglob.github.io/x.json', PAGE))
  assert.ok(!sameOrigin('data:application/json,{}', PAGE))
  assert.ok(!sameOrigin('javascript:alert(1)', PAGE))
  assert.deepEqual(placeOptions('#moglob?view=aerial'), { defaults: true, extra: [] })
  assert.deepEqual(placeOptions('#moglob?places=0'), { defaults: false, extra: [] })
  assert.deepEqual(placeOptions('#moglob?places=/a.kml,/b.jsonld'), {
    defaults: true,
    extra: ['/a.kml', '/b.jsonld'],
  })
})

// A stub world with the parts of engine/world.js that the layers use.
function stubWorld() {
  const world = {
    revision: 0,
    objects: new Map(),
    layers: new Map(),
    pins: [],
    cleanups: [],
    add(id, object) {
      world.objects.set(id, object)
      world.layers.set(id, new Set([object]))
      return object
    },
    show(id, on) {
      for (const o of world.layers.get(id)) o.visible = on
    },
    pin(p) {
      world.pins.push(p)
    },
    cleanup(fn) {
      world.cleanups.push(fn)
    },
  }
  return world
}

test('attachPlaceLayers: no pins or stamps over the view, status in the data, gating by the clock, on/off, same-origin only', async () => {
  const world = stubWorld()
  const fetched = []
  const files = {
    [MANIFEST_URL]: JSON.stringify(MANIFEST),
    'https://danbri.github.io/places/walk.kml': KML,
  }
  const fetch = async (url) => {
    fetched.push(url)
    return files[url] ? { ok: true, text: async () => files[url] } : { ok: false, status: 404 }
  }
  const loads = []
  const loader = { loadAsync: async (url) => (loads.push(url), { scene: new Group() }) }
  globalThis.DOMParser = DOMParser
  try {
    const api = await attachPlaceLayers(
      world,
      [
        {
          id: 'riverside-south',
          kind: 'moglob-models-v1',
          url: '/londat/docklands/model-layers/proposals.json',
          note: 'Indicative geometry, not measured or approved',
        },
        { id: 'walk', url: '/places/walk.kml' },
        { id: 'far', url: 'https://moglob.github.io/layer.json' },
        { id: 'missing', url: '/places/none.json' },
      ],
      { base: PAGE, fetch, loader },
    )
    await new Promise((r) => setTimeout(r, 0))
    assert.deepEqual(fetched, [
      MANIFEST_URL,
      'https://danbri.github.io/places/walk.kml',
      'https://danbri.github.io/places/none.json',
    ])
    assert.deepEqual(loads, ['https://danbri.github.io/londat/docklands/model-layers/tower.gltf'])
    const list = Object.fromEntries(api.list().map((l) => [l.id, l]))
    assert.match(list.far.error, /not on the page origin; not fetched/)
    assert.match(list.missing.error, /HTTP 404/)
    assert.equal(list['riverside-south'].on, true)
    assert.deepEqual(list['riverside-south'].status_labels, ['proposal'])
    assert.match(list['riverside-south'].credit, /Indicative geometry, not measured or approved/)
    assert.equal(list.walk.licence, 'CC BY 4.0')

    // No pin, post or credit line over the view (owner, 2026-12-14); the status stays in the data.
    assert.equal(world.pins.length, 0)
    const placed = (layer, name) => {
      let found = null
      world.objects.get('place:' + layer).traverse((o) => o.userData.place?.name === name && (found = o))
      return found
    }
    assert.equal(placed('riverside-south', 'A tower (proposed)').userData.place.status, 'proposal')
    assert.equal(list['riverside-south'].credit_text, null)

    // Placed in the Docklands frame: metres east and south of One Canada Square, then 0.1 unit a metre.
    const tower = placed('riverside-south', 'A tower (proposed)')
    const [x, , z] = docklandsFrame().toLocal(-0.026583, 51.504111, 0)
    assert.ok(Math.abs(tower.position.x - x) < 1e-6 && Math.abs(tower.position.z - z) < 1e-6)
    assert.equal(tower.position.y, 3.8) // the quay of the London extract, no groundAt
    assert.equal(world.objects.get('place:riverside-south').scale.x, 0.1)

    // The clock: a look gates against today; an instant in 2025 hides the proposal, 2027 shows it.
    assert.equal(tower.visible, Date.now() >= Date.UTC(2026, 0, 1))
    api.setClock({ time_system: 'iso8601', instant: Date.UTC(2025, 5, 1, 12) })
    assert.equal(tower.visible, false)
    assert.equal(api.list().find((l) => l.id === 'riverside-south').shown_now, 0)
    const gateItem = placed('walk', 'Old dock gate')
    api.setClock({ time_system: 'iso8601', instant: Date.UTC(1900, 0, 1) })
    assert.equal(gateItem.visible, true)
    api.setClock({ time_system: 'iso8601', instant: Date.UTC(2027, 0, 1) })
    assert.equal(tower.visible, true)
    assert.equal(gateItem.visible, false)

    // On and off.
    assert.equal(api.set('riverside-south', false), true)
    assert.equal(world.objects.get('place:riverside-south').visible, false)
    assert.equal(api.list().find((l) => l.id === 'riverside-south').on, false)
    assert.equal(
      api.items().some((r) => r.item.layer === 'riverside-south'),
      false,
    )
    api.set('riverside-south', true)
    const row = api.items().find((r) => r.item.name === 'A tower (proposed)')
    assert.ok(Math.abs(row.at[0] - x * 0.1) < 1e-6)
    assert.equal(api.set('nope', true), false)
  } finally {
    delete globalThis.DOMParser
  }
})
