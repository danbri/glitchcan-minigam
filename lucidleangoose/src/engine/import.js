import * as T from 'three'
import { createSDF } from './sdf.js'
import { openLucid } from './lucid.js'
import { sexprToScene } from './lucid-sexpr.js'
import { createSplats, loadSplats } from './splats.js'
import { model } from './world.js'

export async function openFile(world, file) {
  const { add, animate, scene } = world
  const ext = file.name.split('.').pop().toLowerCase()
  if (ext === 'sexpr' || ext === 'sexp') {
    const doc = sexprToScene(await file.text())
    try {
      return openLucid(world, doc)
    } catch (error) {
      if (/unknown variable/i.test(error.message))
        throw Error(
          error.message + '. Older Lucid text exports can omit bindings. Try the original scene JSON.',
        )
      throw error
    }
  }
  if (ext === 'json') {
    const doc = JSON.parse(await file.text())
    if (doc.version === 1 && Array.isArray(doc.nodes)) await world.load(doc)
    else if (Array.isArray(doc) || doc.data) add('splats', createSplats(doc))
    else if (typeof doc.root === 'object') return openLucid(world, doc)
    else add('sdf', createSDF(doc))
  } else {
    const url = URL.createObjectURL(file)
    try {
      if (ext === 'glb') add('model', await model(url, null, animate))
      else if (ext === 'splat' || ext === 'ply') add('splats', await loadSplats(url, { format: ext }))
      else throw Error('Choose a Lucid .sexpr, JSON, GLB, SPLAT or compressed PLY file.')
    } finally {
      URL.revokeObjectURL(url)
    }
  }
  const bounds = new T.Box3().setFromObject(scene)
  if (bounds.isEmpty()) throw Error('File contains no visible geometry.')
  const center = bounds.getCenter(new T.Vector3())
  const radius = Math.max(bounds.getBoundingSphere(new T.Sphere()).radius, 0.001)
  const eye = center.clone().addScaledVector(new T.Vector3(0.32, 0.17, 1), radius * 2.62)
  scene.background = new T.Color('#1a293d')
  const sun = new T.DirectionalLight(0xffedcb, 2.5)
  sun.position.set(1, 2, 1)
  scene.add(sun, new T.HemisphereLight(0xcbe7ff, 0xac95a4, 1.8))
  return {
    target: center.toArray(),
    camera: eye.toArray(),
    near: radius * 0.002,
    far: radius * 150,
    max: radius * 30,
    free: true,
  }
}
