// Verify an unpacked DBDB garden-sog directory and its equivalent .sog ZIP.
import { chromium } from 'playwright'
import { resolve } from 'node:path'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir = process.argv[2]
if (!dir) throw Error('Pass a local garden-sog directory with meta.json and five WebP files')
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' })
try {
  const page = await browser.newPage()
  await page.route('**/*', async (r) => {
    const u = new URL(r.request().url())
    if (u.origin !== 'https://sog.test') return r.abort()
    if (u.pathname === '/')
      return r.fulfill({
        contentType: 'text/html',
        body: '<script type="importmap">{"imports":{"three/addons/":"/node_modules/three/examples/jsm/"}}</script>',
      })
    if (
      /^\/(src\/engine\/splat-(sog|formats)|node_modules\/three\/examples\/jsm\/libs\/fflate.module)\.js$/.test(
        u.pathname,
      )
    )
      return r.fulfill({ path: resolve('.' + u.pathname), contentType: 'text/javascript' })
    if (/^\/(meta\.json|(means_l|means_u|quats|sh0|scales)\.webp)$/.test(u.pathname))
      return r.fulfill({ body: await readFile(resolve(dir, u.pathname.slice(1))) })
    return r.abort()
  })
  await page.goto('https://sog.test/')
  const result = await page.evaluate(async () => {
    const { decodeSog } = await import('/src/engine/splat-sog.js')
    const { zipSync } = await import('three/addons/libs/fflate.module.js')
    const entries = {}
    for (const name of [
      'meta.json',
      'means_l.webp',
      'means_u.webp',
      'quats.webp',
      'scales.webp',
      'sh0.webp',
    ])
      entries[name] = new Uint8Array(await (await fetch(name)).arrayBuffer())
    const archive = zipSync(entries, { level: 0 })
    const data = await decodeSog(archive.buffer)
    const files = Object.entries(entries).map(([name, data]) => new File([data], name))
    const halves = await decodeSog(files, { stride: 2 })
    return {
      count: data.length / 14,
      half: halves.length / 14,
      finite: data.every(Number.isFinite),
      same:
        data[0] === halves[0] &&
        data[28] === halves[14] &&
        Math.abs(data[7] * Math.SQRT2 - halves[7]) < 0.00001,
      sample: Array.from(data.slice(0, 14)),
    }
  })
  console.log(result)
  assert.ok(result.finite && result.count === 200000 && result.half === 100000 && result.same)
} finally {
  await browser.close()
}
