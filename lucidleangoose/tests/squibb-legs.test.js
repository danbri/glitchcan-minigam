import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createSquibbWings, squibbDrivenWings } from '../src/worlds/squibb-body.js'
import { applyFlightPose } from '../src/worlds/flight-pose.js'
import { dragonMind } from '../src/worlds/dragonMind.js'
import { sampleFlight } from '../src/worlds/sky-route.js'
import doc from '../public/dragon/squibb.json' with { type: 'json' }

const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.0002, actual + ' vs ' + expected)

test('flight paw goals keep the four chains at their table lengths, including in a bank', () => {
  const model = createSquibbWings(doc)
  const signals = structuredClone(doc.channels)
  const pose = dragonMind().pose
  for (const speed of [12, 16, 22, 25, 27, 38]) {
    const flight = { ...sampleFlight(8), speed, bank: speed < 22 ? -0.6 : 0.6 }
    applyFlightPose(signals, pose, flight)
    model.step(1 / 72, flight, signals)
    model.write(signals)
    const { bones, joints } = model.read(signals)
    const bone = id => bones.find(b => b.id === id)
    for (const side of ['L', 'R']) for (const kind of ['fore', 'hind']) {
      const fore = kind === 'fore'
      const root = bone(kind + '0' + side).a
      const paw = bone(kind + '2' + side).b
      const girdle = bone(fore ? 'pectoral' : 'pelvis')
      assert.deepEqual(root, side === 'L' ? girdle.a : girdle.b)
      for (const [i, seg] of model.spec.legs[kind].entries()) {
        near(bone(kind + i + side).length, seg.length)
        if (!i) continue
        const q = joints.find(j => j.id === kind + 'j' + i + side).angle
        assert.ok(seg.lo <= q && q <= seg.hi, kind + ' joint ' + i + ' angle ' + q)
      }
      if (speed === 12 || speed >= 27) {
        const slow = speed === 12
        const goal = fore ? (slow ? [0.95, -1.95, 0.85] : [0.9, -1.74, 0.72])
          : (slow ? [0.6, -1.45, -1.97] : [0.52, -1, -2.18])
        if (side === 'R') goal[0] *= -1
        for (let k = 0; k < 3; k++) near(paw[k] - root[k], goal[k])
      }
    }
  }
})

test('the patrol driver keeps the grounded pose and freezes during the transition', () => {
  const driven = squibbDrivenWings(doc)
  const pose = dragonMind().pose
  const signals = structuredClone(doc.channels)
  for (const air of [0, 0.01, 0.5, 1, 0.5, 0.01, 0]) {
    const flight = { ...sampleFlight(8), air, speed: 22 }
    applyFlightPose(signals, pose, flight)
    const raw = structuredClone(signals)
    driven.step(1 / 60, signals, flight)
    if (air === 0) assert.deepEqual(signals, raw)
    else if (air === 1) assert.notDeepEqual(signals.rightHindPaw, raw.rightHindPaw)
    else if (air < 0.02) for (let k = 0; k < 3; k++) {
      assert.ok(Math.abs(signals.leftHock[k] - raw.leftHock[k]) < 0.001)
    }
    const held = structuredClone(signals)
    applyFlightPose(signals, pose, flight)
    driven.step(0, signals, flight)
    for (const key of Object.keys(held)) if (/Paw|Hock|Wrist|Elbow|Knee/.test(key)) assert.deepEqual(signals[key], held[key])
  }
})
