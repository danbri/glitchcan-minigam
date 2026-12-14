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

test('IAU_2015:60600: Titan names, body registry and the sphere as registered', async () => {
  const { BODIES, CRS, bodyOfCrs, bodyFixed, fromBodyFixed, greatCircle, bearingTo, azElAt } = await import(
    '../src/engine/crs.js'
  )
  for (const name of ['IAU_2015:60600', 'titan', 'iau_2015:60600', 'IAU:60600']) assert.equal(crsId(name), 'IAU_2015:60600')
  assert.equal(CRS['IAU_2015:60600'].body, 'titan')
  assert.equal(bodyOfCrs('wgs84').id, 'earth')
  assert.equal(bodyOfCrs('bng').id, 'earth')
  assert.equal(bodyOfCrs('titan').id, 'titan')
  assert.equal(bodyOfCrs('local'), null)
  // The sphere of IAU_2015:60600 in the PROJ 9 database is 2,575,000 m; the Cassini mean radius is 2,574.73 km.
  assert.equal(BODIES.titan.radius_m, 2575000)
  assert.equal(BODIES.titan.measured_mean_radius_m, 2574730)
  // Round trip, body-fixed axes (X to 0 N 0 E, Y to 0 N 90 E, Z north).
  const p = bodyFixed(42, 58, 120, BODIES.titan)
  assert.ok(Math.abs(Math.hypot(...p) - 2575120) < 1e-6)
  const back = fromBodyFixed(p, BODIES.titan)
  assert.ok(Math.abs(back.lon - 42) < 1e-12 && Math.abs(back.lat - 58) < 1e-12 && Math.abs(back.h - 120) < 1e-6)
  assert.deepEqual(
    bodyFixed(90, 0, 0, BODIES.titan).map((v) => Math.round(v)),
    [0, 2575000, 0],
  )
  // Drift City's anchor 58 N 318 W is 58 N 42 E; 5 km north is 5 km of arc (the drift-city skill, "Coordinates").
  const dLat = (5000 / 2575000) * (180 / Math.PI)
  assert.ok(Math.abs(greatCircle(42, 58, 42, 58 + dLat, BODIES.titan) - 5000) < 1e-6)
  assert.ok(Math.abs(bearingTo(42, 58, 42, 58 + dLat)) < 1e-9)
  // 5 km east at 58 N is 0.210 degrees of longitude.
  const dLon = (5000 / (2575000 * Math.cos((58 * Math.PI) / 180))) * (180 / Math.PI)
  assert.ok(Math.abs(dLon - 0.21) < 0.001)
  // Saturn (the +X axis) from Drift City: low in the south-west.
  const s = azElAt([1, 0, 0], 42, 58)
  assert.ok(s.azimuth_deg > 220 && s.azimuth_deg < 232 && s.elevation_deg > 20 && s.elevation_deg < 26, JSON.stringify(s))
})
