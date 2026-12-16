// Measure the near people's body (src/engine/characters/person-body.js) in Node: one person walking straight, then
// standing, then turning, for each of several bodies. Prints the knee at mid-stance and in the swing, the planted
// foot's slide in the world, the joints' tracking error against the planner, the trunk's pitch and roll, and the
// cost a frame. Usage: node scripts/person-body-measure.mjs [--seconds 8] [--out file.json]
// Use --roll to print the fast-walk comparison as CSV. Record: docs/people-roll-20261216.md.
// Add --loads for ankle and support measurements at each solver substep.
// Record: docs/people-body-20261216.md.
import { observeSteps } from './observe-steps.mjs'
import { writeFileSync } from 'node:fs'
import { bodyParams, cycleLength, J, JOINTS, JOINT_COUNT, poseInto } from '../src/engine/characters/gait.js'
import { createPersonBody, footLine } from '../src/engine/characters/person-body.js'
import { shapeBody } from '../src/engine/characters/outfits.js'

const arg = (k, d) => {
  const i = process.argv.indexOf('--' + k)
  return i > 0 ? process.argv[i + 1] : d
}
const SECONDS = +arg('seconds', 8)
const DEG = 180 / Math.PI
const ang = (a, b, c) => {
  // the angle at b between b->a and b->c, as flexion from straight (deg)
  const u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], v = [c[0] - b[0], c[1] - b[1], c[2] - b[2]]
  const d = (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (Math.hypot(...u) * Math.hypot(...v))
  return 180 - Math.acos(Math.max(-1, Math.min(1, d))) * DEG
}
const P = (pose, j) => [pose[j * 3], pose[j * 3 + 1], pose[j * 3 + 2]]

export function measure(b, { seconds = SECONDS, speed = null, turn = 0, solve } = {}) {
  const v = speed ?? b.pace
  const pb = createPersonBody(b, solve === undefined ? {} : { solve })
  const pose = new Float32Array(JOINT_COUNT * 3), plan = new Float32Array(JOINT_COUNT * 3)
  let x = 0, z = 0, h = 0, phase = b.phase0
  const dt = 1 / 60
  const rec = { kneeStance: [], kneeSwing: [], slide: [], track: [], pitch: [], roll: [], ms: [], yErr: [], toeLow: 0, worstJoint: {} }
  const planted = [null, null]
  const beta = 0.6
  const n = Math.round(seconds * 60)
  for (let f = 0; f < n; f++) {
    // walking, then a stop eased over half a second (the system eases its state weights the same way, and the speed
    // with them: a root that kept its speed while the feet stood still dragged a held foot 20 cm back)
    const walk = Math.min(1, Math.max(0, (n * 0.75 - f) / 30))
    const sp = v * walk
    h += turn * dt * walk
    x += Math.sin(h) * sp * dt
    z += Math.cos(h) * sp * dt
    phase += (sp * dt) / cycleLength(b, Math.max(sp, 0.3))
    const s = { phase, speed: sp, walk, sit: 0, talk: 0, browse: 0, carry: 0, lookYaw: 0.3 * Math.sin(f / 90), lookPitch: 0, t: f * dt }
    poseInto(pose, b, s)
    plan.set(pose)
    const t0 = performance.now()
    if (!process.env.PLAN_ONLY) pb.update(pose, { dt, x, z, heading: h, phase, groundL: 0, groundR: 0, sit: 0, lookYaw: s.lookYaw, lookPitch: 0, speed: sp })
    const ms = performance.now() - t0
    if (f < 60) continue
    rec.ms.push(ms)
    rec.pitch.push(pb.sim.trunk.pitch * DEG)
    rec.roll.push(pb.sim.trunk.roll * DEG)
    rec.yErr.push(pose[J.pelvis * 3 + 1] - plan[J.pelvis * 3 + 1])
    let te = 0
    for (let j = 0; j < JOINT_COUNT; j++) {
      const e = Math.hypot(pose[j * 3] - plan[j * 3], pose[j * 3 + 1] - plan[j * 3 + 1], pose[j * 3 + 2] - plan[j * 3 + 2])
      te = Math.max(te, e)
      rec.worstJoint[j] = Math.max(rec.worstJoint[j] ?? 0, e)
    }
    rec.track.push(te)
    for (let k = 0; k < 2; k++) {
      let ph = phase + (k ? 0.5 : 0)
      ph -= Math.floor(ph)
      const [ih, ik, ia, it] = k ? [J.rHip, J.rKnee, J.rAnkle, J.rToe] : [J.lHip, J.lKnee, J.lAnkle, J.lToe]
      const knee = ang(P(pose, ih), P(pose, ik), P(pose, ia))
      if (walk >= 1 && Math.abs(ph - 0.3 * beta) < 0.03) rec.kneeStance.push(knee)
      if (walk >= 1 && ph > beta) rec.kneeSwing.push(knee)
      rec.toeLow = Math.min(rec.toeLow, pose[it * 3 + 1])
      // the toe (the contact point) in the world while planted
      const lx = pose[it * 3], lz = pose[it * 3 + 2]
      const wx = x + lx * Math.cos(h) + lz * Math.sin(h), wz = z - lx * Math.sin(h) + lz * Math.cos(h)
      const inStance = walk >= 1 ? ph > 0.15 * beta && ph < 0.75 * beta : f > n * 0.75 + 60
      if (inStance) {
        if (planted[k]) rec.slide.push(Math.hypot(wx - planted[k][0], wz - planted[k][1]))
        else planted[k] = [wx, wz]
      } else planted[k] = null
    }
  }
  const st = (a) => {
    const s = [...a].sort((p, q) => p - q)
    return { min: +s[0]?.toFixed(3), p50: +s[Math.floor(s.length / 2)]?.toFixed(3), p95: +s[Math.floor(s.length * 0.95)]?.toFixed(3), max: +s[s.length - 1]?.toFixed(3) }
  }
  return { H: +b.H.toFixed(2), pace: +v.toFixed(2), kneeStance: st(rec.kneeStance), kneeSwingMax: +Math.max(...rec.kneeSwing).toFixed(1), slideM: st(rec.slide), trackM: st(rec.track), pelvisYErrM: st(rec.yErr), pitchDeg: st(rec.pitch), rollDeg: st(rec.roll), toeLowM: +rec.toeLow.toFixed(3), ms: st(rec.ms), steps: pb.sim.stats.steps, worstJoint: Object.fromEntries(Object.entries(rec.worstJoint).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([j, n]) => [JOINTS[j], +n.toFixed(3)])) }
}

if (import.meta.url === `file://${process.argv[1]}` && process.argv.includes('--roll')) {
  // The 42 fast walks in people-fast-walk-20261216.csv, then the same experiment with seven more walkers.
  const first = [[3, 25], [4, 35], [8, 14], [5, 9], [11, 35], [23, 72], [10, 35]]
  const extra = [[29, 25], [34, 35], [21, 14], [1, 9], [35, 9], [14, 72], [13, 35]]
  const loads = process.argv.includes('--loads')
  console.log('seed,age,pace_multiplier,Hz,falls,assist,slip_p50_m,touchdowns,toe_slide_p95_m,heel_height_p50_m' + (loads ? ',peak_ankle_rad_s,reversals,peak_foot_bw,both_light_ms,sliding_ms,peak_sink_m' : ''))
  for (const [seed, age] of [...first, ...extra]) {
    const b = bodyParams(seed, { age })
    for (const ratio of [1.2, 1.4]) for (const hz of [60, 72, 90]) {
      const r = measureContact(b, { speed: b.pace * ratio, seconds: 4, warm: 1, dt: 1 / hz, roll: true, loads })
      console.log([seed, age, ratio, hz, r.falls, r.assist, r.slipP50, r.touchdowns, r.toeP95, r.heelP50, ...(loads ? Object.values(r.loads) : [])].join(','))
    }
  }
} else if (import.meta.url === `file://${process.argv[1]}`) {
  const out = {}
  for (const [name, seed, opt, kind] of [['adult', 11, { age: 35 }, null], ['elder', 23, { age: 72 }, null], ['child', 5, { age: 9 }, null], ['android', 31, { age: 35 }, 'android']]) {
    const b = bodyParams(seed, opt)
    if (kind) shapeBody(b, kind)
    out[name] = measure(b)
    out[name + ' turning'] = measure(b, { turn: 0.6 })
  }
  console.log(JSON.stringify(out, null, 1))
  const f = arg('out', null)
  if (f) writeFileSync(f, JSON.stringify({ date: new Date().toISOString(), seconds: SECONDS, results: out }, null, 1) + '\n')
}

/**
 * The stance contact of a walking person (person-body.js on anatomy.js body.contact.solve): per stance of each foot
 * (the planner's clock: phase within the stance share), the world extent of the simulated contact point while it is
 * held (slip, m), the touchdowns in it (the contact made again after a break), the legs' mean vertical ground force
 * over the body weight (1: the legs carry the body), the pelvis height against the planner's (sag, m: planner minus
 * simulation, mean). Falls and the catch's share of the weight include warm-up. turn: rad/s. Record
 * docs/ground-contact-20261216.md, section 8.
 */
export function measureContact(b, { seconds = 6, speed = null, turn = 0, solve, warm = 1.5, dt = 1 / 60, roll = false, loads = false, trace = null } = {}) {
  const v = speed ?? b.pace
  const pb = createPersonBody(b, solve === undefined ? {} : { solve })
  const pose = new Float32Array(JOINT_COUNT * 3)
  const legs = ['hindL', 'hindR'].map((n) => pb.sim.limb(n))
  // (the anatomy carries the body's mass on its trunk; the limbs' own weight loads their joints, not the ground)
  const M = pb.body.trunk.mass
  let x = 0, z = 0, h = 0, phase = b.phase0
  const cur = [null, null], slips = [], slipsAll = [], tds = [], fy = [], sag = []
  const wasOn = [false, false]
  // Observe the same trajectory, including the short intervals between display frames.
  // A candidate may be several millimetres above the ground and carry no load.
  let frame, tick, peakRate = 0, reversals = 0, peakLoad = 0, light = 0, sliding = 0, sink = 0
  const lastRate = [0, 0], ticks = Math.ceil(Math.min(dt, 0.1) / pb.body.substeps)
  if (loads || trace) observeSteps(pb.sim, () => {
    tick++
    if (frame * dt < warm) return
    let total = 0
    for (let k = 0; k < 2; k++) {
      const l = legs[k], rate = l.joints[2].rate, load = l.contact ? l.force[1] / (M * 9.81) : 0
      peakRate = Math.max(peakRate, Math.abs(rate))
      if (Math.abs(rate) > 50 && Math.abs(lastRate[k]) > 50 && rate * lastRate[k] < 0) reversals++
      lastRate[k] = rate
      peakLoad = Math.max(peakLoad, load)
      total += load
      if (l.sliding && load > 0.02) sliding++
      sink = Math.max(sink, l.pen)
      if (trace) trace(frame, tick, l, load)
    }
    if (total < 0.02) light++
  })
  const heel = footLine(b).sole[0]
  const heelOff = [0, -heel.length * Math.cos(heel.offset), heel.length * Math.sin(heel.offset)]
  const toeStart = [null, null], toeSlide = [], heelHeight = []
  for (let f = 0; f < Math.round((warm + seconds) / dt); f++) {
    h += turn * dt
    x += Math.sin(h) * v * dt
    z += Math.cos(h) * v * dt
    phase += (v * dt) / cycleLength(b, v)
    poseInto(pose, b, { phase, speed: v, walk: 1, t: f * dt })
    const py = pose[J.pelvis * 3 + 1], ox = pose[J.pelvis * 3], oz = pose[J.pelvis * 3 + 2]
    frame = f
    tick = 0
    pb.update(pose, { dt, x, z, heading: h, phase, speed: v })
    if ((loads || trace) && tick !== ticks) throw Error(`Expected ${ticks} substeps, observed ${tick} at frame ${f}`)
    if (f * dt < warm) continue
    sag.push(py - pb.sim.trunk.y)
    let F = 0
    for (let k = 0; k < 2; k++) {
      const l = legs[k]
      F += l.contact ? l.force[1] : 0
      let ph = phase + (k ? 0.5 : 0)
      ph -= Math.floor(ph)
      const beta = pb.body.gait.duty
      if (roll) {
        // The toe is the actual drawing, sampled even when contact is lost. The heel is a point on
        // the simulated shoe. It should rise in late stance as the toes bend around the ball.
        const u = ph / beta
        if (u > 0.15 && u < 0.75) {
          const [tx, , tz] = P(pose, k ? J.rToe : J.lToe)
          const wx = x + tx * Math.cos(h) + tz * Math.sin(h), wz = z - tx * Math.sin(h) + tz * Math.cos(h)
          if (toeStart[k]) toeSlide.push(Math.hypot(wx - toeStart[k][0], wz - toeStart[k][1]))
          else toeStart[k] = [wx, wz]
        } else toeStart[k] = null
        if (u >= 0.75 && u < 0.9) heelHeight.push(pb.sim.segmentPoint(l.name, 2, 0, heelOff)[1] - 0.01)
      }
      // a stance window from a little before the planner's touchdown to its lift-off
      const inStance = ph < beta || ph > 0.97
      if (!inStance) {
        const ext = (pts) => Math.max(0, ...Object.values(pts).map((e) => Math.hypot(e.x1 - e.x0, e.z1 - e.z0)))
        if (cur[k] && cur[k].n > 1) (slips.push(ext(cur[k].pts)), slipsAll.push(ext(cur[k].all)), tds.push(cur[k].td))
        cur[k] = null
        wasOn[k] = false
        continue
      }
      if (!l.contact) {
        wasOn[k] = false
        continue
      }
      const lx = l.end[0] + ox, lz = l.end[2] + oz
      const wx = x + lx * Math.cos(h) + lz * Math.sin(h), wz = z - lx * Math.sin(h) + lz * Math.cos(h)
      const c = (cur[k] ??= { pts: {}, all: {}, n: 0, td: 0 })
      // (the foot rolls heel, middle, ball: each sole point's own world extent while it holds; the worst counts.
      // pts: to 0.9 of the stance; all: to its end, with the pre-swing, where the planner lets the foot go)
      for (const set of ph > 0.97 || ph < 0.9 * beta ? [c.pts, c.all] : [c.all]) {
        const e = (set[l.soleIdx ?? 0] ??= { x0: wx, x1: wx, z0: wz, z1: wz })
        e.x0 = Math.min(e.x0, wx)
        e.x1 = Math.max(e.x1, wx)
        e.z0 = Math.min(e.z0, wz)
        e.z1 = Math.max(e.z1, wz)
      }
      c.n++
      if (!wasOn[k]) c.td++
      wasOn[k] = true
    }
    fy.push(F)
  }
  const mean = (a) => a.reduce((s, q) => s + q, 0) / a.length
  const sorted = [...slips].sort((p, q) => p - q), all = [...slipsAll].sort((p, q) => p - q)
  return {
    stances: slips.length,
    falls: pb.falls,
    assist: +pb.assist.toFixed(5),
    slipP50: +sorted[Math.floor(sorted.length / 2)].toFixed(4),
    slipMax: +sorted[sorted.length - 1].toFixed(4),
    preSwingP50: +all[Math.floor(all.length / 2)].toFixed(4),
    touchdowns: +mean(tds).toFixed(2),
    weight: +(mean(fy) / (M * 9.81)).toFixed(3),
    sag: +mean(sag).toFixed(4),
    contacts: pb.sim.contactStats != null,
    ...(loads && { loads: {
      peakRate: +peakRate.toFixed(1), reversals, peakLoad: +peakLoad.toFixed(3),
      lightMs: +(light * dt * 1000 / ticks).toFixed(1), slidingMs: +(sliding * dt * 1000 / ticks).toFixed(1),
      sink: +sink.toFixed(4),
    } }),
    ...(roll && {
      toeP95: +toeSlide.sort((a, b) => a - b)[Math.floor(toeSlide.length * 0.95)].toFixed(4),
      heelP50: +heelHeight.sort((a, b) => a - b)[Math.floor(heelHeight.length / 2)].toFixed(4),
    }),
  }
}
