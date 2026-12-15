// The Time and place sheet and the Tools panel: forms from the tool schemas, the
// sun events, the height scale, the share hash, the saved shots and the sheet's
// semantics. docs/controls-20261215.md. The browser check: scripts/controls-browser.mjs.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { checkArgs, worldTools } from '../src/engine/webmcp-world.js'
import { callText, formFields, formValues, readForm } from '../src/tool-form.js'
import {
  SHOTS,
  formatHeight,
  heightRange,
  heightToSlider,
  pitchForHeight,
  placeZone,
  readShare,
  shareFromView,
  shareHash,
  sliderToHeight,
  sunEvents,
  wallParts,
} from '../src/time-place.js'

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8')
const tools = worldTools({ player: null, worlds: [], current: () => null }).tools
const schema = (name) => tools.find((t) => t.name === name).inputSchema
const utc = (ms) => new Date(ms).toISOString().slice(11, 16)

test('Tool forms: every world tool gets a field for each property, of the right kind', () => {
  for (const t of tools) {
    const fields = formFields(t.inputSchema)
    assert.deepEqual(
      fields.map((f) => f.name),
      Object.keys(t.inputSchema.properties ?? {}),
      t.name,
    )
    for (const f of fields) assert.ok(['number', 'integer', 'string', 'enum', 'boolean', 'json'].includes(f.kind), t.name + '.' + f.name)
  }
  const go = Object.fromEntries(formFields(schema('go_to')).map((f) => [f.name, f]))
  assert.equal(go.lon.kind, 'number')
  assert.equal(go.lon.min, -180)
  assert.equal(go.lon.max, 180)
  assert.equal(go.animate.kind, 'boolean')
  assert.equal(go.point.kind, 'json')
  assert.equal(go.world.kind, 'string')
  const time = Object.fromEntries(formFields(schema('set_time')).map((f) => [f.name, f]))
  assert.equal(time.time.required, true)
  assert.equal(time.time_system.kind, 'enum')
  assert.ok(time.time_system.options.includes('iso8601'))
  const maxItems = formFields(schema('describe_view')).find((f) => f.name === 'maxItems')
  assert.equal(maxItems.kind, 'integer')
  assert.equal(maxItems.step, 1)
})

test('Tool forms: values become arguments that pass the tool\'s own check, and back', () => {
  const fields = formFields(schema('go_to'))
  const raw = { lon: '-0.026583', lat: ' 51.504111 ', range_m: '900', pitch_deg: '12', heading_deg: '60', animate: 'false', point: '', world: '' }
  const { args, errors } = readForm(fields, raw)
  assert.deepEqual(errors, [])
  assert.deepEqual(args, { lon: -0.026583, lat: 51.504111, range_m: 900, pitch_deg: 12, heading_deg: 60, animate: false })
  assert.equal(checkArgs(schema('go_to'), args), null)
  assert.deepEqual(readForm(fields, formValues(fields, args)).args, args)
  // JSON fields, required fields and bad numbers
  assert.deepEqual(readForm(fields, { point: '[0, 10, 0]' }).args, { point: [0, 10, 0] })
  assert.match(readForm(fields, { point: '[0, 10' }).errors[0], /^point: not JSON/)
  assert.deepEqual(readForm(fields, { lon: 'east' }).errors, ['lon: not a number'])
  const tf = formFields(schema('set_time'))
  assert.deepEqual(readForm(tf, {}).errors, ['time: required'])
  const df = formFields(schema('describe_view'))
  assert.deepEqual(readForm(df, { maxItems: '2.5' }).errors, ['maxItems: a whole number'])
  assert.equal(callText('set_time', { time: '2026-12-14T00:00Z' }), "await lucidGoose.tools.call('set_time', {\"time\":\"2026-12-14T00:00Z\"})")
})

test('Sun events: London, Sydney and a polar night', () => {
  // London, 14 December 2026: sunrise about 07:58, sunset 15:51, solar noon 11:54 (UTC = London time in winter)
  const ev = sunEvents('2026-12-14', 'Europe/London', -0.0195, 51.5049)
  assert.ok(Math.abs(ev.sunrise - Date.parse('2026-12-14T07:58Z')) <= 2 * 60000, utc(ev.sunrise))
  assert.ok(Math.abs(ev.sunset - Date.parse('2026-12-14T15:51Z')) <= 2 * 60000, utc(ev.sunset))
  assert.ok(Math.abs(ev.noon - Date.parse('2026-12-14T11:54Z')) <= 2 * 60000, utc(ev.noon))
  assert.ok(ev.dusk > ev.sunset && ev.dusk - ev.sunset < 50 * 60000, 'civil dusk 30 to 50 minutes after sunset')
  assert.ok(ev.midnight > ev.noon)
  // Sydney, local noon on 15 December 2026 (nominal zone UTC+10): about 01:50 UTC
  const syd = placeZone(151.21, -33.87)
  assert.deepEqual(syd, { zone: 'UTC+10', nominal: true })
  const s = sunEvents('2026-12-15', syd.zone, 151.21, -33.87)
  assert.ok(Math.abs(s.noon - Date.parse('2026-12-15T01:50Z')) <= 3 * 60000, utc(s.noon))
  // 80 degrees north in December: no sunrise, no sunset
  const polar = sunEvents('2026-12-14', 'UTC+1', 15, 80)
  assert.equal(polar.sunrise, null)
  assert.equal(polar.sunset, null)
  assert.ok(polar.noon)
  assert.deepEqual(placeZone(-0.02, 51.5), { zone: 'Europe/London', nominal: false })
  assert.equal(wallParts(Date.parse('2026-07-01T12:00Z'), 'Europe/London').time, '13:00')
})

test('Height slider: log scale from street to orbit, round trip, and the pitch for a height', () => {
  const r = heightRange('moglob', { globe: true, alt_max_m: 2e7 })
  assert.deepEqual(r, { min: 2, max: 2e7, key: 'alt_m' })
  assert.equal(sliderToHeight(0, r.min, r.max), 2)
  assert.equal(sliderToHeight(1000, r.min, r.max), 2e7)
  for (const h of [2, 150, 900, 400000, 2e7]) {
    const back = sliderToHeight(heightToSlider(h, r.min, r.max), r.min, r.max)
    assert.ok(Math.abs(back - h) / h < 0.03, h + ' -> ' + back)
  }
  assert.equal(heightRange('london', { scale: 0.1 }).max, 30000)
  assert.equal(heightRange('titancity').max, 1e7)
  assert.equal(heightRange('dragon').key, 'range_m')
  assert.equal(formatHeight(850), '850 m')
  assert.equal(formatHeight(2e7), '20,000 km')
  assert.equal(pitchForHeight(12, 900), 12)
  assert.equal(pitchForHeight(12, 2e7), 89)
  assert.ok(pitchForHeight(12, 400000) > 50)
  assert.equal(pitchForHeight(30, 5000, 'range_m'), 30)
})

test('Share hash: a time and place round-trips, and other route options stay', () => {
  const s = { world: 'moglob', view: 'aerial', lon: -0.026583, lat: 51.504111, range: 900, heading: 60, pitch: 12, time: '2026-12-14T00:00:00Z' }
  const hash = shareHash(s)
  assert.equal(hash, '#moglob?view=aerial&lon=-0.026583&lat=51.504111&range=900&heading=60&pitch=12&time=2026-12-14T00:00:00Z')
  const r = readShare(hash)
  assert.equal(r.world, 'moglob')
  assert.equal(r.view, 'aerial')
  assert.equal(r.time, '2026-12-14T00:00:00Z')
  assert.deepEqual(r.go, { lon: -0.026583, lat: 51.504111, range_m: 900, heading_deg: 60, pitch_deg: 12 })
  assert.equal(checkArgs(schema('go_to'), r.go), null)
  // alt instead of range; other options of the route are kept, old share keys replaced
  const h2 = shareHash({ world: 'moglob', lon: 151.21, lat: -33.87, alt: 400000 }, '#moglob?tiles=/tiles/&lon=1&lat=2')
  assert.equal(h2, '#moglob?tiles=/tiles/&lon=151.21&lat=-33.87&alt=400000')
  assert.deepEqual(readShare(h2).go, { lon: 151.21, lat: -33.87, alt_m: 400000 })
  assert.equal(shareHash({ world: 'london', time: 'night' }, '#london?chars=150'), '#london?chars=150&time=night')
  // a scene-frame point in a world with no geo reference
  assert.deepEqual(readShare(shareHash({ world: 'dragon', point: [1, 2.5, -3], range: 40 })).go, { point: [1, 2.5, -3], range_m: 40 })
  // a look, no position
  assert.deepEqual(readShare('#london?time=night'), {
    route: 'london',
    world: 'london',
    view: null,
    time: 'night',
    place: null,
    follow: null,
    params: null,
    go: null,
    frame: null,
  })
  // a get_view of Moglob and of Drift City
  const view = {
    target: { lon: -0.0195, lat: 51.5049 },
    camera: { range: 1800, heading_deg: 250, pitch_deg: 35 },
    time: { time_system: 'iso8601', instant: '2026-12-14T16:31:00Z', look: 'day' },
  }
  assert.deepEqual(shareFromView(view, 'moglob'), { world: 'moglob', time: '2026-12-14T16:31:00Z', lon: -0.0195, lat: 51.5049, range: 1800, heading: 250, pitch: 35 })
  const titan = { body: 'titan', eye: { lon: 41.99, lat: 57.99, height_m: 420 }, time: { time_system: 'lighting', look: 'night', instant: null } }
  assert.deepEqual(shareFromView(titan, 'titancity'), { world: 'titancity', time: 'night', lon: 41.99, lat: 57.99, alt: 420 })
})

test('Saved shots: each world\'s shots are valid go_to and set_time calls', () => {
  assert.deepEqual(SHOTS.moglob.map((s) => s.id), ['proposal-midnight', 'sydney-noon', 'earth', 'london-dusk-street', 'area', 'cw', 'under', 'plan', 'rotherhithe', 'greenland', 'pier', 'plane'])
  assert.deepEqual(SHOTS.titancity.map((s) => s.id), ['market', 'roof', 'aerial', 'orbit'])
  for (const [world, list] of Object.entries(SHOTS))
    for (const s of list) {
      assert.equal(checkArgs(schema('go_to'), s.go), null, world + ' ' + s.id)
      if (typeof s.time === 'string') assert.equal(checkArgs(schema('set_time'), { time: s.time }), null)
      assert.ok(s.label.length < 44, s.label)
    }
  // The owner's console calls, now one tap each.
  const sydney = SHOTS.moglob.find((s) => s.id === 'sydney-noon')
  assert.deepEqual(sydney.go, { lon: 151.21, lat: -33.87, alt_m: 400000 })
  assert.deepEqual(SHOTS.moglob[0].go, { lon: -0.026583, lat: 51.504111, range_m: 900, pitch_deg: 12, heading_deg: 60 })
})

test('Sheet semantics: dialogs, tabs, 44 px targets, Escape, focus return, reduced motion, no console', () => {
  const panel = read('src/time-place-panel.js')
  const toolsPanel = read('src/tools-panel.js')
  const css = read('src/time-place-panel.css')
  const main = read('src/main.js')
  // Every change goes through the world tools' call(), as the person.
  assert.match(panel, /tools\(\)\.call\(name, args\)/)
  assert.match(toolsPanel, /tools\(\)\.call\(name, args\)/)
  assert.doesNotMatch(panel + toolsPanel, /player\.|camera\.position|setNight/)
  // Dialogs named by their headings; the sheet is non-modal (the view stays live), the Tools panel modal.
  assert.match(panel, /'dialog',\s*\{ id: 'time-place', class: 'tp-sheet', 'aria-labelledby': 'tp-title' \}/)
  assert.match(panel, /dialog\.show\(\)/)
  assert.match(toolsPanel, /'aria-labelledby': 'tools-title'/)
  assert.match(toolsPanel, /dialog\.showModal\(\)/)
  // Escape closes the non-modal sheet; focus goes back to the button that opened it.
  assert.match(panel, /e\.key === 'Escape'/)
  assert.match(panel, /returnTo\?\.focus\?\.\(\)/)
  assert.match(toolsPanel, /returnTo\?\.focus\?\.\(\)/)
  // Tabs with roles, selection and arrow keys; the opener says what it opens.
  for (const s of ["role: 'tablist'", "role: 'tab'", "role: 'tabpanel'", "'aria-selected'", 'ArrowRight', "'aria-haspopup': 'dialog'", "'aria-expanded'"])
    assert.ok(panel.includes(s), s)
  // Live status for screen readers.
  assert.match(panel, /role: 'status', 'aria-live': 'polite'/)
  // 44 px targets, the node editor's segmented controls and cards, number fields with a drag.
  assert.ok((css.match(/min-height: 44px/g) ?? []).length >= 6)
  assert.match(css, /#time-place-open \{\s*min-width: 44px;\s*min-height: 44px;/)
  assert.match(css, /\.tp-sheet \.ne-views/)
  assert.match(panel, /scrubNumber\(heading/)
  assert.match(toolsPanel, /scrubNumber\(input/)
  // A bottom sheet on a phone; motion only without the reduced-motion preference.
  assert.match(css, /@media \(max-width: 600px\)[\s\S]*inset: auto 0 0 0/)
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\)/)
  // Mounted in the page and told when a world has loaded (for the share hash).
  assert.match(main, /timePlacePanel\(/)
  assert.match(main, /timePlace\.worldLoaded\(\)/)
})
