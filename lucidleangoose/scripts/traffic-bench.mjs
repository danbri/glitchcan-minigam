// CPU of the autonomous traffic (src/engine/traffic/) on the real Canary Wharf roads (Moglob's OpenStreetMap road
// tiles, read from a local clone), in Node: the step's median and p95 at 100, 1,000 and 5,000 cars, for the
// desktop and the small (Quest, phone) tiers, with the eye at street level by One Canada Square. Also the
// behaviour counts after the run (trips, re-plans, U-turns, the longest stop), and the process CPU a step.
//   node scripts/traffic-bench.mjs [--counts 100,1000,5000] [--radius 1500] [--seconds 60]
// Env: MOGLOB_DIR (default /home/user/moglob). Docs: docs/traffic-20261215.md, section 6.
import { existsSync, readFileSync } from 'node:fs'
import { DOCKLANDS, localFrame } from '../src/engine/geo-frame.js'
import { localToGeodetic } from '../src/engine/terrain.js'
import { decodeRoads, roadKeys } from '../src/worlds/moglob-roads.js'
import { createLaneGraph } from '../src/engine/traffic/lanes.js'
import { createRoadStream } from '../src/engine/traffic/road-stream.js'
import { createTraffic } from '../src/engine/traffic/traffic.js'
import { roadPlaces } from '../src/worlds/moglob-traffic.js'

const arg = (k, d) => {
  const i = process.argv.indexOf('--' + k)
  return i > 0 ? process.argv[i + 1] : d
}
const counts = arg('counts', '100,1000,5000').split(',').map(Number)
const radius = Number(arg('radius', 1500))
const seconds = Number(arg('seconds', 60))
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
const filesNear = (x, z, r) => {
  const [lon, lat] = localToGeodetic(frame, [x, 0, z])
  return roadKeys(lon, lat, r)
}

async function world(count, tier) {
  const graph = createLaneGraph({ side: 'left' })
  const stream = createRoadStream(graph, { filesNear, load, radius })
  const t0 = performance.now()
  await stream.update(site[0], site[2])
  const buildMs = performance.now() - t0
  const places = roadPlaces(graph)
  const traffic = createTraffic(graph, { count, taxis: Math.round(count * 0.2), seed: 5, tier, places: () => places, ranks: [{ id: 'rank:one-canada-square', x: site[0], z: site[2], slots: 3 }] })
  traffic.populate()
  return { graph, stream, traffic, buildMs }
}

const q = (a, f) => a[Math.min(a.length - 1, Math.floor(a.length * f))]
const rows = []
for (const tier of ['desktop', 'small'])
  for (const n of counts) {
    const { graph, traffic, buildMs } = await world(n, tier)
    const eye = [site[0], 1.7, site[2]]
    const ms = []
    const pm = [] // the planner's wall clock a step
    // CPU time of the process over the measured steps (the wall clock is inflated when the machine is busy)
    let cpu0 = null
    for (let f = 0; f < seconds * 60; f++) {
      if (f === 121) cpu0 = process.cpuUsage()
      const a = performance.now()
      traffic.step(1 / 60, eye)
      if (f > 120) {
        ms.push(performance.now() - a)
        pm.push(traffic.stats.planMs)
      }
    }
    pm.sort((a, b) => a - b)
    const used = process.cpuUsage(cpu0)
    const cpuMs = (used.user + used.system) / 1000 / ms.length
    ms.sort((a, b) => a - b)
    const s = traffic.stats
    rows.push({ tier, cars: s.cars, graph: graph.stats(), build_ms: Math.round(buildMs), median_ms: +q(ms, 0.5).toFixed(3), p95_ms: +q(ms, 0.95).toFixed(3), cpu_ms_per_step: +cpuMs.toFixed(3), near: s.near, mid: s.mid, far: s.far, rings_m: s.radii, trips: s.trips, replans: s.replans, uturns: s.uturns, parked: s.parked, ranked: s.ranked, max_stopped_s: Math.round(s.maxStopped), max_ms: +ms[ms.length - 1].toFixed(3), ms: { near: +s.nearMs.toFixed(3), mid: +s.midMs.toFixed(3), far: +s.farMs.toFixed(3), plan_p95: +q(pm, 0.95).toFixed(3), plan_max: +pm[pm.length - 1].toFixed(3), plan_wait: s.planWait ?? 0, farDone: s.farDone, plans: s.plans, failed: s.failedPlans }, mean_speed: +(traffic.cars.reduce((a, c) => a + c.v, 0) / traffic.cars.length).toFixed(2) })
    console.log(JSON.stringify(rows[rows.length - 1]))
  }
