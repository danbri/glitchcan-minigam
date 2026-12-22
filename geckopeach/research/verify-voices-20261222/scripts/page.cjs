// All four voices speak in the page: node page.cjs <url of geckopeach/index.html>  (NODE_PATH = a folder with playwright)
// Taps the node that index.html connects to the speakers, and reports the level of what each voice plays, and page errors.
const { chromium } = require('playwright')
;(async () => {
  const b = await chromium.launch({executablePath:process.env.CH, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] })
  const p = await b.newPage()
  const errs = []
  p.on('pageerror', (e) => errs.push(e.message))
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()))
  await p.addInitScript(() => {
    const c = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (d, ...r) {
      if (d === this.context.destination) {
        const a = (window.__tap ||= this.context.createAnalyser())
        a.fftSize = 32768
        c.call(this, a)
      }
      return c.call(this, d, ...r)
    }
  })
  await p.goto(process.argv[2])
  await p.fill('#text', 'The small dog ran over the wide road.')
  for (const v of ['man', 'woman', 'boy', 'girl']) {
    await p.selectOption('#voice', v)
    await p.click('#speak')
    let peak = 0
    let rms = 0
    for (let k = 0; k < 8; k++) {
      await p.waitForTimeout(500)
      const [x, y] = await p.evaluate(() => {
        if (!window.__tap) return [0, 0]
        const a = new Float32Array(__tap.fftSize)
        __tap.getFloatTimeDomainData(a)
        return [Math.max(...a.map(Math.abs)), Math.hypot(...a) / Math.sqrt(a.length)]
      })
      ;(peak = Math.max(peak, x)), (rms = Math.max(rms, y))
    }
    console.log(v, 'peak', peak.toFixed(3), 'rms', rms.toFixed(3), peak > 0.05 && Number.isFinite(peak) ? 'SPEAKS' : 'SILENT')
    await p.click('#stop')
  }
  console.log('errors', JSON.stringify(errs))
  await b.close()
})()
