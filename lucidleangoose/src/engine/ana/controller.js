// One instance per person. The activity supplies the scene and the slower
// skill requests. Rapid responses and motor memory run inside the same solver.
import { solvers } from './files.js'
import reference from './react.json' with { type: 'json' }
import trained from './react-trained.json' with { type: 'json' }

export async function controller() {
  const r = await fetch(solvers.controller)
  if (!r.ok) throw Error('Ana’s controller did not load.')
  const { instance } = await WebAssembly.instantiate(await r.arrayBuffer(), {})
  return instance.exports
}

const contexts = { push: 0, face: 0, speak: 0, bin: 1, pick: 1, dance: 2, hands: 3 }

export function connect(w, name, task, { respond = false, seed = 38 } = {}) {
  const weights = respond === 'trained' ? trained : reference
  if (weights.length > w.motor_weights()) throw Error('Incompatible Ana controller weights')
  const skill = contexts[name]
  w.motor_enter(skill)
  const read = k => w.motor_read(skill, k)
  let mode = respond && skill !== 3 ? 1 : 0, highlight = false
  function sync() {
    const loaded = read(14)
    const ptr = w.motor_config(skill, mode, seed, +highlight)
    if (ptr && !loaded) new Float64Array(w.memory.buffer, ptr, weights.length).set(weights)
  }
  sync()
  const settings = [...(task.settings || [])]
  // The stationary hands bench constrains shoulders, so an arm response
  // there would be physically impossible.
  if (skill !== 3) settings.push({
    id: 'react', label: 'React to the red light',
    choices: [['0', 'Off'], ['1', weights === trained ? 'Trained reach' : 'Reference reach'], ['2', 'Hide lights from Ana']],
    get: () => String(mode), set: v => { mode = Number(v); sync() },
  })
  if (skill === 1) settings.push({
    id: 'highlight', label: 'Boost fruit colour in Ana’s vision',
    get: () => highlight, set: v => { highlight = v; sync() },
  })
  // Preserve accessors for live state. A scene restart gets a fresh simulator.
  return Object.create(task, Object.getOwnPropertyDescriptors({
    settings,
    // The usual three-quarter view crops the far light on a portrait phone.
    get from() {
      return mode && name === 'push' ? { ...task.from, whole: [0, 0.36] } : task.from
    },
    leaveMotor() { w.motor_leave(skill) },
    advance(dt) {
      if (mode || highlight) sync()
      task.advance(dt)
    },
    get motor() {
      return { ticks: read(0), command: read(1), effort: read(2), active: read(3),
        seen: [read(10), read(11)], response: [read(12), read(13)] }
    },
    get things() {
      const items = task.things || []
      if (!mode || !read(14)) return items
      const lamp = i => ({
        kind: 'ball', dims: [0.073],
        at: [read(4 + i*3), read(5 + i*3), read(6 + i*3), 1,0,0, 0,1,0, 0,0,1],
        colour: read(3) === i+1 ? [1, 0.015, 0.02, 0.3] : [0.01, 0.28, 1, 0.3],
      })
      return [...items, lamp(0), lamp(1)]
    },
    get says() {
      if (!mode || name !== 'push' || !task.says.startsWith('Standing')) return task.says
      if (mode === 2) return 'Lights hidden from Ana'
      return weights === trained ? 'Trained reach · Follow the red light' : 'Reach towards the red light'
    },
  }))
}
