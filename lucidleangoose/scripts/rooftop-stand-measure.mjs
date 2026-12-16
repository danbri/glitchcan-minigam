// Measure the rooftop stand in Node (no drawing): runs of the scene with Crumble's body from crumble.json (the one the
// page draws), and per run the counts (attack runs, swats, hits, grabs, gulls batted, misses), Squibb's grazes (the
// hard constraint acting) and closest distance to the building, the arm at full reach in each swat (elbow and wrist
// flexion, hand distance over arm length), the perch (trunk over the pyramid: height over the apex, distance from
// the axis), the gulls' nearest approach to a hand, and the cost per step. Docs: docs/rooftop-stand-20261215.md.
//   node scripts/rooftop-stand-measure.mjs [--runs 10] [--seconds 120] [--first 1] [--out file.json]
// Run r uses seed r and aggression 0.3, 0.6, 0.9 in turn.
import fs from 'node:fs'
import { createRooftopStand } from '../src/worlds/rooftop-stand-sim.js'
import crumbleDoc from '../public/wildlife/crumble.json' with { type: 'json' }

const arg = (n, d) => {
  const i = process.argv.indexOf('--' + n)
  return i > 0 ? process.argv[i + 1] : d
}
const RUNS = +arg('runs', 10),
  SECONDS = +arg('seconds', 120),
  FIRST = +arg('first', 1)
const AGG = [0.3, 0.6, 0.9]
const deg = (x) => Math.round((x * 180) / Math.PI)
const median = (a) => (a.length ? a.slice().sort((x, y) => x - y)[a.length >> 1] : null)
const out = []
for (let r = FIRST; r < FIRST + RUNS; r++) {
  const aggression = AGG[(r - 1) % 3]
  const scene = createRooftopStand({ seed: r, aggression, gulls: 24, body: crumbleDoc.physics.anatomy, soft: crumbleDoc.physics.soft })
  const ape = scene.ape
  const arm = (name) => ape.sim.limb(name).segments.reduce((s, g) => s + g.length, 0)
  let minHolds = 4,
    gullNear = Infinity,
    cost = 0,
    steps = 0,
    perch = { above: [], axis: [] }
  const reach = []
  let swing = null
  const t0 = performance.now()
  while (scene.time < SECONDS) {
    const a = performance.now()
    scene.step(1 / 60)
    cost += performance.now() - a
    steps++
    const s = ape.swing
    // the arm in a swat or grab: at the moment the hand is farthest from the shoulder
    if (s && (s.kind === 'swat' || s.kind === 'grab')) {
      const l = ape.sim.limb(s.name)
      const sh = ape.sim.trunkPoint(l.attach)
      const h = ape.wb.endOf(s.name)
      const ext = Math.hypot(h[0] - sh[0], h[1] - sh[1], h[2] - sh[2]) / arm(s.name)
      if (!swing || swing.s !== s) {
        if (swing) reach.push(swing.at)
        swing = { s, at: null }
      }
      if (!swing.at || ext > swing.at.ext) swing.at = { ext, elbow: l.joints[1].angle, wrist: l.joints[2].angle, kind: s.kind }
    } else if (swing) {
      reach.push(swing.at)
      swing = null
    }
    const sense = Object.keys(ape.wb.goals.holds).filter((n) => !ape.wb.goals.reach[n] && ape.sim.limb(n).contact).length
    if (scene.time > 3) minHolds = Math.min(minHolds, sense)
    for (const name of ['foreL', 'foreR']) {
      const h = ape.toFrame(ape.wb.endOf(name))
      for (let i = 0; i < scene.flock.n; i++) {
        const d = Math.hypot(scene.flock.p[i * 3] - h[0], scene.flock.p[i * 3 + 1] - h[1], scene.flock.p[i * 3 + 2] - h[2])
        if (d < gullNear) gullNear = d
      }
    }
    if (steps % 60 === 0) {
      const t = ape.toFrame([ape.sim.trunk.x, ape.sim.trunk.y, ape.sim.trunk.z])
      perch.above.push(t[1] - scene.roof.apex)
      perch.axis.push(Math.hypot(t[0] - scene.roof.centre[0], t[2] - scene.roof.centre[1]))
    }
  }
  const m = scene.mind
  const res = {
    run: r,
    aggression,
    attack_runs: scene.pilot.runs,
    swats: m.swats,
    hits: m.hits,
    grabs: m.grabs,
    misses: m.misses,
    gulls_batted: m.bats,
    roars: m.roars,
    grazes: scene.stats.crashes,
    min_clear_m: Math.round(scene.stats.minClear * 10) / 10,
    min_holds: minHolds,
    gull_nearest_hand_m: Math.round(gullNear * 10) / 10,
    reach: reach.filter(Boolean).map((x) => ({ kind: x.kind, ext: Math.round(x.ext * 100) / 100, elbow_deg: deg(x.elbow), wrist_deg: deg(x.wrist) })),
    perch: { trunk_over_apex_m: Math.round(median(perch.above) * 10) / 10, trunk_from_axis_m: Math.round(median(perch.axis) * 10) / 10 },
    ms_per_step: Math.round((cost / steps) * 100) / 100,
    wall_s: Math.round((performance.now() - t0) / 100) / 10,
  }
  out.push(res)
  console.log(JSON.stringify({ ...res, reach: res.reach.map((x) => `${x.kind} ${x.ext} e${x.elbow_deg} w${x.wrist_deg}`).join(', ') }))
}
const all = out.flatMap((r) => r.reach)
const summary = {
  runs: out.length,
  seconds: SECONDS,
  runs_with_grazes: out.filter((r) => r.grazes > 0).length,
  grazes: out.reduce((s, r) => s + r.grazes, 0),
  min_clear_m: [Math.min(...out.map((r) => r.min_clear_m)), Math.max(...out.map((r) => r.min_clear_m))],
  swats: out.reduce((s, r) => s + r.swats, 0),
  hits: out.reduce((s, r) => s + r.hits, 0),
  grabs: out.reduce((s, r) => s + r.grabs, 0),
  gulls_batted: out.reduce((s, r) => s + r.gulls_batted, 0),
  min_holds: Math.min(...out.map((r) => r.min_holds)),
  gull_nearest_hand_m: Math.min(...out.map((r) => r.gull_nearest_hand_m)),
  reach_median: { ext: median(all.map((x) => x.ext)), elbow_deg: median(all.map((x) => x.elbow_deg)), wrist_deg: median(all.map((x) => x.wrist_deg)) },
  perch_median: { trunk_over_apex_m: median(out.map((r) => r.perch.trunk_over_apex_m)), trunk_from_axis_m: median(out.map((r) => r.perch.trunk_from_axis_m)) },
  ms_per_step: [Math.min(...out.map((r) => r.ms_per_step)), Math.max(...out.map((r) => r.ms_per_step))],
}
console.log(JSON.stringify(summary))
const file = arg('out', null)
if (file) fs.writeFileSync(file, JSON.stringify({ when: new Date().toISOString(), summary, runs: out }, null, 1))
