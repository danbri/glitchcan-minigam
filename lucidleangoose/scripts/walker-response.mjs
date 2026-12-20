// node scripts/walker-response.mjs [--arrival]
// Two copies of one steerable Earth walker. Compare enabling the shoulder
// drive and field response with the existing pose-only path in the same build.
import assert from 'node:assert/strict'
import { J } from '../src/engine/characters/gait.js'
import { createCharacters, placeIndex } from '../src/engine/characters/system.js'
import { dressPerson, personSignals, FEATURE } from '../src/engine/characters/person-field.js'
import { displaceWalker } from '../src/engine/characters/walker-surface.js'

function make(seed, enabled, carry) {
  const places = placeIndex([{ id: 'home:test', kind: 'home', x: 0, z: 0 }],
    { x0: -20, x1: 20, z0: -20, z1: 20 })
  const system = createCharacters({ count: 1, seed, brain: 'agent', places, hoursPerSecond: 0,
    lod: { bodies: 1, walkerSurface: enabled, budgetMs: 1000 } })
  const p = system.people[0]
  Object.assign(p, { indoors: false, heading: 0, x: 0, z: 0, carry })
  dressPerson(p)
  return system
}

function measure(hz, seed, carry, direction, arrival) {
  const a = make(seed, true, carry), b = make(seed, false, carry)
  const p = a.people[0], control = b.people[0]
  const dt = 1 / hz, rows = []
  let leg = 0, hand = 0, push = 0, bumps = 0, passX = arrival?.x, passZ = arrival?.z
  const start = arrival?.start ?? 4
  let first = 0, later = 0, firstReset = null
  let stumble = 0, correction = 0, clearance = Infinity, bodyGap = Infinity
  const field = {}, look = { ...p.dress, features:p.dress.features | FEATURE.Box }
  for (let f = 0; f < 7*hz; f++) {
    // Start, walk straight, turn, collide with a moving person, stop.
    const time = f / hz
    if (f === 4*hz && start === 4) {
      passX = p.x - direction*.92 + p.vx*.55
      passZ = p.z + p.vz*.55
    }
    const personBody = direction && time >= start && time < 5.5
      ? { x: passX + direction*1.65*(time-4), z: passZ, r: .3, vx: direction*1.65, vz: 0 } : null
    for (const system of [a,b]) {
      if (f === hz/2) system.steer(p.id, { move:[0,.8], duration_s:5 })
      if (f === 3*hz) system.steer(p.id, { move:[.6,.85], duration_s:2 })
      if (f === 5*hz) system.steer(p.id, { action:'stop' })
      system.update(dt, { personBody })
    }
    assert.equal(p.x,control.x)
    assert.equal(p.z,control.z)
    assert.equal(p.heading,control.heading)
    bumps += a.stats.bumps
    if (!p.nearBody) continue
    stumble = Math.max(stumble,Math.hypot(...p.stumble))
    const shift = Math.hypot(p.x-p.ox,p.z-p.oz)
    correction = Math.max(correction,shift)
    if (arrival) {
      if (f === start*hz) first = shift
      else if (personBody) later = Math.max(later,shift)
      if (firstReset === null && p.nearBody.falls > 0) firstReset = f
    }
    if (personBody) {
      bodyGap = Math.min(bodyGap,Math.hypot(personBody.x-p.x, personBody.z-p.z) - p.rKind - personBody.r)
      if (carry) {
        // Inspect the actual solved SDF box, independently of the collision proxy.
        personSignals(field,p.world,p.body,{look,heading:p.heading,yaw:p.headYaw,phase:p.phase,palette:p.palette,carry})
        const dx=personBody.x-field.boxAt[0], dz=personBody.z-field.boxAt[2]
        const c=Math.cos(p.heading), s=Math.sin(p.heading)
        const u=Math.abs(c*dx-s*dz)-field.boxSize[0], v=Math.abs(s*dx+c*dz)-field.boxSize[2]
        const gap=Math.hypot(Math.max(0,u),Math.max(0,v))+Math.min(0,Math.max(u,v))-personBody.r
        clearance = Math.min(clearance,gap)
      }
    }
    const state = p.nearBody.surface
    assert.ok(state && !control.nearBody.surface)
    const error = j => Math.max(...[0,1,2].map(k => Math.abs(p.pose[j*3+k] - control.pose[j*3+k])))
    for (const j of [J.lAnkle,J.rAnkle,J.lToe,J.rToe]) leg = Math.max(leg,error(j))
    hand = Math.max(hand,error(J.lWrist),error(J.rWrist))
    for (const side of ['hindL','hindR']) {
      const force = w => w.nearBody.sim.limb(side).force[1]
      push = Math.max(push,Math.abs(force(p)-force(control)))
    }
    if (time >= 1 && time < 3) rows.push([
      p.pose[J.pelvis*3]*1000, state.bank*180/Math.PI, state.offset[1]*1000, state.offset[4]*1000,
      state.offset[11]*1000, state.offset[23]*1000,
    ])
  }
  const span = rows[0].map((_,i) => {
    const values = rows.map(row => row[i])
    return +(Math.max(...values)-Math.min(...values)).toFixed(2)
  })
  const mm = value => Number.isFinite(value) ? Math.round(value*10000)/10 : null
  const result = { hz, seed, outfit:p.dress.outfit, carry, direction, span, bumps,
    peakStumbleMm:mm(stumble), peakCorrectionMm:mm(correction),
    minimumBoxGapMm:mm(clearance), minimumBodyGapMm:mm(bodyGap),
    falls:[p.nearBody.falls,control.nearBody.falls], footDeltaM:leg, reactionDeltaN:push, wristDeltaM:hand }
  assert.equal(leg,0)
  assert.equal(push,0)
  assert.equal(result.falls[0],result.falls[1])
  if (carry) assert.ok(hand < .001)
  else assert.ok(span[1] > 3)
  if (arrival) Object.assign(arrival, { x:passX, z:passZ, firstMm:mm(first), laterMm:mm(later), firstReset })
  a.dispose()
  b.dispose()
  return result
}

// Isolate the new work on four previously recorded walks. Includes copying
// the shoulder targets and one sole observation for each physics substep.
// No graphics calls, no field compilation and no whole-body solve here.
function cost() {
  const dt = 1/72
  const people = [9,12,23,41].map(seed => {
    const sys = make(seed,true,0), p = sys.people[0]
    sys.steer(p.id,{move:[0,.8],duration_s:5})
    const poses = []
    for (let i=0; i<216; i++) {
      sys.update(dt)
      if (i>=72) poses.push(p.world.slice())
    }
    const { sim, surface, body } = p.nearBody
    const out = personSignals({},p.world,p.body,{look:p.dress,palette:p.palette})
    const steps = Math.ceil(dt/body.substeps)
    const pose = p.pose.slice()
    return { sys, sim, out, poses, pose, surface, steps }
  })
  const samples = []
  for (let batch=0; batch<55; batch++) {
    const start = process.threadCpuUsage()
    for (let cycle=0; cycle<40; cycle++) for (let i=0; i<144; i++) for (const {sim,out,poses,pose,surface,steps} of people) {
      pose.set(poses[i])
      surface.prepare(pose,dt,1)
      for (let k=0;k<steps;k++) sim.solve.onContactStep(dt/steps)
      surface.step(poses[i],dt)
      displaceWalker(out,surface.offset)
    }
    const cpu = process.threadCpuUsage(start)
    if (batch>=15) samples.push((cpu.user+cpu.system)/(144*40))
  }
  samples.sort((a,b)=>a-b)
  console.log('Four bodies, µs per frame, median and p95 of 40 batches',samples[20],samples[38])
  for (const p of people) p.sys.dispose()
}

if (process.argv.includes('--cost')) {
  cost()
  process.exit(0)
}

// Keep the same player trajectory in world space. Measure the original
// four-second arrival first. Use its anchor for the three-second replay,
// even if the approaching player changes how the walker steers.
if (process.argv.includes('--arrival')) {
  const runs = []
  for (const hz of [60,72,90]) for (const seed of [9,12,23,41]) for (const carry of [0,1])
    for (const direction of [-1,1]) {
      const anchor = { start:4 }
      const capture = arrival => {
        const { falls, minimumBoxGapMm, bumps } = measure(hz, seed, carry, direction, arrival)
        const { firstMm, laterMm, firstReset } = arrival
        return { firstMm, laterMm, firstReset, falls, minimumBoxGapMm, bumps }
      }
      const appear = capture(anchor)
      const approach = capture({ start:3, x:anchor.x, z:anchor.z })
      runs.push({ hz, seed, carry, direction, appear, approach })
    }
  console.log(JSON.stringify({ runs }, null, 2))
  process.exit(0)
}

const runs = []
for (const hz of [60,72,90]) for (const seed of [9,12,23,41]) for (const carry of [0,1])
  for (const direction of [0,-1,1]) runs.push(measure(hz,seed,carry,direction))
console.log(JSON.stringify({ direction:'0 clear, -1 crossing towards negative X, +1 towards positive X',
  span:['pelvis lateral mm','bank degrees','abdomen vertical mm','ribs vertical mm',
  'left thigh world z mm','left arm world z mm'], runs }, null, 2))
