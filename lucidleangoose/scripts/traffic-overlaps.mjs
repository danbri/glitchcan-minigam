// Overlaps of the self-driving traffic (src/engine/traffic/) on the real Canary Wharf roads (Moglob's road tiles
// from a local clone), every car on the full near rules: oriented boxes 4.9 x 1.75 m (separating axes) every half
// second after a warm-up, pairs more than 3 m apart in height skipped (a tunnel under a street). Prints the count,
// the count within --near metres of the eye (One Canada Square), and where they were (roads, link lengths).
//   node scripts/traffic-overlaps.mjs [--cars 300] [--radius 600] [--seconds 40] [--warm 10] [--seed 5]
// Env: MOGLOB_DIR (default /home/user/moglob). Docs: docs/traffic-20261215.md; the traffic skill.
import { existsSync, readFileSync } from 'node:fs'
import { DOCKLANDS, localFrame } from '../src/engine/geo-frame.js'
import { localToGeodetic } from '../src/engine/terrain.js'
import { decodeRoads, roadKeys } from '../src/worlds/moglob-roads.js'
import { createLaneGraph } from '../src/engine/traffic/lanes.js'
import { createRoadStream } from '../src/engine/traffic/road-stream.js'
import { createTraffic } from '../src/engine/traffic/traffic.js'
import { tunnelIndex } from '../src/engine/traffic/tunnels.js'
import { belowStreet, roadPlaces } from '../src/worlds/moglob-traffic.js'

const arg = (k, d) => {
  const i = process.argv.indexOf('--' + k)
  return i > 0 ? Number(process.argv[i + 1]) : d
}
const cars = arg('cars', 300),
  radius = arg('radius', 600),
  seconds = arg('seconds', 40),
  warm = arg('warm', 10),
  seed = arg('seed', 5),
  nearR = arg('near', 90)
const dir = process.env.MOGLOB_DIR || '/home/user/moglob'
const frame = localFrame(DOCKLANDS)
const site = frame.toLocal(-0.0195, 51.5049)
function load(key) {
  for (const repo of ['moglob-1.1', 'moglob-1.2']) {
    const f = dir + '/' + repo + '/data/roads/' + key + '.json'
    if (existsSync(f))
      return decodeRoads(JSON.parse(readFileSync(f, 'utf8'))).map((r) => ({ ...r, points: r.points.map(([lon, lat]) => {
        const p = frame.toLocal(lon, lat)
        return [p[0], p[2]]
      }) }))
  }
  return []
}
const filesNear = (x, z, r) => roadKeys(...localToGeodetic(frame, [x, 0, z]).slice(0, 2), r)
/** Two cars overlap: separating axis test of their boxes (yaw: +z forward). */
function overlap(a, b, L = 4.9, W = 1.75) {
  const ax = [[Math.sin(a.yaw), Math.cos(a.yaw)], [Math.cos(a.yaw), -Math.sin(a.yaw)]]
  const bx = [[Math.sin(b.yaw), Math.cos(b.yaw)], [Math.cos(b.yaw), -Math.sin(b.yaw)]]
  const d = [b.x - a.x, b.z - a.z]
  for (const axis of [...ax, ...bx]) {
    const ra = (L / 2) * Math.abs(ax[0][0] * axis[0] + ax[0][1] * axis[1]) + (W / 2) * Math.abs(ax[1][0] * axis[0] + ax[1][1] * axis[1])
    const rb = (L / 2) * Math.abs(bx[0][0] * axis[0] + bx[0][1] * axis[1]) + (W / 2) * Math.abs(bx[1][0] * axis[0] + bx[1][1] * axis[1])
    if (Math.abs(d[0] * axis[0] + d[1] * axis[1]) > ra + rb) return false
  }
  return true
}
const graph = createLaneGraph({ side: 'left' })
await createRoadStream(graph, { filesNear, load, radius }).update(site[0], site[2])
const under = existsSync(new URL('../public/moglob/under.json', import.meta.url)) ? tunnelIndex(JSON.parse(readFileSync(new URL('../public/moglob/under.json', import.meta.url)))) : null
const ground = () => 4
const places = roadPlaces(graph)
const traffic = createTraffic(graph, {
  count: cars, taxis: Math.round(cars * 0.2), seed, places: () => places, groundAt: ground,
  levels: under ? (L) => belowStreet(under.level(L), L, ground) : null,
  tier: { near: 5000, mid: 6000, maxNear: 9000, maxMid: 9000, planMs: Infinity },
})
traffic.populate()
const eye = [site[0], 1.7, site[2]]
const links = graph.links
let events = 0,
  near = 0
const where = new Map()
const list = []
for (let f = 0; f < seconds * 30; f++) {
  traffic.step(1 / 30, eye)
  if (f < warm * 30 || f % 15) continue
  const cs = traffic.cars
  for (let i = 0; i < cs.length; i++)
    for (let j = i + 1; j < cs.length; j++) {
      const a = cs[i],
        b = cs[j]
      if (Math.abs(a.x - b.x) > 6 || Math.abs(a.z - b.z) > 6 || Math.abs(a.y - b.y) > 3 || !overlap(a, b)) continue
      events++
      const d = Math.hypot(a.x - eye[0], a.z - eye[2])
      if (d < nearR) near++
      const La = links[a.link],
        Lb = links[b.link]
      const k = [La?.name ?? La?.cls, Lb?.name ?? Lb?.cls].sort().join(' / ')
      where.set(k, (where.get(k) ?? 0) + 1)
      if (list.length < 40)
        list.push({ t: +(f / 30).toFixed(1), d: Math.round(d), a: [a.id, a.state, a.why, a.uturn ? 'uturn' : '', La?.id, +La?.len.toFixed(1), +a.s.toFixed(1), La?.lanes, a.lane], b: [b.id, b.state, b.why, b.uturn ? 'uturn' : '', Lb?.id, +Lb?.len.toFixed(1), +b.s.toFixed(1), Lb?.lanes, b.lane], at: [Math.round(a.x), Math.round(a.z)] })
    }
}
const s = traffic.stats
console.log(JSON.stringify({ cars: s.cars, graph: graph.stats(), events, near_eye: near, unheld: s.unheld, failed: s.failedPlans, trips: s.trips, maxStopped: Math.round(s.maxStopped), mean_speed: +(traffic.cars.reduce((a, c) => a + c.v, 0) / traffic.cars.length).toFixed(2), where: Object.fromEntries([...where].sort((x, y) => y[1] - x[1]).slice(0, 15)) }, null, 1))
if (process.argv.includes('--list')) for (const e of list) console.log(JSON.stringify(e))
