import { Vector3 } from 'three/src/math/Vector3.js'
import { flyCamera } from '../../../src/engine/flight-run.js'
import { flatFrame } from '../../../src/engine/flight.js'
import { lensScale } from '../../../src/engine/planet-gpu.js'
import { RADIUS } from '../titan-flight/plan.js'
import { frameAt, TITAN_DESTINATIONS, lon180 } from '../../../src/worlds/titan-sites.js'
import { HALL } from '../../../src/worlds/drift-splat-sites.js'

const rad = Math.PI / 180
export const sites = [
  { id: 'drift', name: 'Drift City', ...HALL, mode: 3 },
  { id: 'grove', name: 'Lantern Grove', lat: -61, lon: -18, mode: 5 },
  { id: 'aster', name: 'Aster Vale', lat: -67, lon: -17, mode: 4 },
  { id: 'market', name: 'Orchid Walk', lat: 57.998922724165396, lon: 41.990720706793816, mode: 6 },
  ...TITAN_DESTINATIONS.map((d) => ({
    ...d,
    mode: d.type < 3 ? 2 : d.type === 7 ? 4 : d.type === 4 ? 5 : 1,
  })),
]
export function locate(query) {
  let s = sites.find((x) => x.id === query.get('site')) ?? sites[2]
  if (query.has('lat') && query.has('lon')) {
    const lat = Number(query.get('lat')),
      lon = lon180(Number(query.get('lon')))
    if (Number.isFinite(lat + lon) && Math.abs(lat) <= 90) {
      s = { name: lat.toFixed(2) + '°, ' + lon.toFixed(2) + '°', lat, lon, mode: 1, id: 'custom' }
      const point = new Vector3().setFromSphericalCoords(1, (90 - lat) * rad, lon * rad)
      const region = sites.find(
        (t) =>
          point.distanceTo(new Vector3().setFromSphericalCoords(1, (90 - t.lat) * rad, t.lon * rad)) <
          0.00005,
      )
      if (region) s = region
    }
  }
  const lat = s.lat * rad,
    l = Math.abs(s.lat) === 90 ? 0 : s.lon * rad
  const { E, U, N } = frameAt([Math.cos(lat) * Math.cos(l), Math.sin(lat), Math.cos(lat) * Math.sin(l)])
  return { ...s, U, E, S: N.map((x) => -x) }
}
// Pick the same unit sphere as heavens(). Use the submitted pose so a
// queued navigation event cannot shift a landing point under the finger.
export function landingAt(site, frame, x, y, w, h) {
  const f = lensScale(w, h)
  const ray = new Vector3(...frame.fw)
    .addScaledVector(new Vector3(...frame.rt), ((2 * x - w) / h) * f)
    .addScaledVector(new Vector3(...frame.up), (1 - (2 * y) / h) * f)
    .normalize()
  const o = new Vector3(...frame.eye).sub(origin).divideScalar(RADIUS)
  const b = o.dot(ray)
  const disc = 1 - o.clone().cross(ray).lengthSq()
  if (disc < 0 || b >= 0) return null
  const hit = o.addScaledVector(ray, -b - Math.sqrt(disc)).normalize()
  const point = new Vector3(...site.U)
    .multiplyScalar(hit.y)
    .addScaledVector(new Vector3(...site.E), hit.x)
    .addScaledVector(new Vector3(...site.S), hit.z)
  return {
    lat: Math.atan2(point.y, Math.hypot(point.x, point.z)) / rad,
    lon: lon180(Math.atan2(point.z, point.x) / rad),
  }
}
export function stopsFor(site, sample) {
  const city = site.mode === 3
  const stops = {
    orbit: { eye: [0, 5380000, 865000], target: [0, 0, 0] },
    rim: { eye: [0, 238, 526], target: [0, 10, 0] },
    land: { eye: [0, sample.landing + 8.7, 44], target: [0, 8, 0] },
    cave: { eye: [-2.1, 4, 8], target: [1, 5, -10] },
    exit: { eye: [0, 5, -25], target: [0, 3, -35] },
    ground: { eye: [0, sample.bed + 0.34, -33], target: [0.13, sample.bed - 0.1, -35] },
  }
  if (site.mode === 6) {
    stops.land = { eye: [0, 1.22, 9.05], target: [-0.2, 2.39, -1] }
    stops.ground = { eye: [-4.03, 1.53, 5.26], target: [0.39, 2.15, 0.13] }
    stops.gate = { eye: [-0.1, 1.255, 6.36], target: [0.21, 1.79, 0.36] }
    stops.lanterns = { eye: [-1.4, 3.91, 12.84], target: [0, 3.71, 0] }
    stops.ana = { eye: [0.08, 1.46, 2.78], target: [-0.89, 1.535, 2.76] }
    stops.flight = { eye: [2.13, 1.35, 4.21], target: [-0.89, 0.72, 2.78] }
    stops.people = { eye: [0.1, 1.47, 0.48], target: [-2.3, 1.35, 1.47] }
  } else if (city) {
    stops.land = { eye: [0, 62, 303], target: [0, 35, 0] }
    stops.ground = { eye: [0, 2.6, 177], target: [0, 23, 0] }
  } else if (site.mode === 5 || site.mode === 2) {
    stops.land = { eye: [0, sample.landing + 6, 44], target: [0, 5, 0] }
    stops.ground = { eye: [0, 1.8, 0], target: [0, 3, -19] }
  }
  return stops
}
const origin = new Vector3(0, -RADIUS, 0)
export class Pilot {
  constructor(site, sample) {
    this.site = site
    this.datum = sample.datum ?? 0
    this.stops = stopsFor(site, sample)
    this.eye = new Vector3()
    this.target = new Vector3()
    this.object = { position: this.eye }
    this.motion = { token: 0 }
    this.clock = 0
    this.jump('land')
  }
  get direction() {
    return this.target.clone().sub(this.eye).normalize()
  }
  get up() {
    return this.eye.clone().sub(origin).normalize()
  }
  get right() {
    if (this.orbitRight) return this.orbitRight.clone()
    const r = this.direction.cross(this.up)
    return r.lengthSq() < 1e-14 ? new Vector3(1, 0, 0) : r.normalize()
  }
  frame() {
    return {
      eye: this.eye.toArray(),
      fw: this.direction.toArray(),
      rt: this.right.toArray(),
      up: this.right.cross(this.direction).toArray(),
    }
  }
  jump(name) {
    this.stop()
    this.view =
      Object.hasOwn(this.stops, name) && (!['exit', 'cave'].includes(name) || this.site.mode === 4)
        ? name
        : 'land'
    this.eye.fromArray(this.stops[this.view].eye)
    this.target.fromArray(this.stops[this.view].target)
  }
  turn(dx, dy) {
    if (this.view === 'orbit') {
      // Rotate the camera around Titan. Carry the screen axes through
      // the polar singularities instead of rebuilding them from latitude.
      const right = this.right
      const vertical = right.clone().cross(this.target.clone().sub(origin)).normalize()
      const rotate = (v) => v.applyAxisAngle(right, -dy).applyAxisAngle(vertical, dx)
      for (const p of [this.eye, this.target]) rotate(p.sub(origin)).add(origin)
      this.orbitRight = rotate(right).normalize()
      return
    }
    if (this.run) {
      this.run.look(dx, dy)
      this.run.release()
      return
    }
    const a = Math.asin(Math.max(-1, Math.min(1, this.direction.dot(this.up))))
    const pitch = Math.max(-1.55, Math.min(1.55, a + dy))
    const d = this.direction.applyAxisAngle(this.right, pitch - a).applyAxisAngle(this.up, -dx)
    this.target.copy(this.eye).addScaledVector(d, Math.max(1, Math.abs(this.eye.y) * 0.4))
  }
  // Free flight can leave the tangent map in any direction. Above the
  // horizon a larger patch is adequate. Do not chase the camera every frame.
  nextChart() {
    const r = this.eye.clone().sub(origin)
    r.y += this.datum
    if (r.y >= 0 && Math.hypot(r.x, r.z) < Math.max(16000, 0.5 * (r.length() - RADIUS))) return null
    const w = new Vector3(...this.site.U)
      .multiplyScalar(r.y)
      .addScaledVector(new Vector3(...this.site.E), r.x)
      .addScaledVector(new Vector3(...this.site.S), r.z)
    return { lat: Math.atan2(w.y, Math.hypot(w.x, w.z)) / rad, lon: Math.atan2(w.z, w.x) / rad }
  }
  // Change tangent frame without changing the camera in Titan-fixed space.
  rebase(other) {
    const convert = (v) => {
      const w = new Vector3(...other.site.U)
        .multiplyScalar(v.y)
        .addScaledVector(new Vector3(...other.site.E), v.x)
        .addScaledVector(new Vector3(...other.site.S), v.z)
      return new Vector3(...[this.site.E, this.site.U, this.site.S].map((a) => w.dot(new Vector3(...a))))
    }
    this.stop()
    const r = other.eye.clone().sub(origin)
    r.y += other.datum
    this.eye.copy(convert(r)).add(origin)
    this.eye.y -= this.datum
    this.target
      .copy(this.eye)
      .addScaledVector(convert(other.direction), Math.max(1, other.target.distanceTo(other.eye)))
  }
  shift(delta) {
    this.eye.add(delta)
    this.target.add(delta)
  }
  move(forward, side, lift, dt, boost, probe) {
    this.stop()
    const unit = this.direction
      .multiplyScalar(forward)
      .addScaledVector(this.right, side)
      .addScaledVector(this.up, lift)
    const length = Math.min(1, unit.length()) * dt * boost * (1.53 + 0.91 * Math.max(0.01, probe.altitude))
    // Limit large advances near solid objects. A separate GPU segment test
    // admits short escape moves, including movement parallel to a contact.
    const cap = Math.max(0.055, Math.min(probe.step, 2000000))
    this.shift(unit.normalize().multiplyScalar(Math.min(length, cap)))
  }
  stop() {
    this.orbitRight = null
    this.queue = []
    this.next = null
    this.run?.stop()
    this.run = null
    this.view = null
  }
  tour() {
    this.jump('orbit')
    this.view = null
    this.queue = [
      ['rim', 10],
      ['land', 6],
      ...(this.site.mode === 4
        ? [
            ['cave', 6],
            ['exit', 6],
          ]
        : []),
      ['ground', 5],
    ]
    this.leg()
  }
  leg() {
    if (!this.queue.length) {
      this.next = null
      this.run = null
      this.view = 'ground'
      return
    }
    const [name, duration_s] = this.queue.shift()
    this.run = flyCamera(this, this.stops[name], {
      frame: { frame: flatFrame(), s: 1 },
      style: 'direct',
      gaze: 'direct',
      duration_s,
      clearance_m: 0.1,
      now: () => this.clock,
      raf: (cb) => {
        this.next = cb
      },
    })
  }
  update(dt) {
    if (!this.run) return
    this.clock += dt * 1000
    this.next?.()
    if (this.motion.status === 'arrived') this.leg()
  }
}
