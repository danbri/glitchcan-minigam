import { Vector3 } from '/home/user/glitchcan-minigam/lucidleangoose/node_modules/three/build/three.module.js'
import { createFoxBody, FOX_SOLVE } from '/home/user/glitchcan-minigam/lucidleangoose/src/worlds/fox-body.js'
import { measureStance } from '/home/user/glitchcan-minigam/lucidleangoose/scripts/stance-contact.mjs'
import { stanceSlip } from '/home/user/glitchcan-minigam/lucidleangoose/scripts/fox-slip.mjs'
const over = JSON.parse(process.argv[2] || '{}')
const solve = { ...FOX_SOLVE, ...over }
const fox = (seed) => { const actor = { position: new Vector3(), velocity: new Vector3(), speed: 0, size: 1, yaw: 0, look: 0 }; const fb = createFoxBody(actor, { seed, plant: false, solve }); fb.sim.fox = fb; fb.sim.actor = actor; return fb.sim }
const run = (sim, dt, v) => { sim.actor.speed = v; sim.fox.step(dt) }
const sag = []
for (const seed of [1, 2, 3]) for (const v of [4.5]) { const f = fox(seed); const r = measureStance(f, { speed: v, step: run, seconds: 6 }); sag.push(seed + ':' + r.sag.toFixed(4) + '/' + r.touchdowns.toFixed(2)) }
const t = []
for (const seed of [1, 2, 3, 4, 5, 6]) { const r = stanceSlip({ size: 1, simSpeed: 0.5, turn: 0.8, seed, opts: { plant: false, solve } }); t.push(r.slip + '/' + r.touchdowns) }
console.log(JSON.stringify(over), 'sag', sag.join(' '), '| slow turn per seed', t.join(' '))
