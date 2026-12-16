// Studio views of the production geometry under fixed light. No game UI, post processing or streaming.
// CHROMIUM=/usr/bin/chromium node scripts/awning-study.mjs <folder>
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdirSync } from 'node:fs'
const out = process.argv[2]
if (!out) throw Error('Give an output folder')
mkdirSync(out, { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1', port: 0 } })
await server.listen()
let browser
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const page = await browser.newPage({ viewport: { width: 900, height: 900 } })
  await page.route('**/studio', r => r.fulfill({ contentType: 'text/html', body: '<body style="margin:0"></body>' }))
  await page.goto(server.resolvedUrls.local[0] + 'studio')
  const shots = await page.evaluate(async () => {
    const T = await import('/node_modules/three/build/three.module.js')
    const { marketMeshes, marketPlaces } = await import('/src/worlds/lantern-market.js')
    const st = marketPlaces(undefined, 0).byKind('stall').find(s => !s.face && s.hue > 0.72 && s.hue < 0.85)
    const group = marketMeshes({ byKind: k => k === 'stall' ? [st] : [] }, 0)
    group.position.set(-st.x, 0, -st.z)
    const scene = new T.Scene()
    const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
    renderer.setSize(900, 900)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFSoftShadowMap
    const key = new T.DirectionalLight(0xffdfaf, 3.4)
    key.position.set(-4, 5, 3)
    key.castShadow = true
    key.shadow.mapSize.set(2048, 2048)
    key.shadow.normalBias = 0.002
    const floor = new T.Mesh(new T.PlaneGeometry(80, 80), new T.MeshStandardMaterial({ color: 0x8e9781 }))
    floor.rotation.x = -Math.PI / 2
    floor.position.y = -0.02
    floor.receiveShadow = true
    group.traverse(o => { o.castShadow = o.receiveShadow = true })
    scene.add(group, floor, key, new T.HemisphereLight(0xd9ecff, 0xd6b99b, 1.55))
    scene.background = new T.Color(0xe7eff3)
    scene.fog = new T.FogExp2(0xe7eff3, 0.028)
    const cam = new T.PerspectiveCamera(37, 1, 0.05, 50)
    return [[3.4, 4.9, 5.1], [-2.5, 1.65, 5.25]].map(pos => {
      cam.position.set(...pos)
      cam.lookAt(0, 1.43, 0.14)
      renderer.render(scene, cam)
      return { url: renderer.domElement.toDataURL(), ...renderer.info.render, stall: st.id }
    })
  })
  const { writeFileSync } = await import('node:fs')
  for (const [i, { url, ...record }] of shots.entries()) {
    console.log(i, record)
    writeFileSync(out + '/' + ['high', 'eye'][i] + '.png', Buffer.from(url.split(',')[1], 'base64'))
  }
} finally {
  await browser?.close()
  await server.close()
}
