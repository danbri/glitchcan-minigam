// Replay the live actor without setting any joint, position or velocity.
import { who } from './garments/figure-node.mjs'
const { controller, connect } = await import('../src/engine/ana/controller.js')
const { push } = await import('../src/engine/ana/push.js')

const seed = Number(process.argv[2] || 38)
const rounds = Number(process.argv[3] || 1)
const runtime = await controller()
const actor = connect(runtime, 'push', await push(who, { walk: true, drill: 'circuit', runtime, seed }))
let completed = 0
for (let tick = 0; tick < 16000 * rounds && completed < 8 * rounds; tick += 8) {
  const { id, name } = actor.lesson
  actor.advance(8 * Math.sqrt(who.len) / 240)
  if (actor.fallen || !actor.links.every(Number.isFinite)) throw Error('Unstable during ' + name)
  const state = actor.lesson
  if (state.reps === completed) continue
  completed = state.reps
  console.log(JSON.stringify({ seed, id, name, completed, passed: state.lastPassed, tick: actor.motor.ticks,
    travel5cm: state.lastResponse, reach35cm: state.lastReach,
    recovery: id === 3 || id === 4 ? state.lastRecovery : undefined,
    support: id === 3 || id === 4 ? state.lastSupport[id - 3] : undefined,
    cycles: id >= 5 ? state.lastCycles : undefined, walk: id === 7 ? state.lastDistance : undefined }))
}
actor.leaveMotor()
actor.close()
if (completed !== 8 * rounds) throw Error('Incomplete circuit')
