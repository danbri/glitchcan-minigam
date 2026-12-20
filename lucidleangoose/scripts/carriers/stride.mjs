// Walking with equal, prescribed downward forces at the two palms.
// SI units. Keep the same aiming gesture in the zero-load control.
// The independent variable is a force, so there is no box constraint.
import { bodyParams, cycleLength, J, JOINT_COUNT, poseInto } from '../../src/engine/characters/gait.js'
import { createPersonBody } from '../../src/engine/characters/person-body.js'
import { createSegmentLoad } from '../../src/engine/characters/segment-load.js'
import { tissueResponse } from '../../src/engine/characters/tissue-response.js'
import { calfPair } from '../../src/engine/characters/triceps-surae.js'
import { legBellies } from '../../src/engine/characters/muscle-belly.js'
import { shoulderDrive } from '../../src/engine/characters/walker-surface.js'
import { reserveBend, swivelArm } from '../../src/engine/characters/arm-clearance.js'

// The default crowd box is too narrow for the adult fields. Separate
// the two hand targets by the same fraction of stature on every frame.
export const spanRatio = 0.46

export function frameBody({ height, frame }, armStrength = 1) {
  // Keep the same mass index and walking style across the cast. The
  // clay and shadow profiles are deliberately absent from this mapping.
  const body = bodyParams(57, { age: 34, height, build: 0.5 })
  body.hipW = height * frame.hips
  body.shoulderW = height * frame.shoulders
  body.armStrength = armStrength
  return body
}

// Integrate a piecewise constant signal over every full window. A peak
// occurs when either the left or right edge coincides with a boundary.
export function peakMean(values, dt, seconds = 0.05) {
  if (!(dt > 0 && seconds > 0)) throw RangeError('Invalid duration')
  const width = seconds / dt,
    n = Math.floor(width),
    part = width - n
  if (!(width >= 1 && width <= values.length)) throw RangeError('Invalid time window')
  let sum = 0,
    peak = -Infinity
  for (let i = 0; i < n; i++) sum += values[i]
  for (let i = 0; i + n <= values.length; i++) {
    if (part === 0) peak = Math.max(peak, sum)
    else {
      if (i > 0) peak = Math.max(peak, sum + part * values[i - 1])
      if (i + n < values.length) peak = Math.max(peak, sum + part * values[i + n])
    }
    if (i + n < values.length) sum += values[i + n] - values[i]
  }
  return peak / width
}

export function trial(
  profile,
  {
    kg = 5,
    strength = 1,
    hz = 72,
    speed = 1.15,
    record = false,
    free = false,
    compliance = 1,
    seconds = 4,
    span = spanRatio,
    bench,
    contractileFraction,
    achilles,
    tensionOnly=false,
  } = {},
) {
  if (!Number.isFinite(span) || span <= 0) throw RangeError('Invalid grip span')
  if (free && kg) throw RangeError('Use empty hands for a free walk')
  if (seconds !== 4 && seconds !== 8) throw RangeError('Invalid walk duration')
  if (
    ![60, 72, 90].includes(hz) ||
    !(Number.isFinite(kg) && kg >= 0 && Number.isFinite(speed) && speed > 0)
  )
    throw RangeError('Invalid walk')
  const body = frameBody(profile, strength)
  const fit = free && profile.swingFit
  if (free) {
    body.sway = Math.min(.045, body.hipW*.20)
    body.armOut = Math.max(body.armOut, fit ? fit.armOut : .28)
    body.armSwing = .42
  }
  const tissue = record ? tissueResponse({ compliance }) : null
  const person = createPersonBody(body)
  const muscle = record && contractileFraction != null ? legBellies(person, true, contractileFraction) : null
  if(achilles && !['shared','independent'].includes(achilles))throw RangeError('Invalid Achilles mode')
  const calves = record && achilles ? calfPair(person,{shared:achilles==='shared',fraction:contractileFraction,tensionOnly}) : null
  const { sim } = person,
    mass = person.body.trunk.mass,
    dt = 1 / hz
  // Bench only. The engine ceilings dt / maximum step. Set the cap
  // inside the requested bin to avoid a floating-point extra step.
  if (bench?.steps != null) {
    if (!Number.isInteger(bench.steps) || bench.steps < 1 || bench.steps > 256)
      throw RangeError('Invalid physics step count')
    person.body.substeps = dt / (bench.steps - 0.5)
  }
  if (!Number.isFinite(bench?.phaseFrames ?? 0)) throw RangeError('Invalid starting phase')
  const pose = new Float32Array(JOINT_COUNT * 3)
  const hands = ['foreL', 'foreR'].map((limb) => createSegmentLoad(sim, { limb, segment: 2, t: 0.5 }))
  sim.solve.loads = hands
  const legs = ['hindL', 'hindR'].map((l) => sim.limb(l))
  const drive = free ? shoulderDrive(sim, body.shoulderW) : null
  let bank = 0
  const elbows = ['bicL', 'bicR'].map((name) => sim.muscles.find((m) => m.name === name))
  const warm = hz,
    frames = seconds * hz,
    steps = Math.ceil(dt / person.body.substeps),
    h = dt / steps
  const net = new Float64Array(frames * steps)
  const series = record ? [] : null
  const drag = (sim.solve.trunkDamping ?? 1) * person.body.trunk.damping * mass
  const stride = cycleLength(body, speed)
  let startY = 0,
    vy = 0,
    inputY = 0,
    started = false
  let damping = 0,
    gravity = 0,
    other = 0,
    palms = 0,
    left = 0,
    right = 0,
    reset = 0
  let samples = 0,
    peak = 0,
    saturated = 0,
    single = 0,
    flight = 0,
    side = 0,
    changes = 0
  let handY = 0,
    shoulderY = 0,
    frameL = 0,
    frameR = 0
  // Capture the actual wrapper force. It includes the external catch
  // when active. Joint requests affect momentum via the feet already.
  const advance = sim.step
  let collect = false
  sim.step = (seconds, input) => {
    if (collect) {
      if (!started) {
        started = true
        startY = sim.trunk.vy
      } else reset += mass * (sim.trunk.vy - vy)
      vy = sim.trunk.vy
      inputY = input.force?.[1] ?? 0
    }
    advance(seconds, input)
  }
  sim.solve.onContactStep = (duration) => {
    if (Math.abs(duration - h) > 1e-10) throw Error('Unexpected solver rate')
    muscle?.step(duration)
    if(calves)for(const calf of calves)calf.step(duration)
    const l = legs[0].contact ? legs[0].force[1] : 0,
      r = legs[1].contact ? legs[1].force[1] : 0
    frameL += l / steps
    frameR += r / steps
    if (!collect) return
    net[samples++] = l + r
    peak = Math.max(peak, l + r)
    left += l * h
    right += r * h
    damping -= drag * vy * h
    gravity -= 9.81 * mass * h
    other += inputY * h
    palms += (hands[0].force[1] + hands[1].force[1]) * h
    vy = sim.trunk.vy
    const a = l > 0.01 * mass * 9.81,
      b = r > 0.01 * mass * 9.81
    if (a !== b) {
      const next = a ? 1 : -1
      if (side && side !== next) changes++
      side = next
      single++
    } else if (!a) flight++
    for (let j = 0; j < 2; j++) {
      handY += hands[j].position[1]
      if (elbows[j].a >= 0.99) saturated++
    }
  }
  bench?.attach?.({ body, person, h, steps, warm })
  let phase = body.phase0 + ((bench?.phaseFrames ?? 0) * speed * dt) / stride
  for (let frame = 0; frame < warm + frames; frame++) {
    collect = frame >= warm
    phase += (speed * dt) / stride
    const load = -kg * 9.81 * 0.5 * Math.min(1, (frame * dt) / 0.5)
    for (const hand of hands) hand.force[1] = load
    poseInto(pose, body, { phase, speed, walk: 1, carry: free ? 0 : 1, carrySpan: span * body.H, t: frame * dt })
    if (free) {
      if (fit) reserveBend(pose, body, fit.reserve)
      // Load on the left sole lowers the left end of the shoulder line.
      // Drive both arm sockets and their targets from the last contact interval.
      bank = drive(pose, dt, (frameL - frameR) / (mass * 9.81))
    }
    frameL = frameR = 0
    person.update(pose, { dt, x: 0, z: frame * speed * dt, heading: 0, phase, speed, freeArms: free ? 1 : 0 })
    const tips = record && collect ? hands.map((hand, i) => {
      const end = sim.segmentPoint(i ? 'foreR' : 'foreL', 2, 1, [0, 0, 0])
      end[0] += pose[0] - sim.trunk.x
      end[2] += pose[2] - sim.trunk.z
      return end
    }) : null
    // The four-angle biped has no independent swivel. Orient the free
    // elbow about the solved reach before sampling regional acceleration.
    if (fit) {
      swivelArm(pose, tips?.[0], 1, fit.swivel)
      swivelArm(pose, tips?.[1], -1, fit.swivel)
    }
    tissue?.step(pose, dt)
    if (!collect) continue
    shoulderY += pose[3 * J.lShoulder + 1] + pose[3 * J.rShoulder + 1]
    if (record) {
      const frameData = {
        joints: pose.slice(),
        offset: tissue.offset.slice(),
        bank,
        tips,
        left: frameL,
        right: frameR,
        activation: (elbows[0].a + elbows[1].a) / 2,
        phase,
      }
      if (muscle) frameData.fibres = muscle.paths.map(({ length, path, rate, tension, activation, focus, scale }) =>
        ({ length, path, rate, tension, activation, focus, scale }))
      if(calves)frameData.calves=calves.map(calf=>calf.snapshot())
      series.push(frameData)
    }
  }
  const residual = mass * (vy - startY) - (gravity + left + right + other + damping + palms + reset)
  if (samples !== net.length || !(Math.abs(residual) < 1e-7))
    throw Error('Vertical impulse mismatch ' + residual)
  const duration = samples * h
  const report = {
    mass,
    kg,
    strength,
    hz,
    samples,
    changes,
    falls: person.falls,
    assist: person.assist,
    airborneMs: flight * h * 1000,
    singleMs: single * h * 1000,
    handHeight: handY / (2 * samples),
    shoulderHeight: shoulderY / (2 * frames),
    elbowLimit: saturated / (2 * samples),
    groundN: (left + right) / duration,
    peakN: peak,
    peak50N: peakMean(net, h),
    impulse: {
      left,
      right,
      gravity,
      palms,
      damping,
      other,
      reset,
      delta: mass * (vy - startY),
      residual,
    },
  }
  const take = { report, series, body }
  if (muscle) take.materials = muscle.paths.map(p => p.material)
  if(calves)take.calves=calves.map(calf=>calf.material)
  return take
}
