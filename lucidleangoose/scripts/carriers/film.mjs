// CHROMIUM=/usr/bin/chromium node scripts/carriers/film.mjs /tmp/frames [--board]
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const out = process.argv[2],
  board = process.argv.includes('--board')
if (!out) throw Error('Supply an output directory')
mkdirSync(out, { recursive: true })
const server = await createServer({
  root: fileURLToPath(new URL('../../docs/studies/05-figures/', import.meta.url)),
  configFile: false,
  optimizeDeps: { noDiscovery: true },
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
})
const shots = [
  ['A', 58, 36],
  ['B', 58, 102],
  ['Rest', 90, 48],
  ['Salute', 90, 114],
  ['I', 58, 0],
  ['II', 58, 144],
  ['III', 58, 288],
  ['IV', 58, 432],
  ['VI', 0, 90],
  ['V', 0, 50],
  ['VIII', 58, 90],
  ['VII', 58, 28],
]
let browser
try {
  await server.listen()
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM,
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  })
  const page = await browser.newPage({ viewport: { width: 1200, height: 1100 } })
  page.on('pageerror', console.error)
  page.on('console', (e) => {
    if (e.type() === 'error') console.error(e.text())
  })
  await page.goto(server.resolvedUrls.local[0] + 'carriers.html?play=0&film=1')
  await page.addStyleTag({ content: '#paper{width:1080px;height:722px}' })
  await page.waitForFunction(() => !!window.expose)
  for (const [k, [name, yaw, first]] of shots.entries()) {
    if (k < Number(process.env.FIRST_SHOT ?? 0)) continue
    await page.selectOption('#angle', String(yaw))
    await page.selectOption('#figure', name)
    await page.locator('#paper[data-take="' + name + '-10-1"]').waitFor()
    for (let t = 0; t < 48; t++) {
      if (board && ![0, 24, 47].includes(t)) continue
      const image = await page.evaluate((i) => window.expose(i), first + 3 * t)
      writeFileSync(
        out + '/' + String(k * 48 + t).padStart(4, '0') + '.jpg',
        Buffer.from(image, 'base64'),
      )
    }
    console.log(k + 1, name)
  }
} finally {
  await browser?.close()
  await server.close()
}
