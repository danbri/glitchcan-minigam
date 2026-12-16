// The London lantern market (#london?chars=150&view=market) measured in Node (no GPU), for the claims of an outside
// critique of a video of it (docs/market-critique-20261216.md): elbow flexion over the gait, the coat's skirt tilt
// walking and at rest, carried boxes against the hands and against each other, people at a stall, the planted
// foot's slide in turns, loose goods off the counters, and the people's CPU a frame.
//   node scripts/market-critique.mjs [seconds=90] [--json out.json]
// The eye stands in the middle of the market at head height and the near band is widened (pxPerM x 3), so most
// people are posed at the near level with their secondary physics (the hem). Skill: goose-crowds.
import { createCharacters } from '../src/engine/characters/system.js'
import { PX_PER_M } from '../src/engine/characters/system.js'
import { J, gaitShape } from '../src/engine/characters/gait.js'
import { dressPerson, personSignals, FEATURE } from '../src/engine/characters/person-field.js'
import { marketPlaces, MARKET, PARK_Y } from '../src/worlds/lantern-market.js'
import { writeFileSync } from 'node:fs'

const secs = Number(process.argv.find((a) => /^\d+$/.test(a)) ?? 90)
const jsonOut = process.argv.includes('--json') ? process.argv[process.argv.indexOf('--json') + 1] : null
const deg = 180 / Math.PI
const places = marketPlaces(MARKET, PARK_Y)
const system = createCharacters({ count: 150, seed: 11, places, groundAt: () => PARK_Y, startHour: 19, hoursPerSecond: 1 / 60 })
for (const p of system.people) dressPerson(p, 'earth')
const eye = [(MARKET.x0 + MARKET.x1) / 2, PARK_Y + 1.6, (MARKET.z0 + MARKET.z1) / 2]
const dt = 1 / 60
const angle = (w, a, b, c) => {
  const ux = w[a * 3] - w[b * 3], uy = w[a * 3 + 1] - w[b * 3 + 1], uz = w[a * 3 + 2] - w[b * 3 + 2]
  const vx = w[c * 3] - w[b * 3], vy = w[c * 3 + 1] - w[b * 3 + 1], vz = w[c * 3 + 2] - w[b * 3 + 2]
  const d = Math.sqrt((ux * ux + uy * uy + uz * uz) * (vx * vx + vy * vy + vz * vz)) || 1
  return Math.acos(Math.max(-1, Math.min(1, (ux * vx + uy * vy + uz * vz) / d))) * deg
}
const q = (a, f) => {
  const s = [...a].sort((x, y) => x - y)
  return s.length ? s[Math.min(s.length - 1, Math.floor(f * s.length))] : null
}
const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null)
// the box of a carrier as personSignals draws it: centre, half sizes, heading
function boxOf(p) {
  const sig = personSignals({}, p.world, p.body, { heading: p.heading, look: { outfit: p.dress.outfit, features: p.dress.features | FEATURE.Box }, palette: {}, carry: p.carry, ground: p.y, speed: p.speed, seed: p.k, phase: p.phase })
  return { c: sig.boxAt, h: sig.boxSize, sig }
}
// two boxes about the vertical (2D separating axes) and overlapping in height
function boxesMeet(a, b, ha, hb) {
  if (Math.abs(a.c[1] - b.c[1]) > a.h[1] + b.h[1]) return false
  const axes = [ha, ha + Math.PI / 2, hb, hb + Math.PI / 2].map((t) => [Math.sin(t), Math.cos(t)])
  const corners = (B, h) => {
    const s = Math.sin(h), c = Math.cos(h)
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [B.c[0] + c * u * B.h[0] + s * v * B.h[2], B.c[2] - s * u * B.h[0] + c * v * B.h[2]])
  }
  const A = corners(a, ha), Bc = corners(b, hb)
  for (const [x, z] of axes) {
    const pa = A.map((p) => p[0] * x + p[1] * z), pb = Bc.map((p) => p[0] * x + p[1] * z)
    if (Math.max(...pa) < Math.min(...pb) || Math.max(...pb) < Math.min(...pa)) return false
  }
  return true
}
const elbow = [], elbowCycle = new Map()
const tilt = { walk: [], stand: [], turn: [], stopped: [] }
let hemInto = 0, hemSamples = 0
const carrierGap = [], boxMeet = { frames: 0, samples: 0 }
let handInBox = 0, handSamples = 0
const browseGap = [], standOverlap = []
const slide = { straight: [], turn: [] }
const stance = new Map()
let fallen = [], fallenFar = []
const ms = []
const prevHead = new Map()
for (let f = 0; f < secs * 60 + 600; f++) {
  const a = performance.now()
  system.update(dt, { eye, pxPerM: PX_PER_M * 3 })
  if (f >= 600) ms.push(performance.now() - a)
  if (f < 600) continue
  const near = system.people.filter((p) => !p.indoors && p.lod === 'near' && p.lastPose >= 0)
  for (const p of near) {
    const w = p.world
    const omega = prevHead.has(p.k) ? Math.atan2(Math.sin(p.heading - prevHead.get(p.k)), Math.cos(p.heading - prevHead.get(p.k))) / dt : 0
    prevHead.set(p.k, p.heading)
    // (1) the elbows of walkers at a steady pace, through each cycle
    if (p.w.walk > 0.95 && !p.carry && p.w.talk < 0.05 && p.w.browse < 0.05 && p.speed > 0.6 * p.body.pace) {
      const e = 180 - angle(w, J.lShoulder, J.lElbow, J.lWrist)
      elbow.push(e)
      const c = elbowCycle.get(p.k) ?? { lo: 180, hi: 0 }
      c.lo = Math.min(c.lo, e)
      c.hi = Math.max(c.hi, e)
      elbowCycle.set(p.k, c)
    }
    // (2) the coat's skirt: the waist-to-hem line from the vertical, + forward, - back (degrees)
    if (p.dress.features & FEATURE.Skirt && p.w.sit < 0.05) {
      // the hem's swing (system.js hemStep: [forward, side] m)
      const hem = p.hem ?? null
      const sig = personSignals({}, w, p.body, { heading: p.heading, look: p.dress, palette: {}, hem, ground: p.y, speed: p.speed, seed: p.k, phase: p.phase })
      const W = sig.waist, Hm = sig.hem
      const fwd = (Hm[0] - W[0]) * Math.sin(p.heading) + (Hm[2] - W[2]) * Math.cos(p.heading)
      const t = Math.atan2(fwd, W[1] - Hm[1]) * deg
      const key = Math.abs(omega) > 1 ? 'turn' : p.speed > 0.5 ? 'walk' : p.speed < 0.05 ? ((p.stillFor = (p.stillFor ?? 0) + dt) > 2 ? 'stand' : 'stopped') : null
      if (p.speed >= 0.05) p.stillFor = 0
      if (key) tilt[key].push(t)
      // the hem inside a neighbour's body
      hemSamples++
      for (const o of near) if (o !== p && Math.hypot(Hm[0] - o.x, Hm[2] - o.z) < (o.r0 ?? o.r)) { hemInto++; break }
    }
    // (5) the planted foot's slide: the ankle (heel down) or the toe (heel up) of a foot in mid-stance, in the world
    const sh = gaitShape(p.body, Math.max(p.speed, 0.3))
    for (const [side, ia, it, off] of [['l', J.lAnkle, J.lToe, 0], ['r', J.rAnkle, J.rToe, 0.5]]) {
      let ph = p.phase + off
      ph -= Math.floor(ph)
      const key = p.k + side
      const planted = p.w.walk > 0.9 && ph > 0.05 && ph < sh.beta * 0.8
      let s0 = stance.get(key)
      // a stance seen in the frame before only (a person out of the band or indoors in between starts afresh)
      if (s0 && s0.f !== f - 1) stance.delete(key), (s0 = null)
      if (s0) s0.f = f
      if (!planted) {
        if (s0 && s0.n > 6) (Math.abs(s0.yaw) > 0.35 ? slide.turn : slide.straight).push(s0.path * 100)
        stance.delete(key)
        continue
      }
      const j = w[ia * 3 + 1] - p.y > p.body.ankle + 0.01 ? it : ia
      const x = w[j * 3], z = w[j * 3 + 2]
      if (!s0) stance.set(key, { x, z, j, path: 0, yaw: 0, h: p.heading, n: 0, f })
      else {
        if (s0.j === j) s0.path += Math.hypot(x - s0.x, z - s0.z)
        s0.x = x; s0.z = z; s0.j = j
        s0.yaw += Math.atan2(Math.sin(p.heading - s0.h), Math.cos(p.heading - s0.h))
        s0.h = p.heading
        s0.n++
      }
    }
  }
  if (f % 6) continue
  // (3) carriers: hands against the box, boxes against boxes
  const carriers = near.filter((p) => p.carry)
  for (const p of carriers) {
    const B = boxOf(p)
    for (const hand of ['lHand', 'rHand', 'lWrist', 'rWrist']) {
      const H = B.sig[hand]
      const dx = H[0] - B.c[0], dy = H[1] - B.c[1], dz = H[2] - B.c[2]
      const lx = dx * Math.cos(p.heading) - dz * Math.sin(p.heading), lz = dx * Math.sin(p.heading) + dz * Math.cos(p.heading)
      handSamples++
      if (Math.abs(lx) < B.h[0] && Math.abs(dy) < B.h[1] && Math.abs(lz) < B.h[2]) handInBox++
    }
  }
  let met = false
  for (let i = 0; i < carriers.length; i++)
    for (let j = i + 1; j < carriers.length; j++) {
      const A = carriers[i], Bp = carriers[j]
      carrierGap.push(Math.hypot(A.x - Bp.x, A.z - Bp.z))
      if (boxesMeet(boxOf(A), boxOf(Bp), A.heading, Bp.heading)) met = true
    }
  boxMeet.samples++
  if (met) boxMeet.frames++
  // (4) browsers at one stall: the gap between each pair; standing people closer than their two bodies
  const browsing = near.filter((p) => p.activity === 'browse' && p.mind.goal?.place)
  for (let i = 0; i < browsing.length; i++)
    for (let j = i + 1; j < browsing.length; j++)
      if (browsing[i].mind.goal.place === browsing[j].mind.goal.place) browseGap.push(Math.hypot(browsing[i].x - browsing[j].x, browsing[i].z - browsing[j].z))
  const still = near.filter((p) => p.activity !== 'walk')
  let ov = 0
  for (let i = 0; i < still.length; i++)
    for (let j = i + 1; j < still.length; j++) if (Math.hypot(still[i].x - still[j].x, still[i].z - still[j].z) < (still[i].r0 ?? still[i].r) + (still[j].r0 ?? still[j].r)) ov++
  standOverlap.push(ov)
  // (7) loose goods: off their counter (more than 0.2 m under it), and more than 3 m from their stall
  const ph = system.physics
  const down = system.props.filter((g) => ph.p[g.i * 3 + 1] < g.home[1] - 0.2)
  fallen.push(down.length)
  fallenFar.push(down.filter((g) => Math.hypot(ph.p[g.i * 3] - g.home[0], ph.p[g.i * 3 + 2] - g.home[2]) > 3).length)
}
const cyc = [...elbowCycle.values()].filter((c) => c.hi > c.lo)
const r1 = (x) => (x == null ? null : Math.round(x * 10) / 10)
const out = {
  seconds: secs,
  people: system.people.length,
  elbow: { samples: elbow.length, p5: r1(q(elbow, 0.05)), median: r1(q(elbow, 0.5)), p95: r1(q(elbow, 0.95)), rangePerCycle: r1(mean(cyc.map((c) => c.hi - c.lo))) },
  skirtTilt: Object.fromEntries(Object.entries(tilt).map(([k, a]) => [k, { n: a.length, median: r1(q(a, 0.5)), p5: r1(q(a, 0.05)), p95: r1(q(a, 0.95)) }])),
  hemInNeighbourPct: r1((100 * hemInto) / Math.max(1, hemSamples)),
  carriers: { handsInBoxPct: r1((100 * handInBox) / Math.max(1, handSamples)), minGap: r1(q(carrierGap, 0) ?? null), boxesMeetPctOfSamples: r1((100 * boxMeet.frames) / Math.max(1, boxMeet.samples)) },
  browse: { pairs: browseGap.length, minGap: r1(q(browseGap, 0)), p10: r1(q(browseGap, 0.1)), median: r1(q(browseGap, 0.5)) },
  standingOverlapPairs: r1(mean(standOverlap)),
  footSlideCm: { straight: { n: slide.straight.length, median: r1(q(slide.straight, 0.5)), p95: r1(q(slide.straight, 0.95)) }, turn: { n: slide.turn.length, median: r1(q(slide.turn, 0.5)), p95: r1(q(slide.turn, 0.95)) } },
  goods: { total: system.props.length, offCounterMean: r1(mean(fallen)), offCounterMax: Math.max(...fallen), over3mMax: Math.max(...fallenFar), atEnd: fallen.at(-1) },
  cpuMs: { median: Math.round(q(ms, 0.5) * 1000) / 1000, p95: Math.round(q(ms, 0.95) * 1000) / 1000 },
}
console.log(JSON.stringify(out, null, 1))
if (jsonOut) writeFileSync(jsonOut, JSON.stringify(out, null, 1))
process.exit(0)
