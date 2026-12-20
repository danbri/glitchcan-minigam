import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
const base = 'docs/studies/picture-house/'
const remote = process.argv.includes('--remote')
const server = createServer((req, res) => {
  const file = new URL(req.url, 'http://localhost').pathname.slice(1)
  if (
    ![
      'reflex.html',
      'reflex.js',
      'lion.html',
      'lion-gait.js',
      'lion.js',
      'walk-run-gallop.mp4',
    ].includes(file)
  )
    return res.writeHead(404).end()
  res.writeHead(200, {
    'Content-Type': file.endsWith('.js')
      ? 'text/javascript'
      : file.endsWith('.mp4')
        ? 'video/mp4'
        : 'text/html',
  })
  res.end(readFileSync(base + file))
})
if (!remote) await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const origin = remote
  ? 'https://danbri.github.io/glitchcan-minigam/lucidleangoose/' + base
  : 'http://127.0.0.1:' + server.address().port + '/'
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } })
  await p.addInitScript(() => Object.defineProperty(navigator, 'gpu', { value: undefined }))
  for (const page of ['lion.html', 'reflex.html?demo=1&model=human&exercise=walk']) {
    await p.goto(origin + page)
    let [download] = await Promise.all([p.waitForEvent('download'), p.click('#status a[download]')])
    assert.equal(download.suggestedFilename(), 'walk-run-gallop.mp4')
    assert.ok(readFileSync(await download.path()).equals(readFileSync(base + 'walk-run-gallop.mp4')))
    console.log(page, 'actual file download without WebGPU passed')
  }
} finally {
  server.close()
  await browser.close()
}
