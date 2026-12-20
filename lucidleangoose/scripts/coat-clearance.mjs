// node scripts/coat-clearance.mjs [--turn] [--stop] [--range] [--wall]
// Sample the actual field groups after anatomy, local surface response and hem motion.
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { Vector3 } from 'three'
import { createBodies } from '../src/engine/characters/body.js'
import { createCharacters, placeIndex } from '../src/engine/characters/system.js'
import { regionDistance } from '../src/engine/field-sample.js'

const point = new Vector3()
function gap(group, taper, steps = 8) {
  // For the reverse check these balls bound the cone (including beyond both flat caps).
  assert.ok(taper.type === 'taper' || taper.type === 'cone')
  let min = Infinity
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    point.lerpVectors(taper.a, taper.b, t)
    const r = taper.size.x * (1-t) + taper.size.z * t
    min = Math.min(min, regionDistance(group, point) - r)
  }
  return min
}

// Test rings down the side against both legs, including the smooth knees.
// When testing arms include the flat caps too. Keep the old ball envelope
// separately as it extends a full waist radius into the upper torso.
const axis = new Vector3(), across = new Vector3(), along = new Vector3()
const ring = new Vector3()
function circle(n) {
  return Array.from({ length:n }, (_, i) => [Math.cos(2*Math.PI*i/n), Math.sin(2*Math.PI*i/n)])
}
const coarse = circle(48), fine = circle(192)
function ringGap(left, right, r, directions) {
  let min = Infinity
  for (const [x, z] of directions) {
    point.copy(ring).addScaledVector(across, x*r).addScaledVector(along, z*r)
    min = Math.min(min, regionDistance(left, point), regionDistance(right, point))
  }
  return min
}

function sampleWall(coat, left, right, caps, directions) {
  const { a, b, size } = coat
  const length = axis.subVectors(b, a).length()
  axis.normalize()
  across.set(-axis.y, axis.x, 0)
  if (across.lengthSq() < 1e-6) across.set(0, -axis.z, axis.y)
  across.normalize()
  along.crossVectors(axis, across)
  const slope = (size.z-size.x)/length
  let min = Infinity
  const rows = directions.length/4, capRows = directions.length/6
  for (let j = 0; j <= rows; j++) {
    const h = length*j/rows
    ring.copy(a).addScaledVector(axis, h)
    let r = size.x + h*slope
    if (coat.type === 'taper') {
      // The old flared cut joined two spheres with a common tangent.
      assert.ok(slope >= 0 && slope < 1)
      r = h > length - size.z*slope ? Math.sqrt(size.z**2 - (length-h)**2) : r/Math.sqrt(1-slope**2)
    }
    min = Math.min(min, ringGap(left, right, r, directions))
    if (caps && (j === 0 || j === rows)) {
      for (let i = 0; i < capRows; i++) min = Math.min(min, ringGap(left, right, r*i/capRows, directions))
    }
  }
  return min
}

export function wallGap(coat, left, right, caps = false) {
  const gap = sampleWall(coat, left, right, caps, coarse)
  return Math.abs(gap) < .008 ? sampleWall(coat, left, right, caps, fine) : gap
}

export function walkCoat(seed, hz, { turn = false, stop = false, range = false, wall = false } = {}) {
  const dt = 1 / hz
  const places = placeIndex([{ id:'home', kind:'home', x:0, z:0 }],
    { x0:-20, x1:20, z0:-20, z1:20 })
  const system = createCharacters({ count:1, seed, brain:'agent', places, hoursPerSecond:0,
    lod:{ bodies:1, budgetMs:1000 } })
  const p = system.people[0]
  Object.assign(p, { indoors:false, heading:0, x:0, z:0, carry:0 })
  if (range) p.coat = true
  const bodies = createBodies(system, { world:{ renderedBy:'webgpu' }, tier:'quest' })
  try {
    assert.equal(p.dress.outfit, 'coat')
    const program = bodies.programs.near
    const part = name => program.visibleGroups.find(g => g.shapes[0].layerId.endsWith('/'+name))
    const hits = [0,0,0,0], minimum = [Infinity,Infinity,Infinity,Infinity]
    let frames = 0, overlaps = 0, breaches = 0, minWall = Infinity
    let envelopeHits = 0, minEnvelope = Infinity
    for (let f = 0; f < (stop ? 5 : 3)*hz; f++) {
      if (f === Math.round(.2*hz)) system.steer(p.id, { move:[0,.9], duration_s:3 })
      if (turn && f === 1.5*hz) system.steer(p.id, { move:[.8,.6], duration_s:2 })
      if (stop && f === 2*hz) system.steer(p.id, { action:'stop' })
      system.update(dt, { pxPerM:400 })
      bodies.update({ dt })
      if (f < (stop ? 2 : 1)*hz) continue
      assert.ok(p.nearBody?.surface && p.sdf.near >= 0)
      const torso = part('Torso'), coat = part('Skirt')
      if (wall) {
        const gap = wallGap(coat.shapes[0], part('LegL'), part('LegR'))
        assert.ok(Number.isFinite(gap))
        if (gap < 0) breaches++
        minWall = Math.min(minWall, gap)
      }
      const gaps = [Infinity,Infinity,Infinity,Infinity]
      const left = part('ArmL'), right = part('ArmR')
      for (const arm of [left, right]) {
        const [, sleeve, hand] = arm.shapes
        gaps[0] = Math.min(gaps[0], gap(torso, sleeve))
        gaps[1] = Math.min(gaps[1], gap(coat, sleeve))
        gaps[2] = Math.min(gaps[2], gap(coat, hand))
        // Reverse direction to include the upper arm and the smooth elbow and wrist joins.
        gaps[3] = Math.min(gaps[3], gap(arm, coat.shapes[0], 48))
      }
      if (gaps[3] < 0) envelopeHits++
      minEnvelope = Math.min(minEnvelope, gaps[3])
      if (coat.shapes[0].type === 'cone') gaps[3] = wallGap(coat.shapes[0], left, right, true)
      frames++
      if (Math.min(...gaps) < 0) overlaps++
      for (let k = 0; k < gaps.length; k++) {
        assert.ok(Number.isFinite(gaps[k]))
        minimum[k] = Math.min(minimum[k], gaps[k])
        if (gaps[k] < 0) hits[k]++
      }
    }
    return { seed, hz, frames, overlaps, hits, minMm:minimum.map(x => +(1000*x).toFixed(2)), falls:p.nearBody.falls,
      envelopeHits, minEnvelopeMm:+(1000*minEnvelope).toFixed(2),
      ...wall && { breaches, minWallMm:+(1000*minWall).toFixed(2) } }
  } finally {
    bodies.dispose()
    system.dispose()
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const turn = process.argv.includes('--turn')
  const stop = process.argv.includes('--stop')
  const range = process.argv.includes('--range')
  const wall = process.argv.includes('--wall')
  const runs = []
  const seeds = range ? Array.from({ length:48 }, (_,i) => i+1) : [12,23,41,2,5,10]
  for (const hz of range ? [72] : [72,60,90]) for (const seed of seeds)
    runs.push(walkCoat(seed, hz, { turn, stop, range, wall }))
  console.log(JSON.stringify({ turn, stop, range, pairs:['sleeve/torso','sleeve/coat','hand/coat','coat/arm'], runs }, null, 2))
}
