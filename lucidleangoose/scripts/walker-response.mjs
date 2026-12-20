// node scripts/walker-response.mjs [--arrival [--range | --holdout | --fresh60 | --repeat] | --motion [--pivot] | --turns | --cost]
// node scripts/walker-response.mjs --trace 72 75 0 1 approach 349 352
// Two copies of one steerable Earth walker. Compare enabling the shoulder
// drive and field response with the existing pose-only path in the same build.
import { pathToFileURL } from 'node:url'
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

// The planner can advance under a push even after the route stops. Track
// the actual load in substeps and same-point travel at frame boundaries.
function observe(p, hz, trace, ticks) {
  const { sim, body } = p.nearBody
  const feet = ['hindL','hindR'].map(side => sim.limb(side))
  const weight = body.trunk.mass * 9.81
  const previous = []
  let peak = 0, unloaded = 0, sliding = 0, travel = 0, sag = 0, recovery = 0, released = 0
  const onStep = sim.solve.onContactStep
  const onPad = sim.solve.onPadVelocity
  let frame = 3*hz, tick = 0, framePeak = 0
  const velocity = [[],[]]
  if (trace) sim.solve.onPadVelocity = (foot,prior,x,y,z) => {
    onPad?.(foot,prior,x,y,z)
    const i = feet.indexOf(foot)
    if (i >= 0 && frame >= trace.first && frame <= trace.last)
      velocity[i][prior ? 0 : 1] = [x,y,z].map(v=>+v.toFixed(4))
  }
  sim.solve.onContactStep = h => {
    onStep(h)
    tick++
    let sum = 0
    let slip = false
    for (let i=0; i<feet.length; i++) {
      const foot = feet[i]
      const load = foot.contact ? foot.force[1] / weight : 0
      if (ticks && i === 1 && frame >= 4*hz) ticks.push([foot.soleIdx,+load.toFixed(4)])
      if (trace && frame >= trace.first && frame <= trace.last) {
        const [before,after] = velocity[i]
        trace.rows.push({ frame, tick, side:i ? 'right' : 'left', point:foot.soleIdx,
          rolling:!!foot.rolling, compliance:foot.contact ? foot.gamma : null,
          penetrationMm:mm(foot.pen), load:+load.toFixed(4), sliding:load>=.02 && !!foot.sliding,
          before:before ?? null, after:after ?? null })
        velocity[i].length = 0
      }
      // Reject a roll or loss of contact between two display frames.
      if (load < .02 || previous[i]?.point !== foot.soleIdx) previous[i] = null
      if (load >= .02 && foot.sliding) slip = true
      peak = Math.max(peak,load)
      framePeak = Math.max(framePeak,load)
      sum += load
    }
    if (slip) sliding += h
    if (sum < .02) unloaded += h
  }
  return {
    frame(f, inspect, player) {
      frame = f+1
      tick = 0
      const pushed = p.pushSpeed ?? 0
      if (f >= 5*hz && f < 5.5*hz && p.speed < .1) recovery += pushed / hz
      if (f >= 5.5*hz) released = Math.max(released, Math.abs(pushed))
      sag = Math.max(sag,body.trunk.height-sim.trunk.y)
      const c = Math.cos(p.heading), s = Math.sin(p.heading)
      feet.forEach((foot,i) => {
        const last = previous[i]
        previous[i] = null
        if (!foot.contact || foot.force[1] < .02*weight) return
        // foot.end is from before the last substep integrated. Use the
        // selected point on the final bones with the final world pose.
        const { length, offset } = foot.sole[foot.soleIdx]
        const end = sim.segmentPoint(foot.name,2,0,[0,-length*Math.cos(offset),length*Math.sin(offset)])
        const dx = p.pose[J.pelvis*3] + end[0], dz = p.pose[J.pelvis*3+2] + end[2]
        const x = p.x + c*dx + s*dz, z = p.z - s*dx + c*dz
        const step = last && last.point === foot.soleIdx ? Math.hypot(x-last.x,z-last.z) : null
        if (step !== null) travel = Math.max(travel,step)
        previous[i] = { x,z,point:foot.soleIdx,step }
      })
      if (inspect) inspect(f,p,player,previous,framePeak)
      framePeak = 0
    },
    // For the frame inspector only. The drawn toe is a different landmark.
    support() {
      return feet.map((foot,i) => {
        const s = previous[i]
        return s ? { x:mm(s.x), z:mm(s.z), point:s.point, step:mm(s.step),
          load:+(foot.force[1]/weight).toFixed(3) } : null
      })
    },
    finish() {
      sim.solve.onContactStep = onStep
      if (trace) sim.solve.onPadVelocity = onPad
      return { peakBW:+peak.toFixed(2), unloadedMs:Math.round(1000*unloaded),
        slidingMs:Math.round(1000*sliding), maxSoleStepMm:mm(travel), maxSagMm:mm(sag), recoveryMm:mm(recovery), released }
    }
  }
}

const mm = value => Number.isFinite(value) ? Math.round(value*10000)/10 : null

// Horizontal clearance between a player and the box at the solved hands.
// Keep the old sharp footprint for comparison with the original crossing
// study. The field rounds the corners inside that footprint (kind 3).
export function parcelGaps(field,p,player,look={...p.dress,features:p.dress.features|FEATURE.Box}) {
  personSignals(field,p.world,p.body,{look,heading:p.heading,yaw:p.headYaw,phase:p.phase,palette:p.palette,carry:p.carry})
  const dx=player.x-field.boxAt[0], dz=player.z-field.boxAt[2]
  const c=Math.cos(p.heading), s=Math.sin(p.heading)
  const u=Math.abs(c*dx-s*dz)-field.boxSize[0], v=Math.abs(s*dx+c*dz)-field.boxSize[2]
  const gap=(a,b)=>Math.hypot(Math.max(0,a),Math.max(0,b))+Math.min(0,Math.max(a,b))
  const r=.008
  return {sharp:gap(u,v)-player.r, round:gap(u+r,v+r)-r-player.r}
}

function measure(hz, seed, carry, direction, arrival, inspect, turnX=.6, options) {
  const a = make(seed, true, carry), b = make(seed, false, carry)
  const p = a.people[0], control = b.people[0]
  if (options?.phaseOffset) {
    p.phase += options.phaseOffset
    control.phase += options.phaseOffset
  }
  const dt = 1 / hz, rows = []
  let leg = 0, hand = 0, push = 0, bumps = 0, passX = arrival?.x, passZ = arrival?.z
  const start = arrival?.start ?? 4
  let observer, contact
  let first = 0, later = 0, firstReset = null
  let stumble = 0, correction = 0, clearance = Infinity, bodyGap = Infinity
  const field = {}, look = { ...p.dress, features:p.dress.features | FEATURE.Box }
  for (let f = 0; f < 7*hz; f++) {
    // Start, walk straight, turn, collide with a moving person, stop.
    const time = f / hz
    if (f === 4*hz && start === 4) {
      passX = options?.mark?.x ?? (p.x - direction*.92 + p.vx*.55)
      passZ = options?.mark?.z ?? (p.z + p.vz*.55)
    }
    const personBody = direction && time >= start && time < 5.5
      ? { x: passX + direction*1.65*(time-4), z: passZ, r: .3, vx: direction*1.65, vz: 0 } : null
    if (arrival && f === 3*hz) {
      options?.beforeTurn?.(p)
      observer = observe(p,hz,arrival.trace,arrival.ticks)
    }
    for (const system of [a,b]) {
      if (f === hz/2) system.steer(p.id, { move:[0,.8], duration_s:5 })
      if (f === 3*hz) system.steer(p.id, { move:[turnX,.85], duration_s:2 })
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
      if (observer && !contact) {
        observer.frame(f,inspect,personBody)
        if (f === 6*hz-1) contact = observer.finish()
      }
      if (arrival.frames && f >= 4*hz && f < 6*hz) {
        const { body, sim, falls } = p.nearBody
        arrival.frames.push({ f, falls, sag:mm(body.trunk.height-sim.trunk.y),
          push:mm(p.pushSpeed ?? 0), world:Array.from(p.world,mm), support:observer.support(),
          right:arrival.ticks?.splice(0) })
      }
      if (f === start*hz) first = shift
      else if (personBody) later = Math.max(later,shift)
      if (firstReset === null && p.nearBody.falls > 0) firstReset = f
    }
    if (personBody) {
      bodyGap = Math.min(bodyGap,Math.hypot(personBody.x-p.x, personBody.z-p.z) - p.rKind - personBody.r)
      if (carry) clearance = Math.min(clearance,parcelGaps(field,p,personBody,look).sharp)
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
  const result = { hz, seed, outfit:p.dress.outfit, carry, direction, span, bumps,
    peakStumbleMm:mm(stumble), peakCorrectionMm:mm(correction),
    minimumBoxGapMm:mm(clearance), minimumBodyGapMm:mm(bodyGap),
    falls:[p.nearBody.falls,control.nearBody.falls], footDeltaM:leg, reactionDeltaN:push, wristDeltaM:hand }
  assert.equal(leg,0)
  assert.equal(push,0)
  assert.equal(result.falls[0],result.falls[1])
  if (carry) assert.ok(hand < .001)
  else assert.ok(span[1] > 3)
  if (arrival) Object.assign(arrival, { x:passX, z:passZ, firstMm:mm(first), laterMm:mm(later), firstReset, ...contact })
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

// Replay the same player line one second earlier, even if the walker's
// steering changes. Both times include a live and a pose-only run.
export function crossing(hz, seed, carry, direction, options, turnX=.6) {
  const anchor = { start:4 }
  const capture = (arrival,inspect) => {
    const { falls, minimumBoxGapMm, bumps } = measure(hz, seed, carry, direction, arrival, inspect, turnX, options)
    const { start, x, z, ...motion } = arrival
    return { ...motion, falls, minimumBoxGapMm, bumps }
  }
  const appear = capture(anchor,options?.appear)
  const approach = capture({ start:3, x:anchor.x, z:anchor.z },options?.approach)
  return { hz, seed, carry, direction, appear, approach }
}

// The pivot clock also drives ordinary turns. Exercise both directions of
// travel without the player, including the turn back as steering expires.
function turn(hz, seed, carry, reverse) {
  const system = make(seed, true, carry), p = system.people[0]
  let observer, spin = 0
  for (let f=0; f<5*hz; f++) {
    if (f === hz/2) system.steer(p.id, { move:[0,.8], duration_s:4 })
    if (f === 2*hz) {
      observer = observe(p,hz)
      system.steer(p.id, { move:reverse ? [.05,-.8] : [.8,0], duration_s:2 })
    }
    system.update(1/hz)
    if (observer) {
      observer.frame(f)
      if (p.speed < .3 && Math.abs(p.omega) > 1.5) spin++
    }
  }
  const result = { hz, seed, carry, reverse, spin, falls:p.nearBody.falls, ...observer.finish() }
  system.dispose()
  return result
}

export function traceCrossing(hz,seed,carry,direction,entry,first,last,frames) {
  assert.ok([hz,seed,carry,direction,first,last].every(Number.isInteger) &&
    [60,72,90].includes(hz) && [0,1].includes(carry) && [-1,1].includes(direction) &&
    ['appear','approach'].includes(entry) && first >= 3*hz && first <= last && last < 6*hz,
    'Use --trace HZ SEED CARRY DIRECTION ENTRY FIRST LAST within seconds [3,6)')
  const trace = { hz,seed,carry,direction,entry,first,last,rows:[] }
  const anchor = { start:4 }
  if (entry === 'approach') {
    measure(hz,seed,carry,direction,anchor)
    anchor.start = 3
  }
  measure(hz,seed,carry,direction,{ ...anchor,trace,frames })
  return trace
}

function run() {
  if (process.argv[2] === '--trace') {
    const args = process.argv.slice(3).map((v,i)=>i===4 ? v : Number(v))
    return console.log(JSON.stringify(traceCrossing(...args),null,2))
  }
  if (process.argv.includes('--cost')) return cost()
  if (process.argv.includes('--turns')) {
    const runs = []
    for (const hz of [60,72,90]) for (const seed of [9,12,23,41,75,88,97,133]) {
      for (const carry of [0,1]) for (const reverse of [true,false]) runs.push(turn(hz,seed,carry,reverse))
    }
    return console.log(JSON.stringify({ runs }, null, 2))
  }
  const arrival = process.argv.includes('--arrival')
  if (process.argv.includes('--motion')) {
    // Keep the two original clips and their order for crossing-film.mjs.
    const pivot = process.argv.includes('--pivot')
    const clips = (pivot ? [23,41,75] : [23,41]).map(seed => {
      const anchor = { start:4 }
      measure(72,seed,0,1,anchor)
      const frames = []
      measure(72,seed,0,1,{ start:3, x:anchor.x, z:anchor.z, frames, ticks:pivot ? [] : null })
      return { seed, frames }
    })
    return console.log(JSON.stringify({ hz:72, clips }))
  }
  const holdout = arrival && process.argv.includes('--holdout')
  const fresh = arrival && process.argv.includes('--fresh60')
  const first = fresh ? 122 : holdout ? 86 : arrival && process.argv.includes('--range') ? 50 : 0
  // Same twelve additional walkers at every display rate.
  const repeat = arrival && process.argv.includes('--repeat')
  const seeds = repeat ? Array.from({length:12},(_,i) => i+158)
    : first ? Array.from({length:36},(_,i) => i+first) : [9,12,23,41]
  const rates = first ? [fresh ? 60 : holdout ? 90 : 72] : [60,72,90]
  const runs = []
  for (const hz of rates) for (const seed of seeds) for (const carry of [0,1]) {
    if (arrival) {
      for (const direction of [-1,1]) runs.push(crossing(hz,seed,carry,direction))
    } else {
      for (const direction of [0,-1,1]) runs.push(measure(hz,seed,carry,direction))
    }
  }
  const meta = arrival ? {} : { direction:'0 clear, -1 crossing towards negative X, +1 towards positive X',
    span:['pelvis lateral mm','bank degrees','abdomen vertical mm','ribs vertical mm',
      'left thigh world z mm','left arm world z mm'] }
  console.log(JSON.stringify({ ...meta, runs }, null, 2))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) run()
