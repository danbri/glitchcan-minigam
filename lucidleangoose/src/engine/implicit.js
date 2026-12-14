import { Box3, BufferGeometry, Group, Vector3 } from 'three'
import { compileField } from './field-program.js'
import { sampleField, intersectField } from './field-sample.js'
import { createLucidState } from './lucid-rig.js'
import { createLucidFlow } from './lucid-flow.js'

// Bounded assembly equivalent of createLucid. A group owns a coordinate
// system and exposes the live field for picking, physics and GPU submission.
export function implicit(doc, overrides = {}) {
  const actor = new Group()
  const program = compileField(doc, {
    onLayerChange() {
      actor.editRevision++
      actor.computeBoundingBox()
    },
  })
  const state = createLucidState(doc, overrides)
  actor.name = doc.title ?? 'Lucid field'
  actor.lucidDocument = doc
  actor.lucidState = state
  actor.program = program
  // Box3.setFromObject inspects object-level bounds only on nodes with a
  // geometry. Keep an empty carrier here, with no tessellated surface.
  actor.geometry = new BufferGeometry()
  actor.boundingBox = actor.geometry.boundingBox = new Box3()
  actor.computeBoundingBox = () => {
    actor.boundingBox.makeEmpty()
    for (const group of program.visibleGroups) actor.boundingBox.union(group.bounds)
    return actor.boundingBox
  }
  actor.editRevision = 0
  actor.lucidAnimated = state.animated || !!doc.channels
  const p = new Vector3(),
    s = new Vector3()
  actor.distanceAt = (point) => {
    actor.worldToLocal(p.copy(point))
    actor.getWorldScale(s)
    return sampleField(program, p) * Math.min(Math.abs(s.x), Math.abs(s.y), Math.abs(s.z))
  }
  actor.intersectLocal = (ray, options) => intersectField(program, ray, options)
  actor.setChannels = (values) => {
    program.update(values)
    actor.computeBoundingBox()
    return program
  }
  for (const method of ['set', 'reset', 'step']) {
    const fn = state[method]
    state[method] = (...args) => {
      const result = fn(...args)
      if (method !== 'step') actor.editRevision++
      actor.setChannels(state.values)
      return result
    }
  }
  actor.setChannels(state.values)
  actor.toLucid = () => {
    const copy = structuredClone(doc)
    for (const [name, value] of Object.entries(state.params))
      copy.params[name].value = structuredClone(value)
    return copy
  }
  actor.toFlow = () => createLucidFlow(actor.toLucid())
  actor.dispose = () => actor.removeFromParent()
  return actor
}
