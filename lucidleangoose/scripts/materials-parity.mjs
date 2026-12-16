#!/usr/bin/env node
// Parity of the surface finishes between WebGPU and WebGL2 (docs/sdf-materials-20261215.md). Headless Chromium
// 1243: WebGPU on Dawn's SwiftShader adapter (?offscreen readback, ?tier=quest: the 8-bit scene target, so the
// field pass's own output is compared, not the compositor's finish), WebGL2 on ANGLE's SwiftShader.
//   node scripts/materials-parity.mjs --out <dir> [--mode swatch|stages|regress] [--old <checkout>] [--size 480x480]
//     [--fields portable|standard]  the WebGPU field pass (field-mode.js; default: the adapter's choice)
// swatch   every finish on an analytic sphere, the material library compiled to WGSL (a raw WebGPU pipeline)
//          and to GLSL (a raw WebGL2 program): the same inputs per pixel, so any difference is the compilers'.
// stages   Crumble (env 4), Parkie and the cab (env 5 fleets), Squibb (env 0), the fox (env 2): the WebGPU
//          stage (field-gpu.js, raymarched) against the WebGL2 stage (gl-stage.js, a 40-cell CPU bake drawn
//          with the library's GLSL). The geometry differs (march against bake), so the numbers are over the
//          pixels both cover, and the silhouette difference is reported apart.
// regress  the WebGPU stage of --old (a checkout before the change) against this one, same subjects.
// Writes <name>-a.png, <name>-b.png, <name>-diff.png (|a-b| x 4) and parity.json.
import { mkdirSync, writeFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright'

const arg = (k, d) => {
  const i = process.argv.indexOf('--' + k)
  return i < 0 ? d : process.argv[i + 1]
}
const OUT = resolve(arg('out', 'docs/sdf-materials/run'))
const MODE = arg('mode', 'swatch')
const FIELDS = arg('fields', '')
const [W, H] = arg('size', '480x480').split('x').map(Number)
const NEW = new URL('..', import.meta.url)
const OLD = arg('old') ? new URL('file://' + resolve(arg('old')) + '/') : null
mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell',
  args: ['--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'],
})
const types = { js: 'application/javascript', mjs: 'application/javascript', json: 'application/json' }
const results = { mode: MODE, size: [W, H], adapter: `Chromium ${browser.version()}; WebGPU: Dawn SwiftShader; WebGL2: ANGLE SwiftShader`, shots: {} }
try {
  const page = await browser.newPage()
  const errors = []
  page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && errors.push(m.text().slice(0, 400)))
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 400)))
  await page.route('**/*', async (route) => {
    let path = new URL(route.request().url()).pathname
    if (path === '/')
      return route.fulfill({
        contentType: 'text/html',
        body: '<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script>',
      })
    let root = NEW
    if (path.startsWith('/old/')) {
      root = OLD
      path = path.slice(4)
    }
    const m = /^\/(src|public|node_modules\/three)\/[a-z0-9_./-]+\.(m?js|json)$/i.exec(path)
    if (!m || !root) return route.abort()
    return route.fulfill({ contentType: types[m[2]], body: await readFile(new URL('.' + path, root)) })
  })
  await page.goto('https://lucid.test/?offscreen&tier=quest' + (FIELDS ? '&fields=' + FIELDS : ''))
  await page.evaluate(
    async ({ W, H }) => {
      // |a - b| over the pixels both images cover (mask: differs from the image's own empty background)
      window.diff = async (a, b, bgA, bgB) => {
        const load = (url) =>
          new Promise((ok) => {
            const img = new Image()
            img.onload = () => {
              const c = document.createElement('canvas')
              c.width = W
              c.height = H
              const x = c.getContext('2d', { willReadFrequently: true })
              x.drawImage(img, 0, 0)
              ok(x.getImageData(0, 0, W, H).data)
            }
            img.src = url
          })
        const [A, B, GA, GB] = await Promise.all([a, b, bgA ?? a, bgB ?? b].map(load))
        const out = new ImageData(W, H)
        let both = 0,
          onlyOne = 0,
          sum = 0,
          max = 0,
          over8 = 0
        const hist = new Array(9).fill(0)
        for (let i = 0; i < A.length; i += 4) {
          const ca = !bgA || A[i] !== GA[i] || A[i + 1] !== GA[i + 1] || A[i + 2] !== GA[i + 2]
          const cb = !bgB || B[i] !== GB[i] || B[i + 1] !== GB[i + 1] || B[i + 2] !== GB[i + 2]
          out.data[i + 3] = 255
          if (ca !== cb) {
            onlyOne++
            out.data[i] = 90
            out.data[i + 2] = 90
            continue
          }
          if (!ca) continue
          both++
          let d = 0
          for (let k = 0; k < 3; k++) {
            const e = Math.abs(A[i + k] - B[i + k])
            d = Math.max(d, e)
            out.data[i + k] = Math.min(255, 4 * e)
          }
          sum += d
          max = Math.max(max, d)
          if (d > 8) over8++
          hist[Math.min(8, Math.ceil(Math.log2(d + 1)))]++
        }
        const c = document.createElement('canvas')
        c.width = W
        c.height = H
        c.getContext('2d').putImageData(out, 0, 0)
        return {
          png: c.toDataURL('image/png'),
          stats: {
            pixels: both,
            silhouette: onlyOne,
            meanMaxChannel: +(sum / Math.max(1, both)).toFixed(3),
            max,
            over8: +((100 * over8) / Math.max(1, both)).toFixed(3) + '%',
            histogramLog2: hist,
          },
        }
      }
    },
    { W, H },
  )
  const save = (name, url) => writeFileSync(join(OUT, name + '.png'), Buffer.from(url.split(',')[1], 'base64'))
  async function compare(name, a, b, bgA, bgB) {
    const d = await page.evaluate(([a, b, ga, gb]) => window.diff(a, b, ga, gb), [a, b, bgA, bgB])
    save(name + '-a', a)
    save(name + '-b', b)
    save(name + '-diff', d.png)
    results.shots[name] = d.stats
    console.log(name, JSON.stringify(d.stats))
  }

  if (MODE === 'swatch') {
    const swatches = await page.evaluate(swatchMode, { W, H })
    for (const s of swatches) await compare(s.name, s.a, s.b)
  } else {
    if (MODE === 'regress' && !OLD) throw Error('--mode regress needs --old <checkout>')
    await page.evaluate(stageSetup, { W, H, prefixes: MODE === 'regress' ? ['/old', ''] : ['', ''], gl: MODE === 'stages' })
    for (const subject of ['crumble', 'parkie', 'cab', 'squibb', 'fox']) {
      const r = await page.evaluate((s) => window.shoot(s), subject)
      await compare(subject, r.a, r.b, r.bgA, r.bgB)
      results.shots[subject].fieldModes = r.modes
    }
  }
  results.errors = errors
  writeFileSync(join(OUT, 'parity.json'), JSON.stringify(results, null, 1) + '\n')
  if (errors.length) console.error('page messages:', errors.slice(0, 12))
} finally {
  await browser.close()
}

// ---- in the page ----

async function swatchMode({ W, H }) {
  const { materialSource, finishId } = await import('/src/engine/materials.js')
  const env4 = { flame: [0, 0, 0, 0], beacon: [0.5, 0.6, 0.6, 1], accent: [0.86, 0.78, 0.64, 0.62], control: [4, 0.0005, 0, 0], lamp: 0, wear: 0 }
  const env5 = { flame: [0.22, 0.42, 0.72, 0], beacon: [0.52, 0.72, 0.46, 0], accent: [1.25, 1.17, 1.02, 1], control: [5, 0.0005, 0, 0], lamp: 0.4, wear: 0.2 }
  // The default 5+ mm footprint skips fine abrasions. Sample a 12 cm radius sphere
  // in part space too, keeping camera rays, normal, view and light unchanged.
  const close = { ...env5, control: [5, 0.00005, 0, 0], partScale: 0.04 }
  const env0 = { flame: [2, 4, 5, 0.6], beacon: [-3, 3, 4, 0.5], accent: [0.04, 0.77, 1, 0], control: [0, 0.0005, 0, 0], lamp: 0, wear: 0 }
  const env2 = { ...env0, flame: [0, 0, 0, 0], beacon: [0, 0, 0, 0], accent: [0, 0, 0, 0], control: [2, 0.0005, 0.5, 1] }
  const env3 = { ...env2, control: [3, 0.0005, 0.5, 1] }
  const env1 = { ...env0, control: [1, 0.0005, 0, 0] }
  const jobs = [
    ['hair-env4', 'hair', env4, [0.42, 0.3, 0.2, 0.3]],
    ['belly-env4', 'belly', env4, [0.8, 0.62, 0.5, 0]],
    ['gem-env4', 'gem', env4, [0.1, 0.1, 0.12, 0]],
    ['plain-env4', 'plain', env4, [0.6, 0.6, 0.62, 0]],
    ['paint-env5', 'paint', env5, [0.85, 0.62, 0.05, 0]],
    ['rust-env5', 'rust', env5, [0.16, 0.36, 0.35, 0]],
    ['glass-env5', 'glass', env5, [0.1, 0.13, 0.15, 0]],
    ['chrome-env5', 'chrome', env5, [0.8, 0.8, 0.82, 0]],
    ['shell-env5', 'shell', env5, [0.8, 0.8, 0.82, 0]],
    ['fitting-env5', 'fitting', env5, [0.62, 0.038, 0.017, 0]],
    ['shell-close', 'shell', close, [0.8, 0.8, 0.82, 0]],
    ['fitting-close', 'fitting', close, [0.62, 0.038, 0.017, 0]],
    ['rubber-env5', 'rubber', env5, [0.06, 0.06, 0.06, 0]],
    ['lamp-env5', 'lamp', env5, [1, 0.9, 0.7, 1]],
    ['scale-env0', 'scale', env0, [0.3, 0.5, 0.25, 0]],
    ['horn-env1', 'horn', env1, [0.7, 0.62, 0.48, 0]],
    ['wing-env0', 'wing', env0, [0.5, 0.25, 0.2, 0]],
    ['flesh-env1', 'flesh', env1, [0.7, 0.3, 0.3, 0]],
    ['fur-env2', 'fur', env2, [0.75, 0.4, 0.15, 0]],
    ['fur-env3', 'fur', env3, [0.75, 0.4, 0.15, 0]],
    ['toasted-env0', 'toasted', env0, [0.95, 0.85, 0.6, 0]],
  ]
  // A sphere of radius 3 at (0, 3, 0) seen from 13 m: p in metres as on a character (hair grime by height,
  // rust from the ground up). loc: p about the centre; q = p, turn identity; the occlusion extern returns 1,
  // the thickness extern 0.08 m (the WebGL2 bake's constant).
  const common = (lang) => {
    const v = lang === 'wgsl' ? (n) => `vec${n}f` : (n) => `vec${n}`
    return `
${lang === 'wgsl' ? 'fn m_occlusion(p:vec3f,n:vec3f)->f32{return 1.;}' : 'float m_occlusion(vec3 p, vec3 n){return 1.;}'}
${lang === 'wgsl' ? 'fn m_thickness(p:vec3f,d:vec3f)->f32{return .08;}' : 'float m_thickness(vec3 p, vec3 d){return 0.08;}'}
`
  }
  const wgsl = `${materialSource('wgsl')}${common('wgsl')}
struct U { finish:vec4f, flame:vec4f, beacon:vec4f, accent:vec4f, control:vec4f, pose:vec4f, paint:vec4f }
@group(0) @binding(0) var<uniform> u:U;
@vertex fn vs(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
 let q=vec2f(f32((i<<1u)&2u),f32(i&2u));
 return vec4f(q*2.-1.,0.,1.);
}
@fragment fn fs(@builtin(position) frag:vec4f)->@location(0) vec4f{
 let uv=vec2f(frag.x/${W}.,1.-frag.y/${H}.)*2.-1.;
 let ro=vec3f(0.,3.,13.);
 let rd=normalize(vec3f(uv*.27,-1.));
 let oc=ro-vec3f(0.,3.,0.);
 let b=dot(oc,rd);
 let h=b*b-dot(oc,oc)+9.;
 if(h<0.){return vec4f(0.,0.,0.,1.);}
 let t=-b-sqrt(h);
 let p=ro+t*rd;
 let n=normalize(p-vec3f(0.,3.,0.));
 let env=u.control.x;
 let c=Ctx(p,p-vec3f(0.,3.,0.),p*u.finish.y-vec3f(0.,u.finish.z,0.),vec4f(0.,0.,0.,1.),-rd,n,m_unit(u.beacon.xyz),select(0.,u.beacon.w,env==4.),t*u.control.y,u.control.w,u.pose.y,env,0.,p,vec4f(0.,0.,0.,1.));
 return vec4f(m_surfaceColor(c,u.paint,u.finish.x,Light(u.flame,u.beacon,u.accent,u.control,u.pose.x)).rgb,1.);
}`
  const glsl = `#version 300 es
precision highp float;
uniform vec4 finish, flame, beacon, accent, control, pose, paint;
out vec4 color;
${materialSource('glsl')}${common('glsl')}
void main(){
 vec2 uv=vec2(gl_FragCoord.x/${W}.,gl_FragCoord.y/${H}.)*2.-1.;
 vec3 ro=vec3(0.,3.,13.);
 vec3 rd=normalize(vec3(uv*.27,-1.));
 vec3 oc=ro-vec3(0.,3.,0.);
 float b=dot(oc,rd);
 float h=b*b-dot(oc,oc)+9.;
 if(h<0.){color=vec4(0.,0.,0.,1.);return;}
 float t=-b-sqrt(h);
 vec3 p=ro+t*rd;
 vec3 n=normalize(p-vec3(0.,3.,0.));
 float env=control.x;
 Ctx c=Ctx(p,p-vec3(0.,3.,0.),p*finish.y-vec3(0.,finish.z,0.),vec4(0.,0.,0.,1.),-rd,n,m_unit(beacon.xyz),env==4.?beacon.w:0.,t*control.y,control.w,pose.y,env,0.,p,vec4(0.,0.,0.,1.));
 color=vec4(m_surfaceColor(c,paint,finish.x,Light(flame,beacon,accent,control,pose.x)).rgb,1.);
}`
  // WebGPU
  const adapter = await navigator.gpu.requestAdapter()
  const device = await adapter.requestDevice()
  const module = device.createShaderModule({ code: wgsl })
  const info = await module.getCompilationInfo()
  const bad = info.messages.filter((m) => m.type === 'error')
  if (bad.length) throw Error('WGSL: ' + bad.map((m) => m.lineNum + ': ' + m.message).join('\n'))
  const pipe = device.createRenderPipeline({
    layout: 'auto',
    vertex: { module, entryPoint: 'vs' },
    fragment: { module, entryPoint: 'fs', targets: [{ format: 'rgba8unorm' }] },
  })
  const ubuf = device.createBuffer({ size: 112, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
  const group = device.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: ubuf } }] })
  const tex = device.createTexture({ size: [W, H], format: 'rgba8unorm', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC })
  const row = Math.ceil((W * 4) / 256) * 256
  const read = device.createBuffer({ size: row * H, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ })
  // WebGL2
  const glCanvas = document.createElement('canvas')
  glCanvas.width = W
  glCanvas.height = H
  const gl = glCanvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true })
  const sh = (type, src) => {
    const s = gl.createShader(type)
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error('GLSL: ' + gl.getShaderInfoLog(s))
    return s
  }
  const prog = gl.createProgram()
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 q=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(q*2.-1.,0.,1.);}'))
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, glsl))
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw Error('GLSL link: ' + gl.getProgramInfoLog(prog))
  const toURL = (pixels, flip) => {
    const c = document.createElement('canvas')
    c.width = W
    c.height = H
    const img = new ImageData(W, H)
    for (let y = 0; y < H; y++) img.data.set(pixels.subarray((flip ? H - 1 - y : y) * W * 4, ((flip ? H - 1 - y : y) + 1) * W * 4), y * W * 4)
    c.getContext('2d').putImageData(img, 0, 0)
    return c.toDataURL('image/png')
  }
  const out = []
  for (const [name, finish, L, paint] of jobs) {
    const id = finishId(finish)
    const finishParams = [id, L.partScale ?? 1, 3 * (L.partScale ?? 0), 0]
    const data = new Float32Array([...finishParams, ...L.flame, ...L.beacon, ...L.accent, ...L.control, L.lamp, L.wear, 0, 0, ...paint])
    device.queue.writeBuffer(ubuf, 0, data)
    const enc = device.createCommandEncoder()
    const pass = enc.beginRenderPass({ colorAttachments: [{ view: tex.createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] }] })
    pass.setPipeline(pipe)
    pass.setBindGroup(0, group)
    pass.draw(3)
    pass.end()
    enc.copyTextureToBuffer({ texture: tex }, { buffer: read, bytesPerRow: row }, [W, H])
    device.queue.submit([enc.finish()])
    await read.mapAsync(GPUMapMode.READ)
    const raw = new Uint8Array(read.getMappedRange())
    const a = new Uint8ClampedArray(W * H * 4)
    for (let y = 0; y < H; y++) a.set(raw.subarray(y * row, y * row + W * 4), y * W * 4)
    read.unmap()
    gl.viewport(0, 0, W, H)
    gl.useProgram(prog)
    const set = (k, v) => gl.uniform4fv(gl.getUniformLocation(prog, k), v)
    set('finish', finishParams)
    set('flame', L.flame)
    set('beacon', L.beacon)
    set('accent', L.accent)
    set('control', L.control)
    set('pose', [L.lamp, L.wear, 0, 0])
    set('paint', paint)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    const b = new Uint8ClampedArray(W * H * 4)
    gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, b)
    out.push({ name, a: toURL(a, false), b: toURL(b, true) })
  }
  return out
}

async function stageSetup({ W, H, prefixes, gl }) {
  const three = await import('three')
  const load = async (prefix) => ({
    fieldStage: (await import(prefix + '/src/engine/field-gpu.js')).fieldStage,
    glStage: gl ? (await import(prefix + '/src/engine/gl-stage.js')).glStage : null,
    implicit: (await import(prefix + '/src/engine/implicit.js')).implicit,
    compileField: (await import(prefix + '/src/engine/field-program.js')).compileField,
    fleet: await import(prefix + '/src/engine/field-fleet.js'),
  })
  const mods = [await load(prefixes[0]), await load(prefixes[1])]
  const docs = {}
  for (const [k, path] of Object.entries({ crumble: 'wildlife/crumble.json', parkie: 'characters/parkie.json', cab: 'vehicles/cab.json', squibb: 'dragon/squibb.json', fox: 'wildlife/fox.json' }))
    docs[k] = await (await fetch('/public/' + path)).json()
  const views = {
    crumble: { target: [0, 11, 0], dist: 58, az: 30, el: 7, fov: 30 },
    parkie: { target: [0, 1.1, 0], dist: 5.4, az: 32, el: 10, fov: 34 },
    cab: { target: [0, 0.8, 0], dist: 7.5, az: 40, el: 14, fov: 34 },
    squibb: { target: [0, 4, 0], dist: 34, az: 35, el: 10, fov: 34 },
    fox: { target: [0, 0.35, 0], dist: 2.6, az: 60, el: 10, fov: 34 },
  }
  // one world per stage and subject: the WebGL2 stage adds its bakes to the scene
  function makeWorld(m, subject) {
    const scene = new three.Scene()
    const world = { scene, time: 0 }
    const doc = docs[subject]
    if (subject === 'parkie' || subject === 'cab') {
      const object = m.fleet.fleetObject(m.compileField(doc), 1, subject)
      object.fieldFleet.count = 1
      object.fieldFleet.lights[0] = 0.4
      object.fieldFleet.lights[1] = doc.params?.wear?.value ?? 0
      scene.add(object)
    } else {
      const actor = m.implicit(doc)
      scene.add(actor)
      if (subject === 'crumble') {
        world.character = true
        world.crumble = { fieldProgram: actor.program, yaw: 0, height: 19, light: null, far: 0 }
      }
    }
    return world
  }
  const camera = new three.PerspectiveCamera(30, W / H, 0.05, 900)
  function aim(v) {
    const r = Math.PI / 180
    camera.fov = v.fov
    camera.updateProjectionMatrix()
    camera.position.set(v.target[0] + v.dist * Math.cos(v.el * r) * Math.sin(v.az * r), v.target[1] + v.dist * Math.sin(v.el * r), v.target[2] + v.dist * Math.cos(v.el * r) * Math.cos(v.az * r))
    camera.lookAt(...v.target)
    camera.updateMatrixWorld()
  }
  const stages = []
  for (let k = 0; k < 2; k++) {
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    let error = null
    const useGL = gl && k === 1
    const stage = useGL ? await mods[k].glStage(canvas, { report: (e) => (error = e) }) : await mods[k].fieldStage(canvas, (e) => (error = e))
    stages.push({ stage, canvas, mods: mods[k], err: () => error, gl: useGL })
  }
  async function draw(s, world) {
    const camGL = s.gl ? camera.clone() : camera
    s.stage.render(world, camGL)
    while (s.stage.pending) await new Promise((r) => setTimeout(r, 1))
    if (s.err()) throw s.err()
    return s.canvas.toDataURL('image/png')
  }
  window.shoot = async (subject) => {
    aim(views[subject])
    const shots = []
    for (const s of stages) {
      const world = makeWorld(s.mods, subject)
      // the WebGL2 stage bakes on its first sight of a field: draw once, then capture
      if (s.gl) await draw(s, world)
      const img = await draw(s, world)
      world.scene.clear()
      const bg = await draw(s, { scene: new three.Scene(), time: 0 })
      shots.push({ img, bg, mode: s.stage.fieldMode })
    }
    return { a: shots[0].img, b: shots[1].img, bgA: shots[0].bg, bgB: shots[1].bg, modes: shots.map((x) => x.mode) }
  }
}
