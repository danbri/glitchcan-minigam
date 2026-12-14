#!/usr/bin/env node
// GPU cost and pictures of the #moglob SDF trees on Mesa lavapipe, through
// Node Dawn: the engine's own mesh pass (gpu-mesh.js) and frame timing
// (gpu-timing.js) draw the terrain, the Moglob cells and the trees, read from
// local data, with no page. (Headless Chromium here gives WebGPU only on
// SwiftShader, where #moglob fails: docs/sdf-nature-20261214.md.)
//   npm i webgpu   (in a scratch folder; not a dependency of this package)
//   VK_ICD_FILENAMES=/opt/lavapipe/lvp_icd.json DAWN=<scratch>/node_modules/webgpu/index.js \
//   node scripts/trees-dawn.mjs [--view greenwich|mudchute|walk] [--styles lod,instanced,blob,fine]
//        [--frames 12] [--size 960x600] [--share 0.2] [--jpg docs/img/name.jpg] [--dem ...] [--tiles ...]
// Prints one JSON line per style: GPU ms of the pass with trees, without
// trees and with trees alone (median, p95), instances, vertices and draws.
import { existsSync, readFileSync, writeFileSync, mkdtempSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
import { Frustum, Group, Matrix4, PerspectiveCamera, Scene, Vector3, WebGPUCoordinateSystem } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { DOCKLANDS, localFrame } from '../src/engine/geo-frame.js'
import { createTerrain } from '../src/engine/terrain.js'
import { vertexBudget } from '../src/engine/vertex-budget.js'
import { cellStreamer } from '../src/worlds/moglob-cells.js'
import { withCompact } from '../src/worlds/moglob-compact.js'
import { parseGreens, placeTrees } from '../src/worlds/moglob-greens.js'
import { createTreeLayer, treeOptions } from '../src/worlds/moglob-trees.js'
import { localTerrain } from './terrain-agreement.mjs'

const arg = (k, d) => {
  const i = process.argv.indexOf('--' + k)
  return i < 0 ? d : process.argv[i + 1]
}
const DEM = arg('dem', '/home/user/londat/cwplans/docklands/data/world-base')
const TILES = arg('tiles', '/home/user/moglob')
const FRAMES = Number(arg('frames', 12))
const [W, H] = arg('size', '960x600').split('x').map(Number)
const STYLES = arg('styles', 'lod,instanced,blob,fine').split(',')
const VIEWS = {
  greenwich: { lon: -0.0005, lat: 51.4765, range: 900, heading: 150, pitch: 32 },
  mudchute: { lon: -0.0115, lat: 51.4905, range: 700, heading: 175, pitch: 38 },
  // A lawn edge in Greenwich Park, 28 m from the nearest tree, facing a grove.
  walk: { lon: 0.00574, lat: 51.47563, range: 50, heading: 160, pitch: 3 },
}
const VIEW = VIEWS[arg('view', 'greenwich')]
const LONDON_HOLE = Object.freeze({ x0: -3000, x1: 2350, z0: -2000, z1: 2700, y: -2, ground: 3.8 })
const SCALE = 0.1

const { create, globals } = await import(process.env.DAWN || 'webgpu')
Object.assign(globalThis, globals)
globalThis.self ??= globalThis
const gpu = create([])
const adapter = await gpu.requestAdapter()
const info = adapter.info ?? {}
const timestamps = adapter.features.has('timestamp-query')
const device = await adapter.requestDevice({ requiredFeatures: timestamps ? ['timestamp-query'] : [] })
device.onuncapturederror = (e) => console.error('GPU error', e.error?.message)
// Engine modules that read GPU globals at import time come after Dawn's globals.
const { createMeshGPU } = await import('../src/engine/gpu-mesh.js')
const { frameTiming, SCENE } = await import('../src/engine/gpu-timing.js')
const depth = await import('../src/engine/depth.js').catch(() => null)
const DEPTH_FORMAT = depth?.DEPTH_FORMAT ?? 'depth24plus'
const DEPTH_CLEAR = depth?.DEPTH_CLEAR ?? 1
const reverse = depth?.reverseDepth ?? ((m) => m)

const frame = localFrame(DOCKLANDS)
const scene = new Scene()
const budget = vertexBudget(1_500_000)

// Terrain from the local world-base tiles.
const { source, geoid } = await localTerrain(DEM)
const terrain = createTerrain({ frame, source, geoid, maxSSE: 3, budget, hole: LONDON_HOLE })
const ground = new Group()
ground.scale.setScalar(SCALE)
ground.add(terrain.root)
scene.add(ground)

// Moglob cells from the local repositories.
const index = JSON.parse(readFileSync(new URL('../public/moglob/cells.json', import.meta.url), 'utf8'))
const loader = new GLTFLoader()
const toPath = (url) => url.replace(/^file:\/\//, '')
const streamer = cellStreamer({
  base: 'file://' + TILES + '/',
  cells: index.cells.map(([key, repo]) => ({ key, repo })).filter((c) => existsSync(join(TILES, c.repo))),
  frame,
  maxSSE: 24,
  budget,
  fetchJSON: async (url) => JSON.parse(readFileSync(toPath(url), 'utf8')),
  fetchBuffer: async (url) => {
    const b = readFileSync(toPath(url))
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)
  },
  parse: (buffer) => loader.parseAsync(buffer, '').then(withCompact),
})
const cells = new Group()
cells.scale.setScalar(SCALE)
cells.add(streamer.root)
scene.add(cells)

// Camera: WGS 84 target, heading clockwise from north (frame -z), pitch down.
const t = frame.toLocal(VIEW.lon, VIEW.lat)
await terrain.ensure(VIEW.lon, VIEW.lat).catch(() => {})
const ty = terrain.groundAt(t[0], t[2])
const h = (VIEW.heading * Math.PI) / 180,
  p = (VIEW.pitch * Math.PI) / 180
const dir = [Math.sin(h), 0, -Math.cos(h)]
const eyeM = [t[0] - dir[0] * VIEW.range * Math.cos(p), ty + VIEW.range * Math.sin(p) + 1.6, t[2] - dir[2] * VIEW.range * Math.cos(p)]
const camera = new PerspectiveCamera(45, W / H, VIEW.range < 200 ? 0.05 : 0.5, 9000)
camera.coordinateSystem = WebGPUCoordinateSystem
camera.position.set(eyeM[0] * SCALE, eyeM[1] * SCALE, eyeM[2] * SCALE)
camera.lookAt(t[0] * SCALE, ty * SCALE, t[2] * SCALE)
camera.updateProjectionMatrix()
camera.updateMatrixWorld(true)
const K = H / (2 * Math.tan((45 * Math.PI) / 360))

// Stream until settled (no new tiles for three rounds).
let still = 0,
  last = -1
for (let i = 0; i < 400 && still < 3; i++) {
  streamer.update(eyeM, K)
  terrain.update(eyeM, K)
  await new Promise((r) => setTimeout(r, 150))
  const n = budget.total()
  still = n === last ? still + 1 : 0
  last = n
}

// Trees, as in moglob.js.
const greens = JSON.parse(readFileSync(new URL('../public/moglob/greens.json', import.meta.url), 'utf8'))
const placed = placeTrees(parseGreens(greens))
const metres = new Matrix4().makeScale(SCALE, SCALE, SCALE)

const color = device.createTexture({ size: [W, H], format: 'rgba8unorm', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC })
const depthTex = device.createTexture({ size: [W, H], format: DEPTH_FORMAT, usage: GPUTextureUsage.RENDER_ATTACHMENT })
const mesh = createMeshGPU(device, 'rgba8unorm', DEPTH_FORMAT)
const projection = reverse(camera.projectionMatrix.clone())
const vp = new Matrix4().multiplyMatrices(projection, camera.matrixWorldInverse)
const eye = camera.position.clone()
const preset = { sun: [0.5, 0.8, 0.35], fog: [0xbfd3e6, 400, 900] }

async function render(timing, name, readback = false) {
  const encoder = device.createCommandEncoder()
  const timed = timing.begin(name, encoder)
  const pass = encoder.beginRenderPass({
    colorAttachments: [{ view: color.createView(), loadOp: 'clear', storeOp: 'store', clearValue: { r: 0.74, g: 0.82, b: 0.9, a: 1 } }],
    depthStencilAttachment: { view: depthTex.createView(), depthLoadOp: 'clear', depthStoreOp: 'store', depthClearValue: DEPTH_CLEAR },
    ...(timed ? { timestampWrites: timed.writes(SCENE) } : {}),
  })
  mesh.draw(pass, { scene, preset, vp, eye, camera, origin: new Vector3(), world: {}, economy: false })
  pass.end()
  timing.finish(timed, encoder)
  let out = null
  if (readback) {
    const pitch = Math.ceil((W * 4) / 256) * 256
    out = device.createBuffer({ size: pitch * H, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ })
    encoder.copyTextureToBuffer({ texture: color }, { buffer: out, bytesPerRow: pitch }, [W, H])
    out.pitch = pitch
  }
  const t0 = performance.now()
  device.queue.submit([encoder.finish()])
  timing.collect(timed)
  await device.queue.onSubmittedWorkDone()
  const wall = performance.now() - t0
  if (out) {
    await out.mapAsync(GPUMapMode.READ)
    const src = new Uint8Array(out.getMappedRange())
    const rgb = Buffer.alloc(W * H * 3)
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) rgb[(y * W + x) * 3 + c] = src[y * out.pitch + x * 4 + c]
    out.unmap()
    return { wall, rgb }
  }
  return { wall }
}

// Triangles the mesh pass submits: meshes whose bounds meet the frustum (as
// gpu-mesh.js culls), index count / 3 times the instance count.
const frustum = new Frustum()
function triangles(root) {
  frustum.setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), WebGPUCoordinateSystem)
  let n = 0
  root.traverseVisible((m) => {
    if (!m.isMesh || !m.geometry?.attributes?.position || m.count === 0) return
    if (m.frustumCulled && !frustum.intersectsObject(m)) return
    const per = (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3
    n += per * (m.isInstancedMesh ? m.count : 1)
  })
  return n
}
const ratio = (a, b) => {
  const r = a.map((v, i) => v / b[i]).sort((x, y) => x - y)
  return +r[Math.floor(r.length / 2)].toFixed(3)
}
const stat = (a) => {
  const s = [...a].sort((x, y) => x - y)
  return { median: +s[Math.floor(s.length / 2)].toFixed(2), p95: +s[Math.min(s.length - 1, Math.floor(0.95 * s.length))].toFixed(2) }
}
const results = []
for (const style of STYLES) {
  const options = treeOptions('#moglob?treestyle=' + style + (arg('share') ? '&treeshare=' + arg('share') : ''))
  const layer = createTreeLayer({ trees: placed, groundAt: (x, z) => terrain.groundAt(x, z), budget, options })
  const forest = new Group()
  forest.scale.setScalar(SCALE)
  forest.add(layer.root)
  scene.add(forest)
  const vpm = new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(metres)
  const d = new Vector3()
  // Updates until the far chunks are built (six an update).
  for (let i = 0; i < 40; i++) layer.update(eyeM, vpm, camera.getWorldDirection(d))
  scene.updateMatrixWorld(true)
  const timing = frameTiming(device)
  const wall = { all: [], rest: [], trees: [] }
  const shot = arg('jpg', null)
  let picture = null
  // Warm-up (pipelines, uploads), then interleaved frames: all, without trees, trees alone.
  await render(timing, 'warm')
  for (let f = 0; f < FRAMES; f++) {
    forest.visible = true
    const a = await render(timing, 'all', f === 0 && !!shot)
    if (a.rgb) picture = a.rgb
    wall.all.push(a.wall)
    forest.visible = false
    wall.rest.push((await render(timing, 'rest')).wall)
    forest.visible = true
    ground.visible = cells.visible = false
    wall.trees.push((await render(timing, 'trees')).wall)
    ground.visible = cells.visible = true
  }
  await new Promise((r) => setTimeout(r, 300))
  const g = (n) => timing.channel(n).scene.summary()
  const s = layer.stats()
  const row = {
    view: arg('view', 'greenwich'),
    style,
    adapter: [info.vendor, info.architecture, info.device, info.description].filter(Boolean).join(' / '),
    timestamps,
    size: W + 'x' + H,
    gpu: timestamps ? { all: g('all'), rest: g('rest'), trees: g('trees') } : null,
    wall: { all: stat(wall.all), rest: stat(wall.rest), trees: stat(wall.trees) },
    // Per frame, paired (the machine's load moves all three together): median of all / rest and trees alone / rest.
    paired: { allOverRest: ratio(wall.all, wall.rest), treesOverRest: ratio(wall.trees, wall.rest) },
    triangles: { trees: Math.round(triangles(forest)), rest: Math.round(triangles(ground) + triangles(cells)) },
    trees: { instances: s.instances, merged: s.merged, mergedTrees: s.mergedTrees, vertices: s.vertices, levels: s.levels, draws: s.draws, cap: s.cap, dropped: s.dropped, demoted: s.demoted, updateMs: +s.updateMs.toFixed(1), bakeMs: s.bakeMs },
    pools: budget.report(),
  }
  if (shot && picture) {
    const name = shot.replace(/\.jpg$/, '') + (STYLES.length > 1 ? '-' + style : '') + '.jpg'
    const dir = mkdtempSync(join(tmpdir(), 'trees-'))
    writeFileSync(join(dir, 'f.ppm'), Buffer.concat([Buffer.from(`P6\n${W} ${H}\n255\n`), picture]))
    execFileSync('convert', [join(dir, 'f.ppm'), '-quality', '84', name])
    row.jpg = name
  }
  results.push(row)
  console.log(JSON.stringify(row))
  scene.remove(forest)
  layer.dispose()
  timing.dispose()
}
streamer.dispose()
terrain.dispose?.()
process.exit(0)
