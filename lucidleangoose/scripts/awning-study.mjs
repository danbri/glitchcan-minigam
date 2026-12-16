// Studio views of the production geometry under fixed light. No game UI, post processing or streaming.
// CHROMIUM=/usr/bin/chromium node scripts/awning-study.mjs <folder>
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'

const shot = JSON.parse(readFileSync(new URL('../docs/studies/01-canvas/shot.json', import.meta.url), 'utf8'))
const out = process.argv[2]
if (!out) throw Error('Give an output folder')
mkdirSync(out, { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1', port: 0 } })
await server.listen()
let browser
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const page = await browser.newPage({ viewport: { width: shot.sizePx, height: shot.sizePx } })
  await page.route('**/studio', r => r.fulfill({ contentType: 'text/html', body: '<body style="margin:0"></body>' }))
  await page.goto(server.resolvedUrls.local[0] + 'studio')
  const shots = await page.evaluate(async (spec) => {
    const T = await import('/node_modules/three/build/three.module.js')
    const { marketMeshes, marketPlaces } = await import('/src/worlds/lantern-market.js')
    const st = marketPlaces(undefined, 0, spec.seed).byKind('stall').find(s => s.id === spec.stall)
    if (!st) throw Error('Missing study subject ' + spec.stall)
    const group = marketMeshes({ byKind: k => k === 'stall' ? [st] : [] }, 0)
    group.position.set(-st.x, 0, -st.z)
    const scene = new T.Scene()
    const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
    renderer.setSize(spec.sizePx, spec.sizePx)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFSoftShadowMap
    const key = new T.DirectionalLight(spec.key.color, spec.key.intensity)
    key.position.fromArray(spec.key.positionM)
    key.castShadow = true
    key.shadow.mapSize.set(2048, 2048)
    key.shadow.normalBias = 0.002
    const floor = new T.Mesh(new T.PlaneGeometry(80, 80), new T.MeshStandardMaterial({ color: 0x8e9781 }))
    floor.rotation.x = -Math.PI / 2
    floor.position.y = -0.02
    floor.receiveShadow = true
    group.traverse(o => { o.castShadow = o.receiveShadow = true })
    scene.add(group, floor, key, new T.HemisphereLight(spec.fill.sky, spec.fill.ground, spec.fill.intensity))
    scene.background = new T.Color(0xe7eff3)
    scene.fog = new T.FogExp2(0xe7eff3, 0.028)
    const cam = new T.PerspectiveCamera(spec.verticalFovDeg, 1, 0.05, 50)
    return Object.entries(spec.camerasM).map(([view, pos]) => {
      cam.position.set(...pos)
      cam.lookAt(...spec.targetM)
      renderer.render(scene, cam)
      const { calls, triangles } = renderer.info.render
      return { view, url: renderer.domElement.toDataURL(), calls, triangles, three: T.REVISION }
    })
  }, shot)
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
  const record = {
    revision: git('rev-parse', 'HEAD'),
    changes: git('status', '--porcelain', '--', 'src', 'scripts/awning-study.mjs', 'docs/studies/01-canvas/shot.json'),
    browser: browser.version(),
    shot,
    frames: [],
  }
  for (const { view, url, ...stats } of shots) {
    if (!/^[a-z0-9_-]+$/i.test(view)) throw Error('Invalid camera name ' + view)
    const png = Buffer.from(url.split(',')[1], 'base64')
    writeFileSync(out + '/' + view + '.png', png)
    record.frames.push({ view, ...stats, sha256: createHash('sha256').update(png).digest('hex') })
  }
  writeFileSync(out + '/capture.json', JSON.stringify(record, null, 2) + '\n')
  console.log(record.frames)
} finally {
  await browser?.close()
  await server.close()
}
