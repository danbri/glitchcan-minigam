// The WebGL2 stage: a lossy stand-in for the WebGPU stage (field-gpu.js) when the browser has no WebGPU, no
// adapter, no device, or loses its device for good. It draws the world's three.js scene with three's
// WebGLRenderer: meshes, glTF models, the GLSL Lucid raymarch materials (lucid.js, sdf.js) and instanced meshes.
// What it leaves out, and why: docs/webgl2-fallback-20261215.md. Choice and status: renderer-choice.js.
import * as T from 'three'
import { bakeSurface, fieldSurfaceMaterial, setFieldState } from './field-material-gl.js'
import { actorFieldState, baseFieldState, fieldActors } from './field-actors.js'
import { emitterFrame } from './emissive.js'
import { dockWater, skyCube } from './nature.js'

// What the WebGL2 path does not draw (reported in get_view.renderer.missing and the stats line).
export const GL_MISSING = [
  'WGSL passes: sky, ocean and planar reflections, splats, night lens, caldera terrain, fire, rook flocks, Drift cells',
  'compute SDF fields: drawn as CPU-baked meshes with their finishes (static pose, rebaked on edit)',
  'XR headset output and GPU timing',
]

const BAKE_INTERVAL_MS = 2000

// The canvas for WebGL2: the page canvas when it has no WebGPU context yet, otherwise a canvas laid over it
// that takes no pointer input (the page canvas keeps its listeners, OrbitControls included).
function surface(canvas) {
  const options = { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true }
  let gl = null
  try {
    gl = canvas.getContext('webgl2', options)
  } catch {}
  if (gl) return { canvas, gl, overlay: null }
  const overlay = document.createElement('canvas')
  overlay.id = 'viewport-gl'
  overlay.setAttribute('aria-hidden', 'true')
  overlay.style.pointerEvents = 'none'
  canvas.after(overlay)
  gl = overlay.getContext('webgl2', options)
  if (!gl) {
    overlay.remove()
    return null
  }
  return { canvas: overlay, gl, overlay }
}

export async function glStage(canvas, { report = console.error, reason = '' } = {}) {
  if (typeof WebGL2RenderingContext === 'undefined') throw Error('This browser has no WebGL2.')
  const s = surface(canvas)
  if (!s) throw Error('WebGL2 is not available (no context).')
  const renderer = new T.WebGLRenderer({ canvas: s.canvas, context: s.gl, antialias: false })
  renderer.setPixelRatio(1)
  renderer.outputColorSpace = T.SRGBColorSpace
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1
  let lost = false
  const onLost = (e) => {
    e.preventDefault?.()
    lost = true
    report(Error('WebGL2 context lost; it is restored when the browser allows.'))
  }
  const onRestored = () => (lost = false)
  s.canvas.addEventListener('webglcontextlost', onLost)
  s.canvas.addEventListener('webglcontextrestored', onRestored)
  const info = s.gl.getExtension('WEBGL_debug_renderer_info')
  const adapter = info ? String(s.gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : 'WebGL2'
  const software = /swiftshader|llvmpipe|software|basic render/i.test(adapter)
  let basin = null
  let active = null,
    rig = null
  const bakes = new Map()
  const background = new T.Color()
  function lights(world) {
    let has = false
    world.scene.traverse((o) => (has ||= o.isLight && o !== rig?.sun && o !== rig?.sky))
    if (has) return
    rig = { sky: new T.HemisphereLight(0xdfeaff, 0x3a3426, 1.6), sun: new T.DirectionalLight(0xfff1dc, 2.2) }
    rig.sun.position.set(40, 80, 30)
    rig.sky.userData.glFallback = rig.sun.userData.glFallback = true
    world.scene.add(rig.sky, rig.sun)
  }
  // Emitters (emissive.js; the WebGPU stage: gpu-mesh.js kind 27): an emitter material's colour times its kind's
  // radiance this frame, from the same exposure model and the scene's own lights, through three's tone map (so a
  // lamp over 1 rolls off with the lit surfaces, not clipped). The lights and the emitter materials are gathered
  // every SCAN frames (a traversal), the table each frame.
  const SCAN = 30
  const glow = { scan: 0, lights: [], materials: new Map(), key: new T.Color(), up: new T.Color(), down: new T.Color(), c: new T.Color(), sun: new T.Vector3() }
  function emitters(world) {
    if (glow.scan-- <= 0) {
      glow.scan = SCAN
      glow.lights.length = 0
      const seen = new Map()
      world.scene.traverseVisible((o) => {
        if (o.isHemisphereLight || o.isAmbientLight || o.isDirectionalLight) glow.lights.push(o)
        const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []
        for (const m of ms)
          if (m.userData?.emitter && !seen.has(m)) {
            let base = glow.materials.get(m)
            if (!base) {
              base = m.color.clone()
              m.toneMapped = true
              m.needsUpdate = true
            }
            seen.set(m, base)
          }
      })
      glow.materials = seen
    }
    const { key, up, down, c, sun } = glow
    key.set(0)
    up.set(0)
    down.set(0)
    sun.set(0, 1, 0)
    for (const l of glow.lights)
      if (l.isDirectionalLight) {
        key.add(c.copy(l.color).multiplyScalar(l.intensity))
        sun.copy(l.position).sub(l.target.position).normalize()
      } else {
        up.add(c.copy(l.color).multiplyScalar(l.intensity))
        down.add(c.copy(l.groundColor ?? l.color).multiplyScalar(l.intensity))
      }
    const table = emitterFrame(world, key, up, down, world.globe ? world.sky : null, sun.y)
    for (const [m, base] of glow.materials) m.color.copy(base).multiplyScalar(table[m.userData.emitter] ?? 1)
  }
  // Field programs (implicit.js, field-fleet.js) have no triangles: bake each to a mesh, at most every 2 s, and
  // draw it with the material library's GLSL (field-material-gl.js) in the light the WebGPU stage would give it
  // (field-actors.js). A fleet draws its bake instanced, one instance a pose, as it draws in one WebGPU draw.
  const state = new Float32Array(36),
    actorState = new Float32Array(36),
    eye = new T.Vector3()
  function bakeOf(object, now) {
    let b = bakes.get(object)
    const revision = object.editRevision ?? 0
    if (b && (b.revision === revision || now - b.at < BAKE_INTERVAL_MS)) return b
    let geometry = null
    try {
      geometry = bakeSurface(object.program)
    } catch (e) {
      console.info('[Lucid Goose] WebGL2: could not bake field ' + (object.name || '') + ': ' + e.message)
    }
    if (!b) {
      const material = fieldSurfaceMaterial()
      const fleet = object.fieldFleet
      const mesh = fleet ? new T.InstancedMesh(new T.BufferGeometry(), material, fleet.capacity) : new T.Mesh(new T.BufferGeometry(), material)
      mesh.name = 'WebGL2 bake'
      mesh.userData.glFallback = true
      if (fleet) {
        // the poses are world matrices (field-fleet.js): the instanced mesh itself stays at the origin
        mesh.matrixAutoUpdate = false
        mesh.matrixWorldAutoUpdate = false
        mesh.frustumCulled = false
        mesh.count = 0
        mesh.geometry.setAttribute('fLight', new T.InstancedBufferAttribute(new Float32Array(4 * fleet.capacity), 4))
      }
      object.add(mesh)
      b = { mesh }
      bakes.set(object, b)
    }
    if (geometry) {
      if (object.fieldFleet) geometry.setAttribute('fLight', b.mesh.geometry.getAttribute('fLight'))
      b.mesh.geometry.dispose()
      b.mesh.geometry = geometry
    }
    b.revision = revision
    b.at = now
    return b
  }
  function fields(world, camera, economy, height) {
    camera.getWorldPosition(eye)
    const view = { camera, world, scene: world.scene, eye, economy, height, preset: world.preset, time: world.time, programs: [], ...world.fieldView?.() }
    baseFieldState(state, view, economy, height)
    for (const [, b] of bakes) if (b.mesh.isInstancedMesh) b.mesh.count = 0
    const now = performance.now()
    for (const actor of fieldActors(view)) {
      if (!actor.object) continue
      const b = bakeOf(actor.object, now)
      setFieldState(b.mesh.material, actorFieldState(actorState, state, actor, { world, eye, camera, height }))
      const fleet = actor.fleet
      if (!fleet) continue
      const n = Math.min(fleet.count, fleet.capacity)
      const lights = b.mesh.geometry.getAttribute('fLight')
      for (let i = 0; i < n; i++) b.mesh.setMatrixAt(i, fleet.matrices[i])
      lights.array.set(fleet.lights.subarray(0, 4 * n))
      lights.needsUpdate = true
      b.mesh.count = n
      b.mesh.instanceMatrix.needsUpdate = true
    }
  }
  function render(world, camera, economy = false, xrSurface = null) {
    if (xrSurface || lost) return
    if (active !== world) {
      basin?.dispose()
      basin = dockWater(world)
      active = world
      rig = null
      bakes.clear()
      lights(world)
      glow.materials.clear()
      glow.scan = 0
    }
    world.renderedBy = 'webgl2'
    if (camera.coordinateSystem !== T.WebGLCoordinateSystem) {
      camera.coordinateSystem = T.WebGLCoordinateSystem
      camera.updateProjectionMatrix()
    }
    const w = canvas.width,
      h = canvas.height
    if (s.canvas.width !== w || s.canvas.height !== h || renderer.getSize(new T.Vector2()).x !== w)
      renderer.setSize(w, h, false)
    emitters(world)
    fields(world, camera, economy, h)
    const preset = world.preset
    // a world with a sky preset (colours, sun, a planet, its rings and moons: #titancity's space view) gets the
    // WebGPU sky bake's picture, baked again when the preset's sky changes (a new time of day)
    const cube = !world.scene.background && preset?.top && preset?.sun ? skyFor(preset) : null
    basin?.update(cube?.texture)
    if (!world.scene.background && !cube) {
      background.set(preset?.night ? 0x060a14 : world.titanCity || world.expedition ? 0xa77a45 : 0x2c4f63)
      renderer.setClearColor(background, 1)
    }
    if (cube) world.scene.background = cube.texture
    renderer.render(world.scene, camera)
    if (cube) world.scene.background = null
  }
  let sky = null,
    skyKey = ''
  function skyFor(p) {
    const key = JSON.stringify([p.sun, p.planet, p.planetRadius, p.planetAxis, p.planetLight, p.moons, p.top, p.middle, p.horizon, p.halo, p.cloud, p.stars])
    if (key !== skyKey) {
      sky?.dispose()
      sky = skyCube(renderer, p)
      skyKey = key
    }
    return sky
  }
  return {
    kind: 'webgl2',
    canvas: s.canvas,
    device: null,
    format: null,
    software,
    xrCompatible: false,
    adapter: 'WebGL2 · ' + adapter,
    fieldMode: 'webgl2-bake',
    fieldTest: 'not run (WebGL2)',
    fieldWarning: null,
    readback: false,
    reason,
    missing: GL_MISSING,
    render,
    timing: null,
    headsetBusy: false,
    pending: 0,
    busy: false,
    renderer,
    dispose() {
      s.canvas.removeEventListener('webglcontextlost', onLost)
      s.canvas.removeEventListener('webglcontextrestored', onRestored)
      for (const [o, b] of bakes) {
        o.remove(b.mesh)
        b.mesh.geometry.dispose()
        b.mesh.material.dispose()
      }
      bakes.clear()
      basin?.dispose()
      basin = null
      sky?.dispose()
      renderer.dispose()
      s.overlay?.remove()
    },
  }
}
