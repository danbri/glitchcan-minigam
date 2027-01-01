// The page in Chromium at 390 pixels.   NODE_PATH=$(npm root -g) node page-test.mjs <page folder> <folder for screenshots>
import { createRequire } from 'node:module'
import { createServer } from 'node:http'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
const { chromium } = createRequire(process.env.NODE_PATH + '/x.js')('playwright')
const [folder, shots] = process.argv.slice(2)
const seen = []
const server = createServer((q, r) => {
  const name = new URL(q.url, 'http://x').pathname.slice(1) || 'index.html'
  seen.push(name)
  if (!existsSync(folder + '/' + name)) return r.writeHead(404).end()
  const body = readFileSync(folder + '/' + name)
  const head = { 'content-type': name.endsWith('mp3') ? 'audio/mpeg' : 'text/html; charset=utf-8', 'accept-ranges': 'bytes' }
  const range = /bytes=(\d+)-(\d*)/.exec(q.headers.range ?? '')
  if (!range) return r.writeHead(200, { ...head, 'content-length': body.length }).end(body)
  const [a, b] = [+range[1], range[2] ? +range[2] : body.length - 1]
  r.writeHead(206, { ...head, 'content-range': `bytes ${a}-${b}/${body.length}`, 'content-length': b - a + 1 }).end(body.subarray(a, b + 1))
}).listen(0)
const url = `http://127.0.0.1:${server.address().port}/`
const exe = ['/opt/pw-browsers/chromium', ...readdirSync('/opt/pw-browsers').filter((f) => /^chromium-/.test(f)).map((f) => `/opt/pw-browsers/${f}/chrome-linux/chrome`), ...readdirSync('/opt/pw-browsers').filter((f) => /^chromium-/.test(f)).map((f) => `/opt/pw-browsers/${f}/chrome-linux64/chrome`)].find((f) => existsSync(f) && !f.endsWith('chromium')) ?? '/opt/pw-browsers/chromium'
const browser = await chromium.launch({ executablePath: exe, args: ['--no-sandbox'] })
let bad = 0
const ok = (name, good, more = '') => { bad += !good; console.log(good ? 'ok  ' : 'BAD ', name, more) }
for (const scheme of ['light', 'dark']) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, colorScheme: scheme, permissions: ['clipboard-read', 'clipboard-write'] })
  const page = await context.newPage()
  const faults = []
  page.on('console', (m) => m.type() === 'error' && faults.push(m.text()))
  page.on('pageerror', (e) => faults.push(e.message))
  await page.goto(url)
  await page.screenshot({ path: `${shots}/${scheme}.png`, fullPage: true })
  ok(scheme + ' no sideways scroll', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  if (scheme === 'dark') { ok('dark: no faults', !faults.length, faults.join('; ')); await context.close(); continue }
  const small = await page.evaluate(() => [...document.querySelectorAll('button, .answers label')].map((e) => e.getBoundingClientRect()).filter((r) => r.width < 48 || r.height < 48).length)
  ok('all targets 48 pixels or more', !small)
  const plays = page.locator('.play')
  ok('18 players, 24 answers', (await plays.count()) === 18 && (await page.locator('input[type=radio]').count()) === 24)
  let all = 0
  for (let k = 0; k < 18; k++) {
    await plays.nth(k).tap()
    await page.waitForFunction(() => player.currentTime > 0.05 && !player.paused, null, { timeout: 5000 }).then(() => all++, () => {})
    if ((await page.locator('.play[aria-pressed=true]').count()) !== 1) ok('one clip at a time', false, k)
  }
  ok('every clip plays, one at a time', all === 18, all)
  await plays.nth(17).tap()
  ok('a second tap stops it', await page.evaluate(() => player.paused) && !(await page.locator('.play[aria-pressed=true]').count()))
  await plays.nth(0).tap()
  await page.waitForFunction(() => now === null, null, { timeout: 8000 }).then(() => ok('at the end the button goes back', true), () => ok('at the end the button goes back', false))
  ok('text before any answer', (await page.inputValue('#answer')) === 'ME1: ? ? ? ? ? ?')
  const want = ['A', 'C', '-', 'B', 'B', 'A']
  for (const [i, v] of want.entries()) await page.locator(`label:has(input[name=q${i + 1}][value="${v}"])`).tap()
  ok('text', (await page.inputValue('#answer')) === 'ME1: A C - B B A', await page.inputValue('#answer'))
  await page.fill('#wrong', 'clip 2 B:\n too  fast')
  await page.tap('#copy')
  await page.waitForFunction(() => state.textContent)
  ok('copied', (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r/g, '') === 'ME1: A C - B B A\nWrong: clip 2 B: too fast', await page.textContent('#state'))
  await page.screenshot({ path: `${shots}/end.png` })
  await page.reload()
  ok('answers stay after a reload', (await page.inputValue('#answer')) === 'ME1: A C - B B A\nWrong: clip 2 B: too fast' && (await page.locator('input:checked').count()) === 6)
  // keyboard
  await page.evaluate(() => { localStorage.clear() }); await page.reload()
  await page.keyboard.press('Tab')
  ok('the first Tab goes to the first clip', (await page.evaluate(() => document.activeElement.ariaLabel)) === 'Play clip A of question 1')
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => !player.paused && player.currentTime > 0, null, { timeout: 5000 }).then(() => ok('Enter plays', true), () => ok('Enter plays', false))
  for (let k = 0; k < 3; k++) await page.keyboard.press('Tab')
  await page.keyboard.press('ArrowDown')
  ok('arrow keys choose an answer', /^ME1: [BC-] /.test(await page.inputValue('#answer')), await page.inputValue('#answer'))
  const names = await page.evaluate(() => [...document.querySelectorAll('fieldset')].every((f) => f.querySelector('legend')) && [...document.querySelectorAll('textarea')].every((t) => t.labels.length))
  ok('groups and fields have names', names)
  for (const [w, size] of [[320, '100%'], [390, '200%']]) { await page.setViewportSize({ width: w, height: 800 }); await page.evaluate((s) => { document.documentElement.style.fontSize = s }, size); ok(`no sideways scroll at ${w} pixels, text ${size}`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)) }
  ok('no faults in the console', !faults.length, faults.join('; '))
  await context.close()
  // storage refused
  const c2 = await browser.newContext({ viewport: { width: 390, height: 844 } }); const p2 = await c2.newPage(); const f2 = []; p2.on('pageerror', (e) => f2.push(e.message))
  await p2.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('no storage') } }))
  await p2.goto(url); await p2.check('input[name=q1][value=B]'); ok('works without storage', (await p2.inputValue('#answer')) === 'ME1: B ? ? ? ? ?' && !f2.length, f2.join()); await c2.close()
}
const html = readFileSync(folder + '/index.html', 'utf8')
ok('the page does not name or load the key', !/key/i.test(html.replace(/keyboard/gi, '')) && !seen.includes('key.json'))
ok('the only files: page and clips', seen.every((n) => n === 'index.html' || /^clips\/q[1-6]-[abc]\.mp3$/.test(n)), [...new Set(seen.filter((n) => !/^clips|^index/.test(n)))].join())
await browser.close(); server.close(); console.log(bad ? bad + ' BAD' : 'all passed')
