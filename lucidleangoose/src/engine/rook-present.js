import { stereoReadback } from './rook-readback.js'
import { EYE_CAP } from './quest-xr.js'

// WebXR's widely supported XRWebGLLayer takes a GL framebuffer. All scene
// work, including depth, remains in WebGPU. A single triangle copies each
// completed canvas to the viewport assigned by the XR compositor.
const vertex = `
  attribute vec2 position;
  varying mediump vec2 uv;
  uniform bool warp;
  uniform vec4 sourceLens;
  uniform vec4 rotation;
  uniform mat4 projection;
  void main(){
    gl_Position = vec4(position,0.,1.);
    if(warp) {
      // Reconstruct from the old eye's *asymmetric* frustum. Transform
      // directions only: we cannot infer per-pixel depth from a colour copy.
      vec3 ray = vec3((position + sourceLens.zw) / sourceLens.xy, -1.);
      vec3 t = 2. * cross(rotation.xyz, ray);
      vec3 current = ray + rotation.w * t + cross(rotation.xyz, t);
      gl_Position = projection * vec4(current,0.);
      gl_Position.z = 0.;
    }
    // Row zero in a WebGPU canvas is the top row. GL window Y grows up.
    uv = vec2(.5+.5*position.x,.5-.5*position.y);
  }
`
// A stationary, stereoscopically projected screen for flat play. Keep the
// game camera and the GL display pose independent. Reproject the quad with
// the *current* XR views even when its pixels came from the previous frame.
const screenSize = { width: 1024, height: 576, panel: true }
const screenVertex = `
  attribute vec2 position;
  uniform mat4 projection;
  uniform vec3 offset;
  uniform vec2 halfWidth;
  uniform vec4 inverseRotation;
  varying mediump vec2 uv;
  void main(){
    vec3 point = offset + vec3(halfWidth.x * position.x, (1.875 * 9. / 16.) * position.y, halfWidth.y * position.x);
    vec3 t = 2. * cross(inverseRotation.xyz, point);
    vec3 local = point + inverseRotation.w * t + cross(inverseRotation.xyz, t);
    gl_Position = projection * vec4(local,1.);
    uv = vec2(.5+.5*position.x,.5-.5*position.y);
  }
`
function virtualScreen(gl, program) {
  let center
  const projection = gl.getUniformLocation(program, 'projection')
  const offset = gl.getUniformLocation(program, 'offset')
  const halfWidth = gl.getUniformLocation(program, 'halfWidth')
  const inverseRotation = gl.getUniformLocation(program, 'inverseRotation')
  return {
    reset() {
      center = null
    },
    anchor({ position, orientation }) {
      if (center) return
      // Rotate local -Z by the initial head quaternion and retain yaw only.
      const { x, y, z, w } = orientation
      let dx = -2 * (x * z + w * y)
      let dz = 2 * (x * x + y * y) - 1
      const length = Math.hypot(dx, dz)
      dx = length > 1e-5 ? dx / length : 0
      dz = length > 1e-5 ? dz / length : -1
      center = { x: position.x + 2.4 * dx, y: position.y, z: position.z + 2.4 * dz }
      gl.uniform2f(halfWidth, -1.875 * dz, 1.875 * dx)
    },
    draw(views, layer) {
      // Clear once for the complete headset surface, never between eyes.
      gl.clearColor(0.012, 0.022, 0.043, 1)
      gl.clear(gl.COLOR_BUFFER_BIT)
      for (const view of views) {
        const viewport = layer.getViewport(view)
        if (!viewport) throw Error('No viewport for the virtual screen.')
        const { position: p, orientation: q } = view.transform
        gl.uniformMatrix4fv(projection, false, view.projectionMatrix)
        gl.uniform3f(offset, center.x - p.x, center.y - p.y, center.z - p.z)
        gl.uniform4f(inverseRotation, -q.x, -q.y, -q.z, q.w)
        gl.viewport(viewport.x, viewport.y, viewport.width, viewport.height)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      }
    },
  }
}
const fragment = `
  precision mediump float;
  uniform sampler2D eye;
  varying mediump vec2 uv;
  uniform bool swizzle;
  // The comfort vignette while the person moves the origin with a stick (world-xr.js): 0 none, 1 black edges.
  uniform float vignette;
  void main(){
    vec3 c = texture2D(eye,uv).rgb;
    c *= 1. - vignette * smoothstep(.35, .95, length(uv - .5) * 2.);
    gl_FragColor=vec4(swizzle ? c.bgr : c,1.);
  }
`

function compositor(gl, screenMode) {
  const program = gl.createProgram()
  const buffer = gl.createBuffer()
  function dispose() {
    gl.deleteBuffer(buffer)
    gl.deleteProgram(program)
  }
  function compile(type, source) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  try {
    compile(gl.VERTEX_SHADER, screenMode ? screenVertex : vertex)
    compile(gl.FRAGMENT_SHADER, fragment)
    gl.bindAttribLocation(program, 0, 'position')
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw Error('XR presentation shader failed. ' + gl.getProgramInfoLog(program))
    // The first three vertices cover an unwarped eye. A warped frame
    // needs a real quad so the visible image ends at the old field of view.
    const quad = [-1, -1, 1, -1, -1, 1, 1, 1]
    const vertices = screenMode ? quad : [-1, -1, 3, -1, -1, 3, ...quad]
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW)
    function restore() {
      gl.useProgram(program)
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.enableVertexAttribArray(0)
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
      gl.activeTexture(gl.TEXTURE0)
      gl.disable(gl.BLEND)
      gl.disable(gl.DEPTH_TEST)
      gl.disable(gl.SCISSOR_TEST)
      gl.colorMask(true, true, true, true)
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    }
    restore()
    gl.uniform1i(gl.getUniformLocation(program, 'eye'), 0)
    return {
      dispose,
      restore,
      warp: gl.getUniformLocation(program, 'warp'),
      sourceLens: gl.getUniformLocation(program, 'sourceLens'),
      rotation: gl.getUniformLocation(program, 'rotation'),
      projection: gl.getUniformLocation(program, 'projection'),
      swizzle: gl.getUniformLocation(program, 'swizzle'),
      vignette: gl.getUniformLocation(program, 'vignette'),
      panel: screenMode ? virtualScreen(gl, program) : null,
    }
  } catch (error) {
    dispose()
    throw error
  }
}

// Shared with the WebGPU layer path (xr-gpu-layer.js).
export function guardView(view, widen = 1.08) {
  const projectionMatrix = new Float32Array(view.projectionMatrix)
  for (const i of [0, 5, 8, 9]) projectionMatrix[i] /= widen
  return { eye: view.eye, transform: view.transform, projectionMatrix }
}
export function poseSnapshot(view) {
  const p = view.projectionMatrix
  if (!view.transform?.orientation || !p) return null
  const { x, y, z, w } = view.transform.orientation
  return { x, y, z, w, fx: p[0], fy: p[5], cx: p[8], cy: p[9] }
}
// inv(current orientation q) * source orientation s, as in the warp shader.
export function relativeRotation(s, q) {
  const { x, y, z, w } = s
  return [
    q.w * x - q.x * w - q.y * z + q.z * y,
    q.w * y + q.x * z - q.y * w - q.z * x,
    q.w * z - q.x * y + q.y * x - q.z * w,
    q.w * w + q.x * x + q.y * y + q.z * z,
  ]
}
// The stationary panel's centre and half-width from the first head pose
// (Screen mode): 2.4 m ahead, yaw only.
export function panelAnchor({ position, orientation }) {
  const { x, y, z, w } = orientation
  let dx = -2 * (x * z + w * y)
  let dz = 2 * (x * x + y * y) - 1
  const length = Math.hypot(dx, dz)
  dx = length > 1e-5 ? dx / length : 0
  dz = length > 1e-5 ? dz / length : -1
  return {
    center: { x: position.x + 2.4 * dx, y: position.y, z: position.z + 2.4 * dz },
    halfWidth: [-1.875 * dz, 1.875 * dx],
  }
}

export async function createPresentation(
  session,
  device,
  format,
  forceBuffer = false,
  screenMode = false,
  timing = null,
) {
  // The comfort vignette (setVignette), drawn in blit.
  let vignette = 0
  if (typeof XRWebGLLayer === 'undefined') throw Error('This headset has no WebXR presentation layer.')
  const canvas = document.createElement('canvas')
  const options = {
    xrCompatible: true,
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
  }
  const gl = canvas.getContext('webgl', options) ?? canvas.getContext('webgl2', options)
  if (!gl) throw Error('Unable to create the headset display surface.')
  if (!gl.getContextAttributes()?.xrCompatible) await gl.makeXRCompatible?.()
  const layer = new XRWebGLLayer(session, gl, {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    ignoreDepthValues: true,
  })
  let screen = compositor(gl, screenMode)
  const eyes = new Map()
  const stats = {
    width: 0,
    height: 0,
    renders: 0,
    uploads: 0,
    reprojects: 0,
    buffered: false,
    screenMode,
  }
  let current = null,
    uploaded = 0,
    disposed = false,
    deferred = false,
    packet = null,
    factor = 1,
    cap = EYE_CAP,
    buffer,
    reason
  function releaseEyes() {
    current = null
    packet = null
    for (const eye of eyes.values()) {
      eye.context?.unconfigure()
      gl.deleteTexture(eye.image)
    }
    eyes.clear()
    stats.width = stats.height = 0
  }
  function dispose() {
    if (disposed) return
    disposed = true
    releaseEyes()
    buffer?.dispose()
    screen.dispose()
  }
  function setChannels() {
    // Byte uploads preserve the device channel order. Canvas uploads
    // already arrive as RGBA regardless of the configured surface format.
    gl.uniform1i(screen.swizzle, buffer && format === 'bgra8unorm' ? 1 : 0)
  }
  function fallback(error) {
    if (gl.isContextLost()) throw Error('The headset display surface has closed.')
    releaseEyes()
    reason = error?.message
    buffer = stereoReadback(device, format, timing)
    stats.buffered = true
    setChannels()
  }
  function setScreenMode(next) {
    if (disposed || !!next === screenMode) return
    releaseEyes()
    buffer?.reset()
    screen.dispose()
    stats.screenMode = screenMode = !!next
    screen = compositor(gl, screenMode)
    setChannels()
  }
  function reset(recenter = true) {
    buffer?.reset()
    if (packet) packet.stale = true
    for (const eye of eyes.values()) eye.available = false
    if (recenter) screen.panel?.reset()
  }
  try {
    session.updateRenderState({ baseLayer: layer })
    if (forceBuffer) fallback()
  } catch (error) {
    dispose()
    throw error
  }
  function check(label) {
    const code = gl.getError()
    if (code !== gl.NO_ERROR)
      throw Error(label + ' (GL 0x' + code.toString(16).toUpperCase().padStart(4, '0') + ')')
  }
  function imageFor(id) {
    if (eyes.has(id)) return eyes.get(id)
    let canvas, context
    if (!buffer) {
      canvas = document.createElement('canvas')
      context = canvas.getContext('webgpu')
      if (!context) throw Error('No WebGPU eye canvas')
    }
    const image = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, image)
    for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR)
    for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, wrap, gl.CLAMP_TO_EDGE)
    const eye = { canvas, context, image, width: 0, height: 0 }
    eyes.set(id, eye)
    return eye
  }
  // Keep the GL image intact until a *completed* replacement is available,
  // including during resolution changes. No display-size texture reallocations.
  function upload(eye, width, height, pose, bytes) {
    gl.bindTexture(gl.TEXTURE_2D, eye.image)
    if (width !== eye.width || height !== eye.height) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      eye.width = width
      eye.height = height
      eye.check = true
    }
    // CPU time of the copy between APIs, for the performance report. The
    // browser may also wait for the GPU here.
    const start = performance.now()
    if (bytes) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, bytes)
    else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, eye.canvas)
    const spent = performance.now() - start
    uploaded += spent
    timing?.channel('headset').upload.add(spent)
    if (eye.check) check(bytes ? 'XR pixel upload' : 'XR canvas upload')
    eye.pose = pose
    eye.available = true
    stats.width = width
    stats.height = height
  }
  function viewportFor(view) {
    if (screen.panel) return screenSize
    const viewport = layer.getViewport(view)
    if (!viewport || viewport.width <= 0 || viewport.height <= 0)
      throw Error('No viewport for this headset view.')
    return viewport
  }
  function blit(eye, view, views, late) {
    gl.bindTexture(gl.TEXTURE_2D, eye.image)
    gl.uniform1f(screen.vignette, screen.panel ? 0 : vignette)
    if (screen.panel) screen.panel.draw(views, layer)
    else {
      const viewport = viewportFor(view)
      gl.viewport(viewport.x, viewport.y, viewport.width, viewport.height)
      const source = eye.pose
      const q = view.transform?.orientation
      if (late && source && q && view.projectionMatrix) {
        // inv(current orientation) * source orientation. Late pose updates
        // correct head rotation even if a new stereo pair is still rendering.
        const { x, y, z, w } = source
        gl.uniform1i(screen.warp, 1)
        gl.uniform4f(screen.sourceLens, source.fx, source.fy, source.cx, source.cy)
        gl.uniform4f(
          screen.rotation,
          q.w * x - q.x * w - q.y * z + q.z * y,
          q.w * y + q.x * z - q.y * w - q.z * x,
          q.w * z - q.x * y + q.y * x - q.z * w,
          q.w * w + q.x * x + q.y * y + q.z * z,
        )
        gl.uniformMatrix4fv(screen.projection, false, view.projectionMatrix)
        gl.drawArrays(gl.TRIANGLE_STRIP, 3, 4)
      } else {
        gl.uniform1i(screen.warp, 0)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
      }
    }
    if (eye.check) {
      eye.check = false
      check('XR compositor draw')
    }
  }
  // Deferred stereo gets an 8% wider frustum at the same pixel budget.
  // This costs ~7% centre texel density, but supplies about 2° of guard
  // on every edge of a 90° lens for late head turns. Scale the optical
  // offsets too. Always reproject into the real, unmodified headset lens.
  function sceneView(view) {
    if (screenMode || !deferred || !view.projectionMatrix) return view
    return guardView(view)
  }
  function snapshot(view) {
    return screen.panel ? null : poseSnapshot(view)
  }
  function clear() {
    gl.clearColor(0.012, 0.022, 0.043, 1)
    gl.clear(gl.COLOR_BUFFER_BIT)
  }
  function paint(views, sources, fresh) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer)
    // Never pair a stale eye with a fresh one or leave an XR frame blank.
    if (!sources.every((view) => eyes.get(view.eye)?.available)) {
      clear()
      return
    }
    if (fresh) stats.uploads++
    else stats.reprojects++
    // A rotated image can leave a newly revealed edge outside the old frustum.
    if (!screen.panel) clear()
    for (const view of sources) blit(eyes.get(view.eye), view, views, true)
  }
  // One source per eye avoids the second view overwriting the first before
  // the browser has consumed both canvas snapshots. No script pixel copies.
  function begin(frame, view) {
    if (disposed || gl.isContextLost()) throw Error('The headset display surface has closed.')
    if (current) throw Error('Finish presenting the current eye first.')
    const viewport = viewportFor(view)
    const scale = screen.panel
      ? 1
      : factor * Math.min(0.75, cap / Math.max(viewport.width, viewport.height))
    const width = Math.max(1, Math.round(viewport.width * scale))
    const height = Math.max(1, Math.round(viewport.height * scale))
    const eye = imageFor(view.eye)
    if (eye.canvas.width !== width || eye.canvas.height !== height || !eye.configured) {
      eye.canvas.width = width
      eye.canvas.height = height
      eye.context.configure({
        device,
        format,
        alphaMode: 'opaque',
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
      })
      eye.configured = true
    }
    const texture = eye.context.getCurrentTexture()
    current = { frame, view, eye, width, height }
    return { width, height, texture }
  }
  function end(frame, view, views) {
    if (!current || current.frame !== frame || current.view !== view)
      throw Error('Unpaired headset view.')
    const { eye, width, height } = current
    current = null
    upload(eye, width, height, snapshot(view))
    gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer)
    blit(eye, view, views, false)
  }
  function uploadPixels(source, viewport, bytes) {
    upload(imageFor(source.eye), source.width, source.height, source.pose, bytes)
  }
  function flushCanvas() {
    if (!packet?.ready) return false
    const done = packet
    packet = null
    if (done.stale) return false
    if (done.error) throw done.error
    // Access the presented canvases before calling getCurrentTexture again.
    // No GPUTexture, XRFrame or XRView object outlives its animation callback.
    for (const { eye, width, height, pose } of done.images) upload(eye, width, height, pose)
    return true
  }
  function waitForCanvas(images) {
    // Queue at most one scene or eye pair. Do not make the compositor wait
    // for WebGPU by importing a canvas while its render is still executing.
    const pending = (packet = { images, ready: false })
    device.queue.onSubmittedWorkDone().then(
      () => {
        pending.ready = true
      },
      (error) => {
        pending.error = error
        pending.ready = true
      },
    )
  }
  function present(frame, views, draw, head) {
    if (disposed || gl.isContextLost()) throw Error('The headset display surface has closed.')
    if (!views.length) return false
    screen.panel?.anchor(head)
    const sources = screen.panel ? [views[0]] : views
    if (buffer) {
      const viewports = sources.map(viewportFor)
      try {
        uploaded = 0
        const fresh = buffer.consume(sources, viewports, uploadPixels)
        if (fresh) timing?.channel('headset').uploadPair.add(uploaded)
        paint(views, sources, fresh)
        if (!draw || buffer.pending) return false
        buffer.render(
          sources,
          viewports,
          (view, target) => {
            const source = sceneView(view)
            target.pose = snapshot(source)
            draw(source, target)
          },
          null,
          screenMode ? 1 : (factor * cap) / EYE_CAP,
        )
        stats.renders++
        return true
      } catch (error) {
        throw Error((reason ? reason + ' → ' : '') + 'XR buffer transfer failed. ' + error.message)
      }
    }
    if (deferred || packet || !draw) {
      try {
        if (packet?.ready) gl.bindFramebuffer(gl.FRAMEBUFFER, null)
        uploaded = 0
        const fresh = flushCanvas()
        if (fresh) timing?.channel('headset').uploadPair.add(uploaded)
        paint(views, sources, fresh)
      } catch (error) {
        fallback(error)
        return false
      }
      if (packet || !draw) return false
    }
    const images = []
    uploaded = 0
    for (const view of sources) {
      let source
      try {
        // Opaque XR framebuffers cannot be used as interop copy targets.
        gl.bindFramebuffer(gl.FRAMEBUFFER, null)
        source = begin(frame, view)
      } catch (error) {
        fallback(error)
        return false
      }
      const camera = sceneView(view)
      draw(camera, source)
      if (deferred) {
        images.push({
          eye: current.eye,
          width: current.width,
          height: current.height,
          pose: snapshot(camera),
        })
        current = null
      } else {
        try {
          end(frame, view, views)
        } catch (error) {
          fallback(error)
          return false
        }
      }
    }
    if (deferred) {
      waitForCanvas(images)
      gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer)
    } else {
      stats.uploads++
      timing?.channel('headset').uploadPair.add(uploaded)
    }
    stats.renders++
    return true
  }
  return {
    gl,
    layer,
    stats,
    restore() {
      screen.restore()
    },
    begin,
    end,
    present,
    reproject(views, head) {
      return present(null, views, null, head)
    },
    setScreenMode,
    setDeferred(enabled) {
      deferred = !!enabled && !!device.queue?.onSubmittedWorkDone
    },
    // The headset test's eye size (src/bench/headset.js); the default is EYE_CAP.
    setCap(px) {
      if (Number.isFinite(px) && px > 0) cap = px
    },
    setScale(value) {
      if (Number.isFinite(value)) factor = Math.max(0.8, Math.min(1, value))
    },
    setVignette(value) {
      vignette = Math.max(0, Math.min(1, +value || 0))
    },
    dispose,
    get pending() {
      return !!buffer?.pending || !!(packet && !packet.ready)
    },
    reset,
    get status() {
      const size = stats.width ? ' · ' + stats.width + '×' + stats.height : ''
      return (buffer ? 'WebGPU buffer' + (reason ? ' · ' + reason : '') : 'WebGPU canvas') + size
    },
  }
}
