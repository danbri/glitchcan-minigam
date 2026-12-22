// Field programs on the WebGL2 stage (gl-stage.js): a CPU bake of the field to a mesh (surface nets,
// sdf-mesh.js) that carries what the material library needs per vertex, and a three.js ShaderMaterial whose
// fragment shader is the library compiled to GLSL (materials.js). The WebGPU field pass (field-shader.js)
// compiles the same library to WGSL, so a finish is written once and looks the same on both stages; the
// geometry is the bake's (40 cells along the longest side, the pose at the bake). docs/sdf-materials-20261215.md.
import * as T from 'three'
import { meshSDF } from './sdf-mesh.js'
import { primitiveDistance, regionDistance, sampleFieldPadded } from './field-sample.js'
import { finishId, materialSource } from './materials.js'
import { hairFrameAt } from './field-rest.js'

export const BAKE_CELLS = 40
const HAIR = finishId('hair')

const v = new T.Vector3(),
  w = new T.Vector3(),
  q = new T.Quaternion(),
  bq = new T.Quaternion()

// Reuse the minimizing station found by the distance query, including on
// sweeps of varying width. Apply the ramp before the region joins its paint.
const station = {}, pigment = new T.Vector3()
function paintAt(s, p) {
  const d = primitiveDistance(s, p, station)
  pigment.copy(s.color)
  if (s.type === 'sweep' && s.endColor) pigment.lerp(s.endColor, station.along)
  return d
}

// The paint and finish of a region at a point, as the field shader's surfaceAt chooses them: in a smooth
// union the nearer primitive's finish and the paints mixed with the join's polynomial weight; in other
// operations the first primitive's.
function surfaceOf(g, p, out) {
  const shapes = g.shapes
  let s = shapes[0]
  let a = paintAt(s, p)
  out.finish = s.finish
  out.r = pigment.x
  out.g = pigment.y
  out.b = pigment.z
  out.e = s.emit
  if (g.op !== 'smoothUnion') return out
  const k = g.k
  for (let j = 1; j < shapes.length; j++) {
    s = shapes[j]
    const b = paintAt(s, p)
    const delta = a - b
    const t = k > 0 ? Math.min(1, Math.max(0, 0.5 + (0.5 * delta) / Math.max(k, 1e-12))) : delta > 0 ? 1 : 0
    if (b < a) out.finish = s.finish
    out.r += (pigment.x - out.r) * t
    out.g += (pigment.y - out.g) * t
    out.b += (pigment.z - out.b) * t
    out.e += (s.emit - out.e) * t
    const h = Math.max(0, k - Math.abs(delta))
    a = Math.min(a, b) - (0.25 * h * h) / Math.max(1e-12, k)
  }
  return out
}

// The point in a one-primitive region's own frame (the portable field pass's `loc`), else the point itself.
function localOf(g, p, out) {
  out.copy(p)
  if (g.shapes.length !== 1) return out
  const s = g.shapes[0]
  if (s.type === 'sweep') return out
  if (s.type === 'membrane') {
    // field-portable.js packPrimitive: x along a->b, z normal to the panel, y in it
    const x = v.subVectors(s.b, s.a)
    if (!x.lengthSq()) x.subVectors(s.c, s.a)
    if (!x.lengthSq()) x.set(1, 0, 0)
    x.normalize()
    const z = w.subVectors(s.c, s.a).crossVectors(x, w)
    if (z.lengthSq() < 1e-24) z.crossVectors(x, Math.abs(x.y) < 0.9 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0))
    z.normalize()
    const d = out.clone().sub(s.a)
    const y = new T.Vector3().crossVectors(z, x)
    return out.set(d.dot(x), d.dot(y), d.dot(z))
  }
  return out.sub(s.center).applyQuaternion(q.copy(s.quat).conjugate())
}

/**
 * A mesh of a field program in the actor's frame, with the material library's inputs per vertex: fPaint
 * (rgb, emission), fFinish (the finish id), fLoc, fQ and fTurn (the hair's frame: the point in the rest frame of
 * the region's first primitive and the turn from it to the actor, field-rest.js hairFrameAt) and fOcc (the field's occlusion, probed along the bake's normal; hair only).
 */
export function bakeSurface(program, cells = BAKE_CELLS) {
  const box = new T.Box3()
  for (const g of program.visibleGroups ?? program.groups) if (g.bounds) box.union(g.bounds)
  if (box.isEmpty()) return null
  const size = box.getSize(new T.Vector3())
  box.expandByScalar(size.length() * 0.02 + 1e-3)
  // Membranes (wings, fins) and bells are thinner than a cell: thicken them to 0.6 cell so the bake keeps a sheet.
  const h = Math.max(size.x, size.y, size.z) / cells
  const thin = new Map()
  const pad = (g) => {
    let x = thin.get(g)
    if (x === undefined) thin.set(g, (x = g.shapes?.some((s) => s.type === 'membrane' || s.type === 'bell') ? 0.6 * h : 0))
    return x
  }
  const p = new T.Vector3()
  const sdf = (x, y, z) => sampleFieldPadded(program, p.set(x, y, z), pad)[0]
  const { min, max } = box
  const bake = meshSDF(sdf, [min.x, min.y, min.z, max.x, max.y, max.z], cells)
  if (!bake.indices.length) return null
  const n = bake.positions.length / 3
  const paint = new Float32Array(4 * n),
    finish = new Float32Array(n),
    loc = new Float32Array(3 * n),
    fq = new Float32Array(3 * n),
    restAt = new Float32Array(3 * n),
    bendAt = new Float32Array(4 * n),
    turn = new Float32Array(4 * n),
    occ = new Float32Array(n).fill(1),
    colors = new Float32Array(3 * n)
  const at = {},
    l = new T.Vector3(),
    nn = new T.Vector3(),
    probe = new T.Vector3()
  for (let i = 0; i < n; i++) {
    p.fromArray(bake.positions, 3 * i)
    const g = sampleFieldPadded(program, p, pad)[1]
    if (!g) {
      paint.set([0.62, 0.66, 0.72, 0], 4 * i)
      p.toArray(restAt, 3 * i)
      bendAt[4 * i + 3] = 1
      turn[4 * i + 3] = 1
      continue
    }
    surfaceOf(g, p, at)
    paint.set([at.r, at.g, at.b, at.e], 4 * i)
    colors.set([at.r, at.g, at.b], 3 * i)
    finish[i] = at.finish
    localOf(g, p, l).toArray(loc, 3 * i)
    // the hair's frame: the point in the rest frame of the region's first primitive (field-rest.js)
    hairFrameAt(g, p, l, q, w, bq)
    bq.toArray(bendAt, 4 * i)
    l.toArray(fq, 3 * i)
    q.toArray(turn, 4 * i)
    w.toArray(restAt, 3 * i)
    if (at.finish === HAIR) {
      // m_occlusion of the field shader: two probes of the region's distance along the normal
      nn.fromArray(bake.normals, 3 * i)
      let cavity = 1
      for (let k = 0; k < 2; k++) {
        const reach = 0.7 + 1.1 * k
        cavity -= (0.42 * Math.max(0, reach - regionDistance(g, probe.copy(p).addScaledVector(nn, reach)))) / reach
      }
      occ[i] = cavity
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(bake.positions, 3))
  geometry.setAttribute('normal', new T.Float32BufferAttribute(bake.normals, 3))
  // `color`: the paint alone, for a material that does not read the finish (tests, a far level)
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('fPaint', new T.Float32BufferAttribute(paint, 4))
  geometry.setAttribute('fFinish', new T.Float32BufferAttribute(finish, 1))
  geometry.setAttribute('fLoc', new T.Float32BufferAttribute(loc, 3))
  geometry.setAttribute('fQ', new T.Float32BufferAttribute(fq, 3))
  geometry.setAttribute('fTurn', new T.Float32BufferAttribute(turn, 4))
  geometry.setAttribute('fRest', new T.Float32BufferAttribute(restAt, 3))
  geometry.setAttribute('fBend', new T.Float32BufferAttribute(bendAt, 4))
  geometry.setAttribute('fOcc', new T.Float32BufferAttribute(occ, 1))
  geometry.setIndex(new T.Uint32BufferAttribute(bake.indices, 1))
  geometry.computeBoundingSphere()
  return geometry
}

const vertexShader = /* glsl */ `
in vec4 fPaint;
in float fFinish;
in vec3 fLoc;
in vec3 fQ;
in vec4 fTurn;
in vec3 fRest;
in vec4 fBend;
in float fOcc;
#ifdef USE_INSTANCING
in vec4 fLight;
#endif
out vec3 vP;
out vec3 vLoc;
out vec3 vQ;
out vec3 vRest;
flat out vec4 vBend;
out vec4 vPaint;
out float vOcc;
out vec3 vNormal;
out vec3 vWorld;
out vec3 vWorldNormal;
flat out vec4 vTurn;
flat out float vFinish;
flat out vec3 vEye;
flat out vec4 vPose;
void main() {
  mat4 m = modelMatrix;
  vPose = vec4(0.0);
#ifdef USE_INSTANCING
  m = modelMatrix * instanceMatrix;
  vPose = fLight;
#endif
  vec4 world = m * vec4(position, 1.0);
  vP = position;
  vLoc = fLoc;
  vQ = fQ;
  vRest = fRest;
  vBend = fBend;
  vTurn = fTurn;
  vPaint = fPaint;
  vFinish = fFinish;
  vOcc = fOcc;
  vNormal = normal;
  vWorld = world.xyz;
  vWorldNormal = mat3(m) * normal;
  vEye = (inverse(m) * vec4(cameraPosition, 1.0)).xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`

const fragmentShader = (library) => /* glsl */ `
uniform vec4 flame;
uniform vec4 beacon;
uniform vec4 accent;
uniform vec4 control;
in vec3 vP;
in vec3 vLoc;
in vec3 vQ;
in vec3 vRest;
flat in vec4 vBend;
in vec4 vPaint;
in float vOcc;
in vec3 vNormal;
in vec3 vWorld;
in vec3 vWorldNormal;
flat in vec4 vTurn;
flat in float vFinish;
flat in vec3 vEye;
flat in vec4 vPose;
layout(location = 0) out highp vec4 fragColor;
${library}
// The library's extern: the occlusion baked per vertex (bakeSurface).
float m_occlusion(vec3 p, vec3 n) { return vOcc; }
// The library's extern thickness: the bake has no inside, so a fixed path through gel (m).
float m_thickness(vec3 p, vec3 d) { return 0.08; }
void main() {
  float env = control.x;
  bool hard = env == 5.0;
  // Env 5 shades in the world frame (the field shader turns by the instance's rotation, pose.turn).
  vec3 view = hard ? normalize(cameraPosition - vWorld) : normalize(vEye - vP);
  vec3 ng = normalize(hard ? vWorldNormal : vNormal);
  if (dot(ng, view) < 0.0) ng = -ng;
  Ctx c = Ctx(vP, vLoc, vQ, vTurn, view, ng, m_unit(beacon.xyz), env == 4.0 ? beacon.w : 0.0,
    length(vP - vEye) * control.y, control.w, vPose.y, env, 0.0, vRest, vBend);
  // The WebGL2 stage draws fields opaque, so a gel finish (premultiplied by its opacity) is screen-door
  // transparent: a pixel stays where its opacity passes a fixed interleaved-gradient threshold (the same pattern
  // every frame and in both eyes: no shimmer while still), with its colour divided back.
  vec4 shaded = m_surfaceColor(c, vPaint, vFinish, Light(flame, beacon, accent, control, vPose.x));
  if (shaded.a < 0.999 && shaded.a <= fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))) discard;
  fragColor = vec4(shaded.rgb / max(shaded.a, 0.004), 1.0);
}`

/**
 * The material of a baked field: the library's finishes and lighting, set per draw from the actor's view
 * state (setFieldState). Its output is display levels (the field pass's own roll-off), so three's tone
 * mapping is off for it.
 */
export function fieldSurfaceMaterial() {
  const material = new T.ShaderMaterial({
    glslVersion: T.GLSL3,
    vertexShader,
    fragmentShader: fragmentShader(materialSource('glsl')),
    uniforms: {
      flame: { value: new T.Vector4() },
      beacon: { value: new T.Vector4() },
      accent: { value: new T.Vector4() },
      control: { value: new T.Vector4() },
    },
    side: T.DoubleSide,
    toneMapped: false,
  })
  material.userData.materialSource = materialSource('glsl')
  return material
}

/** Copy slots 20-35 of a 36-float view state (field-actors.js) into the material's uniforms. */
export function setFieldState(material, state) {
  const u = material.uniforms
  u.flame.value.fromArray(state, 20)
  u.beacon.value.fromArray(state, 24)
  u.accent.value.fromArray(state, 28)
  u.control.value.fromArray(state, 32)
  // a model's materials changed the library: recompile
  const source = materialSource('glsl')
  if (material.userData.materialSource !== source) {
    material.fragmentShader = fragmentShader(source)
    material.userData.materialSource = source
    material.needsUpdate = true
  }
}
