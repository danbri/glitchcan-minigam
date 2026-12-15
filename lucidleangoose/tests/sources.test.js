// The sources registry, the "i" and the Sources panel: docs/sources-and-credits-20261214.md.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { DOMParser } from '@xmldom/xmldom'
import {
  SOURCES,
  WORLD_SOURCES,
  creditStrip,
  declareSources,
  placeLayerSource,
  sourcesOf,
  visibleCredits,
} from '../src/engine/sources.js'

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8')

test('Sources: every world in worlds/index.js declares its sources', () => {
  const src = read('src/worlds/index.js')
  const ids = [...src.matchAll(/^\s*(?:\{ )?id: '([a-z]+)',/gm)].map((m) => m[1]).filter((id) => id !== 'riverside')
  // 12 since #arctic and #sparring became places in #moglob (placed scenes, 2026-12-15)
  assert.ok(ids.length >= 12, 'found ' + ids.length + ' worlds')
  for (const id of ids) {
    assert.ok(WORLD_SOURCES[id]?.length, 'world ' + id + ' has no sources')
  }
})

test('Sources: every source in use has a name, what it provides, a licence and an attribution', () => {
  const used = new Set([...Object.values(WORLD_SOURCES).flat(), 'copernicus-glo90', 'egm96', 'etopo2022', 'software'])
  for (const id of used) {
    const s = SOURCES[id]
    assert.ok(s, 'unknown source ' + id)
    assert.ok(s.name && s.provides, id + ' name and provides')
    assert.ok(s.licence?.name, id + ' licence')
    assert.ok(s.attribution, id + ' attribution')
    assert.ok(s.homepage, id + ' homepage')
  }
  // The exact credits that the licences and the londat register give.
  assert.equal(SOURCES.osm.attribution, '© OpenStreetMap contributors')
  assert.equal(SOURCES.osm.homepage, 'https://www.openstreetmap.org/copyright')
  assert.match(SOURCES['copernicus-glo90'].attribution, /© DLR e\.V\. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA; all rights reserved/)
  assert.match(SOURCES['ea-lidar'].attribution, /Contains public sector information licensed under the Open Government Licence v3\.0\./)
  assert.match(SOURCES['ghs-built-h'].attribution, /© European Union, 1995-2026, JRC/)
})

test('Sources: #moglob at its view, with terrain; the only visible credit is OpenStreetMap', () => {
  const world = { worldId: 'moglob' }
  declareSources(world, ['copernicus-glo90', 'egm96', 'etopo2022'])
  const ids = sourcesOf(world).map((s) => s.id)
  for (const id of ['moglob', 'osm', 'overture', 'microsoft-buildings', 'ghs-built-h', 'ea-lidar', 'ea-aerial', 'copernicus-glo90', 'egm96', 'etopo2022', 'software'])
    assert.ok(ids.includes(id), id)
  assert.deepEqual(visibleCredits(sourcesOf(world)), [{ text: '© OpenStreetMap', url: 'https://www.openstreetmap.org/copyright' }])
  assert.match(creditStrip(sourcesOf(world)), /© OpenStreetMap contributors · © Overture Maps Foundation/)
  assert.throws(() => declareSources(world, ['nope']), /unknown source nope/)
  // A world with no OSM data keeps no text over the view.
  assert.deepEqual(visibleCredits(sourcesOf({ worldId: 'titancity' })), [])
})

test('Sources: a place layer from its manifest; no licence is never invented', () => {
  const s = placeLayerSource({ id: 'riverside-south', label: 'Proposed buildings', note: 'Indicative geometry, not measured or approved', credit: 'Model: Moglob procedural proposal export', items: [{ status: 'proposal' }] })
  assert.equal(s.licence.name, 'Licence to be confirmed by the owner')
  assert.deepEqual(s.status, ['proposal'])
  const world = { worldId: 'moglob', placeLayers: { list: () => [{ id: 'riverside-south', label: 'Proposed buildings', on: true, statuses: ['proposal'], credit_text: 'Model: x', licence: null }] } }
  const layer = sourcesOf(world).find((x) => x.id === 'place:riverside-south')
  assert.equal(layer.attribution, 'Model: x')
  assert.equal(layer.licence.name, 'Licence to be confirmed by the owner')
})

test('Sources: no credit text is drawn over the view in the world code', () => {
  for (const p of ['src/worlds/moglob.js', 'src/worlds/titan-city.js', 'src/engine/place-layers-scene.js']) {
    const src = read(p)
    assert.doesNotMatch(src, /moglob-credit|place-credit|creditElement|function creditLine/, p)
  }
  assert.match(read('src/worlds/moglob.js'), /declareSources\(world, \['copernicus-glo90', 'egm96', 'etopo2022'\]\)/)
})

test('Sources panel: a real button with a name, and a dialog with a heading, a list and a close button', () => {
  const doc = new DOMParser().parseFromString(read('index.html'), 'text/html')
  const button = doc.getElementById('sources-info')
  assert.equal(button.tagName.toLowerCase(), 'button')
  assert.equal(button.getAttribute('type'), 'button')
  assert.equal(button.getAttribute('aria-label'), 'Sources and credits')
  assert.equal(button.getAttribute('aria-haspopup'), 'dialog')
  assert.equal(button.getAttribute('aria-controls'), 'sources-panel')
  const dialog = doc.getElementById('sources-panel')
  assert.equal(dialog.tagName.toLowerCase(), 'dialog')
  const title = doc.getElementById(dialog.getAttribute('aria-labelledby'))
  assert.equal(title.tagName.toLowerCase(), 'h2')
  assert.equal(dialog.getElementsByTagName('ul').length, 1)
  const close = [...dialog.getElementsByTagName('button')].find((b) => b.hasAttribute('data-close'))
  assert.equal(close.getAttribute('aria-label'), 'Close sources')
  assert.equal(doc.getElementById('credit'), null)
  // 44 by 44 CSS px targets and reduced motion.
  const css = read('src/sources-panel.css')
  assert.match(css, /#sources-info \{[^}]*min-width: 44px;[^}]*min-height: 44px;/)
  assert.match(css, /prefers-reduced-motion: no-preference/)
  // Items are headings and list items; focus goes back to the "i".
  const js = read('src/sources-panel.js')
  assert.match(js, /el\('li', \{ class: 'source' \}\)/)
  assert.match(js, /el\('h3', \{\}, s\.name\)/)
  assert.match(js, /addEventListener\('close', \(\) => button\.focus\(\)\)/)
  assert.match(js, /const FOLD_MS = 5000/)
})
