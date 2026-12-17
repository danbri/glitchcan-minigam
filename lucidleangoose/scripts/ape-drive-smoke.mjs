// CHROMIUM=/usr/bin/chromium node scripts/ape-drive-smoke.mjs [--frames /tmp/other-hand]
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright'

const { values: { frames } } = parseArgs({ options: { frames: { type: 'string' } } })
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
  const root = new URL('../docs/studies/05-figures/', import.meta.url)
  const entry = 'https://lucid.test/drive.html'
  const files = ['drive.html', 'drive.js', 'drive-plate.js', 'ape-drive.json']
  await page.route('**/*', route => {
    const file = new URL(route.request().url()).pathname.slice(1)
    if (!files.includes(file)) return route.abort()
    return route.fulfill({ path: fileURLToPath(new URL(file, root)) })
  })
  const go = async url => {
    await page.goto(url)
    await page.waitForSelector('#frame:enabled', { timeout: 4500 })
  }
  for (const width of [390, 1160]) {
    await page.setViewportSize({ width, height: 900 })
    await go(entry)
    assert.equal(await page.locator('#results tr').count(), 8)
    assert.equal(await page.textContent('#status'), 'Support lost')
    assert.equal(await page.textContent('#pressure'), '0 N')
    await page.screenshot({ path: '/tmp/drive-' + width + '.png', fullPage: true })
    await page.click('[data-key=refit]')
    assert.equal(await page.textContent('#status'), 'Right hand loaded')
    assert.equal(await page.textContent('#pressure'), '1601 N')
    await page.click('#dip')
    assert.equal(await page.inputValue('#frame'), '14')
    await page.click('#chart')
    assert.equal(await page.inputValue('#frame'), '28')
    await page.locator('#frame').press('Home')
    await page.click('#play')
    await page.waitForFunction(() => document.getElementById('frame').valueAsNumber > 4)
    assert.equal(await page.textContent('#play'), 'Pause')
    await page.locator('#frame').press('End')
    assert.equal(await page.textContent('#play'), 'Replay')
    for (const id of ['fixed', 'short', 'knee', 'wrist', 'lower', 'together', 'wider', 'refit']) {
      await page.selectOption('#model', id)
      assert.equal(await page.getAttribute('#result-' + id, 'data-active'), 'true')
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      assert.equal(await page.inputValue('#frame'), '419')
    }
    await page.locator('#orbit').press('End')
    await page.click('#dip')
    await go(new URL(await page.getAttribute('#link', 'href'), entry).href)
    assert.equal(await page.inputValue('#orbit'), '65')
    assert.equal(await page.inputValue('#model'), 'refit')
    assert.equal(await page.inputValue('#frame'), '14')
    await page.locator('#plate').screenshot({path:'/tmp/drive-angle-' + width + '.png'})
    await go(entry + '?drive=constructor&frame=1000&view=-2')
    assert.equal(await page.inputValue('#frame'), '15')
    assert.equal(await page.inputValue('#model'), 'lower')
    await page.locator('#frame').evaluate(input => {
      input.value = 220
      input.dispatchEvent(new Event('input'))
    })
    await page.locator('#plate').screenshot({path:'/tmp/drive-lift-' + width + '.png'})
    assert.equal(await page.getAttribute('#film', 'download'), 'Crumb-the-other-hand.mp4')
    console.log(width, 'eight drives, chart, force dip, replay, angle, links and fallback')
  }
  assert.deepEqual(errors, [])
  if (frames) {
    mkdirSync(frames, { recursive: true })
    await page.evaluate(async () => {
      const { illustrate } = await import('./drive-plate.js')
      const { lifts } = await fetch('ape-drive.json').then(r => r.json())
      const rows = ['lower', 'refit'].map(id => lifts.find(r => r.id === id && r.poses))
      const canvas = (w, h) => {
        const c = document.createElement('canvas')
        c.width = w
        c.height = h
        return c.getContext('2d')
      }
      const ctx = canvas(1600, 900), plate = canvas(800, 570)
      function text(t, x, y, colour, font, align = 'left') {
        ctx.textAlign = align
        ctx.font = font
        ctx.fillStyle = colour
        ctx.fillText(t, x, y)
      }
      window.render = i => {
        // Slow the transfer, then show the rest of the recorded reach in real time.
        const tick = Math.min(419, Math.floor(i < 60 ? i * 14/60 :
          i < 120 ? 14 + (i - 60) / 12 : i < 150 ? 19 + (i - 120) * 11/30 : 30 + (i - 150) * 2))
        const cream = '#f2ebdb', green = '#6fe6c1', red = '#ff8867', ink = '#102832'
        ctx.fillStyle = cream
        ctx.fillRect(0, 0, 1600, 900)
        text('The other hand', 36, 70, ink, '54px Georgia')
        text('CRUMB   /   355 kg', 595, 62, '#546560', '22px monospace')
        text('LUCID GOOSE     +     SOUTH DOCK', 1560, 62, ink, '22px monospace', 'right')
        for (const [j, row] of rows.entries()) {
          const ox = j * 800
          const colour = row.loss[tick] ? red : green
          illustrate(plate, row, tick, .838, (j ? '55' : '40') + ' mm knee guide')
          ctx.drawImage(plate.canvas, ox, 100)
          ctx.fillStyle = '#081d28'
          ctx.fillRect(ox, 670, 800, 118)
          const start = Math.min(360, Math.max(0, tick - 30))
          const x = k => ox + 37 + (k - start) * 12.25
          const y = k => 749 - row.force[k] * .045
          ctx.fillStyle = '#557578'
          ctx.fillRect(ox + 37, 749, 723, 1)
          ctx.strokeStyle = colour
          ctx.lineWidth = 2.6
          ctx.beginPath()
          for (let k = start; k < start + 60; k++) ctx.lineTo(x(k), y(k))
          ctx.stroke()
          ctx.fillStyle = colour
          ctx.fillRect(x(tick) - 1, 668, 2, 84)
          ctx.beginPath()
          ctx.arc(x(tick), y(tick), 6, 0, Math.PI * 2)
          ctx.fill()
          text('RIGHT HAND    /    FORCE OVER ONE SECOND', ox + 37, 775, '#b0c9c7', '17px monospace')
          text(Math.round(row.force[tick]) + ' N', ox + 760, 775, colour, 'bold 21px monospace', 'right')
        }
        ctx.fillStyle = '#416069'
        ctx.fillRect(799, 100, 2, 688)
        const caption = i < 60 ? 'The left hand reaches for 35.5 kg. Watch the pressure under the right hand.' :
          i < 120 ? 'For 62.5 ms, the smaller guide leaves the right hand touching the ground with no support.' :
          tick < 180 ? 'The amber line follows the knee tendon. A larger guide gives the same muscle more leverage.' :
          tick < 360 ? 'Both grips hold. Only the larger guide kept the other hand loaded through this reach.' :
          'The larger guide passed 18 of 18 lifts. The smaller one passed 9.'
        text(caption, 800, 853, ink, '32px Georgia', 'center')
        return ctx.canvas.toDataURL('image/jpeg', .96).split(',')[1]
      }
    })
    for (let i = 0; i < 360; i++) {
      const data = await page.evaluate(n => window.render(n), i)
      writeFileSync(frames + '/' + String(i).padStart(4, '0') + '.jpg', Buffer.from(data, 'base64'))
    }
  }
} finally {
  await browser.close()
}
