import test from 'node:test'
import assert from 'node:assert/strict'
import {
  TIME_SYSTEMS,
  LIGHTING,
  solarPosition,
  lookFromSun,
  readTime,
  fromWall,
  zoneOffsetMs,
  checkZone,
  isoUtc,
  TimeRefusal,
} from '../src/engine/time-systems.js'

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, what + ': ' + a + ' vs ' + b)

test('solar position: Meeus example 25.a (1992 October 13.0 TD)', () => {
  // Apparent declination -7.78507 deg, apparent right ascension 13h 13m 31.4s = 198.38083 deg.
  // TD - UT was about 59 s in 1992.
  const s = solarPosition(Date.UTC(1992, 9, 13) - 59000, 0, 0)
  near(s.declination_deg, -7.78507, 0.005, 'declination')
  near(s.right_ascension_deg, 198.38083, 0.005, 'right ascension')
})

test('solar position: NREL SPA worked example (Reda and Andreas 2004)', () => {
  // 2003-10-17 12:30:30 at UTC-7, lat 39.742476, lon -105.1786: topocentric zenith 50.11162 deg
  // (with refraction at 820 mbar, about 0.017 deg) and azimuth 194.34024 deg.
  const s = solarPosition(Date.UTC(2003, 9, 17, 19, 30, 30), -105.1786, 39.742476)
  near(90 - s.elevation_deg, 50.11162, 0.03, 'zenith')
  near(s.azimuth_deg, 194.34024, 0.02, 'azimuth')
})

test('solar position: Astronomy Engine values (geometric altitude, true azimuth)', () => {
  // Computed with Astronomy Engine 2.x (londat cwplans/docklands/vendor/astronomy.browser.min.js,
  // Horizon() with no refraction), 2026-12-14.
  const cases = [
    ['2026-06-21T12:00:00Z', -0.0195, 51.5049, 61.9295, 179.0769],
    ['2026-12-21T12:00:00Z', -0.0195, 51.5049, 15.0545, 180.4412],
    ['2026-12-14T15:45:00Z', -0.0195, 51.5049, -0.1095, 230.8444],
    ['2026-03-20T06:00:00Z', -0.0195, 51.5049, -1.2962, 88.6047],
    ['2026-09-23T18:30:00Z', -0.0195, 51.5049, -6.0791, 277.2065],
    ['2000-01-01T12:00:00Z', 0, 0, 66.9525, 178.0693],
    ['2026-07-01T03:00:00Z', 139.69, 35.69, 77.009, 195.4591],
    ['1990-04-19T00:00:00Z', 10, -40, -59.6363, 159.916],
  ]
  for (const [t, lon, lat, alt, az] of cases) {
    const s = solarPosition(Date.parse(t), lon, lat)
    near(s.elevation_deg, alt, 0.01, t + ' elevation')
    near(s.azimuth_deg, az, 0.03, t + ' azimuth')
  }
})

test('look from the sun: night below -6 degrees, dusk only where a world has it', () => {
  assert.equal(lookFromSun(20).look, 'day')
  assert.equal(lookFromSun(-7).look, 'night')
  assert.equal(lookFromSun(-3).look, 'day')
  assert.match(lookFromSun(-3).why, /day and night only/)
  assert.equal(lookFromSun(-3, ['day', 'dusk', 'night']).look, 'dusk')
  assert.equal(lookFromSun(5.9, ['day', 'dusk', 'night']).look, 'dusk')
})

test('wall clock and time zones (Intl, no rule tables)', () => {
  assert.equal(zoneOffsetMs(Date.UTC(2026, 6, 1), 'Europe/London'), 3600000)
  assert.equal(zoneOffsetMs(Date.UTC(2026, 0, 1), 'Europe/London'), 0)
  assert.equal(zoneOffsetMs(0, 'UTC+2'), 7200000)
  assert.equal(zoneOffsetMs(0, 'UTC-05:30'), -19800000)
  assert.equal(isoUtc(fromWall('2026-12-14T15:30', 'Europe/London')), '2026-12-14T15:30:00Z')
  assert.equal(isoUtc(fromWall('2026-06-21T13:00', 'Europe/London')), '2026-06-21T12:00:00Z')
  assert.equal(isoUtc(fromWall('2026-06-21', 'Europe/London')), '2026-06-21T11:00:00Z') // a date alone is noon
  // Clocks go back on 2026-10-25 at 02:00 BST: 01:30 happens twice; the first instant is taken.
  assert.equal(isoUtc(fromWall('2026-10-25T01:30', 'Europe/London')), '2026-10-25T00:30:00Z')
  // Clocks go forward on 2026-03-29 at 01:00 GMT: 01:30 does not exist; it moves on by the gap.
  assert.equal(isoUtc(fromWall('2026-03-29T01:30', 'Europe/London')), '2026-03-29T01:30:00Z')
  assert.equal(checkZone('Europe/Madrid'), 'Europe/Madrid')
  assert.equal(checkZone('utc+2'), 'UTC+2')
  assert.equal(checkZone('Mars/Olympus'), null)
})

test('readTime: iso8601 forms, lighting names, and refusals that name what is missing', () => {
  const london = { earth: true, time_zone: 'Europe/London' }
  const r = readTime({ time: '2026-12-14T15:30Z' }, london)
  assert.equal(r.time_system, 'iso8601')
  assert.equal(r.instant, Date.UTC(2026, 11, 14, 15, 30))
  assert.equal(r.wall_clock, '2026-12-14T15:30:00')
  assert.equal(
    readTime({ time: '2026-12-14T16:30+01:00' }, london).instant,
    Date.UTC(2026, 11, 14, 15, 30),
  )
  assert.equal(
    readTime({ time: '2026-12-14T10:30:15.5-0500' }, london).instant,
    Date.UTC(2026, 11, 14, 15, 30, 15, 500),
  )
  const wall = readTime({ time: '2026-07-01T09:00' }, london)
  assert.equal(wall.instant, Date.UTC(2026, 6, 1, 8))
  assert.match(wall.read_as, /wall-clock time of the place, zone Europe\/London/)
  assert.equal(
    readTime({ time: '2026-07-01T09:00', time_zone: 'UTC' }, london).instant,
    Date.UTC(2026, 6, 1, 9),
  )
  assert.equal(readTime({ time: 'now' }, london, 1234567890000).instant, 1234567890000)
  const look = readTime({ time: 'Night' }, london)
  assert.deepEqual(look, {
    time_system: 'lighting',
    value: 'night',
    instant: null,
    reason: 'a look, not an instant',
  })
  assert.equal(readTime({ time: 'snow', time_system: 'lighting' }, { earth: false }).value, 'snow')

  const refuses = (args, place, re) =>
    assert.throws(
      () => readTime(args, place),
      (e) => e instanceof TimeRefusal && re.test(e.message),
    )
  refuses({ time: 'dusk', time_system: 'iso8601' }, london, /a look, not an ISO 8601 time/)
  refuses({ time: '14 December 2026' }, london, /Not an ISO 8601 time/)
  refuses({ time: '2026-13-01T00:00Z' }, london, /Not a valid date/)
  refuses({ time: '2025-02-29T00:00Z' }, london, /Not a valid date/)
  refuses({ time: '2026-12-14T25:00' }, london, /Not an ISO 8601 time/)
  refuses({ time: 'now', time_zone: 'Nowhere/Land' }, london, /Unknown time_zone/)
  refuses({ time: '2026-12-14T15:30Z' }, { earth: false }, /not on Earth/)
  refuses(
    { time: 'Pangaea', time_system: 'geologic' },
    london,
    /geologic is known, but no world here has data for deep time/,
  )
  refuses({ time: 'year 3', time_system: 'titan-settler' }, london, /owner's answer on which Titan year/)
  refuses({ time: '2026-12-14T15:30Z', time_system: 'titan-utc' }, london, /this world is not on Titan/)
  refuses({ time: 'the night of the flood', time_system: 'narrative' }, london, /no story clock/)
  refuses({ time: 'now', time_system: 'stardate' }, london, /Unknown time_system/)
  refuses({ time: '' }, london, /Give a time/)
  assert.deepEqual(Object.keys(TIME_SYSTEMS), [
    'iso8601',
    'lighting',
    'geologic',
    'titan-utc',
    'titan-settler',
    'narrative',
  ])
  assert.deepEqual(LIGHTING, ['day', 'dusk', 'night', 'snow'])
})

test('readTime: titan-utc is the same ISO 8601 instant, read on Titan (no time zones there)', () => {
  const titan = { earth: false, titan: true }
  const t = readTime({ time: '2026-12-14T15:30Z' }, titan)
  assert.equal(t.time_system, 'titan-utc')
  assert.equal(t.instant, Date.UTC(2026, 11, 14, 15, 30))
  // A time without an offset is UTC on Titan.
  assert.equal(readTime({ time: '2026-12-14T15:30' }, titan).instant, Date.UTC(2026, 11, 14, 15, 30))
  assert.equal(readTime({ time: 'dusk' }, titan).time_system, 'lighting')
  assert.throws(() => readTime({ time: '2026-12-14T15:30Z', time_system: 'iso8601' }, titan), /titan-utc/)
  assert.ok(TIME_SYSTEMS['titan-utc'].implemented)
  assert.ok(!TIME_SYSTEMS['titan-settler'].implemented)
  assert.match(TIME_SYSTEMS['titan-settler'].missing, /owner's answer on which Titan year/)
})

