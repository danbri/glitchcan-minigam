// Exercise openFile and the WebGL2 shader for every original document. No
// network requests leave Playwright, and the local test needs no web server.
import { chromium } from 'playwright'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { fitted, adjustment } from '../src/gallery-variants.js'
import { catalog } from '../src/catalog.js'
const base = fileURLToPath(new URL('..', import.meta.url))
const filter = process.env.FILTER ? new RegExp(process.env.FILTER) : null
const selected = catalog.filter((e) => !filter || filter.test(e.path))
const dir = process.env.CAPTURES
const thumbnails = !!process.env.THUMBS
const width = Number(process.env.WIDTH) || 320
const height = Math.round((width * 5) / 8)
if (dir) mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: process.env.HARDWARE ? [] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const failures = []
const result = []
try {
  const page = await browser.newPage({ viewport: { width, height } })
  page.on('pageerror', (e) => failures.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') failures.push(m.text().slice(0, 1024))
  })
  await page.route('**/*', (route) => {
    const u = new URL(route.request().url())
    if (u.origin !== 'https://meridian.test') return route.abort()
    if (u.pathname === '/')
      return route.fulfill({
        contentType: 'text/html',
        body: `<script type="importmap">{"imports":{"cannon-es":"/node_modules/cannon-es/dist/cannon-es.js","three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script>`,
      })
    if (
      !u.pathname.match(
        /^\/(src\/engine|node_modules\/three|node_modules\/cannon-es)\/[a-zA-Z0-9_\-./]+\.js$/,
      )
    )
      return route.abort()
    return route.fulfill({ path: path.join(base, u.pathname), contentType: 'text/javascript' })
  })
  await page.goto('https://meridian.test/')
  await page.evaluate(async () => {
    const T = await import('three')
    const { World } = await import('/src/engine/world.js')
    const { openFile } = await import('/src/engine/import.js')
    const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
    const w = innerWidth,
      h = innerHeight
    renderer.setSize(w, h)
    const gl = renderer.getContext()
    function read() {
      const pixels = new Uint8Array(4 * w * h)
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      return pixels
    }
    function difference(a, b) {
      let n = 0
      for (let i = 0; i < a.length; i += 4)
        if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 6)
          n++
      return n
    }
    window.check = async (name, json) => {
      const world = new World()
      try {
        const view = await openFile(world, new File([json], name))
        const camera = new T.PerspectiveCamera(view.fov, w / h, view.near, view.far)
        camera.position.fromArray(view.camera)
        camera.lookAt(...view.target)
        const mesh = world.objects.get('sdf')
        mesh.visible = false
        renderer.render(world.scene, camera)
        const bg = read()
        mesh.visible = true
        world.step(0)
        renderer.render(world.scene, camera)
        const first = read()
        const png = renderer.domElement.toDataURL()
        const webp = renderer.domElement.toDataURL('image/webp', 0.9)
        for (let i = 0; i < 43; i++) world.step(1 / 60)
        renderer.render(world.scene, camera)
        const second = read()
        const coverage = difference(bg, first)
        const changed = difference(first, second)
        const error = gl.getError()
        if (error !== gl.NO_ERROR || !coverage || !difference(bg, second))
          throw Error('empty frame or GL error ' + error)
        return {
          png,
          webp,
          coverage: +((coverage * 100) / w / h).toFixed(2),
          changed,
          animated: mesh.lucidAnimated,
        }
      } finally {
        world.dispose()
      }
    }
  })
  for (const entry of selected) {
    const i = catalog.indexOf(entry)
    let file = readFileSync(path.join(base, 'public/lucid/scenes', entry.path), 'utf8')
    if (process.env.FITTED && adjustment(entry)) file = JSON.stringify(fitted(entry, JSON.parse(file)))
    try {
      const { png, webp, ...record } = await page.evaluate(
        ([name, json]) => window.check(name, json),
        [entry.path, file],
      )
      const key = entry.slug.replace('/', '-')
      if (dir)
        writeFileSync(
          path.join(dir, String(i).padStart(2, '0') + '-' + key + '.png'),
          Buffer.from(png.split(',')[1], 'base64'),
        )
      if (thumbnails)
        writeFileSync(
          path.join(base, 'public/lucid/previews', key + '.webp'),
          Buffer.from(webp.split(',')[1], 'base64'),
        )
      // The rotation tutorial spins an axially symmetric torus about Y.
      // Its uniform advances, but the surface itself is invariant.
      if (record.animated && !record.changed && entry.slug !== 'tut/rotation-methods')
        failures.push(entry.path + ' animation produced identical frames')
      result.push({ path: entry.path, ...record })
      console.log(
        i,
        entry.path,
        record.coverage + '%',
        record.changed ? 'moving' : record.animated ? 'check motion' : 'static',
      )
    } catch (e) {
      failures.push(entry.path + ' ' + e.message)
      console.error(entry.path, e.message)
    }
  }
} finally {
  await browser.close()
}
if (dir) writeFileSync(path.join(dir, 'result.json'), JSON.stringify(result, null, 2))
if (!filter && (result.length !== 72 || result.filter((row) => row.animated).length !== 30))
  failures.push('Unexpected scene or animation count')
if (failures.length) throw Error(failures.join('\n'))
console.log(
  result.length,
  'rendered,',
  result.filter((row) => row.changed).length,
  'changed after stepping.',
)
