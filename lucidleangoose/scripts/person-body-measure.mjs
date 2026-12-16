// Measure the near people's body (src/engine/characters/person-body.js) in Node: one person walking straight, then
// standing, then turning, for each of several bodies. Prints the knee at mid-stance and in the swing, the planted
// foot's slide in the world, the joints' tracking error against the planner, the trunk's pitch and roll, and the
// cost a frame. Usage: node scripts/person-body-measure.mjs [--seconds 8] [--out file.json]
// Record: docs/people-body-20261216.md.
import { writeFileSync } from 'node:fs'
import { bodyParams, cycleLength, J, JOINTS, JOINT_COUNT, poseInto } from '../src/engine/characters/gait.js'
import { createPersonBody } from '../src/engine/characters/person-body.js'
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

if (import.meta.url === `file://${process.argv[1]}`) {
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
