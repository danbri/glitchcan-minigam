import { Matrix4, Quaternion, Vector3 } from 'three'

const width = 960,
  panelHeight = 716,
  noticeHeight = 154
const mint = '#9afae3',
  white = '#f4f8ff',
  dim = '#bdcde1',
  ink = '#092130'

// Reuse the scene library's images. Loading another set of previews on opening
// the headset menu would compete with the current world's GPU and network work.
export function artwork() {
  const previews = new Map()
  for (const button of document.querySelectorAll('#worlds button'))
    previews.set(button.getAttribute('aria-label'), button.querySelector('img'))
  const logo = document.querySelector('#scene-header .logo img')
  const canvas = document.createElement('canvas')
  canvas.width = width
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const usable = (image) => image?.complete && image.naturalWidth
  function rect(x, y, w, h, r, color) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
    ctx.fill()
  }
  function text(value, x, y, size, color, max, align = 'left', weight = 560) {
    ctx.fillStyle = color
    ctx.font = weight + ' ' + size + 'px Inter, sans-serif'
    ctx.textAlign = align
    ctx.textBaseline = 'middle'
    ctx.fillText(value, x, y, max)
  }
  function wrap(value, max) {
    const lines = []
    let cur = ''
    for (const word of value.split(' ').filter(Boolean)) {
      const next = cur ? cur + ' ' + word : word
      if (cur && ctx.measureText(next).width > max) {
        lines.push(cur)
        cur = word
      } else cur = next
    }
    if (cur) lines.push(cur)
    return lines.slice(0, 4)
  }
  function frame(height) {
    if (canvas.height !== height) canvas.height = height
    ctx.clearRect(0, 0, width, height)
    rect(1, 1, width - 2, height - 2, 40, '#597482')
    const surface = ctx.createLinearGradient(0, 0, width * 0.7, height)
    surface.addColorStop(0, '#163539')
    surface.addColorStop(0.45, '#102030')
    surface.addColorStop(1, '#0b1424')
    rect(3, 3, width - 6, height - 6, 38, surface)
  }
  function key(x, label, action, max) {
    rect(x, 638, 50, 50, 25, label === 'A' ? mint : '#314258')
    text(label, x + 25, 664, 28, label === 'A' ? ink : white, 40, 'center', 680)
    text(action, x + 62, 664, 27, white, max)
  }
  function row(item, i, top, { selected, current }) {
    const focus = selected === i
    const y = top + 44
    if (focus) rect(25, top, 910, 88, 21, mint)
    const image = previews.get(item.name)
    ctx.save()
    rect(42, top + 10, 106, 68, 13, '#24384a')
    if (usable(image)) {
      ctx.clip()
      ctx.drawImage(image, 42, top + 10, 106, 68)
    } else text(String(i + 1), 95, y, 29, mint, 84, 'center')
    ctx.restore()
    text(item.name, 170, y, 33, focus ? ink : white, 355, 'left', 630)
    text(item.place ?? '', 550, y, 26, focus ? '#214c53' : dim, 224, 'left', 500)
    if (i === current) {
      rect(795, top + 21, 120, 46, 23, focus ? ink : '#21464d')
      rect(810, y - 6, 12, 12, 6, mint)
      text('Here', 863, y, 24, mint, 77, 'center', 650)
    }
  }
  return function paint(state) {
    const { open, toast, detail, items, selected, screenMode } = state
    if (!open) {
      frame(noticeHeight)
      text(toast, 480, detail ? 53 : 77, 40, mint, 886, 'center', 640)
      if (detail) text(detail, 480, 105, 30, white, 886, 'center', 510)
      return canvas
    }
    // Frame timing line (gpu-timing.js brief), only when there are numbers;
    // then the sources of this world (engine/sources.js), wrapped.
    ctx.font = '500 22px Inter, sans-serif'
    const credit = wrap(state.sources ?? '', 870)
    const extra = (state.perf ? 52 : 0) + (credit.length ? 14 + credit.length * 30 : 0)
    frame(panelHeight + extra)
    if (state.perf) text(state.perf, 480, panelHeight + 12, 24, dim, 880, 'center', 510)
    const top = panelHeight + (state.perf ? 52 : 0)
    credit.forEach((line, i) => text(line, 480, top + 8 + i * 30, 22, dim, 880, 'center', 500))
    const mode = screenMode ? 'Screen' : 'Stereo'
    if (usable(logo)) ctx.drawImage(logo, 37, 28, 62, 62)
    text('Scenes', 108, 60, 42, white, 152, 'left', 650)
    text(selected + 1 + ' / ' + items.length, 282, 62, 27, dim, 106)
    if (detail && detail !== mode) text(detail, 727, 61, 24, dim, 316, 'right', 510)
    rect(757, 33, 161, 54, 27, '#22454b')
    text(mode, 837, 60, 28, mint, 139, 'center', 630)
    rect(42, 111, 876, 2, 1, '#34495a')
    const first = Math.max(0, Math.min(items.length - 5, selected - 2))
    for (let i = first; i < Math.min(items.length, first + 5); i++)
      row(items[i], i, 129 + 94 * (i - first), state)
    rect(42, 607, 876, 2, 1, '#34495a')
    text('Left stick', 43, 664, 27, mint, 136, 'left', 630)
    text('Select', 182, 664, 27, white, 107)
    key(317, 'A', selected === state.current ? 'Resume' : 'Visit', 111)
    key(517, 'Y', screenMode ? 'Stereo' : 'Screen', 112)
    key(765, 'X', 'Close', 106)
    return canvas
  }
}

// Draw after presentation, separately from the expensive WebGPU scene. A
// fresh pair of eye projections keeps the panel at two metres even when a
// world is loading, paused or still rendering its next frame.
export function createXRMenu(gl, layer, restore) {
  const paint = artwork()
  const program = gl.createProgram()
  const buffer = gl.createBuffer()
  const texture = gl.createTexture()
  const viewMatrix = new Matrix4(),
    center = new Matrix4(),
    clip = new Matrix4()
  const position = new Vector3(),
    orientation = new Quaternion(),
    unit = new Vector3(1, 1, 1)
  const left = new Quaternion(),
    right = new Quaternion()
  function dispose() {
    gl.deleteProgram(program)
    gl.deleteBuffer(buffer)
    gl.deleteTexture(texture)
  }
  function shader(type, source) {
    const s = gl.createShader(type)
    gl.shaderSource(s, source)
    gl.compileShader(s)
    gl.attachShader(program, s)
    gl.deleteShader(s)
  }
  shader(
    gl.VERTEX_SHADER,
    `
    attribute vec2 xy;
    uniform mat4 clip;
    uniform vec3 panel;
    varying mediump vec2 uv;
    void main(){
      gl_Position = clip * vec4(xy * panel.xy + vec2(0., panel.z), -2., 1.);
      uv = vec2(.5 + .5 * xy.x, .5 - .5 * xy.y);
    }
  `,
  )
  shader(
    gl.FRAGMENT_SHADER,
    `
    precision mediump float;
    uniform sampler2D image;
    varying mediump vec2 uv;
    void main(){ gl_FragColor = texture2D(image, uv); }
  `,
  )
  gl.bindAttribLocation(program, 0, 'xy')
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const message = gl.getProgramInfoLog(program)
    dispose()
    throw Error('Could not draw the headset menu. ' + message)
  }
  const transform = gl.getUniformLocation(program, 'clip')
  const panel = gl.getUniformLocation(program, 'panel')
  gl.useProgram(program)
  gl.uniform1i(gl.getUniformLocation(program, 'image'), 1)
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  gl.activeTexture(gl.TEXTURE1)
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.bindTexture(gl.TEXTURE_2D, null)
  restore()

  let last
  function changed(s) {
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
  function draw(views, state) {
    if (!views.length || (!state.open && !state.toast)) return
    // Use the midpoint, including potential eye cant, so both eyes see a
    // single physical plane. Eye-local clip shifts are in projectionMatrix.
    const a = views[0].transform,
      b = views[views.length - 1].transform
    position.copy(a.position).lerp(b.position, 0.5)
    orientation.slerpQuaternions(left.copy(a.orientation), right.copy(b.orientation), 0.5)
    center.compose(position, orientation, unit)
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, texture)
    try {
      if (changed(state)) {
        const image = paint(state)
        // The XR framebuffer is opaque. Unbind before the browser performs
        // any internal staging copies for the UI texture.
        gl.bindFramebuffer(gl.FRAMEBUFFER, null)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
        const radius = state.open ? 1.04 : 0.92
        gl.uniform3f(panel, radius, (radius * image.height) / image.width, state.open ? 0 : -0.57)
        last = { ...state }
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer)
      gl.enable(gl.BLEND)
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      for (const view of views) {
        const port = layer.getViewport(view)
        if (!port) continue
        const eye = view.transform
        viewMatrix.compose(position.copy(eye.position), orientation.copy(eye.orientation), unit).invert()
        clip.fromArray(view.projectionMatrix).multiply(viewMatrix).multiply(center)
        gl.uniformMatrix4fv(transform, false, clip.elements)
        gl.viewport(port.x, port.y, port.width, port.height)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      }
    } finally {
      gl.disable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ZERO)
      gl.bindTexture(gl.TEXTURE_2D, null)
      restore()
    }
  }
  return { draw, dispose }
}
