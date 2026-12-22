import * as S from './shaders.js'
import { RADIUS, lodMix } from './plan.js'
import { landing, gravel, crag } from './world.js'

export function renderer(canvas) {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    powerPreference: 'high-performance',
  })
  if (!gl) throw Error('Please enable WebGL 2 to fly over Titan.')
  const noise = new Uint8Array(256 * 256 * 4)
  let seed = 390
  for (let i = 0; i < noise.length; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    noise[i] = seed >>> 24
  }
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, noise)
  gl.generateMipmap(gl.TEXTURE_2D)
  const uniforms = {}
  function program(vs, fs, flag = '') {
    const prog = gl.createProgram()
    for (const [kind, src] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ]) {
      const shader = gl.createShader(kind)
      gl.shaderSource(shader, src.replace('300 es', '300 es\n' + (flag ? '#define ' + flag : '')))
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
      gl.attachShader(prog, shader)
    }
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog))
    const loc = new Map()
    return (values = {}) => {
      gl.useProgram(prog)
      for (const [name, val] of Object.entries({ ...uniforms, ...values })) {
        if (!loc.has(name)) loc.set(name, gl.getUniformLocation(prog, name))
        const l = loc.get(name)
        if (l === null) continue
        if (typeof val === 'number') gl.uniform1f(l, val)
        else if (val.length === 2) gl.uniform2fv(l, val)
        else gl.uniform3fv(l, val)
      }
    }
  }
  const sky = program(S.skyVS, S.skyFS)
  const solid = program(S.terrainVS, S.terrainFS)
  const surfels = program(S.terrainVS, S.terrainFS, 'SPLAT')
  const cobble = program(S.stoneVS, S.stoneFS)
  const shade = program(S.stoneVS, S.stoneFS, 'SHADOW')
  function buffer(data, kind = gl.ARRAY_BUFFER) {
    const b = gl.createBuffer()
    gl.bindBuffer(kind, b)
    gl.bufferData(kind, data, gl.STATIC_DRAW)
    return b
  }
  function vao(buffers, instance = false, interleaved = false) {
    const v = gl.createVertexArray()
    gl.bindVertexArray(v)
    buffers.forEach((b, i) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, b)
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i, 3, gl.FLOAT, false, interleaved ? 24 : 0, interleaved ? 12 * i : 0)
      gl.vertexAttribDivisor(i, instance ? 1 : 0)
    })
    return v
  }
  function indexed(m) {
    const buffers = [m.positions, m.normals, m.colors].map((a) => buffer(a))
    const points = vao(buffers, true)
    const v = vao(buffers)
    buffer(m.indices, gl.ELEMENT_ARRAY_BUFFER)
    const count = m.positions.length / 3,
      length = m.indices.length
    return {
      count,
      cell: m.cell,
      hull() {
        gl.bindVertexArray(v)
        gl.drawElements(gl.TRIANGLES, length, gl.UNSIGNED_INT, 0)
      },
      splats() {
        gl.bindVertexArray(points)
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count)
      },
    }
  }
  let ground, cliff, stones
  function bake() {
    ground = indexed(landing())
    cliff = indexed(crag())
    stones = gravel().map(({ scale, data }) => {
      const b = buffer(data)
      return { scale, vao: vao([b, b], true, true), count: data.length / 6 }
    })
    return { crossings: cliff.count, stones: stones.reduce((n, b) => n + b.count, 0) }
  }
  function draw(frame, width, height) {
    const { eye, altitude } = frame
    const aspect = width / height
    const f = Math.max(0.58, Math.min(0.91, 0.51 / aspect))
    const dist = Math.hypot(...eye)
    const near = Math.max(0.016, altitude * 0.014)
    Object.assign(uniforms, frame, { front: near, back: 500000, rad: RADIUS, fov: [f * aspect, f] })
    gl.viewport(0, 0, width, height)
    gl.clear(gl.DEPTH_BUFFER_BIT)
    gl.disable(gl.DEPTH_TEST)
    gl.bindVertexArray(null)
    sky()
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    if (!ground || dist > 260000 || altitude > 150000) return
    gl.enable(gl.DEPTH_TEST)
    // Only the far edges of the map overlap the analytic globe.
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
    solid()
    ground.hull()
    gl.disable(gl.BLEND)
    if (dist > 2700) return
    cliff.hull()
    const amount = 1 - lodMix(dist, 47, 119)
    if (amount > 0) {
      surfels({ radius: cliff.cell * 0.7 * amount })
      cliff.splats()
    }
    function scatter(use) {
      for (const b of stones) {
        const distance = b.scale < 0.03 ? Math.hypot(eye[0], eye[1], eye[2] + 33) : dist
        const detail = 1 - lodMix(distance, 41 + 110 * b.scale, 75 + 240 * b.scale)
        if (detail <= 0) continue
        use({ detail })
        gl.bindVertexArray(b.vao)
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, b.count)
      }
    }
    gl.depthMask(false)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
    scatter(shade)
    gl.disable(gl.BLEND)
    gl.depthMask(true)
    scatter(cobble)
  }
  return { bake, draw }
}
