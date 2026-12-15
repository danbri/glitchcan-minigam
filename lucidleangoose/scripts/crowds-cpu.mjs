// CPU of the crowds (docs/characters-20261215.md, section 10) in Node, no GPU: Drift City's district round the
// night market (5 x 5 blocks) and a 1.2 km street loop (as Moglob's), at 500, 1,000, 2,000 and 5,000 people,
// an eye at street level and an aerial eye, with the desktop and the Quest tier's rings. 72 Hz steps, 30 s
// measured after 10 s. Prints median and p95 ms a frame of the system, the split, the near band's cost, the
// bodies' update (ms a frame, mean), the levels.
//   node scripts/crowds-cpu.mjs [counts...]
//   node scripts/crowds-cpu.mjs --rebuild [counts...]: Drift City's crowd as the page mounts it (mountTitanCrowd, no
//   GPU), the eye walking east from the night market at 12 m/s for 60 s (new districts round it): the CPU of
//   each 72 Hz frame of the crowd, the longest, the frames over 16 ms, the builds. Run the same file in a checkout
//   of an older commit for the before numbers.
import { createDriftGen } from '../src/engine/titan-gen.js'
import { BLOCK_LOTS } from '../src/worlds/titan-city-plan.js'
import { crowdTier, pavementRoute, titanDistrictPlaces } from '../src/worlds/titan-crowd.js'
import { loopOf, loopPlaces, loopRouteOf, streetTier } from '../src/worlds/street-crowd.js'
import { createCharacters } from '../src/engine/characters/system.js'
import { createBodies } from '../src/engine/characters/body.js'

const counts = process.argv.slice(2).map(Number).filter((n) => n > 0)
const q = (a, f) => a[Math.min(a.length - 1, Math.floor(a.length * f))]
if (process.argv.includes('--rebuild')) {
  const { Group, PerspectiveCamera, Vector3 } = await import('three')
  const { mountTitanCrowd } = await import('../src/worlds/titan-crowd.js')
  const { onSphere } = await import('../src/worlds/titan-terrain.js')
  const gen = createDriftGen()
  console.log('count tier     frames  median   p99    max  >16ms builds  spread')
  for (const n of counts.length ? counts : [500, 1000, 2000, 5000])
    for (const tier of ['desktop', 'quest']) {
      const camera = new PerspectiveCamera(55, 390 / 844, 0.05, 8000)
      globalThis.player = { camera, canvas: { clientHeight: 844, height: 844 } }
      const root = new Group()
      root.scale.setScalar(0.1)
      const crowd = mountTitanCrowd({ renderedBy: 'webgpu' }, { gen, root, heightAt: () => 0, clock: { look: 'day' }, tier, count: n, scale: 0.1 })
      const ms = []
      let x = -221
      for (let f = 0; f < 72 * 70; f++) {
        x += 12 / 72
        camera.position.fromArray(onSphere(x, 48.4, 1.7)).multiplyScalar(0.1)
        camera.lookAt(new Vector3().fromArray(onSphere(x + 20, 48.4, 1.5)).multiplyScalar(0.1))
        camera.updateMatrixWorld()
        const a = performance.now()
        crowd.update(1 / 72)
        if (f >= 72 * 10) ms.push(performance.now() - a)
      }
      const st = crowd.stats()
      crowd.dispose()
      const sorted = [...ms].sort((a, b) => a - b)
      const f2 = (v) => v.toFixed(2).padStart(7)
      console.log(String(n).padStart(5) + ' ' + tier.padEnd(8) + String(ms.length).padStart(6) + f2(q(sorted, 0.5)) + f2(q(sorted, 0.99)) + f2(sorted[sorted.length - 1]) + String(ms.filter((v) => v > 16).length).padStart(6) + String(st.builds).padStart(7) + '  ' + JSON.stringify(st.build_spread ?? null))
    }
  process.exit(0)
}
const gen = createDriftGen()
const S0 = BLOCK_LOTS * gen.C
const titan = titanDistrictPlaces(gen, Math.floor(-221 / S0), Math.floor(48.4 / S0), { radius: 2 })
const ring = []
for (let i = 0; i < 24; i++) ring.push([200 * Math.cos((i / 24) * 2 * Math.PI) + 30 * Math.sin(i), 140 * Math.sin((i / 24) * 2 * Math.PI)])
const loop = loopOf(ring)
const worlds = {
  titan: { places: titan.places, route: pavementRoute(gen.C, titan.mx, titan.mz), tier: crowdTier, eyes: { street: [-221 - titan.mx, 1.7, 48.4 - titan.mz], aerial: [-760 - titan.mx, 420, 760 - titan.mz] } },
  street: { places: loopPlaces(loop), route: loopRouteOf(loop), tier: streetTier, eyes: { street: [200, 5.7, 0], aerial: [-420, 260, 520] } },
}
console.log('world  tier     count eye     median   p95   band  minds crowd bodies  levels(near/mid/far/dot/hidden/in) rings')
for (const [wn, w] of Object.entries(worlds))
  for (const tier of ['desktop', 'quest'])
    for (const n of counts.length ? counts : [500, 1000, 2000, 5000])
      for (const [en, eye] of Object.entries(w.eyes)) {
        const sys = createCharacters({ count: n, seed: 5, places: w.places, route: w.route, startHour: 13, hoursPerSecond: 1 / 60, lod: w.tier(tier).lod })
        // the bodies too (the instances and the live programs' channels), with no camera: no culling
        const bodies = createBodies(sys)
        const ms = [], band = [], parts = { mindMs: 0, crowdMs: 0 }
        let bodyMs = 0
        for (let f = 0; f < 72 * 40; f++) {
          const a = performance.now()
          sys.update(1 / 72, { eye })
          const b = performance.now()
          bodies.update()
          if (f < 72 * 10) continue
          bodyMs += performance.now() - b
          ms.push(performance.now() - a)
          band.push(sys.stats.bandMs)
          for (const k in parts) parts[k] += sys.stats[k]
        }
        ms.sort((a, b) => a - b)
        band.sort((a, b) => a - b)
        bodies.dispose()
        const s = sys.stats
        const f2 = (v) => v.toFixed(2).padStart(6)
        console.log(
          wn.padEnd(7) + tier.padEnd(8) + String(n).padStart(5) + ' ' + en.padEnd(7) + f2(q(ms, 0.5)) + f2(q(ms, 0.95)) + f2(q(band, 0.5)) + ' ' + f2(parts.mindMs / ms.length) + f2(parts.crowdMs / ms.length) + f2(bodyMs / ms.length) + '  ' +
            [s.near, s.mid, s.far, s.dot, s.hidden, s.indoors].join('/').padEnd(26) + ' ' + (s.nearPx != null ? s.nearPx.toFixed(0) + '/' + s.midPx.toFixed(0) + 'px' : s.nearR?.toFixed(1) + '/' + s.midR?.toFixed(1) + 'm'),
        )
      }
