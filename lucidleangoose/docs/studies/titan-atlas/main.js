import { nightMarket } from './market.js'
import { planetGPU } from '../../../src/engine/planet-gpu.js'
import { driftLots } from '../../../src/worlds/drift-splat-sites.js'
import { bind } from './controls.js'
import { locate, sites, Pilot, landingAt } from './pilot.js'
const canvas = document.querySelector('canvas')
const query = new URLSearchParams(location.search)
let site = locate(query),
  pending,
  loading = false
const names = [
  'Terrain',
  'Stone',
  'Ice',
  'Tower',
  'Drum',
  'Dome',
  'Spire',
  'Turret',
  'Squibb',
  'Parkie',
  'Lantern',
  'Trunk',
  'Settler',
  'Android',
  'Architecture',
]
let gpu,
  pilot,
  reading,
  lastFrame,
  dirty = true,
  jumped = true,
  failed = false,
  serial = 0
const act =
  (fn) =>
  (...args) => {
    if (!pilot || loading || pending) return
    fn(...args)
    dirty = true
    serial++
  }
function select(point, view) {
  if (!point || loading || pending) return
  pending = { point, view }
  serial++
  dirty = true
}
function centre(view) {
  select(landingAt(site, pilot.frame(), 0.5, 0.5, 1, 1), view)
}
async function change({ point, view }) {
  loading = true
  const coords = new URLSearchParams({ lat: point.lat.toFixed(8), lon: point.lon.toFixed(8) })
  const next = locate(coords)
  const previous = pilot
  const sample = await gpu.relocate(next)
  site = next
  pilot = new Pilot(site, sample)
  if (view === 'free') pilot.rebase(previous)
  else if (view === 'tour' && site.mode === 6) {
    pilot.jump('land')
    coords.set('view', 'land')
  } else if (view === 'tour') {
    pilot.tour()
    coords.set('tour', '1')
  } else {
    pilot.jump(view)
    coords.set('view', view)
  }
  history.replaceState(null, '', '?' + coords)
  ui.destination(site)
  jumped = true
  loading = false
  dirty = true
  pending = null
}
const turn = act((x, y) => {
  pilot.turn(x, y)
  // A spin is a circular orbit. Its straight chord can pass inside Titan.
  if (pilot.orbitRight) jumped = true
})
const ui = bind({
  title: site.name,
  sites,
  pick: (x, y) => {
    if (!lastFrame || !pilot || pilot.view !== 'orbit') return
    const box = canvas.getBoundingClientRect()
    const point = landingAt(
      site,
      lastFrame,
      ((x - box.left) * canvas.width) / box.width,
      ((y - box.top) * canvas.height) / box.height,
      canvas.width,
      canvas.height,
    )
    select(point, 'tour')
  },
  jump: act((view) => {
    if (pilot.orbitRight && view !== 'orbit') return centre(view)
    pilot.jump(view)
    jumped = true
  }),
  tour: act(() => {
    if (site.mode === 6 && !pilot.run && pilot.eye.length() < 125) {
      still = !still
      return
    }
    if (pilot.orbitRight) return centre('tour')
    if (pilot.run) pilot.run.pause(!pilot.run.paused)
    else {
      pilot.tour()
      jumped = true
    }
  }),
  takeover: act(() => pilot.stop()),
  turn,
  move: act((...args) => pilot.move(...args, reading)),
})
function fail(e) {
  failed = true
  console.error(e)
  ui.fail(e)
}
let clock = 0,
  scale = 1
function resize() {
  const ratio = Math.min(devicePixelRatio, Math.sqrt(1600000 / (innerWidth * innerHeight))) * scale
  const w = Math.floor(innerWidth * ratio),
    h = Math.floor(innerHeight * ratio)
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w
    canvas.height = h
  }
}
async function draw() {
  const token = serial
  const pose = pilot.frame()
  pose.time = elapsed
  const from = jumped || !lastFrame ? pose.eye : lastFrame.eye
  const probe = await gpu.sense(pose, from)
  if (token !== serial) {
    // While a drag is still arriving, present the most recent completed
    // candidate, but never advance the sensor state for a stale pose.
    if (!probe.blocked && !pending) gpu.render(pose, probe.altitude)
    return
  }
  if (!jumped && probe.blocked) {
    pilot.stop()
    pilot.eye.fromArray(from)
    pilot.target.copy(pilot.eye).add(pilot.eye.clone().fromArray(pose.fw))
  } else {
    reading = probe
    lastFrame = pose
  }
  jumped = false
  gpu.render(lastFrame, reading.altitude)
  const sense =
    reading.object === 15
      ? 'Clear ahead'
      : (site.mode === 6 && reading.object === 7 ? 'Ana' : names[reading.object] || 'Surface') +
        ' · ' +
        reading.range.toFixed(2) +
        ' m'
  ui.update({
    mode: !pilot.run ? 'free' : pilot.run.paused ? 'paused' : 'tour',
    market: site.mode === 6 && !pilot.run && pilot.eye.length() < 125,
    still,
    view: pilot.view,
    altitude: reading.altitude,
    sense,
  })
}
let still = query.has('time') || matchMedia('(prefers-reduced-motion: reduce)').matches
let elapsed = Number(query.get('time')) || 0
async function tick(now) {
  if (failed) return
  const dt = Math.min(0.12, Math.max(0, (now - clock) / 1000))
  clock = now
  ui.poll(dt)
  if (site.mode === 6 && !still && !document.hidden && pilot.eye.length() < 125 && !pilot.run?.paused) {
    elapsed += dt
    dirty = true
  }
  if (!pending && dirty && !pilot.run && !pilot.view) select(pilot.nextChart(), 'free')
  if (pending) await change(pending)
  if (pilot.run && !pilot.run.paused) {
    pilot.update(dt)
    dirty = true
  }
  if (dirty) {
    if (gpu.stats.frames > 2 && dt > 0.049) scale = Math.max(0.62, scale - 0.03)
    if (dt < 0.019) scale = Math.min(1, scale + 0.01)
    dirty = false
    resize()
    await draw()
  }
  requestAnimationFrame((t) => tick(t).catch(fail))
}
async function main() {
  gpu = await planetGPU(canvas, site, driftLots(), fail, nightMarket)
  reading = await gpu.relocate(site)
  pilot = new Pilot(site, reading)
  pilot.jump(query.get('view') || 'land')
  if (query.get('tour') === '1' && site.mode !== 6) pilot.tour()
  window.onresize = () => (dirty = true)
  window.atlas = {
    get site() {
      return site
    },
    get pilot() {
      return pilot
    },
    gpu,
    turn,
    get reading() {
      return reading
    },
    jump: act((name) => {
      pilot.jump(name)
      jumped = true
    }),
    redraw() {
      dirty = true
    },
  }
  await tick(performance.now())
}
main().catch(fail)
