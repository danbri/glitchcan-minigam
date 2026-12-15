// Squibb's home of fire (docs/squibb-chamber-20261215.md): the cave's emitter levels, the volcanic ground cover
// round the crater and the field program's size limit. No browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import { CAVE_NITS, EMITTERS, caveRadiance } from '../src/engine/emissive.js'
import { coverColour } from '../src/engine/terrain.js'
import { compileField } from '../src/engine/field-program.js'
import fs from 'node:fs'

test('Cave emitters: lava and embers in units of the cave level', () => {
  assert.ok(EMITTERS.lava.nits > 0 && EMITTERS.lava.from)
  const lava = caveRadiance('lava'),
    ember = caveRadiance('ember')
  assert.ok(lava > 1 && lava < 10, 'lava ' + lava)
  assert.ok(ember > lava, 'an ember is hotter than the crusted pool')
  assert.ok(CAVE_NITS > 0)
  const doc = JSON.parse(fs.readFileSync(new URL('../public/places/stromboli-hearth.json', import.meta.url)))
  assert.ok(Math.abs(doc.channels.glow - lava) < 0.05, 'the scene file starts at the cave level')
})

test('Volcanic cover: bare high ground is dark scoria, ash near a vent, olive low down', () => {
  const cover = { ground: 'volcanic', bare_above_m: 400 }
  const vent = { lon: 15.211, lat: 38.7937, radius_m: 45 }
  const low = new Float32Array(3),
    high = new Float32Array(3),
    ash = new Float32Array(3)
  coverColour(cover, 100, 0.1, 15.2, 38.8, [vent], low, 0)
  coverColour(cover, 800, 0.1, 15.215, 38.79, [vent], high, 0)
  coverColour(cover, 800, 0.1, vent.lon, vent.lat + 0.0003, [vent], ash, 0)
  assert.ok(low[1] > low[0], 'low ground keeps the green of groundColour')
  assert.ok(Math.max(...high) <= 0.11 && high[0] >= high[2], 'bare ground: dark, warm grey')
  assert.ok(ash[0] < high[0], 'ash round the vent is darker')
})

test('Field program: lod.minPixels is read, and defaults to 0', () => {
  const doc = JSON.parse(fs.readFileSync(new URL('../public/places/stromboli-hearth.json', import.meta.url)))
  assert.equal(compileField(doc).minPixels, 1.5)
  assert.equal(compileField({ ...doc, lod: undefined }).minPixels, 0)
})
