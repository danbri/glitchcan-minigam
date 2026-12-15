import { Matrix4, Quaternion, Vector3 } from 'three'
import { artwork } from './xr-menu.js'
import { guardView, panelAnchor, poseSnapshot, relativeRotation } from './rook-present.js'
import { EYE_CAP, glProjection, sessionUsesWebGPU } from './quest-xr.js'

// The headset path with no WebGL: WebXR/WebGPU Binding, Editor's Draft
// (https://immersive-web.github.io/webxr-webgpu-binding/, source
// immersive-web/WebXR-WebGPU-Binding at 395bb22, 2026-08-12). The draft is
// not stable; see skills/quest-webxr/SKILL.md for the parts that can change.
//
// The scene renders into engine-owned WebGPU eye textures, as in the copy
// path, at the scene's own pace. On every XR frame one small WebGPU pass per
// view draws the newest complete eye image into the XRProjectionLayer's
// sub-image, warped for head rotation since that image was rendered. No
// texSubImage2D, no WebGL context, no CPU copy. The headset menu is drawn
// in the same pass. Same interface as createPresentation (rook-present.js),
// plus gpu, compose() and sceneViews.

export const LAYER_COLOR_FORMATS = ['rgba8unorm', 'bgra8unorm', 'rgba16float']
const PANEL = { width: 1024, height: 576 }
const DARK = { r: 0.012, g: 0.022, b: 0.043, a: 1 }

const shader = /* wgsl */ `
struct U { m: mat4x4f, a: vec4f, b: vec4f, c: vec4f, d: vec4f }
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var img: texture_2d<f32>;
@group(0) @binding(2) var smp: sampler;
struct O { @builtin(position) p: vec4f, @location(0) uv: vec2f }
fn corner(i: u32) -> vec2f {
  var q = array<vec2f, 4>(vec2f(-1., -1.), vec2f(1., -1.), vec2f(-1., 1.), vec2f(1., 1.));
  return q[i];
}
fn rotate(q: vec4f, v: vec3f) -> vec3f {
  let t = 2. * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}
// One eye. a = source lens (fx, fy, cx, cy), b = rotation from the source
// pose to the current pose, d.x = 1 to warp, d.y = the comfort vignette
// (0 none, 1 black edges; world-xr.js). Directions only: no depth.
@vertex fn eye(@builtin(vertex_index) i: u32) -> O {
  let p = corner(i);
  var o: O;
  o.uv = vec2f(.5 + .5 * p.x, .5 - .5 * p.y);
  if (u.d.x > .5) {
    let ray = vec3f((p + u.a.zw) / u.a.xy, -1.);
    var c = u.m * vec4f(rotate(u.b, ray), 0.);
    c.z = 0.;
    o.p = c;
  } else {
    o.p = vec4f(p, 0., 1.);
  }
  return o;
}
// The stationary screen. a.xyz = centre minus eye, b.xy = half width,
// c = inverse eye orientation; m = the view's projection (clip z in [0, 1]).
@vertex fn panel(@builtin(vertex_index) i: u32) -> O {
  let p = corner(i);
  var o: O;
  let point = u.a.xyz + vec3f(u.b.x * p.x, (1.875 * 9. / 16.) * p.y, u.b.y * p.x);
  o.p = u.m * vec4f(rotate(u.c, point), 1.);
  o.uv = vec2f(.5 + .5 * p.x, .5 - .5 * p.y);
  return o;
}
// The menu: m = clip from the menu plane, a = (half width, half height, y offset).
@vertex fn menu(@builtin(vertex_index) i: u32) -> O {
  let p = corner(i);
  var o: O;
  o.p = u.m * vec4f(p * u.a.xy + vec2f(0., u.a.z), -2., 1.);
  o.uv = vec2f(.5 + .5 * p.x, .5 - .5 * p.y);
  return o;
}
@fragment fn opaque(v: O) -> @location(0) vec4f {
  let edge = 1. - u.d.y * smoothstep(.35, .95, length(v.uv - .5) * 2.);
  return vec4f(textureSample(img, smp, v.uv).rgb * edge, 1.);
}
@fragment fn blend(v: O) -> @location(0) vec4f {
  return textureSample(img, smp, v.uv);
}
`

/** The layer's colour format: the binding's preferred one if the draft lists it. */
export function layerColorFormat(binding, fallback = 'rgba8unorm') {
  const preferred = binding.getPreferredColorFormat?.()
  if (LAYER_COLOR_FORMATS.includes(preferred)) return preferred
  return LAYER_COLOR_FORMATS.includes(fallback) ? fallback : 'rgba8unorm'
}

/** A view with the WebGL depth convention, for the engine (rook-xr.js eye()). */
export function engineView(view) {
  return {
    eye: view.eye,
    transform: view.transform,
    projectionMatrix: view.projectionMatrix && glProjection(view.projectionMatrix),
  }
}

export function createGPUPresentation(
  session,
  device,
  format,
  { screenMode = false, timing = null, Binding = globalThis.XRGPUBinding, scaleFactor = 1 } = {},
) {
  if (typeof Binding !== 'function') throw Error('This browser has no XRGPUBinding.')
  // Throws InvalidStateError if the session is not WebGPU-compatible or the
  // device's adapter was not requested with xrCompatible: true.
  const binding = new Binding(session, device)
  const colorFormat = layerColorFormat(binding, format)
  const layer = binding.createProjectionLayer({ colorFormat, scaleFactor })
  session.updateRenderState({ layers: [layer] })

  const usage = globalThis.GPUTextureUsage ?? { RENDER_ATTACHMENT: 16, TEXTURE_BINDING: 4, COPY_SRC: 1, COPY_DST: 2 }
  const bufferUsage = globalThis.GPUBufferUsage ?? { UNIFORM: 64, COPY_DST: 8 }
  const stage = (globalThis.GPUShaderStage ?? { VERTEX: 1, FRAGMENT: 2 })
  const module = device.createShaderModule({ code: shader, label: 'Lucid Goose XR layer' })
  const groupLayout = device.createBindGroupLayout({
    label: 'Lucid Goose XR layer',
    entries: [
      { binding: 0, visibility: stage.VERTEX | stage.FRAGMENT, buffer: { type: 'uniform' } },
      { binding: 1, visibility: stage.FRAGMENT, texture: { sampleType: 'float' } },
      { binding: 2, visibility: stage.FRAGMENT, sampler: { type: 'filtering' } },
    ],
  })
  const layout = device.createPipelineLayout({ bindGroupLayouts: [groupLayout] })
  const over = {
    color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha', operation: 'add' },
    alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
  }
  const pipeline = (vertex, fragment, blend) =>
    device.createRenderPipeline({
      label: 'Lucid Goose XR ' + vertex,
      layout,
      vertex: { module, entryPoint: vertex },
      fragment: { module, entryPoint: fragment, targets: [{ format: colorFormat, ...(blend && { blend }) }] },
      primitive: { topology: 'triangle-strip', cullMode: 'none' },
    })
  const pipelines = {
    eye: pipeline('eye', 'opaque'),
    panel: pipeline('panel', 'opaque'),
    menu: pipeline('menu', 'blend', over),
  }
  const sampler = device.createSampler({ magFilter: 'linear', minFilter: 'linear' })
  const slots = new Map()
  const uniform = new Float32Array(32)
  function draw(pass, kind, index, texture) {
    const key = kind + index
    let slot = slots.get(key)
    if (!slot) {
      slot = { buffer: device.createBuffer({ size: 128, usage: bufferUsage.UNIFORM | bufferUsage.COPY_DST }) }
      slots.set(key, slot)
    }
    if (slot.texture !== texture) {
      slot.texture = texture
      slot.group = device.createBindGroup({
        layout: groupLayout,
        entries: [
          { binding: 0, resource: { buffer: slot.buffer } },
          { binding: 1, resource: texture.createView() },
          { binding: 2, resource: sampler },
        ],
      })
    }
    device.queue.writeBuffer(slot.buffer, 0, uniform)
    pass.setPipeline(pipelines[kind])
    pass.setBindGroup(0, slot.group)
    pass.draw(4)
  }

  const eyes = new Map()
  const stats = { width: 0, height: 0, renders: 0, uploads: 0, reprojects: 0, buffered: false, screenMode, gpu: true }
  let disposed = false,
    deferred = false,
    vignette = 0,
    pending = false,
    serial = 0,
    factor = 1,
    cap = EYE_CAP,
    anchor = null,
    failure = null
  function texture(width, height) {
    return device.createTexture({
      label: 'Lucid Goose XR eye',
      size: [width, height],
      format,
      usage: usage.RENDER_ATTACHMENT | usage.TEXTURE_BINDING | usage.COPY_SRC,
    })
  }
  function eyeFor(id) {
    let eye = eyes.get(id)
    if (!eye) eyes.set(id, (eye = { front: null, back: null, pose: null, available: false }))
    return eye
  }
  function releaseEyes() {
    for (const eye of eyes.values()) {
      eye.front?.destroy()
      eye.back?.destroy()
    }
    eyes.clear()
    stats.width = stats.height = 0
  }
  function sizeFor(view) {
    if (screenMode) return PANEL
    const { viewport } = binding.getViewSubImage(layer, view)
    if (!viewport || viewport.width <= 0 || viewport.height <= 0) throw Error('No viewport for this headset view.')
    // The same cap as the copy path (rook-present.js begin), so that the two
    // paths can be compared at equal pixel counts. Raise it only when measured.
    const scale = factor * Math.min(0.75, cap / Math.max(viewport.width, viewport.height))
    return {
      width: Math.max(1, Math.round(viewport.width * scale)),
      height: Math.max(1, Math.round(viewport.height * scale)),
    }
  }

  function present(frame, views, render, head) {
    if (disposed) throw Error('The headset display surface has closed.')
    if (failure) throw failure
    if (!views.length) return false
    if (screenMode && !anchor && head) anchor = panelAnchor(head)
    if (!render || pending) return false
    const sources = screenMode ? [views[0]] : views
    const done = []
    for (const view of sources) {
      const { width, height } = sizeFor(view)
      const eye = eyeFor(view.eye)
      if (!eye.back || eye.back.width !== width || eye.back.height !== height) {
        eye.back?.destroy()
        eye.back = texture(width, height)
      }
      let scene = engineView(view)
      if (!screenMode && deferred && scene.projectionMatrix) scene = guardView(scene)
      render(scene, { width, height, texture: eye.back })
      done.push({ eye, pose: screenMode ? null : poseSnapshot(scene), width, height })
    }
    pending = true
    const stamp = ++serial
    device.queue.onSubmittedWorkDone().then(
      () => {
        pending = false
        if (disposed || stamp !== serial) return
        for (const { eye, pose, width, height } of done) {
          ;[eye.front, eye.back] = [eye.back, eye.front]
          eye.pose = pose
          eye.available = true
          eye.fresh = true
          stats.width = width
          stats.height = height
        }
      },
      (error) => {
        pending = false
        failure = error instanceof Error ? error : Error(String(error))
      },
    )
    stats.renders++
    return true
  }

  // Menu artwork, uploaded only when it changes (as xr-menu.js does for GL).
  let paint = null
  const center = new Matrix4(),
    viewMatrix = new Matrix4(),
    clip = new Matrix4()
  const position = new Vector3(),
    orientation = new Quaternion(),
    unit = new Vector3(1, 1, 1),
    left = new Quaternion(),
    right = new Quaternion()
  let menuTexture = null,
    menuPanel = null,
    last = null
  function menuChanged(s) {
    return (
      !last ||
      s.open !== last.open ||
      s.detail !== last.detail ||
      s.perf !== last.perf ||
      (s.open
        ? s.selected !== last.selected ||
          s.current !== last.current ||
          s.screenMode !== last.screenMode ||
          s.items !== last.items
        : s.toast !== last.toast)
    )
  }
  function uploadMenu(state) {
    if (!menuChanged(state)) return
    paint ??= artwork()
    const image = paint(state)
    if (!menuTexture || menuTexture.width !== image.width || menuTexture.height !== image.height) {
      menuTexture?.destroy()
      menuTexture = device.createTexture({
        label: 'Lucid Goose XR menu',
        size: [image.width, image.height],
        format: 'rgba8unorm',
        usage: usage.TEXTURE_BINDING | usage.COPY_DST | usage.RENDER_ATTACHMENT,
      })
    }
    device.queue.copyExternalImageToTexture({ source: image }, { texture: menuTexture }, [image.width, image.height])
    const radius = state.open ? 1.04 : 0.92
    menuPanel = [radius, (radius * image.height) / image.width, state.open ? 0 : -0.57]
    last = { ...state }
  }

  // Every XR frame: write each view of the projection layer.
  function compose(views, menu = null, blank = false) {
    if (disposed || !views.length) return
    const showMenu = menu && (menu.open || menu.toast)
    if (showMenu) {
      uploadMenu(menu)
      const a = views[0].transform,
        b = views[views.length - 1].transform
      position.copy(a.position).lerp(b.position, 0.5)
      orientation.slerpQuaternions(left.copy(a.orientation), right.copy(b.orientation), 0.5)
      center.compose(position, orientation, unit)
    }
    const sources = screenMode ? [views[0]] : views
    const ready = !blank && sources.every((view) => eyes.get(view.eye)?.available)
    if (ready) {
      const fresh = sources.some((view) => eyes.get(view.eye).fresh)
      if (fresh) stats.uploads++
      else stats.reprojects++
      for (const view of sources) eyes.get(view.eye).fresh = false
    }
    const encoder = device.createCommandEncoder({ label: 'Lucid Goose XR layer' })
    views.forEach((view, i) => {
      const sub = binding.getViewSubImage(layer, view)
      const pass = encoder.beginRenderPass({
        colorAttachments: [
          {
            view: sub.colorTexture.createView(sub.getViewDescriptor()),
            loadOp: 'clear',
            storeOp: 'store',
            clearValue: DARK,
          },
        ],
      })
      const port = sub.viewport
      pass.setViewport(port.x, port.y, port.width, port.height, 0, 1)
      const q = view.transform.orientation,
        p = view.transform.position
      if (ready && screenMode && anchor) {
        const eye = eyes.get(views[0].eye)
        uniform.fill(0)
        uniform.set(view.projectionMatrix, 0)
        uniform.set([anchor.center.x - p.x, anchor.center.y - p.y, anchor.center.z - p.z, 0], 16)
        uniform.set([anchor.halfWidth[0], anchor.halfWidth[1], 0, 0], 20)
        uniform.set([-q.x, -q.y, -q.z, q.w], 24)
        draw(pass, 'panel', i, eye.front)
      } else if (ready && !screenMode) {
        const eye = eyes.get(view.eye)
        uniform.fill(0)
        uniform.set(view.projectionMatrix, 0)
        if (eye.pose) {
          const s = eye.pose
          uniform.set([s.fx, s.fy, s.cx, s.cy], 16)
          uniform.set(relativeRotation(s, q), 20)
          uniform[28] = 1
        }
        uniform[29] = vignette
        draw(pass, 'eye', i, eye.front)
      }
      if (showMenu && menuTexture) {
        viewMatrix.compose(position.copy(p), orientation.copy(q), unit).invert()
        clip.fromArray(view.projectionMatrix).multiply(viewMatrix).multiply(center)
        uniform.fill(0)
        uniform.set(clip.elements, 0)
        uniform.set(menuPanel, 16)
        draw(pass, 'menu', i, menuTexture)
      }
      pass.end()
    })
    device.queue.submit([encoder.finish()])
  }

  function reset(recenter = true) {
    serial++
    for (const eye of eyes.values()) eye.available = false
    if (recenter) anchor = null
  }
  function setScreenMode(next) {
    if (disposed || !!next === screenMode) return
    serial++
    releaseEyes()
    stats.screenMode = screenMode = !!next
    anchor = null
  }
  function dispose() {
    if (disposed) return
    disposed = true
    releaseEyes()
    menuTexture?.destroy()
    for (const slot of slots.values()) slot.buffer.destroy?.()
    slots.clear()
    layer.destroy?.()
  }
  return {
    gpu: true,
    gl: null,
    layer,
    binding,
    colorFormat,
    stats,
    restore() {},
    present,
    reproject(views) {
      compose(views)
      return false
    },
    compose,
    sceneViews: (views) => views.map(engineView),
    setScreenMode,
    setDeferred(enabled) {
      deferred = !!enabled
    },
    setVignette(value) {
      vignette = Math.max(0, Math.min(1, +value || 0))
    },
    setCap(px) {
      if (Number.isFinite(px) && px > 0) cap = px
    },
    setScale(value) {
      if (Number.isFinite(value)) factor = Math.max(0.8, Math.min(1, value))
    },
    dispose,
    get pending() {
      return pending
    },
    reset,
    get status() {
      const size = stats.width ? ' · ' + stats.width + '×' + stats.height : ''
      return 'WebGPU layer (XRGPUBinding, ' + colorFormat + ')' + size
    },
  }
}

/**
 * Open the headset display for a session. `plan.path` comes from chooseXRPath
 * (quest-xr.js). Returns { display, path, note }.
 * - The copy path if the plan says so, or if the session did not enable
 *   'webgpu' (then XRWebGLLayer is still allowed).
 * - The GPU path otherwise. If it fails in a session that enabled 'webgpu',
 *   the session cannot use XRWebGLLayer (draft: "MUST NOT be created"), so
 *   the error is thrown with gpuSession = true; the caller ends the session
 *   and the next session uses the copy path.
 */
export async function openPresentation({ session, plan, createCopy, createGPU = createGPUPresentation, device, format, options = {} }) {
  if (plan.path !== 'gpu') return { display: await createCopy(), path: 'copy', note: plan.why }
  const uses = sessionUsesWebGPU(session)
  if (uses === false)
    return { display: await createCopy(), path: 'copy', note: 'the browser did not enable the webgpu session feature' }
  try {
    return { display: createGPU(session, device, format, options), path: 'gpu', note: plan.why }
  } catch (error) {
    if (uses === true) {
      const wrapped = Error('WebGPU XR layer failed: ' + (error?.message ?? error))
      wrapped.gpuSession = true
      throw wrapped
    }
    // enabledFeatures unknown and the binding refused the session: a WebGL session.
    return { display: await createCopy(), path: 'copy', note: 'XRGPUBinding refused the session: ' + (error?.message ?? error) }
  }
}

const FAILED = 'lucidgoose.xrgpu.failed'
/** Remember a GPU-path failure for this tab, so that the next session uses the copy path. */
export function rememberGPUFailure(message, storage = globalThis.sessionStorage) {
  try {
    storage?.setItem(FAILED, String(message).slice(0, 200))
  } catch {}
}
export function gpuFailure(storage = globalThis.sessionStorage) {
  try {
    return storage?.getItem(FAILED) ?? ''
  } catch {
    return ''
  }
}
