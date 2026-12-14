import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { createSDF } from './sdf.js'
import { createSplats, loadSplats } from './splats.js'
import { createLucid } from './lucid.js'
import { Physics } from './physics.js'

// Placeholders are typed JSON values, never evaluated as JavaScript.
function substitute(value, args) {
  if (Array.isArray(value)) return value.map((v) => substitute(v, args))
  if (value && typeof value === 'object') {
    if (Object.hasOwn(value, '$')) {
      if (!Object.hasOwn(args, value.$)) throw Error('Missing parameter ' + value.$)
      return structuredClone(args[value.$])
    }
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, substitute(v, args)]))
  }
  return value
}

export function resolveGraph(doc) {
  if (doc.version !== 1 || !Array.isArray(doc.nodes)) throw Error('Expected a Lucid Goose v1 scene')
  const nodes = new Map()
  for (const item of doc.nodes) {
    let node = item
    if (item.template) {
      if (!Object.hasOwn(doc.templates ?? {}, item.template))
        throw Error('Missing template ' + item.template)
      const { template, args, ...overrides } = item
      node = { ...substitute(doc.templates[template], args ?? {}), ...overrides }
    }
    if (typeof node.id !== 'string' || !node.id || nodes.has(node.id))
      throw Error('Invalid or duplicate id ' + node.id)
    for (const key of ['position', 'rotation', 'spin', 'scale']) {
      const value = node[key]
      if (value === undefined || (key === 'scale' && Number.isFinite(value) && value > 0)) continue
      if (
        !Array.isArray(value) ||
        value.length !== 3 ||
        !value.every(Number.isFinite) ||
        (key === 'scale' && value.some((n) => n <= 0))
      )
        throw Error('Invalid ' + key + ' on ' + node.id)
    }
    nodes.set(node.id, node)
  }
  const ordered = [],
    visiting = new Set(),
    done = new Set()
  function visit(id) {
    if (done.has(id)) return
    if (visiting.has(id)) throw Error('Parent cycle at ' + id)
    if (!nodes.has(id)) throw Error('Missing node ' + id)
    visiting.add(id)
    const n = nodes.get(id)
    if (n.parent) visit(n.parent)
    ordered.push(n)
    visiting.delete(id)
    done.add(id)
  }
  nodes.forEach((n) => visit(n.id))
  for (const edge of doc.constraints ?? []) {
    visit(edge.a)
    visit(edge.b)
  }
  return ordered
}

export async function model(url, clip, animate) {
  const { scene, animations } = await new GLTFLoader().loadAsync(url)
  if (animations.length && clip !== false) {
    const action = clip ? T.AnimationClip.findByName(animations, clip) : animations[0]
    if (!action) throw Error('Missing clip ' + clip)
    const mixer = new T.AnimationMixer(scene)
    mixer.clipAction(action).play()
    animate((_, dt) => mixer.update(dt))
  }
  return scene
}

export class World {
  constructor({ gravity, plugins = {} } = {}) {
    this.revision = 0
    this.scene = new T.Scene()
    this.physics = new Physics({ gravity })
    this.objects = new Map()
    this.layers = new Map()
    this.pins = []
    this.systems = []
    this.cleanups = []
    this.time = 0
    this.plugins = {
      group: () => new T.Group(),
      model: (n) => model(n.url, n.clip, this.animate),
      sdf: (n) => createSDF(n.graph, n.options),
      lucid: (n) => {
        const mesh = createLucid(n.document, { ...n.options, params: n.params })
        this.animate((_, dt) => mesh.lucidState.step(dt))
        return mesh
      },
      splats: (n) => (n.url ? loadSplats(n.url, n.options) : createSplats(n.data, n.options)),
      ...plugins,
    }
  }

  add = (id, object, parent, layer = id) => {
    if (this.objects.has(id)) throw Error('Duplicate id ' + id)
    const root = parent ? this.objects.get(parent) : this.scene
    if (!root) throw Error('Missing parent ' + parent)
    this.revision++
    root.add(object)
    this.objects.set(id, object)
    if (layer) {
      if (!this.layers.has(layer)) this.layers.set(layer, new Set())
      this.layers.get(layer).add(object)
    }
    return object
  }
  animate = (callback) => {
    this.systems.push(callback)
  }
  pin = (data) => {
    if (
      !Array.isArray(data.position) ||
      data.position.length !== 3 ||
      !data.position.every(Number.isFinite)
    )
      throw Error('Expected a 3D pin position')
    const object = typeof data.object === 'string' ? this.objects.get(data.object) : data.object
    if (data.object && !object?.isObject3D) throw Error('Invalid pin anchor')
    this.pins.push({ ...data, object })
  }
  cleanup = (fn) => {
    this.cleanups.push(fn)
  }
  show(layer, visible) {
    this.revision++
    for (const object of this.layers.get(layer)) object.visible = visible
  }
  async load(doc) {
    for (const node of resolveGraph(doc)) {
      if (!Object.hasOwn(this.plugins, node.type)) throw Error('Unknown type ' + node.type)
      const obj = await this.plugins[node.type](node, this)
      if (node.position) obj.position.fromArray(node.position)
      if (node.rotation) obj.rotation.fromArray(node.rotation)
      if (node.scale)
        Array.isArray(node.scale) ? obj.scale.fromArray(node.scale) : obj.scale.setScalar(node.scale)
      this.add(node.id, obj, node.parent, node.layer)
      if (node.body) this.physics.add(obj, { ...node.body, id: node.id })
      if (node.collider === 'sdf') this.physics.addSDF(obj)
      if (node.spin)
        this.animate((_, dt) => {
          for (let i = 0; i < 3; i++) obj.rotation['xyz'[i]] += node.spin[i] * dt
        })
    }
    for (const edge of doc.constraints ?? []) this.physics.link(edge)
    for (const data of doc.pins ?? []) this.pin(data)
    return this
  }
  step(dt) {
    if (!Number.isFinite(dt) || dt < 0) throw Error('Invalid simulation time')
    this.time += dt
    for (const update of this.systems) update(this.time, dt)
    this.physics.step(dt)
  }
  dispose() {
    this.physics.dispose()
    this.cleanups.forEach((fn) => fn())
    const resources = new Set()
    this.scene.traverse((o) => {
      if (o.geometry) resources.add(o.geometry)
      if (o.dispose && !o.lucidState) resources.add(o)
      if (o.material)
        for (const mat of [o.material].flat()) {
          resources.add(mat)
          for (const t of Object.values(mat)) if (t?.isTexture) resources.add(t)
        }
    })
    resources.forEach((r) => r.dispose())
    this.objects.clear()
    this.layers.clear()
    this.systems.length = this.cleanups.length = this.pins.length = 0
    this.scene.clear()
  }
}
