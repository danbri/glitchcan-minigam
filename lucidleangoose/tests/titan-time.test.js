// The titan-utc time system (src/engine/titan-time.js). Reference values from
// Astronomy Engine 2.1 (npm astronomy-engine; HelioVector and RotationAxis of
// Saturn, computed once in a scratch folder and written here), so the test
// needs no network and no extra package.
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  SATURN_YEAR_DAYS,
  TITAN_ORBIT,
  TITAN_SOLAR_DAY_DAYS,
  saturnHelio,
  titanSky,
  titanSkyAt,
} from '../src/engine/titan-time.js'

const angle = (a, b) =>
  (Math.acos(
    Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / Math.hypot(...a) / Math.hypot(...b)),
  ) *
    180) /
  Math.PI

test('Saturn about the Sun: within 0.2 degree of Astronomy Engine (km, ICRF)', () => {
  const ref = {
    '1995-03-01T00:00Z': [1395242251, -325522667, -194451072],
    '2009-08-11T00:00Z': [-1401175635, 123824668, 111343365],
    '2017-05-24T00:00Z': [-168000076, -1384457869, -564606505],
    '2026-12-14T12:00Z': [1368706299, 321972156, 74066447],
    '2045-01-01T00:00Z': [-669880511, -1243395520, -484671990],
  }
  for (const [iso, v] of Object.entries(ref)) {
    const s = saturnHelio(Date.parse(iso))
    assert.ok(angle(s, v) < 0.2, iso + ' ' + angle(s, v))
    assert.ok(Math.abs(Math.hypot(...s) / Math.hypot(...v) - 1) < 0.003, iso)
  }
})

test("Saturn's seasons: equinoxes and solstices within 0.1 degree", () => {
  // The Sun's latitude over Saturn's equator, Astronomy Engine: 2009-08-11 0.003, 2017-05-24 26.732,
  // 2025-05-06 0.009, 2002-10-01 -26.727 degrees.
  for (const [iso, lat] of [
    ['2009-08-11T00:00Z', 0.003],
    ['2017-05-24T00:00Z', 26.732],
    ['2025-05-06T00:00Z', 0.009],
    ['2002-10-01T00:00Z', -26.727],
  ]) {
    const s = titanSky(Date.parse(iso))
    assert.ok(Math.abs(s.saturn_season_deg - lat) < 0.1, iso + ' ' + s.saturn_season_deg)
    // Titan's equator is 0.3 degree from Saturn's: its subsolar latitude follows the season.
    assert.ok(Math.abs(s.subsolar_lat_deg - lat) < 0.4, iso + ' ' + s.subsolar_lat_deg)
  }
})

test("Titan's day: 15.945 days a turn, 15.97 days sun to sun, Saturn's year 29.45 years", () => {
  assert.ok(Math.abs(TITAN_ORBIT.sidereal_days - 15.9454) < 0.0001)
  assert.ok(Math.abs(TITAN_SOLAR_DAY_DAYS - 15.969) < 0.001)
  assert.ok(Math.abs(SATURN_YEAR_DAYS / 365.25 - 29.45) < 0.01)
  // One sidereal turn later the Sun is a little further east (Saturn moved on its orbit, about 0.5 degree), so the
  // subsolar longitude is larger: the solar day is longer than the turn.
  const t0 = Date.parse('2026-12-14T12:00Z')
  const a = titanSky(t0),
    b = titanSky(t0 + TITAN_ORBIT.sidereal_days * 864e5)
  const d = ((b.subsolar_lon_deg - a.subsolar_lon_deg + 540) % 360) - 180
  assert.ok(d > 0.4 && d < 0.6, String(d))
  // Half a turn later the Sun is on the other side.
  const h = titanSky(t0 + (TITAN_ORBIT.sidereal_days / 2) * 864e5)
  assert.ok(Math.abs(Math.abs(((h.subsolar_lon_deg - a.subsolar_lon_deg + 540) % 360) - 180) - 180) < 1)
})

test('The sky of Drift City (58 N 42 E): Saturn fixed in the south-west, the Sun rising and setting', () => {
  const t0 = Date.parse('2026-12-14T12:00Z')
  const r = titanSkyAt(t0, 42, 58)
  assert.deepEqual(
    r.saturn,
    [1, 0, 0].map((v, i) => (i === 0 ? 1 : r.saturn[i])),
  )
  assert.ok(
    Math.abs(r.saturn_azimuth_deg - 226.7) < 0.2 && Math.abs(r.saturn_elevation_deg - 23.2) < 0.2,
  )
  let up = 0,
    down = 0
  for (let k = 0; k < 64; k++) {
    const s = titanSkyAt(t0 + (k / 64) * TITAN_SOLAR_DAY_DAYS * 864e5, 42, 58)
    assert.ok(s.saturn_elevation_deg > 23 && s.saturn_elevation_deg < 23.4)
    if (s.sun_elevation_deg > 0) up++
    else down++
    assert.ok(s.local_solar_hour >= 0 && s.local_solar_hour < 24)
  }
  // In northern winter (the Sun 9 degrees south) a place at 58 N has a short day.
  assert.ok(up > 10 && down > up, up + ' ' + down)
  // Local noon: the Sun due south and highest.
  const noon = titanSkyAt(t0, r.subsolar_lon_deg, 58)
  assert.ok(Math.abs(noon.local_solar_hour - 12) < 1e-9)
  assert.ok(Math.abs(noon.sun_azimuth_deg - 180) < 0.5, String(noon.sun_azimuth_deg))
  assert.ok(Math.abs(noon.sun_elevation_deg - (90 - 58 + r.subsolar_lat_deg)) < 0.1)
  assert.throws(() => titanSky(NaN), RangeError)
})
