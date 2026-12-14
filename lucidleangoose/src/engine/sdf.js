import {
  BackSide,
  BoxGeometry,
  Matrix4,
  Mesh,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  Vector3,
} from 'three'
import { compileSDF } from './sdf-graph.js'
import { fragmentShader, vertexShader } from './sdf-shader.js'

export { fromLucid } from './sdf-lucid.js'
export { compileSDF }

/** Build an editable, finite implicit surface in the usual three.js scene graph. */
export function createSDF(
  graph,
  { sun = [0.6, 1, 0.5], ambient = 0.35, glow = 0, steps = 80, epsilon } = {},
) {
  if (!Number.isInteger(steps) || steps < 1 || steps > 1024)
    throw new RangeError('SDF: expected 1 to 1024 steps')
  if (epsilon !== undefined && (!Number.isFinite(epsilon) || epsilon <= 0))
    throw new RangeError('SDF: expected a positive epsilon')
  const field = compileSDF(graph)
  const geometry = new BoxGeometry()
  const position = geometry.attributes.position
  const corners = position.array.slice()
  const uniforms = {
    ...UniformsUtils.clone(UniformsLib.fog),
    sun: { value: new Vector3(...sun).normalize() },
    ambient: { value: ambient },
    glow: { value: glow },
    steps: { value: steps },
    epsilon: { value: 0 },
    fields: { value: field.data },
    lower: { value: new Vector3() },
    upper: { value: new Vector3() },
  }
  const material = new ShaderMaterial({
    name: 'Lucid GooseSDF',
    side: BackSide,
    fog: true,
    uniforms,
    vertexShader,
    fragmentShader: fragmentShader(field),
  })
  const mesh = new Mesh(geometry, material)
  function resize() {
    const { min, max } = field.bounds
    const eps = epsilon ?? min.distanceTo(max) * 0.00018
    uniforms.epsilon.value = eps
    const lo = uniforms.lower.value.copy(min).addScalar(-eps * 2)
    const hi = uniforms.upper.value.copy(max).addScalar(eps * 2)
    for (let i = 0; i < position.count; i++) {
      position.setXYZ(
        i,
        corners[i * 3] < 0 ? lo.x : hi.x,
        corners[i * 3 + 1] < 0 ? lo.y : hi.y,
        corners[i * 3 + 2] < 0 ? lo.z : hi.z,
      )
    }
    position.needsUpdate = true
    geometry.computeBoundingBox()
    geometry.computeBoundingSphere()
  }
  resize()
  mesh.setNodes = (patches) => {
    field.setNodes(patches)
    resize()
  }
  mesh.setNode = (id, patch) => mesh.setNodes({ [id]: patch })
  mesh.toGraph = field.toGraph
  mesh.distanceLocal = field.distance
  const p = new Vector3(),
    s = new Vector3(),
    inverse = new Matrix4()
  mesh.distanceAt = (worldPoint) => {
    mesh.updateWorldMatrix(true, false)
    s.setFromMatrixScale(mesh.matrixWorld)
    p.copy(worldPoint).applyMatrix4(inverse.copy(mesh.matrixWorld).invert())
    return field.distance(p) * Math.min(s.x, s.y, s.z)
  }
  // Three's default Mesh.raycast would report hits on the enclosing proxy.
  mesh.raycast = ({ ray, near, far }, hits) => {
    mesh.updateWorldMatrix(true, false)
    const local = ray.clone().recast(near).applyMatrix4(inverse.copy(mesh.matrixWorld).invert())
    const bounds = geometry.boundingBox
    if (bounds.containsPoint(local.origin)) p.copy(local.origin)
    else if (!local.intersectBox(bounds, p)) return
    let t = local.origin.distanceTo(p)
    for (let i = 0; i < uniforms.steps.value; i++) {
      local.at(t, p)
      const d = Math.abs(field.distance(p))
      if (d < uniforms.epsilon.value) {
        const point = p.clone().applyMatrix4(mesh.matrixWorld)
        const distance = ray.origin.distanceTo(point)
        if (distance >= near && distance <= far) hits.push({ distance, point, object: mesh })
        return
      }
      t += d
      if (i && !bounds.containsPoint(p)) return
    }
  }
  mesh.dispose = () => {
    geometry.dispose()
    material.dispose()
  }
  return mesh
}
