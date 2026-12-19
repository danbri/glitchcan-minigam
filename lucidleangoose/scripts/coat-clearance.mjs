// node scripts/coat-clearance.mjs [--turn] [--stop] [--range]
// Sample the actual field groups after anatomy, local surface response and hem motion.
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { Vector3 } from 'three'
import { createBodies } from '../src/engine/characters/body.js'
import { createCharacters, placeIndex } from '../src/engine/characters/system.js'
import { regionDistance } from '../src/engine/field-sample.js'

const point = new Vector3()
function gap(group, taper, steps = 8) {
  assert.equal(taper.type, 'taper')
  let min = Infinity
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    point.lerpVectors(taper.a, taper.b, t)
    const r = taper.size.x * (1-t) + taper.size.z * t
    min = Math.min(min, regionDistance(group, point) - r)
  }
  return min
}

export function walkCoat(seed, hz, { turn = false, stop = false, range = false } = {}) {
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
    let frames = 0, overlaps = 0
    for (let f = 0; f < (stop ? 5 : 3)*hz; f++) {
      if (f === Math.round(.2*hz)) system.steer(p.id, { move:[0,.9], duration_s:3 })
      if (turn && f === 1.5*hz) system.steer(p.id, { move:[.8,.6], duration_s:2 })
      if (stop && f === 2*hz) system.steer(p.id, { action:'stop' })
      system.update(dt, { pxPerM:400 })
      bodies.update({ dt })
      if (f < (stop ? 2 : 1)*hz) continue
      assert.ok(p.nearBody?.surface && p.sdf.near >= 0)
      const torso = part('Torso'), coat = part('Skirt')
      const gaps = [Infinity,Infinity,Infinity,Infinity]
      for (const arm of [part('ArmL'), part('ArmR')]) {
        const [, sleeve, hand] = arm.shapes
        gaps[0] = Math.min(gaps[0], gap(torso, sleeve))
        gaps[1] = Math.min(gaps[1], gap(coat, sleeve))
        gaps[2] = Math.min(gaps[2], gap(coat, hand))
        // Reverse direction to include the upper arm and the smooth elbow and wrist joins.
        gaps[3] = Math.min(gaps[3], gap(arm, coat.shapes[0], 48))
      }
      frames++
      if (Math.min(...gaps) < 0) overlaps++
      for (let k = 0; k < gaps.length; k++) {
        assert.ok(Number.isFinite(gaps[k]))
        minimum[k] = Math.min(minimum[k], gaps[k])
        if (gaps[k] < 0) hits[k]++
      }
    }
    return { seed, hz, frames, overlaps, hits, minMm:minimum.map(x => +(1000*x).toFixed(2)), falls:p.nearBody.falls }
  } finally {
    bodies.dispose()
    system.dispose()
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const turn = process.argv.includes('--turn')
  const stop = process.argv.includes('--stop')
  const range = process.argv.includes('--range')
  const runs = []
  const seeds = range ? Array.from({ length:48 }, (_,i) => i+1) : [12,23,41,2,5,10]
  for (const hz of range ? [72] : [72,60,90]) for (const seed of seeds)
    runs.push(walkCoat(seed, hz, { turn, stop, range }))
  console.log(JSON.stringify({ turn, stop, range, pairs:['sleeve/torso','sleeve/coat','hand/coat','coat/arm'], runs }, null, 2))
}
