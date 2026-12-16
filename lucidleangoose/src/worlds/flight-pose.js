// Offsets in the same joint frames as gait(). All lengths are local metres.
// Flight drives the same live SDF instance and leaves the sensor simulation
// intact. The caller can use the final head and jaw to aim the fire emitter.
import { hinge } from './gait.js'
import { strokeWarp } from '../engine/characters/wing.js'

const { sin, cos, max, min, hypot } = Math
const radians = Math.PI / 180
const mix = (a, b, w) => a + (b - a) * w
const clamp = (x, a, b) => min(b, max(a, x))
const smooth = (a, b, x) => {
  const u = clamp((x - a) / (b - a), 0, 1)
  return u * u * (3 - 2 * u)
}

// During a pivot two diagonal pairs trade support. Each paw stays at
// a fixed world angle until its swing. Move the contact back through
// inverse body yaw before solving the elbow or hock in the local frame.
export function turnStep(pivot, sign, fore, foot) {
  if (!pivot || Math.abs(pivot.total) < 0.005) return 0
  const steps = Math.max(1, Math.ceil(Math.abs(pivot.total) / 0.72))
  const phase = clamp(pivot.angle / pivot.total, 0, 1) * steps
  const start = sign === (fore ? 1 : -1) ? 0 : 0.5
  const index = Math.floor(phase)
  const fraction = clamp((phase - index - start) * 2, 0, 1)
  const travel = ((index + smooth(0, 1, fraction)) * pivot.total) / steps
  const angle = travel - pivot.angle
  const x = sign * ((fore ? 1.91 : 1.643) + foot[0])
  const z = (fore ? 2.07 : -2.389) + foot[2]
  foot[0] += sign * (x * (cos(angle) - 1) + z * sin(angle))
  foot[2] += z * (cos(angle) - 1) - x * sin(angle)
  foot[1] += 0.31 * sin(Math.PI * fraction) ** 2
  return (sign * angle) / radians
}

export function applyFlightPose(s, pose, flight) {
  const {
    weight: w = 1,
    air = 0,
    flap = 0,
    power = 0,
    crouch = 0,
    display = 0,
    bank = 0,
    pitch = 0,
    time: t = 0,
  } = flight
  if (w <= 0) return
  const blend = (name, value) => {
    if (w === 1) {
      s[name] = value
      return
    }
    const old = s[name]
    s[name] = Array.isArray(value) ? value.map((v, i) => mix(old[i], v, w)) : mix(old, value, w)
  }
  const lift = smooth(0, 0.82, air)
  const load = power * lift
  const breath = s.breath
  const flare = max(display, 0.38 * crouch * power)
  const open = max(flare, smooth(0, 0.6, air))
  const beat = cos(flap)
  const surge = sin(flap)
  const chest = [
    0.08 * sin(t * 1.9) * display - 0.08 * bank * lift,
    0.29 * display - 0.49 * crouch + lift * (0.12 - 0.15 * power * beat),
    -0.24 * display + 0.17 * crouch + 0.115 * lift * power * surge,
  ]
  const pelvis = [
    -0.055 * sin(t * 1.9) * display,
    -0.12 * display - 0.52 * crouch + lift * (0.05 - 0.08 * power * cos(flap - 0.5)),
    -0.06 * crouch + 0.055 * lift * power * surge,
  ]
  blend('chestShift', chest)
  blend('pelvisShift', pelvis)
  blend('airfoil', lift)
  blend('foldWings', 1 - open)
  blend('spread', clamp(0.57 + 0.44 * display + 0.2 * open + 0.08 * sin(2 * t), 0, 1))
  // in the air the sail's billow follows the beat alone (a free sway on its own clock read as a second, weaker flap)
  blend('wind', (1 - lift) * 0.48 * sin(t * 2.05) - 0.94 * surge * max(load, 0.3 * lift))
  blend('beat', 0.15 * breath + 0.65 * display + 0.42 * beat * power)
  blend('wingRock', 2 * sin(t * 1.7))
  for (const sign of [1, -1]) {
    const side = sign === 1 ? 'left' : 'right'
    const joint = (name, value) => blend(side + name, value)
    // Rotate from the shoulder. A short, fast power stroke loads each
    // membrane, then the outer digits spill air on recovery. A bank adds
    // differential incidence and a slight timing offset to each wing.
    // One committed stroke a beat: the downstroke (phase 0 to pi) takes 58 % of the cycle, the upstroke is quicker
    // (birds and bats: 55 to 60 % down); each half at a constant rate (strokeWarp), with no mid-stroke slowdown
    const phase =
      2 * Math.PI * strokeWarp(flap / (2 * Math.PI), 0.58) +
      sign * (0.048 * sin(t * 1.54) - 0.074 * bank)
    const velocity = sin(phase)
    const recovery = max(0, -velocity)
    // a full stroke even at cruise power (at 3 + 44 x power a cruise beat was a 14 degree twitch)
    const amplitude = 14 + 36 * power
    // Shorten the lower half of the stroke while the soles still skim a
    // landing. Changing the amplitude avoids snapping at a hard stop.
    const drop = min(amplitude, 9 + 36 * smooth(0.6, 1, air))
    const stroke = mix(-drop, amplitude, 0.5 + 0.5 * cos(phase))
    joint('Stroke', [
      -5.5 + 1.8 * velocity * power,
      -8 + load * (15 * recovery - 3 * velocity),
      -48 + stroke + sign * bank * 3,
    ])
    const lag = 1.25 * velocity * load + 0.2 * sin(phase - 0.66) - 0.22
    joint('WingLag', [-0.829 * lag, 0.559 * lag, -0.65 * load * recovery])
    // Fold the wrists underneath the chest and trail the hocks. Elbow
    // and knee solve in opposite directions, as they do on the street.
    const asym = sign * 0.07 * lift * sin(t * 2.57)
    const shoulder = [sign * chest[0] + 0.13 * crouch, chest[1] + asym, chest[2] - 0.08 * lift]
    const hip = [sign * pelvis[0] + 0.1 * crouch, pelvis[1] - asym, pelvis[2] - 0.17 * lift]
    const hand = [0.06 - lift * 0.31, lift * 1.32 + asym, 0.02 + sign * 0.17 - 0.74 * lift]
    const frontYaw = turnStep(flight.pivot, sign, true, hand)
    const wrist = [hand[0], hand[1] - 0.12 * lift, hand[2] + 0.2 * lift]
    const foot = [0.08 - 0.34 * lift, lift * 1.58 - asym, -0.06 - 0.08 * sign - 1.58 * lift]
    const oldHeel = foot.slice()
    const backYaw = turnStep(flight.pivot, sign, false, foot)
    const hock = [0.05 - 0.17 * lift, 0.96 * lift - 0.18 * crouch - asym, -0.97 * lift - 0.18 * crouch]
    for (let i = 0; i < 3; i++) hock[i] += 0.74 * (foot[i] - oldHeel[i])
    joint('Shoulder', shoulder)
    joint('Wrist', wrist)
    joint('Elbow', hinge([3.017, 0.814], [1.82, 0.489], [0.542, 1.952], shoulder, wrist, 1))
    joint('ForePaw', hand)
    joint('ForeTurn', [31 * lift, frontYaw + 5 - 17 * lift, -3 * lift])
    joint('Hip', hip)
    joint('Hock', hock)
    joint('Knee', hinge([2.617, -2.235], [1.46, -1.39], [0.958, -3.273], hip, hock, -1))
    joint('HindPaw', foot)
    joint('HindTurn', [48 * lift, backYaw + 3 - 13 * lift, 5 * lift])
  }

  // Lift the throat for the roof challenge and reach forward when diving.
  // Keep some target tracking, particularly while waiting on the perch.
  const gaze = (1 - 0.76 * display) * (1 - 0.73 * lift)
  const yaw = clamp(gaze * s.headTurn[1] + 12 * display * sin(2.1 * t) + bank * 18 * lift, -25, 25)
  const nod = clamp(
    gaze * s.headTurn[0] +
      display * (-32 + 3 * sin(6.5 * t)) +
      lift * (7 + 2.7 * load * sin(flap - 0.54) + (0.44 * pitch) / radians) +
      crouch * 9,
    -42,
    36,
  )
  const neck = [
    0.29 * gaze * s.neck[0] + chest[0] + 1.03 * sin(yaw * radians),
    4.14 +
      0.11 * breath +
      1.64 * display -
      0.68 * crouch +
      lift * (-0.86 - 0.085 * power * cos(flap - 0.5)),
    3.6 - 0.79 * display + 0.35 * crouch + 0.67 * lift,
  ]
  const forward = 0.47 * cos(nod * radians)
  blend('neck', neck)
  blend('head', [
    neck[0] + forward * sin(yaw * radians),
    neck[1] - 0.47 * sin(nod * radians),
    neck[2] + forward * cos(yaw * radians),
  ])
  blend('headTurn', [nod, yaw, gaze * s.headTurn[2] - bank * lift * 27])
  blend('jaw', max(s.jaw, 0.24 + 0.24 * lift + 0.76 * display, 0.97 * min(1, s.fire)))
  blend('alert', max(s.alert, 0.32 + lift * 0.38 + 0.63 * display))

  // Wave the crest progressively from pelvis to stinger. Rotate each live
  // link into the wave rather than mixing endpoints and losing tail length.
  const point = s.tail0
  let prevX = point[0],
    prevY = point[1],
    prevZ = point[2]
  blend('tail0', [pelvis[0], 2.14 + pelvis[1], -2.6 + pelvis[2]])
  for (let i = 1; i < pose.tail.length; i++) {
    const u = i / (pose.tail.length - 1)
    const name = 'tail' + i,
      p = s[name],
      a = s['tail' + (i - 1)]
    const sweep =
      u *
      (0.28 * sin(1.95 * t - 3.8 * u) +
        display * (0.82 + 0.37 * sin(3 * t - 4 * u)) -
        bank * lift * 0.91)
    const tilt = mix(
      (-0.37 + 0.14 * crouch) * sin(4.22 * u) + 0.22 * display * u,
      -0.045 + 0.12 * sin(flap - 4.2 * u) * power + 0.14 * cos(2 * t - 2.6 * u) + 0.23 * pitch,
      lift,
    )
    const dx = mix(p[0] - prevX, 0.68 * sin(sweep) * cos(tilt), w)
    const dy = mix(p[1] - prevY, 0.68 * sin(tilt), w)
    const dz = mix(p[2] - prevZ, -0.68 * cos(sweep) * cos(tilt), w)
    // Respect the same tapering floor as the Verlet chain while the
    // haunches compress. Project the remaining length onto the roof.
    const floor = (0.16 + 0.77 * (1 - u)) * (1 - lift)
    const rise = max(floor - a[1], (0.68 * dy) / max(0.00001, hypot(dx, dy, dz)))
    const k = Math.sqrt(max(0, 0.68 * 0.68 - rise * rise)) / max(0.00001, hypot(dx, dz))
    prevX = p[0]
    prevY = p[1]
    prevZ = p[2]
    s[name] = [a[0] + k * dx, a[1] + rise, a[2] + k * dz]
  }
}
