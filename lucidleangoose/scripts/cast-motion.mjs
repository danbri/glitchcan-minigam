// Fit a single greeting to each adult's existing three-dimensional fields.
// node scripts/cast-motion.mjs > docs/studies/05-figures/cast-motion.json
import { pathToFileURL } from 'node:url'
import { cast } from './fields/cast.mjs'
import { greeting, landmarks } from './fields/greeting.mjs'
import { benchmark, ribClearanceProbe } from './arm-lift.mjs'
import { compileField } from '../src/engine/field-program.js'
import { sampleField } from '../src/engine/field-sample.js'
import { createArmLift } from '../src/engine/characters/arm-lift.js'

// Use the greeting's right arm and leave the other gesture, frame, tissue
// distribution, head turn and stance with the person.
export function greetingCast(profile) {
  const { limbs, neck } = landmarks(profile)
  const shoulderY = [null, limbs[1].shoulder[1] - neck[1]]
  return {
    ...profile,
    raised: true,
    pose: { ...profile.pose, shoulderY, arms: [null, profile.pose.arms?.[1]] },
  }
}

export function movingField(profile, layer, angles) {
  const doc = greeting(layer, [greetingCast(profile)])
  const field = compileField(doc)
  const motion = doc.armLift
  Object.assign(motion.angles, angles)
  const rig = createArmLift(motion)
  return {
    field,
    rig,
    angles: motion.angles,
    pose(t) {
      field.update(rig.pose(t))
    },
  }
}

// Look for points inside both the right arm and adjacent trunk or hip.
// This samples the inward side of the elbow. It cannot certify clearance
// of the whole body. Negative values prove that the two regions overlap.
function elbowProbe(body, height) {
  const groups = body.field.groups
  const arm = { visibleGroups: groups.filter((g) => g.shapes[0].layerId.endsWith('_ArmR')) }
  const torso = {
    visibleGroups: groups.filter((g) => /_(Torso|Flanks|LegR|Pelvis|Back)$/.test(g.shapes[0].layerId)),
  }
  if (!arm.visibleGroups.length || !torso.visibleGroups.length) throw Error('Missing elbow or torso')
  const point = body.rig.outputs.elbow.clone()
  return () => {
    const centre = body.rig.outputs.elbow
    let best = Infinity
    // 6 mm grid centred on the moving elbow. The right elbow is at -X.
    for (let x = 0; x <= 90; x += 6)
      for (let y = -42; y <= 42; y += 6)
        for (let z = -42; z <= 42; z += 6) {
          point.set(
            centre.x * height + x / 1000,
            centre.y * height + y / 1000,
            centre.z * height + z / 1000,
          )
          const a = sampleField(arm, point)
          if (a < best) best = Math.min(best, Math.max(a, sampleField(torso, point)))
        }
    return best * 1000
  }
}

export function fitGreeting(profile) {
  let skin = movingField(profile, 'surface')
  let skeleton = movingField(profile, 'skeleton')
  let blade = ribClearanceProbe(skeleton.field, profile.name)
  let elbow = elbowProbe(skin, profile.height)
  const { forward, lower } = skin.angles
  function measure() {
    let bladeMm = Infinity,
      elbowMm = Infinity,
      bladeAt,
      elbowAt
    for (let i = 0; i <= 48; i++) {
      const lift = i / 48
      skeleton.pose(lift)
      skin.pose(lift)
      const b = blade() * 1000,
        e = elbow()
      if (b < bladeMm) {
        bladeMm = b
        bladeAt = i
      }
      if (e < elbowMm) {
        elbowMm = e
        elbowAt = i
      }
    }
    return { bladeMm, bladeAt, elbowMm, elbowAt }
  }
  const original = measure()
  // Keep the end of the gesture fixed. At the lower end first limit
  // forward collar rotation, then leave space for the upper arm.
  let f = forward,
    l = lower
  for (; f >= 0; f--) {
    skeleton.angles.forward = f
    skeleton.pose(0)
    if (blade() >= 0.002) break
  }
  for (; l >= 0; l--) {
    // Lowering changes the reference axis used to compute humeral roll.
    // Construct a fresh rig, as the renderer does.
    skin = movingField(profile, 'surface', { forward: f, lower: l })
    elbow = elbowProbe(skin, profile.height)
    skin.pose(0)
    if (elbow() >= 4) break
  }
  skeleton = movingField(profile, 'skeleton', { forward: f, lower: l })
  blade = ribClearanceProbe(skeleton.field, profile.name)
  const fitted = measure()
  if (f < 0 || l < 0 || ![fitted.bladeMm, fitted.elbowMm].every((d) => Number.isFinite(d) && d > 0)) {
    throw Error('No clear greeting for ' + profile.name)
  }
  return {
    actor: profile.name,
    height: profile.height,
    original,
    angles: { forward: f, lower: l },
    fitted,
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const results = cast.map((profile) => {
    const row = fitGreeting(profile)
    const { nominal, bladeSurfaceSamples, armSurfaceSamples } = benchmark(
      greetingCast(profile),
      row.angles,
    )
    if (!(
      nominal.armToSkinMm.min > 0 &&
      nominal.bladeToSkinMm.min > 0 &&
      nominal.ribToBladeMm.min > 0
    )) {
      throw Error('Uncovered bone or rib contact for ' + profile.name)
    }
    return { ...row, coverage: { bladeSurfaceSamples, armSurfaceSamples, ...nominal } }
  })
  console.log(JSON.stringify(results, (_, v) => (typeof v === 'number' ? +v.toFixed(4) : v), 2))
}
