// Turnaround of the baked sculpt in three.js (WebGL on SwiftShader).
// Run from lucidleangoose/ (it reads node_modules/three from the working
// directory): node docs/crumble/sculpt/render.mjs <mesh-dir> <out-dir> [WxH]
// BENCH=1 also prints frame times (median of 15). FULL=1: a full-body sculpt
// (legs made): no pedestal, cameras framed on the whole figure.
import { chromium } from 'playwright'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
const [dir, out, sz = '800x600'] = process.argv.slice(2)
const [W, H] = sz.split('x').map(Number)
mkdirSync(out, { recursive: true })
const three = resolve('node_modules/three/build/three.module.js')
const b = await chromium.launch({
  executablePath: '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const p = await b.newPage({ viewport: { width: W, height: H } })
const errs = []
p.on('pageerror', (e) => errs.push(String(e)))
p.on('console', (m) => m.type() === 'error' && errs.push(m.text()))
await p.route('**/*', async (r) => {
  const u = new URL(r.request().url()).pathname
  if (u === '/') return r.fulfill({ contentType: 'text/html', body: '<body style="margin:0"></body>' })
  if (u === '/three.js') return r.fulfill({ contentType: 'application/javascript', body: readFileSync(three) })
  if (/^\/three\.[a-z.]+\.js$/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: readFileSync(resolve('node_modules/three/build' + u)) })
  if (u === '/mesh.bin') return r.fulfill({ contentType: 'application/octet-stream', body: readFileSync(dir + '/mesh.bin') })
  if (u === '/mesh.json') return r.fulfill({ contentType: 'application/json', body: readFileSync(dir + '/mesh.json') })
  return r.abort()
})
await p.goto('http://sculpt.test/')
const FULL = !!process.env.FULL
const SHEENPALE = !!process.env.SHEENPALE
const FIRE = process.env.FIRE ? process.env.FIRE.split(',').map(Number) : null
await p.evaluate(async ({ W, H, FULL, FIRE, SHEENPALE }) => {
  const T = await import('/three.js')
  const meta = await (await fetch('/mesh.json')).json()
  const buf = await (await fetch('/mesh.bin')).arrayBuffer()
  const n = meta.vertices
  let o = 0
  const take = (k) => { const a = new Float32Array(buf, o, k); o += k * 4; return a }
  const position = take(n * 3), normal = take(n * 3), color = take(n * 3), glow = take(n)
  const index = new Uint32Array(buf, o, meta.indices)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(position, 3))
  g.setAttribute('normal', new T.BufferAttribute(normal, 3))
  g.setAttribute('color', new T.BufferAttribute(color, 3))
  g.setAttribute('glow', new T.BufferAttribute(glow, 1))
  g.setIndex(new T.BufferAttribute(index, 1))
  const m = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.58, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new T.Color(1, 0.86, 0.66), clearcoat: 0.0 })
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow;\nvarying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vGlow * 1.1;')
    // SHEENPALE=1 (stage 4e): the marshmallow sheen only on pale surfaces, so dark crust reads dark.
    if (SHEENPALE) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', 'material.sheenColor *= smoothstep(0.2, 0.55, dot(vColor.rgb, vec3(0.3, 0.6, 0.1)));\n#include <lights_fragment_begin>')
  }
  const r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  r.setSize(W, H)
  r.toneMapping = T.ACESFilmicToneMapping
  r.toneMappingExposure = 1.05
  r.shadowMap.enabled = true
  r.shadowMap.type = T.PCFSoftShadowMap
  document.body.appendChild(r.domElement)
  const scene = new T.Scene()
  scene.background = new T.Color(0x2b3d4a)
  scene.fog = new T.Fog(0x2b3d4a, 90, 220)
  const mesh = new T.Mesh(g, m)
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh)
  // A pedestal stand-in for the legs, which are not sculpted yet.
  const stand = new T.Mesh(new T.CylinderGeometry(3.2, 3.6, 7.2, 32), new T.MeshStandardMaterial({ color: 0x4a4f55, roughness: 0.9 }))
  stand.position.set(0, 3.6, 0)
  stand.castShadow = stand.receiveShadow = true
  if (!FULL) scene.add(stand)
  const ground = new T.Mesh(new T.PlaneGeometry(200, 200), new T.MeshStandardMaterial({ color: 0x5d6166, roughness: 0.95 }))
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  scene.add(ground)
  scene.add(new T.HemisphereLight(0xe8dcc8, 0x6a5440, 1.25))
  const key = new T.DirectionalLight(0xfff0dc, 2.6)
  key.position.set(-30, 50, 40)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  Object.assign(key.shadow.camera, { left: -20, right: 20, top: 30, bottom: -5, near: 1, far: 150 })
  if (FULL) Object.assign(key.shadow.camera, { left: -24, right: 24, top: 32, bottom: -12 })
  scene.add(key)
  const rim = new T.DirectionalLight(0xd8e4ff, 0.9)
  rim.position.set(25, 20, -40)
  scene.add(rim)
  // FIRE='x,y,z' moves the furnace light (stage 4c: the furnace centre is at 13.6 m).
  const fire = new T.PointLight(0xff6a10, FULL ? 22 : 45, FIRE ? 3.8 : 6, 1.8)
  fire.position.set(...(FIRE ?? (FULL ? [0, 14.2, 5.2] : [0, 15.0, 7.4])))
  fire.castShadow = true
  fire.shadow.mapSize.set(256, 256)
  scene.add(fire)
  const cam = new T.PerspectiveCamera(32, W / H, 0.5, 500)
  window.__gl = r.getContext()
  window.shot = (az, el, dist = FULL ? 64 : 46, target = FULL ? [0, 12.8, 0.3] : [0, 15.5, 0.5], fov = 32) => {
    cam.fov = fov; cam.updateProjectionMatrix()
    const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180
    cam.position.set(target[0] + dist * Math.cos(e) * Math.sin(a), target[1] + dist * Math.sin(e), target[2] + dist * Math.cos(e) * Math.cos(a))
    cam.lookAt(...target)
    r.render(scene, cam)
    if (window.__bench) return ''
    return r.domElement.toDataURL('image/jpeg', 0.9)
  }
}, { W, H, FULL, FIRE, SHEENPALE })
const views = [[0, 6], [45, 10], [90, 4], [150, 10], [200, 6], [320, 32], [20, 4, 22, [0, 19.5, 3]]]
if (FULL) views.splice(6, 1, [20, 4, 24, [0, 18.5, 3]])
// PROFILE8=1 (stage 4d): an eighth view, a true side profile of the upper body at eye level, facing right as on the sheet's side figure.
if (FULL && process.env.PROFILE8) views.push([-90, 0, 120, [0, 17.5, 0.5], 12]) // from -X, so +Z (forward) is to the right as on the sheet; a long lens, near orthographic
for (const [i, v] of views.entries()) {
  const url = await p.evaluate((v) => window.shot(...v), v)
  writeFileSync(`${out}/view-0${i + 1}.jpg`, Buffer.from(url.split(',')[1], 'base64'))
}
if (process.env.BENCH) {
  // Frame time: render the front view N times, each forced to finish with a
  // 1-pixel readback; report the median (SwiftShader on a shared CPU: noisy).
  const ms = await p.evaluate(() => {
    window.__bench = true; const t = [], gl = window.__gl, px = new Uint8Array(4)
    for (let i = 0; i < 15; i++) { const a = performance.now(); window.shot(i * 3, 6); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t.push(performance.now() - a) }
    t.sort((x, y) => x - y); return t
  })
  console.log('bench ms', JSON.stringify({ median: +ms[7].toFixed(1), min: +ms[0].toFixed(1), max: +ms[14].toFixed(1) }))
}
console.log(JSON.stringify(errs))
await b.close()
