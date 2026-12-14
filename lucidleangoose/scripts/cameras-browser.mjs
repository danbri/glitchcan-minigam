// Headless check of agent cameras (docs/cameras-20261214.md): an agent's look
// camera describes One Canada Square while the person looks elsewhere; captures
// with markers on and with an inset. Chromium headless shell, Dawn SwiftShader, ?offscreen.
// Build first into any folder (not app/): npx vite build --outDir /tmp/lg-dist
// Run: node scripts/cameras-browser.mjs /tmp/lg-dist /tmp/lg-out   (CHROMIUM=<path> to choose the browser)
// One drawn frame takes seconds in SwiftShader; the whole run takes about three minutes.
import { chromium } from 'playwright'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve, sep } from 'node:path'

const root = resolve(process.argv[2] ?? 'dist')
const out = resolve(process.argv[3] ?? 'cameras-out')
mkdirSync(out, { recursive: true })
const origin = 'https://lg.test'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell',
  args: ['--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'],
})
const report = {}
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } })
  const errors = []
  page.setDefaultTimeout(180000)
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 400)))
  page.on('console', (m) => {
    if (m.type() === 'error' && errors.length < 10) errors.push(m.text().slice(0, 400))
  })
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url())
    const file = resolve(root, decodeURIComponent(url.pathname.slice(1)) || 'index.html')
    if (url.origin !== origin || !file.startsWith(root + sep) || !existsSync(file)) return route.abort()
    return route.fulfill({ path: file })
  })
  await page.goto(origin + '/?offscreen&cammarkers=1#london')
  await page.waitForFunction(() => window.ready || !document.querySelector('#error').hidden)
  report.adapter = await page.evaluate(() => ({ software: player.stage?.software, readback: player.stage?.readback, fieldMode: player.stage?.fieldMode }))
  await page.evaluate(() => { window.__frames = 0; const f = player.afterFrame; player.afterFrame = (a, b) => { window.__frames++; return f(a, b) } })
  // Drawn frames (afterFrame), not animation frames: SwiftShader takes seconds for one.
  const settle = async (k = 2) => {
    const start = await page.evaluate(() => window.__frames)
    await page.waitForFunction((n) => window.__frames >= n, start + k, { timeout: 400000, polling: 500 })
  }

  // The person looks west, away from the tower.
  report.person_go = await page.evaluate(() =>
    lucidGoose.tools.call('go_to', { lon: -0.035, lat: 51.507, heading_deg: 260, pitch_deg: 20, range_m: 500, animate: false }),
  )
  await settle()
  const before = await page.evaluate(() => lucidGoose.tools.call('get_view'))
  // An agent session: its look camera at One Canada Square.
  const r = await page.evaluate(async () => {
    const s = (window.agentA = lucidGoose.tools.session('Guide'))
    const first = await s.call('get_view')
    const go = await s.call('go_to', { place: 'One Canada Square', range_m: 700, heading_deg: 250, pitch_deg: 20 })
    const d = await s.call('describe_view', { maxItems: 6 })
    const p = await lucidGoose.tools.call('describe_view', { maxItems: 6 })
    return { first: first.camera, go: go.camera, agent: { text: d.text, drawn: d.drawn, buildings: d.knowledge?.buildings?.map((b) => b.name) }, person: { text: p.text, buildings: p.knowledge?.buildings?.map((b) => b.name) } }
  })
  const after = await page.evaluate(() => lucidGoose.tools.call('get_view'))
  report.agent = r
  report.person_unchanged = JSON.stringify(before.eye) === JSON.stringify(after.eye) && JSON.stringify(before.target) === JSON.stringify(after.target)
  report.person_before = { eye: before.eye, target: before.target, heading: before.camera.heading_deg }
  report.person_after = { eye: after.eye, target: after.target, heading: after.camera.heading_deg }
  report.refused = await page.evaluate(() => agentA.call('go_to', { camera: 'person', place: 'One Canada Square' }).then(() => 'moved', (e) => e.message))
  await settle(3)
  await page.screenshot({ path: out + '/cams-person-away.png' })

  // The person looks at the agent's camera from the south (markers on); a second agent camera as an inset.
  const eye = await page.evaluate(() => agentA.call('get_view', { crs: 'local' }).then((v) => v.eye))
  await page.evaluate((eye) => lucidGoose.tools.call('go_to', { point: [eye.x, eye.y, eye.z], heading_deg: 330, pitch_deg: 25, range_m: 900, animate: false }), eye)
  report.inset_create = await page.evaluate(() =>
    agentA.call('create_camera', { name: 'Tower inset', purpose: 'inset', from: 'look:agent-1' }).then((c) => ({ id: c.id, purpose: c.purpose }), (e) => e.message),
  )
  await settle(3)
  await page.waitForFunction(() => lucidGoose.cameras.status().inset.frames >= 2 || lucidGoose.cameras.status().inset.error, null, { timeout: 400000, polling: 1000 }).catch(() => {})
  await settle(2)
  report.list = await page.evaluate(() => lucidGoose.tools.call('list_cameras').then((l) => l.cameras.map((c) => ({ id: c.id, owner: c.owner.label, purpose: c.purpose, marker: c.marker, may_move: c.may_move }))))
  report.status = await page.evaluate(() => lucidGoose.cameras.status())
  report.marker_glyphs = await page.evaluate(() => player.world.scene.getObjectByName('camera-markers')?.children.length)
  await page.screenshot({ path: out + '/cams-markers-inset.png' })
  report.errors = errors
} finally {
  await browser.close()
}
writeFileSync(out + '/cams-headless.json', JSON.stringify(report, null, 2))
console.log(JSON.stringify(report, null, 2))
