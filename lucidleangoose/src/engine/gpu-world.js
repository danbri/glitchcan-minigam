import { createRookGPU } from './gpu-rooks.js'
import { Matrix4, PerspectiveCamera, Vector3 } from 'three'
import { createMeshGPU } from './gpu-mesh.js'
import { createDriftGPU } from './gpu-drift.js'
import { createOceanGPU } from './gpu-ocean.js'
import { createLucidGPU } from './gpu-lucid.js'
import { createSplatsGPU } from './gpu-splats.js'
import { createShadowGPU, shadowOptions } from './gpu-shadow.js'
import { budgetsOf } from './budgets.js'
import { DEPTH_CLEAR, reverseDepth } from './depth.js'
import { peekGovernor } from './governor.js'
import { mirrorPortal } from './mirror-portal.js'

// A world owns its GPU resources. Cameras for planar reflections have their
// own uniform buffers so the two passes can share one submission.
export function createWorldGPU({ device, format, software }, depthFormat) {
  const make = (f) => f(device, format, depthFormat)
  let rooks, drift, ocean, meshes, fields, clouds, reflection, depth, shadow
  const reflected = new PerspectiveCamera(),
    target = new Vector3(),
    reflectionVP = new Matrix4()
  let lastVP = '',
    revision = -1,
    age = 0
  // The planar mirror: passes drawn, skipped (quest tier, sky reflection), empty (no water in view).
  // mode (set at run time: the compositor's layers node, or a bench script for A/B): 'portal' (default),
  // 'full' (the whole reflected frustum, no cut to the water), 'off' (the sky cube only).
  const mirrorStats = { passes: 0, skipped: 0, empty: 0, portal: null, mode: 'portal' }
  function prepare(encoder, view) {
    const { preset, world, camera, vp, width, height } = view
    world.rooks?.prepare(camera, view.economy, height)
    // Once a frame: every mesh pass of this view (shadow, mirror, opaque, transparent; gpu-mesh.js) reads these.
    view.scene.updateMatrixWorld(true)
    view.matricesFresh = true
    view.reflection = view.reflectionVP = null
    view.drawWater = false
    if (!preset || preset.customSky) return
    if (world.rooks) (rooks ??= make(createRookGPU)).prepare(encoder, view)
    ocean ??= make(createOceanGPU)
    meshes ??= make(createMeshGPU)
    // Sun shadows of a globe world (gpu-shadow.js), before the mirror pass that also reads them.
    if (world.globe && (shadow || world.sky?.sun)) {
      shadow ??= createShadowGPU(device, meshes, shadowOptions(undefined, undefined, world.moglob?.governor?.tier))
      shadow.prepare(encoder, view)
      world.shadowStats ??= () => shadow?.stats()
      world.shadowRedraw ??= () => shadow?.redraw()
    }
    view.drawWater = preset.water !== false && !!world.objects.get('water')?.visible
    world.mirrorStats = mirrorStats
    // In economy mode sample the sky cube in the moving water instead of
    // submitting the entire district again for a planar reflection.
    if (view.economy === true) {
      reflection?.destroy()
      depth?.destroy()
      reflection = depth = null
      return
    }
    // The quest and phone tiers sample the sky cube as XR's economy mode does: no planar
    // mirror, no second mesh pass (budgets.js planarMirror; docs/draw-calls-20261214.md, section 9;
    // docs/performance-audit-20261215.md).
    if (!view.drawWater || preset.skyReflection || mirrorStats.mode === 'off' || !budgetsOf(peekGovernor()?.tier).planarMirror) {
      mirrorStats.skipped++
      return
    }
    const limit = software ? 240 : (preset.resolution ?? 640)
    const factor = Math.min(0.75, limit / Math.max(width, height))
    const w = Math.max(1, Math.round(width * factor)),
      h = Math.max(1, Math.round(height * factor))
    if (!reflection || reflection.width !== w || reflection.height !== h) {
      reflection?.destroy()
      depth?.destroy()
      reflection = device.createTexture({
        size: [w, h],
        format,
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
      })
      depth = device.createTexture({
        size: [w, h],
        format: depthFormat,
        usage: GPUTextureUsage.RENDER_ATTACHMENT,
      })
      lastVP = ''
    }
    view.reflection = reflection
    view.reflectionVP = reflectionVP
    const stamp = vp.elements.join(',')
    const interval = software ? 5 : 3
    if (lastVP === stamp && revision === world.revision && ++age < interval) return
    lastVP = stamp
    revision = world.revision
    age = 0
    reflected.copy(camera)
    camera.getWorldDirection(target).add(camera.position)
    target.y = 2 * preset.surface - target.y
    reflected.position.y = 2 * preset.surface - camera.position.y
    reflected.up.set(0, -1, 0)
    reflected.lookAt(target)
    reflected.updateMatrixWorld()
    // The mirror pass shares the pipelines, so it shares the reversed-Z convention.
    reflectionVP.multiplyMatrices(reverseDepth(reflectionVP.copy(reflected.projectionMatrix)), reflected.matrixWorldInverse)
    // Cull with the reflected frustum cut down to the water in view, where the
    // world knows its water (world.waterAreas(); mirror-portal.js).
    const areas = mirrorStats.mode === 'full' ? null : world.waterAreas?.(view.eye ?? camera.position)
    const portal = areas ? mirrorPortal(areas, Number(preset.surface) || 0, vp, reflectionVP, { out: mirrorStats }) : null
    mirrorStats.portal = portal?.box ?? (portal?.empty ? 'empty' : null)
    if (portal?.empty) {
      // No water in view: nothing samples the mirror.
      mirrorStats.empty++
      return
    }
    mirrorStats.passes++
    const mirror = {
      ...view,
      width: w,
      height: h,
      vp: reflectionVP,
      camera: reflected,
      eye: reflected.position,
      mirrored: true,
      cullVP: portal?.vp ?? null,
      portal: portal?.visible ? portal : null,
    }
    const pass = encoder.beginRenderPass({
      colorAttachments: [{ view: reflection.createView(), loadOp: 'clear', storeOp: 'store' }],
      depthStencilAttachment: {
        view: depth.createView(),
        depthLoadOp: 'clear',
        depthClearValue: DEPTH_CLEAR,
        depthStoreOp: 'discard',
      },
    })
    ocean.sky(pass, mirror)
    if (world.drift) (drift ??= make(createDriftGPU)).draw(pass, mirror)
    meshes.draw(pass, mirror)
    pass.end()
  }
  // withoutFields: the caller draws the Lucid fields in a separate pass
  // (drawFields) to time them; see gpu-timing.js.
  function draw(pass, view, withoutFields = false) {
    const { world, preset } = view
    if (preset && !preset.customSky) ocean.sky(pass, view)
    if (world.drift) (drift ??= make(createDriftGPU)).draw(pass, view)
    if (!world.studio && view.environment !== 'studio') {
      meshes ??= make(createMeshGPU)
      meshes.draw(pass, view, 'opaque')
    }
    // A placed battle (worlds/placed.js) sets world.rooks only while it is shown.
    if (world.rooks) rooks?.draw(pass)
    if (!withoutFields) drawFields(pass, view)
  }
  // The water before the fields: a field body in water (env 7, field-shader.js surfaceFragment) blends its
  // attenuated colour over the water and moves its depth just in front of the surface. drawFields runs after the
  // depth copy that the fields' march stops at (field-gpu.js), so the water does not stop their rays.
  function drawFields(pass, view) {
    if (view.drawWater) ocean.water(pass, view)
    fields ??= make(createLucidGPU)
    fields.draw(pass, view.world, view)
  }
  function finish(pass, view) {
    meshes?.draw(pass, view, 'transparent')
    if (view.environment !== 'studio') {
      clouds ??= make(createSplatsGPU)
      clouds.draw(pass, view)
    }
  }
  function dispose() {
    for (const resource of [meshes, fields, ocean, clouds, drift, rooks, shadow]) resource?.dispose()
    depth?.destroy()
    reflection?.destroy()
  }
  return { prepare, draw, drawFields, finish, dispose, mirrorStats }
}
