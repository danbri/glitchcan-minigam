import { pathToFileURL } from 'node:url'
import { Ray, Vector3 } from 'three'
import { adults, greeting, landmarks } from './fields/greeting.mjs'
import { sitters } from './fields/sitters.mjs'
import { createArmLift } from '../src/engine/characters/arm-lift.js'
import { compileField } from '../src/engine/field-program.js'
import { intersectField, sampleField } from '../src/engine/field-sample.js'

const original = adults.find(({ name }) => name === 'Salute')
const degrees = radians => radians * 180 / Math.PI

export function ribClearanceProbe(skeleton, actor = original.name) {
  const layer = name => '/' + actor + '_' + name
  const blade = { visibleGroups: skeleton.groups.filter(g => g.shapes[0].layerId === layer('ScapulaR')) }
  const ribs = skeleton.groups
    .filter(g => g.shapes[0].layerId.startsWith(layer('RibsR')))
    .flatMap(g => g.shapes)
  if (blade.visibleGroups.length !== 1 || !ribs.length) throw new Error('Missing right blade or ribs')

  // The rib stays fixed. Use the larger end radius at each centre.
  const samples = ribs.flatMap(({ a, b, size }) => {
    const steps = Math.max(1, Math.ceil(a.distanceTo(b) * 1000))
    const radius = Math.max(size.x, size.z)
    return Array.from({ length: steps + 1 }, (_, i) => [a.clone().lerp(b, i / steps), radius])
  })
  return () => {
    let clearance = Infinity
    for (const [point, radius] of samples) {
      clearance = Math.min(clearance, sampleField(blade, point) - radius)
    }
    return clearance
  }
}

function bladeSamples(skeleton, adult, origin) {
  const blade = { visibleGroups: skeleton.groups.filter(g => g.shapes[0].layerId === '/' + adult.name + '_ScapulaR') }
  const { ridge, socket } = landmarks(adult).limbs.find(limb => limb.up).scapula
  const centre = new Vector3(...ridge).lerp(new Vector3(...socket), 0.5).multiplyScalar(adult.height).add(origin)
  const samples = []
  const ray = new Ray()
  // Find the surface of the reference blade on the 6 mm grid from greeting.test.js.
  for (const [u, v, w] of ['xyz', 'yzx', 'zxy']) for (const sign of [-1, 1]) {
    ray.direction.set(0, 0, 0)
    ray.direction[w] = sign
    for (let j = -24; j <= 24; j++) for (let i = -24; i <= 24; i++) {
      ray.origin.copy(centre)
      ray.origin[w] -= sign * 0.25
      ray.origin[u] += i * 0.006
      ray.origin[v] += j * 0.006
      const hit = intersectField(blade, ray)
      if (hit) samples.push(hit.point.sub(origin).divideScalar(adult.height))
    }
  }
  return samples
}

function armSamples(skeleton, adult, origin) {
  const bone = skeleton.groups.find(g => g.shapes[0].layerId === '/' + adult.name + '_ArmR')
  return bone.shapes.map(({ a, b, size, quat }) => {
    const first = size.x, last = size.z
    const slope = (first - last) / a.distanceTo(b)
    const radial = Math.sqrt(1 - slope * slope)
    const points = []
    const add = (centre, radius, y, r, azimuth) => {
      points.push(new Vector3(r * Math.cos(azimuth), y, r * Math.sin(azimuth))
        .multiplyScalar(radius).applyQuaternion(quat).add(centre).sub(origin).divideScalar(adult.height))
    }
    // The straight wall touches every interpolated sphere in a ring
    // tilted by the taper slope. Sample both spherical ends as well.
    for (let i = 0; i < 64; i++) {
      const azimuth = i * Math.PI * (3 - Math.sqrt(5))
      const y = (i + 0.5) / 32 - 1
      add(a, first, Math.min(y, slope), Math.sqrt(1 - Math.min(y, slope) ** 2), azimuth)
      add(b, last, Math.max(y, slope), Math.sqrt(1 - Math.max(y, slope) ** 2), azimuth)
      for (let j = 0; j <= 25; j++) {
        const t = j / 25
        add(a.clone().lerp(b, t), first + t * (last - first), slope, radial, azimuth)
      }
    }
    return points
  })
}

export function benchmark(profile = original, angles = {}) {
  const adult = { ...profile, raised: true }
  const origin = new Vector3(adult.x, 0, 0)
  const actors = [adult]
  const skeletonDoc = greeting('skeleton', actors), skinDoc = greeting('surface', actors)
  Object.assign(skeletonDoc.armLift.angles, angles)
  Object.assign(skinDoc.armLift.angles, angles)
  const skeleton = compileField(skeletonDoc), skin = compileField(skinDoc)
  const rig = createArmLift(skeletonDoc.armLift), skinRig = createArmLift(skinDoc.armLift)
  const clearance = ribClearanceProbe(skeleton, adult.name)
  const blade = bladeSamples(skeleton, adult, origin)
  const [upperArm, ...forearm] = armSamples(skeleton, adult, origin)
  if (!blade.length || !forearm.length) throw new Error('Missing bone surface samples')

  const world = new Vector3(), upper = new Vector3(), lower = new Vector3()
  function coverage(frame, samples) {
    let depth = Infinity
    for (const p of samples) {
      frame.move(world, p).multiplyScalar(adult.height).add(origin)
      depth = Math.min(depth, -sampleField(skin, world))
    }
    return depth * 1000
  }
  function measure(lift) {
    skeleton.update(rig.pose(lift))
    skin.update(skinRig.pose(lift))
    const { shoulder, elbow, wrist } = rig.outputs
    upper.subVectors(elbow, shoulder).normalize()
    lower.subVectors(wrist, elbow).normalize()
    return {
      lift,
      ribToBladeMm: 1000 * clearance(),
      bladeToSkinMm: coverage(rig.frames.blade, blade),
      armToSkinMm: Math.min(coverage(rig.frames.arm, upperArm),
        ...forearm.map(points => coverage(rig.frames.fore, points))),
      armElevationDeg: degrees(Math.acos(-upper.y)),
      elbowFlexionDeg: degrees(upper.angleTo(lower)),
    }
  }

  const rows = Array.from({ length: 49 }, (_, i) => measure(i / 48))
  const round = value => Number(value.toFixed(4))
  const summary = {}
  for (const key of Object.keys(rows[0]).filter(key => key !== 'lift')) {
    const min = rows.reduce((best, row) => row[key] < best[key] ? row : best)
    const max = rows.reduce((best, row) => row[key] > best[key] ? row : best)
    summary[key] = { min: round(min[key]), minAtLift: round(min.lift) }
    if (key.endsWith('Deg')) Object.assign(summary[key], { max: round(max[key]), maxAtLift: round(max.lift) })
  }

  // Angles are read by pose(). Change both rigs so the skin follows the trial bones.
  skeletonDoc.armLift.angles.forward = skinDoc.armLift.angles.forward = 12
  return {
    actor: adult.name,
    side: 'right',
    samples: rows.length,
    bladeSurfaceSamples: blade.length,
    armSurfaceSamples: upperArm.length + forearm.reduce((total, points) => total + points.length, 0),
    nominal: summary,
    rejected: {
      collarForwardDeg: 12,
      ...Object.fromEntries(Object.entries(measure(0)).map(([key, value]) => [key, round(value)])),
    },
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const report = process.argv.includes('--all') ? [...adults, ...sitters].map(a => benchmark(a)) : benchmark()
  console.log(JSON.stringify(report, null, 2))
}
