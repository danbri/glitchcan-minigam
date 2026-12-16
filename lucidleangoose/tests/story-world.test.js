// Lucid Goose as the world beside a FINK story (src/engine/story-world.js): the tags, arrival, the variables both
// ways with no echo, and the registry row (inklet/finkapp/apps/goose.jsonld) against the adapter's lists.
// docs/multiverse-20261215.md, section 0e.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createStoryVars } from '../src/engine/story-vars.js'
import { EVENT_VARS, GOOSE_KEEPS, GOOSE_READS, GOOSE_WRITES, STORY_PLACES, beatCommands, beatScene, createStoryLink, distanceM, placeAt, storyPlace } from '../src/engine/story-world.js'
import { PLACED } from '../src/engine/placed-scenes.js'

test('beat tags become commands; other tags and bad values are left out', () => {
  const { commands, skipped } = beatCommands([
    { text: 'a', tags: ['scene: dock', 'goose.place: greenland-dock', 'IMAGE: x.jpg'] },
    { text: 'b', tags: ['goose.body: earth-1', 'goose.event: whale.breach', 'goose.time: night'] },
    { text: 'c', tags: ['goose.place: atlantis', 'goose.body: mars', 'goose.event: whale.nosuch', 'goose.place: a b'] },
  ])
  assert.deepEqual(
    commands.map((c) => c.kind + ':' + (c.id ?? c.event ?? c.value)),
    ['place:greenland-dock', 'body:earth-1', 'event:breach', 'time:night'],
  )
  assert.match(commands[0].link, /^#moglob\?view=aerial&lon=-0\.03756&lat=51\.49499/)
  assert.equal(skipped.length, 4)
  assert.equal(beatScene([{ tags: ['scene: dock'] }, { tags: ['scene: heath', 'goose.place: ken-wood'] }]), 'heath')
  assert.equal(beatScene([{ tags: ['goose.place: ken-wood'] }]), null)
})

test('every story place has a link of its world on its body; aliases name placed scenes', () => {
  for (const p of STORY_PLACES) {
    if (p.body === 'titan') {
      assert.equal(p.link, '#titancity?place=' + p.id)
      continue
    }
    assert.match(p.link, /^#moglob\?view=aerial&/)
    assert.equal(p.link.includes('body=earth-1'), p.body === 'earth-1', p.id)
  }
  assert.equal(storyPlace('whale').id, 'greenland-dock')
  assert.equal(storyPlace('fox-fight').id, 'ken-wood')
  assert.equal(storyPlace('squibb-hearth').id, 'stromboli')
  assert.equal(storyPlace('nowhere'), null)
  for (const key of Object.keys(EVENT_VARS)) {
    const [scene, event] = key.split('.')
    if (scene === 'tour') continue // Drift City's tours (titan-city.js storyEvents)
    assert.ok(PLACED.find((p) => p.id === scene)?.events.some((e) => e.id === event), key)
  }
})

test('arrival: the looked-at point within near_m on the same body, not from orbit', () => {
  const view = (body, lon, lat, range = 50) => ({ globe: { body }, target: { lon, lat }, camera: { range } })
  assert.equal(placeAt(view('earth', -0.03756, 51.49499)), 'greenland-dock')
  assert.equal(placeAt(view('earth', -0.01965, 51.5046)), 'cab-rank')
  assert.equal(placeAt(view('earth-1', 0.01965, 51.5046)), 'cab-rank-1')
  // the same lon on the other body is not the rank
  assert.equal(placeAt(view('earth-1', -0.01965, 51.5046)), null)
  assert.equal(placeAt(view('earth', -0.03756, 51.49499, 2e7)), null)
  assert.equal(placeAt({}), null)
  assert.ok(Math.abs(distanceM({ lon: 0, lat: 51 }, { lon: 0, lat: 52 }) - 111195) < 50)
})

test('variables both ways with no echo', () => {
  const store = createStoryVars()
  const sent = []
  const link = createStoryLink({ reads: GOOSE_READS, writes: GOOSE_WRITES, store, send: (n, v) => sent.push([n, v]) })
  // from the story: into the store, not back
  assert.equal(link.fromStory('earth1_righted', true), true)
  assert.equal(store.get('earth1_righted'), true)
  assert.deepEqual(sent, [])
  // a name the row does not read is refused
  assert.equal(link.fromStory('diamonds', 3), false)
  assert.equal(store.has('diamonds'), false)
  // found in the world: to the story once
  link.found('saw_breach', true)
  link.found('saw_breach', true)
  link.found('goose_here', 'greenland-dock')
  assert.deepEqual(sent, [['saw_breach', true], ['goose_here', 'greenland-dock']])
  // a tool sets an achievement the story does not have yet: it goes to the story
  store.set('earth1_calm', true)
  assert.deepEqual(sent.at(-1), ['earth1_calm', true])
  // the story says it again: no echo
  link.fromStory('earth1_calm', true)
  assert.equal(sent.length, 3)
  // removed in the world: a boolean goes as false
  store.remove('earth1_righted')
  assert.deepEqual(sent.at(-1), ['earth1_righted', false])
  // a name outside writes never goes
  store.set('other_thing', 1)
  assert.equal(sent.length, 4)
  link.dispose()
})

test('the registry row lists what the adapter reads and writes', () => {
  const file = fileURLToPath(new URL('../../inklet/finkapp/apps/goose.jsonld', import.meta.url))
  const row = JSON.parse(fs.readFileSync(file, 'utf8'))
  assert.deepEqual(row.variables.read, [...GOOSE_READS])
  assert.deepEqual(row.variables.write, [...GOOSE_WRITES])
  assert.deepEqual(row.variables.keep, [...GOOSE_KEEPS])
  for (const n of GOOSE_KEEPS) assert.ok(GOOSE_READS.includes(n) && GOOSE_WRITES.includes(n), n)
  assert.deepEqual(row.args, ['place'])
  for (const c of ['vars:read', 'vars:write', 'story:steer', 'pod:read', 'pod:write']) assert.ok(row.capabilities.includes(c), c)
})

test('Drift City: its places and destinations are story places; goose and Drift tags drive #titancity', () => {
  const titan = STORY_PLACES.filter((p) => p.body === 'titan')
  assert.equal(titan.length, 54 + 12) // titan-places.json (Drift's addresses and rooms) and the destinations
  for (const id of ['market_1', 'cold_tap', 'warmhouse_club', 'glade', 'kraken', 'sotra']) assert.equal(storyPlace(id)?.body, 'titan', id)
  // the city's centre is 58 N 42 E (titan-terrain.js); an address is within a few km of it
  const m = storyPlace('market_1').at
  assert.ok(Math.abs(m.lat - 58) < 0.3 && Math.abs(m.lon - 42) < 0.6, JSON.stringify(m))
  const { commands, skipped } = beatCommands([
    { tags: ['goose.place: market_1', 'goose.body: titan', 'goose.event: tour.short', 'goose.event: tour.nosuch'] },
    { tags: ['place: cold_tap', 'fly: ontario', 'time: dusk', 'time: teatime', 'place: atlantis', 'prop: lamp @ 10 @ 3 @ 0 @ 0.1 @ 1'] },
  ])
  assert.deepEqual(
    commands.map((c) => c.kind + ':' + (c.id ?? c.event ?? c.value)),
    ['place:market_1', 'body:titan', 'event:short', 'place:cold_tap', 'place:ontario', 'time:dusk'],
  )
  assert.equal(commands[3].link, '#titancity?place=cold_tap')
  assert.equal(skipped.length, 3, JSON.stringify(skipped))
  // arrival on Titan: Drift's looked-at point at an address
  assert.equal(placeAt({ globe: { body: 'titan' }, target: m, camera: { range: 20 } }), 'market_1')
  assert.equal(placeAt({ globe: { body: 'earth' }, target: m, camera: { range: 20 } }), null)
  // distances on Titan's radius: 30 m north of the address is still at it, 60 m is not
  const north = (d) => ({ lon: m.lon, lat: m.lat + (d / 2_575_000) * (180 / Math.PI) })
  assert.equal(placeAt({ globe: { body: 'titan' }, target: north(30), camera: { range: 20 } }), 'market_1')
  assert.equal(placeAt({ globe: { body: 'titan' }, target: north(60), camera: { range: 20 } }), null)
  assert.equal(EVENT_VARS['tour.done'], 'took_tour')
})

test("a Drift story's real beats (inkjs runtime, lamplighter.json) give Titan commands", async () => {
  const { readFileSync } = await import('node:fs')
  const { Story } = await import('../public/titan/ink/ink.js')
  const story = new Story(readFileSync(new URL('../public/titan/story/lamplighter.json', import.meta.url), 'utf8').replace(/^﻿/, ''))
  const places = new Set()
  const times = new Set()
  // play the first choices for a while: every beat's tags through beatCommands, as the runner sends them
  for (let beat = 0; beat < 40 && (story.canContinue || story.currentChoices.length); beat++) {
    const lines = []
    while (story.canContinue) {
      const text = story.Continue()
      lines.push({ text, tags: story.currentTags ?? [] })
    }
    for (const c of beatCommands(lines).commands) {
      if (c.kind === 'place') places.add(c.id)
      if (c.kind === 'time') times.add(c.value)
    }
    if (!story.currentChoices.length) break
    story.ChooseChoiceIndex(beat % story.currentChoices.length)
  }
  assert.ok(places.size >= 1, 'the story moves the view to Drift places')
  for (const id of places) assert.equal(storyPlace(id)?.body, 'titan', id)
  assert.ok(times.size >= 1, [...times].join())
})
