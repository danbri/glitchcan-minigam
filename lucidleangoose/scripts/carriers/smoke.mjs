// CHROMIUM=/usr/bin/chromium node scripts/carriers/smoke.mjs [output directory]
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
const out = process.argv[2],
  errors = []
if (out) mkdirSync(out, { recursive: true })
const base = new URL('../../docs/studies/05-figures/', import.meta.url)
const server = process.env.PAGES
  ? null
  : await createServer({
      root: fileURLToPath(base),
      configFile: false,
      optimizeDeps: { noDiscovery: true },
      server: { host: '127.0.0.1', port: 0 },
    })
let browser
try {
  await server?.listen()
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM,
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  })
  const url =
    (server?.resolvedUrls.local[0] ??
      'https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/') +
    'carriers.html?play=0&frame=40'
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, hasTouch: true })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  await page.goto(url)
  const take = async (id) => page.locator('#paper[data-take="' + id + '"]').waitFor({ timeout: 15000 })
  await take('A-10-1')
  if (out) await page.screenshot({ path: out + '/desktop.png', fullPage: true })
  console.log('A', await page.locator('.metrics').innerText())
  const trials = JSON.parse(readFileSync(new URL('carriers.json', base)))
  for (const { name, at72Hz } of trials.results) {
    await page.selectOption('#figure', name)
    await take(name + '-10-1')
    const expected = at72Hz.find((r) => r.kg === 10 && r.strength === 1)
    assert.equal(await page.locator('#peak').innerText(), Math.round(expected.peak50N) + ' N')
    assert.equal(
      parseFloat(await page.locator('#sag').innerText()),
      Number(expected.pairedSagMm.toFixed(Math.abs(expected.pairedSagMm) < 10 ? 1 : 0)),
    )
    if (out) await page.locator('#paper').screenshot({ path: out + '/' + name + '.png' })
  }
  await page.setViewportSize({ width: 390, height: 830 })
  await page.selectOption('#figure', 'B')
  await take('B-10-1')
  if (out) await page.screenshot({ path: out + '/mobile.png', fullPage: true })
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)
  assert.ok(await fits())
  await page.selectOption('#kg', '5')
  await page.selectOption('#strength', '2')
  await take('B-5-2')
  await page.locator('#play').tap()
  await page.waitForFunction(() => document.querySelector('#scrub').value !== '40')
  await page.locator('#play').tap()
  await page.locator('#scrub').fill('120')
  await page.locator('#bones').tap()
  for (const angle of ['180', '90', '0']) {
    await page.selectOption('#angle', angle)
    if (out) await page.locator('#paper').screenshot({ path: out + '/view' + angle + '.png' })
  }
  await page.reload()
  await take('B-5-2')
  assert.equal(await page.inputValue('#scrub'), '120')
  assert.equal(await page.inputValue('#angle'), '0')
  assert.equal(await page.locator('#bones').getAttribute('aria-pressed'), 'true')
  await page.setViewportSize({ width: 320, height: 680 })
  assert.ok(await fits())
  for (const [selector, file] of [
    ['#save', 'Lucid-Goose-B-5-2-120.png'],
    ['a[href="carriers.json"]', 'carriers.json'],
    ['a[href="carriers.mp4"]', 'Lucid-Goose-twelve-walks.mp4'],
  ]) {
    const [dl] = await Promise.all([page.waitForEvent('download'), page.locator(selector).tap()])
    assert.equal(dl.suggestedFilename(), file)
    const bytes = readFileSync(await dl.path())
    if (file.endsWith('png')) {
      assert.equal(bytes.readUInt32BE(0), 0x89504e47)
      if (out) await dl.saveAs(out + '/' + file)
    } else assert.ok(bytes.equals(readFileSync(new URL('carriers.' + file.split('.').at(-1), base))))
    console.log(file, bytes.length)
  }
  await page.setViewportSize({ width:390, height:844 })
  await page.goto(new URL('carriers.html?walk=free&play=0&angle=0&figure=II&compliance=1.65', url).href)
  await take('II-free-1.15-1.65')
  assert.ok(await fits())
  await page.locator('#detail').tap()
  await page.locator('#slow').tap()
  await page.locator('#scrub').fill('32')
  await page.reload()
  await take('II-free-1.15-1.65')
  for (const id of ['slow','detail']) assert.equal(await page.locator('#'+id).getAttribute('aria-pressed'),'true')
  if (out) await page.screenshot({ path: out + '/free.png', fullPage: true })
  const silhouette = () => page.evaluate(() => {
    const canvas = document.querySelector('#body')
    const gl = canvas.getContext('webgl2')
    const { width:w, height:h } = canvas
    if (w % 2) throw Error('Use an even pixel width for the matched pair')
    const data = new Uint8Array(w*h*4)
    const at = document.querySelector('#scrub')
    let changed = 0, rows = 0, edge = 0, total = 0, margin = w
    for (let f=24; f<=84; f+=4) {
      at.value = String(f)
      at.dispatchEvent(new Event('input'))
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data)
      let n = 0
      for (let y = Math.ceil(.25*h); y < .70*h; y++) {
        let l=-1,r=-1,ll=-1,rr=-1
        for(let x=0;x<w/2;x++){
          const p = (w*y+x)*4+3
          const a = data[p]>127, b = data[p+w*2]>127
          if (a !== b) n++
          if (a && l<0) l=x
          if (b && r<0) r=x
          if (a) ll=x
          if (b) rr=x
        }
        if (l>=0 && r>=0) {
          margin=Math.min(margin,l,r,w/2-1-ll,w/2-1-rr)
          if (l!==r || ll!==rr) rows++
          edge=Math.max(edge,Math.abs(r-l),Math.abs(rr-ll))
        }
      }
      total += n
      changed = Math.max(n,changed)
    }
    return { w,h,changed,rows,edge,total,margin }
  })
  const pixels = await silhouette()
  const pelvis = await page.locator('#sag').innerText()
  const belly = parseFloat(await page.locator('#limit').innerText())
  await page.selectOption('#compliance','double')
  await take('II-free-1.15-double')
  assert.equal(await page.locator('#sag').innerText(),pelvis)
  assert.ok(Math.abs(parseFloat(await page.locator('#limit').innerText())-2*belly)<=1)
  const exaggerated = await silhouette()
  console.log('Matched surface check',pixels,exaggerated)
  // Compare both outlines across the stride. A hand crossing the gutter
  // must not be counted as a large displacement of the opposite figure.
  assert.ok(pixels.margin > 0 && exaggerated.margin > 0)
  assert.ok(pixels.changed > 60 && pixels.rows > 50 && pixels.edge >= 2)
  assert.ok(exaggerated.total > 1.5*pixels.total && exaggerated.edge >= pixels.edge)
  await page.locator('#scrub').fill('32')
  await page.locator('#arms').tap()
  await take('II-arms-1.15-double')
  assert.equal(new URL(page.url()).searchParams.get('compare'), 'arms')
  await page.reload()
  await take('II-arms-1.15-double')
  assert.equal(await page.locator('#scrub').inputValue(), '32')
  assert.equal(await page.locator('#caption').innerText(), 'Fitted swing')
  assert.ok(parseFloat(await page.locator('#limit').innerText()) > 60)
  assert.ok(await fits())
  if (out) await page.screenshot({ path: out + '/arms.png', fullPage: true })
  await page.selectOption('#figure', 'A')
  await take('A-arms-1.15-double')
  assert.equal(await page.locator('#limit').innerText(), '0 mm')
  await page.selectOption('#figure', 'VII')
  await take('VII-arms-1.15-double')
  if (out) await page.screenshot({ path: out + '/arms-VII.png', fullPage: true })
  await page.selectOption('#figure', 'II')
  await take('II-arms-1.15-double')
  await page.locator('#arms').tap()
  await take('II-free-1.15-double')
  assert.equal(new URL(page.url()).searchParams.has('compare'), false)
  for(const ext of ['mp4','json']){
    const f = 'after-step.'+ext
    const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('a[href="'+f+'"]').tap()])
    assert.ok(readFileSync(await dl.path()).equals(readFileSync(new URL(f,base))))
    console.log('Matched',dl.suggestedFilename())
  }
  await page.selectOption('#speed','1.4')
  await page.selectOption('#compliance','0.55')
  await take('II-free-1.4-0.55')
  await page.setViewportSize({ width: 320, height: 680 })
  assert.ok(await fits())
  if (out) await page.screenshot({ path: out + '/narrow.png', fullPage: true })
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...opts) {
      return type === 'webgl2' ? null : original.call(this, type, ...opts)
    }
  })
  await page.goto(url)
  await take('A-10-1')
  assert.ok(await page.locator('#bones').isDisabled())
  if (out) await page.screenshot({ path: out + '/fallback.png', fullPage: true })
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  await server?.close()
}
