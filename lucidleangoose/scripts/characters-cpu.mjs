// CPU cost of the shared characters (src/engine/characters/) in Node, no GPU:
// the lantern market's places, 50, 150 and 400 people, two eyes (the Market view
// and street level in a lane), 72 Hz steps, 40 s of simulated time each.
// Prints median, p95 and max ms per frame and the split (minds, crowd, pose,
// physics) and the level of detail counts. Run: node scripts/characters-cpu.mjs [counts...]
// Docs: docs/characters-20261215.md, section 7.
import { createCharacters } from '../src/engine/characters/system.js'
import { marketPlaces, MARKET, PARK_Y } from '../src/worlds/lantern-market.js'

const counts = process.argv.slice(2).map(Number).filter((n) => n > 0)
const places = marketPlaces()
const eyes = {
  market: [(MARKET.x0 + MARKET.x1) / 2 - 26, PARK_Y + 9, MARKET.z1 + 14],
  street: [44, PARK_Y + 1.7, 150],
}
const q = (a, f) => a[Math.min(a.length - 1, Math.floor(a.length * f))]
console.log('count eye      median   p95     max     minds  crowd  pose   physics  near mid far  rings(m)')
for (const n of counts.length ? counts : [50, 150, 400])
  for (const [name, eye] of Object.entries(eyes)) {
    const sys = createCharacters({ count: n, seed: 11, places, groundAt: () => PARK_Y, startHour: 19, hoursPerSecond: 1 / 60 })
    const ms = [], parts = { mindMs: 0, crowdMs: 0, poseMs: 0, physicsMs: 0 }
    const frames = 72 * 40
    for (let f = 0; f < frames; f++) {
      const a = performance.now()
      sys.update(1 / 72, { eye })
      if (f < 72 * 10) continue // warm-up: JIT, the crowd settling
      ms.push(performance.now() - a)
      for (const k in parts) parts[k] += sys.stats[k]
    }
    ms.sort((a, b) => a - b)
    const m = ms.length
    const s = sys.stats
    const f2 = (v) => v.toFixed(2).padStart(6)
    console.log(
      String(n).padEnd(6) + name.padEnd(8) + f2(q(ms, 0.5)) + '  ' + f2(q(ms, 0.95)) + '  ' + f2(ms[m - 1]) + '  ' +
        Object.values(parts).map((v) => f2(v / m)).join(' ') + '   ' + [s.near, s.mid, s.far].map((v) => String(v).padStart(3)).join(' ') + '  ' + s.nearPx.toFixed(0) + '/' + s.midPx.toFixed(0) + 'px',
    )
  }
