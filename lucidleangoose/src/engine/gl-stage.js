// The WebGL2 stage: a lossy stand-in for the WebGPU stage (field-gpu.js) when the browser has no WebGPU, no
// adapter, no device, or loses its device for good. It draws the world's three.js scene with three's
// WebGLRenderer: meshes, glTF models, the GLSL Lucid raymarch materials (lucid.js, sdf.js) and instanced meshes.
// What it leaves out, and why: docs/webgl2-fallback-20261215.md. Choice and status: renderer-choice.js.
import * as T from 'three'
import { meshSDF } from './sdf-mesh.js'
import { sampleFieldPadded } from './field-sample.js'

// What the WebGL2 path does not draw (reported in get_view.renderer.missing and the stats line).
export const GL_MISSING = [
  'WGSL passes: sky, ocean and planar reflections, splats, night lens, caldera terrain, fire, rook flocks, Drift cells',
  'compute SDF fields: drawn as CPU-baked meshes (static pose, rebaked on edit)',
  'XR headset output and GPU timing',
]

const BAKE_CELLS = 40
const BAKE_INTERVAL_MS = 2000

function groupColor(group) {
  const c = group.shapes?.[0]?.color
  return c && Number.isFinite(c.x) ? [c.x, c.y, c.z] : [0.62, 0.66, 0.72]
}

/** A mesh of a field program (implicit.js actors) in the actor's local frame. Exported for tests. */
export function bakeProgram(program, cells = BAKE_CELLS) {
  const box = new T.Box3()
  for (const g of program.visibleGroups ?? program.groups) if (g.bounds) box.union(g.bounds)
  if (box.isEmpty()) return null
  const size = box.getSize(new T.Vector3())
  box.expandByScalar(size.length() * 0.02 + 1e-3)
  // Membranes (wings, fins) are thinner than a cell: thicken them to 0.6 cell so the bake keeps a sheet,
  // not shards.
  const h = Math.max(size.x, size.y, size.z) / cells
  const thin = new Map()
  const pad = (g) => {
    let v = thin.get(g)
    if (v === undefined) thin.set(g, (v = g.shapes?.some((s) => s.type === 'membrane') ? 0.6 * h : 0))
    return v
  }
  const p = new T.Vector3()
  const sdf = (x, y, z) => sampleFieldPadded(program, p.set(x, y, z), pad)[0]
  const color = (point) => {
    const [, g] = sampleFieldPadded(program, p.set(point[0], point[1], point[2]), pad)
    return g ? groupColor(g) : [0.62, 0.66, 0.72]
  }
  const { min, max } = box
  const bake = meshSDF(sdf, [min.x, min.y, min.z, max.x, max.y, max.z], cells, { color })
  if (!bake.indices.length) return null
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(bake.positions, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(bake.normals, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(bake.colors, 3))
  g.setIndex(new T.Uint32BufferAttribute(bake.indices, 1))
  g.computeBoundingSphere()
  return g
}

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
  // Field programs (implicit.js) have no triangles: bake each to a mesh child, at most every 2 s.
  function fields(world, now) {
    world.scene.traverse((o) => {
      if (!o.program?.groups || o.userData.glBake === false) return
      let b = bakes.get(o)
      const revision = o.editRevision ?? 0
      if (b && (b.revision === revision || now - b.at < BAKE_INTERVAL_MS)) return
      let geometry = null
      try {
        geometry = bakeProgram(o.program)
      } catch (e) {
        o.userData.glBake = false
        console.info('[Lucid Goose] WebGL2: could not bake field ' + (o.name || '') + ': ' + e.message)
        return
      }
      if (!b) {
        const mesh = new T.Mesh(
          new T.BufferGeometry(),
          new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.02, side: T.DoubleSide }),
        )
        mesh.name = 'WebGL2 bake'
        mesh.userData.glFallback = true
        o.add(mesh)
        b = { mesh }
        bakes.set(o, b)
      }
      b.mesh.geometry.dispose()
      b.mesh.geometry = geometry ?? new T.BufferGeometry()
      b.revision = revision
      b.at = now
    })
  }
  function render(world, camera, economy = false, xrSurface = null) {
    if (xrSurface || lost) return
    if (active !== world) {
      active = world
      rig = null
      bakes.clear()
      lights(world)
    }
    // Instanced fields (field-fleet.js) read this and draw their baked meshes instead.
    world.renderedBy = 'webgl2'
    fields(world, performance.now())
    if (camera.coordinateSystem !== T.WebGLCoordinateSystem) {
      camera.coordinateSystem = T.WebGLCoordinateSystem
      camera.updateProjectionMatrix()
    }
    const w = canvas.width,
      h = canvas.height
    if (s.canvas.width !== w || s.canvas.height !== h || renderer.getSize(new T.Vector2()).x !== w)
      renderer.setSize(w, h, false)
    const preset = world.preset
    if (!world.scene.background) {
      background.set(preset?.night ? 0x060a14 : world.titanCity || world.expedition ? 0xa77a45 : 0x2c4f63)
      renderer.setClearColor(background, 1)
    }
    renderer.render(world.scene, camera)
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
      renderer.dispose()
      s.overlay?.remove()
    },
  }
}
