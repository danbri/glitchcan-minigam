// How the people move, measured in Node (no GPU): the four faults the owner named on 2026-12-15 (capes that flap,
// people stuck in clusters, a crouched robotic walk, a moon lope), at Drift City's night market (market_1) in the
// phone tier, as the page mounts the crowd (mountTitanCrowd), with the eye at the market view.
//   node scripts/crowd-motion.mjs [seconds=120] [--json out.json]
// Prints: (1) the gait of each kind at its preferred pace from the pose function (knee flexion at mid-stance and
// the swing peak, pelvis height / H, the vertical bob, the share of a cycle with both feet off the ground, the
// knee's high-frequency content); (2) over the run, pairs of people near the eye (within 25 m, near or mid level)
// whose bodies overlap (centres closer than 0.8 of the sum of radii) and that nearly touch (closer than the sum plus
// 0.1 m), the most in a 1.5 m disc, and the share of walkers held up; (3) the capes: angular speed of the cape
// (deg/s, RMS) and reversals a second. Record: docs/characters-20261215.md section 13; skill goose-crowds.
import { Group, PerspectiveCamera, Vector3 } from 'three'
import { createDriftGen } from '../src/engine/titan-gen.js'
import { BLOCK_LOTS, planBlock } from '../src/worlds/titan-city-plan.js'
import { mountTitanCrowd, PEOPLE_G } from '../src/worlds/titan-crowd.js'
import { onSphere } from '../src/worlds/titan-terrain.js'
import { bodyParams, gaitShape, J, JOINT_COUNT, poseInto } from '../src/engine/characters/gait.js'
import { shapeBody } from '../src/engine/characters/outfits.js'
import { personSignals, FEATURE } from '../src/engine/characters/person-field.js'
import { writeFileSync } from 'node:fs'

const secs = Number(process.argv.find((a) => /^\d+$/.test(a)) ?? 120)
const jsonOut = process.argv.includes('--json') ? process.argv[process.argv.indexOf('--json') + 1] : null
const deg = 180 / Math.PI
const angle = (w, a, b, c) => {
  const ux = w[a * 3] - w[b * 3], uy = w[a * 3 + 1] - w[b * 3 + 1], uz = w[a * 3 + 2] - w[b * 3 + 2]
  const vx = w[c * 3] - w[b * 3], vy = w[c * 3 + 1] - w[b * 3 + 1], vz = w[c * 3 + 2] - w[b * 3 + 2]
  const d = Math.sqrt((ux * ux + uy * uy + uz * uz) * (vx * vx + vy * vy + vz * vz)) || 1
  return Math.acos(Math.max(-1, Math.min(1, (ux * vx + uy * vy + uz * vz) / d))) * deg
}
const out = { gait: {}, crowd: {}, capes: {} }

// ---- (1) the gait of each kind ----
console.log('kind      speed  knee@mid  knee swing  pelvis/H  bob cm  air %  float s  knee jerk')
for (const [kind, setting] of [['casual', 9.81], ['loper', PEOPLE_G], ['glider', PEOPLE_G], ['exo', PEOPLE_G], ['android', PEOPLE_G], ['coat-indoor', PEOPLE_G]]) {
  const rows = []
  for (let seed = 1; seed <= 40; seed++) {
    const b = bodyParams(seed * 17, { age: 35, gravity: setting, indoors: kind === 'coat-indoor' })
    shapeBody(b, kind === 'coat-indoor' ? 'coat' : kind)
    for (const vf of [1, 1.8]) {
      const v = b.pace * vf
      const sh = gaitShape(b, v)
      const w = new Float32Array(JOINT_COUNT * 3)
      const N = 240
      const knee = [], py = []
      let air = 0
      for (let i = 0; i < N; i++) {
        const ph = i / N
        poseInto(w, b, { phase: ph, speed: v, walk: 1, t: (ph * sh.Lc) / v })
        knee.push(180 - angle(w, J.lHip, J.lKnee, J.lAnkle))
        py.push(w[J.pelvis * 3 + 1])
        // a foot is on the ground when its heel (the ankle less its height) or its toe is within 2 cm of it
        const foot = (a, t) => Math.min(w[a * 3 + 1] - b.ankle, w[t * 3 + 1])
        if (Math.min(foot(J.lAnkle, J.lToe), foot(J.rAnkle, J.rToe)) > 0.02) air++
      }
      // mid-stance of the left foot: phase beta / 2
      const mid = knee[Math.round((sh.beta / 2) * N) % N]
      const swing = Math.max(...knee)
      // high-frequency content of the knee: RMS of the second difference against RMS of the first (per sample)
      // and the largest change of the knee's rate between samples (deg a sample, a jerk)
      let d1 = 0, d2 = 0
      for (let i = 0; i < N; i++) {
        const a = knee[(i + N - 1) % N], c = knee[i], e = knee[(i + 1) % N]
        d1 += (e - a) ** 2
        d2 = Math.max(d2, Math.abs(e - 2 * c + a))
      }
      rows.push({ vf, v, mid, swing, pel: py.reduce((s, x) => s + x, 0) / N / b.H, bob: (Math.max(...py) - Math.min(...py)) * 100, air: (100 * air) / N, flight: sh.flight, hf: d2 })
    }
  }
  for (const vf of [1, 1.8]) {
    const r = rows.filter((x) => x.vf === vf)
    const m = (k) => r.reduce((s, x) => s + x[k], 0) / r.length
    const row = { speed: m('v'), kneeMid: m('mid'), kneeSwing: m('swing'), pelvisH: m('pel'), bobCm: m('bob'), airPct: m('air'), flightS: m('flight'), kneeHF: m('hf') }
    out.gait[kind + '@' + vf] = row
    console.log((kind + (vf > 1 ? ' run' : '')).padEnd(10) + row.speed.toFixed(2).padStart(5) + row.kneeMid.toFixed(1).padStart(9) + row.kneeSwing.toFixed(1).padStart(11) + row.pelvisH.toFixed(3).padStart(10) + row.bobCm.toFixed(1).padStart(8) + row.airPct.toFixed(0).padStart(7) + row.flightS.toFixed(2).padStart(8) + row.kneeHF.toFixed(3).padStart(9))
  }
}

// ---- (2) the crowd at the market, phone tier ----
const gen = createDriftGen()
const S0 = BLOCK_LOTS * gen.C
const pl = { x: -221, z: 48.4 }
let m = null
for (let i = -1; i <= 1; i++)
  for (let j = -1; j <= 1; j++)
    for (const sg of planBlock(gen, Math.floor(pl.x / S0) + i, Math.floor(pl.z / S0) + j, { tubes: false }).signs)
      if (sg.kind === 'lanterns' && (!m || Math.hypot(sg.x - pl.x, sg.z - pl.z) < Math.hypot(m.x - pl.x, m.z - pl.z))) m = sg
const camera = new PerspectiveCamera(55, 390 / 844, 0.05, 8000)
globalThis.player = { camera, canvas: { clientHeight: 844, height: 844 } }
const root = new Group()
root.scale.setScalar(0.1)
const crowd = mountTitanCrowd({ renderedBy: 'webgpu' }, { gen, root, heightAt: () => 0, clock: { look: 'night' }, tier: 'phone', lite: true, scale: 0.1, start: [pl.x, pl.z] })
const eyeW = [m.x - 15.5, m.z + 1.3]
camera.position.fromArray(onSphere(eyeW[0], eyeW[1], 2.6)).multiplyScalar(0.1)
camera.lookAt(new Vector3().fromArray(onSphere(m.x + 6, m.z + 0.2, 1.5)).multiplyScalar(0.1))
camera.updateMatrixWorld()
const dt = 1 / 60
let overlapSum = 0, touchSum = 0, samples = 0, worstDisc = 0, heldSum = 0, walkSum = 0, standOverlap = 0, seen = 0
const pairsLong = new Map() // pair key -> seconds overlapping
const capeTrack = new Map()
const capeRate = [], capeRev = []
const ms = []
for (let f = 0; f < secs * 60 + 600; f++) {
  const a = performance.now()
  crowd.update(dt)
  if (f >= 600) ms.push(performance.now() - a)
  const sys = crowd.facade.system
  if (!sys || f < 600) continue
  const d = sys.people.filter((p) => !p.indoors && (p.lod === 'near' || p.lod === 'mid'))
  // capes of near and mid gliders, every frame
  for (const p of d) {
    if (!(p.dress?.features & FEATURE.Cape)) continue
    const sig = personSignals({}, p.world, p.body, { heading: p.heading, look: p.dress, palette: {}, t: sys.time ?? 0, speed: p.speed, seed: p.k, phase: p.phase, cape: p.cape ?? null })
    const th = sig.capeTurn[0], rl = sig.capeTurn[2] ?? 0
    const o = capeTrack.get(p.k)
    if (o && o.f === f - 1) {
      const w = (th - o.th) / dt
      capeRate.push(w * w + ((rl - o.rl) / dt) ** 2)
      if (o.w && Math.sign(w) !== Math.sign(o.w) && Math.abs(w) > 5) o.rev++
      o.w = w
      o.n++
    }
    capeTrack.set(p.k, { f, th, rl, w: o?.w ?? 0, rev: o?.rev ?? 0, n: o?.n ?? 0 })
  }
  if (f % 30) continue
  samples++
  seen += d.length
  let ov = 0, tc = 0
  for (let i = 0; i < d.length; i++) {
    let disc = 1
    for (let j = 0; j < d.length; j++) {
      if (i === j) continue
      const dist = Math.hypot(d[i].x - d[j].x, d[i].z - d[j].z)
      if (dist < 0.75) disc++
      if (j < i) continue
      const rr = (d[i].r0 ?? d[i].r) + (d[j].r0 ?? d[j].r)
      if (dist < 0.8 * rr) {
        ov++
        if (d[i].activity !== 'walk' && d[j].activity !== 'walk') standOverlap++
        const k = d[i].k + ':' + d[j].k
        pairsLong.set(k, (pairsLong.get(k) ?? 0) + 0.5)
      } else if (dist < rr + 0.1) tc++
    }
    worstDisc = Math.max(worstDisc, disc)
  }
  overlapSum += ov
  touchSum += tc
  const walkers = d.filter((p) => p.activity === 'walk')
  walkSum += walkers.length
  heldSum += walkers.filter((p) => p.speed < 0.25).length
}
const longest = Math.max(0, ...pairsLong.values())
const stuck = [...pairsLong.values()].filter((s) => s >= 5).length
for (const o of capeTrack.values()) if (o.n > 60) capeRev.push(o.rev / (o.n * dt))
const sorted = [...ms].sort((a, b) => a - b)
out.crowd = {
  seconds: secs,
  peopleSeen: seen / samples,
  overlapPairs: overlapSum / samples,
  standingOverlapPairs: standOverlap / samples,
  touchPairs: touchSum / samples,
  pairsOverlapping5s: stuck,
  longestOverlapS: longest,
  mostIn075: worstDisc,
  heldWalkersPct: (100 * heldSum) / Math.max(1, walkSum),
  cpuMedianMs: sorted[Math.floor(sorted.length / 2)],
  cpuP95Ms: sorted[Math.floor(sorted.length * 0.95)],
}
out.capes = { gliders: capeRev.length, rateRmsDegS: Math.sqrt(capeRate.reduce((s, x) => s + x, 0) / Math.max(1, capeRate.length)), reversalsPerS: capeRev.reduce((s, x) => s + x, 0) / Math.max(1, capeRev.length) }
console.log('crowd', JSON.stringify(out.crowd, (k, v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v)))
console.log('capes', JSON.stringify(out.capes, (k, v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v)))
if (jsonOut) writeFileSync(jsonOut, JSON.stringify(out, null, 1))
crowd.dispose?.()
process.exit(0)
