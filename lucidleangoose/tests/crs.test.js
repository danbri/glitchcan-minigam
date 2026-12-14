import test from 'node:test'
import assert from 'node:assert/strict'
import { bngToWgs84, crsId, gridToOsgb36, osgb36ToGrid, wgs84ToBng } from '../src/engine/crs.js'
import { DOCKLANDS, localFrame } from '../src/engine/geo-frame.js'

test('crs names and aliases', () => {
  assert.equal(crsId(undefined), 'EPSG:4326')
  assert.equal(crsId('wgs_84'), 'EPSG:4326')
  assert.equal(crsId('BNG'), 'EPSG:27700')
  assert.equal(crsId('local'), 'local')
  assert.equal(crsId('EPSG:9999'), null)
})

test('National Grid projection matches the Ordnance Survey worked example', () => {
  // OS "A guide to coordinate systems in Great Britain", Annex C: Caister water tower.
  const lat = 52 + 39 / 60 + 27.2531 / 3600,
    lon = 1 + 43 / 60 + 4.5177 / 3600
  const g = osgb36ToGrid(lon, lat)
  assert.ok(Math.abs(g.easting - 651409.903) < 0.001, String(g.easting))
  assert.ok(Math.abs(g.northing - 313177.27) < 0.001, String(g.northing))
  const back = gridToOsgb36(651409.903, 313177.27)
  assert.ok(Math.abs(back.lat - lat) < 1e-8 && Math.abs(back.lon - lon) < 1e-8)
})

test('WGS 84 <-> British National Grid round trip and Helmert accuracy at One Canada Square', () => {
  const o = DOCKLANDS.origin
  const g = wgs84ToBng(o.lon, o.lat, o.h)
  // The origin is E 537550 N 180300; the Helmert transformation is good to about 5 m.
  assert.ok(Math.hypot(g.easting - 537550, g.northing - 180300) < 5)
  const w = bngToWgs84(g.easting, g.northing, o.h)
  assert.ok(Math.abs(w.lon - o.lon) < 1e-7 && Math.abs(w.lat - o.lat) < 1e-7)
})

test('the scene frame agrees with the National Grid relation within the Helmert error out to 40 km', () => {
  const f = localFrame(DOCKLANDS)
  for (const [dE, dN] of [
    [3000, 0],
    [-5000, 3000],
    [0, -20000],
    [28000, 28000],
  ]) {
    const w = bngToWgs84(537550 + dE, 180300 + dN, DOCKLANDS.origin.h)
    const p = f.toLocal(w.lon, w.lat, DOCKLANDS.origin.h)
    assert.ok(Math.hypot(p[0] - dE, -p[2] - dN) < 5, dE + ',' + dN)
  }
})
