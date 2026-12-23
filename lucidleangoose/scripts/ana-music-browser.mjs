// The sound of #ana?do=dance in the whole built app, with real time and real taps: node scripts/ana-music-browser.mjs
// SONG=<number>: the song of the long part (102: she follows it without a fault in rummage/tune-page/heard.cjs, so an error here is an error of the page). SITE_ROOT=<dist>, SECONDS=<length of the long part, 60>. The 3D picture is not drawn (software drawing is too slow for real time); the rest of the app runs.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { resolve, sep, extname } from 'node:path'
import { chromium } from 'playwright'
const root = resolve(process.env.SITE_ROOT || 'dist'), secs = +(process.env.SECONDS || 60), types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json', '.svg': 'image/svg+xml' }
const server = createServer((q, r) => { let f = resolve(root, '.' + decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (f === root) f += '/index.html'; if (!f.startsWith(root + sep) || !existsSync(f) || !statSync(f).isFile()) { r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': types[extname(f)] ?? 'application/octet-stream' }); r.end(readFileSync(f)) })
await new Promise((f) => server.listen(0, '127.0.0.1', f))
const executablePath = process.env.CHROMIUM || ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find((f) => existsSync(f))
const browser = await chromium.launch({ executablePath, args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true }), errors = []
  page.setDefaultTimeout(180000); page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 400)) })
  await page.addInitScript(() => {
    let current; Object.defineProperty(window, 'player', { get: () => current, set(p) { current = p; p.scale = 0.3 } })
    // every block of sound that the page starts, with its time
    window.starts = []; const begin = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (at) { window.starts.push([at, this.buffer.duration, this.buffer.numberOfChannels]); window.context = this.context; return begin.apply(this, arguments) }
    const end = AudioBufferSourceNode.prototype.stop; window.stopped = 0; AudioBufferSourceNode.prototype.stop = function () { window.stopped++; return end.apply(this, arguments) }
  })
  await page.goto(`http://localhost:${server.address().port}/index.html?renderer=webgpu#ana?do=dance`)
  await page.waitForFunction(() => window.ready && player.world.atlas?.ana?.state?.name === 'dance' && document.querySelector('#ana-play'))
  await page.evaluate(() => { const p = player; p.frame = () => {}; cancelAnimationFrame(p.loop); let last = performance.now(); window.pace = []; setInterval(() => { const now = performance.now(); pace.push(now - last); if (!p.paused) p.world.step(Math.min(0.1, (now - last) / 1000)); const a = p.world.atlas; a.onState?.(a.ana.state); last = now }, 16) })
  const wait = (t) => page.waitForTimeout(t * 1000), look = () => page.evaluate(() => {
    const d = player.world.atlas.ana.state, s = d.sound, t = s.truth; let holes = 0; for (let i = 1; i < starts.length; i++) if (Math.abs(starts[i][0] - starts[i - 1][0] - starts[i - 1][1]) > 1e-4) holes++
    // Her last expected beat against the nearest true beat, both on the audio clock, as the strip draws them (she looks ahead by the delay of the page). She may count at half or double speed.
    const h = s.history.at(-1), when = h && h[0] + s.delay - (h[5] - Math.floor(h[5])) / h[6], at = h && t.findLast((x) => x.at <= when), true_ = at && at.beat + (when - at.at) * at.bps, off = at && true_ - Math.round(true_)
    return { on: s.on, from: s.from, context: window.context?.state, says: d.says, delay_ms: Math.round(s.delay * 1000), tempo: s.tempo, slider: document.querySelector('#ana-tempo')?.value, hears: Math.round(d.beat.speed * 60), sure: d.beat.sure, off_ms: at && Math.round(off / at.bps * 1000), blocks: starts.length, sides: starts.at(-1)?.[2], holes, button: document.querySelector('#ana-play').textContent, slowest_ms: Math.round(Math.max(...pace.splice(0))), stopped }
  })
  const log = (name, x) => { console.log(name, JSON.stringify(x)); return x }, set = (id, v) => page.evaluate(([id, v]) => { const e = document.querySelector('#ana-' + id); e.value = v; (e.onchange ?? e.oninput)() }, [id, v])
  let x = log('before', await look()); assert.ok(!x.on && x.blocks === 0)
  await page.evaluate((n) => { player.world.atlas.ana.state.sound.wanted = n }, +(process.env.SONG || 102))
  await page.tap('#ana-play'); await wait(3); x = log('first tap', await look()); await page.evaluate(() => { player.world.atlas.ana.state.sound.wanted = null }); assert.ok(x.on && x.from === 'tune' && x.context === 'running' && x.sides === 2 && x.button === 'Stop')
  let near = 0, looks = 0; const offs = []; for (let t = 0; t < secs; t += 3) { await wait(3); x = await look(); if (t > 9) { looks++; offs.push(`${x.hears}/${x.tempo}:${x.off_ms > 0 ? '+' : ''}${x.off_ms}`); near += Math.abs(x.off_ms) < 90 } } log('after ' + secs + ' s', x); console.log(`beat shown near the true beat: ${near} of ${looks} looks. Song ${await page.evaluate(() => player.world.atlas.ana.state.sound.song)}, her tempo / true tempo : error in ms (+ = she is late): ${offs.join(' ')}`); if (!process.env.SONG) assert.ok(near >= looks - 1, 'the shown beat is not the beat that she hears'); assert.equal(x.holes, 0)
  await set('genre', '1'); await wait(9); x = log('funk', await look()); assert.ok(x.on && x.tempo >= 98 && x.tempo <= 109 && +x.slider === x.tempo && x.holes === 0)
  await page.tap('#ana-music'); await wait(5); x = log('new music', await look()); assert.ok(x.on && x.holes === 0)
  const pause = () => page.evaluate(() => document.querySelector('#play').click())
  await pause(); await wait(1); const p1 = await look(); await wait(2); const p2 = log('paused', await look()); assert.ok(p2.context === 'suspended' && p1.blocks === p2.blocks)
  await pause(); await wait(4); x = log('goes on', await look()); assert.ok(x.context === 'running' && x.blocks > p2.blocks && x.holes === 0)
  await page.tap('#ana-play'); await wait(1); x = log('stop', await look()); assert.ok(!x.on && x.context === 'suspended' && x.stopped > 0); const n = x.blocks; await wait(1.5); assert.equal((await look()).blocks, n)
  await page.tap('#ana-play'); await wait(6); x = log('second start', await look()); assert.ok(x.on && x.context === 'running' && x.holes <= 1 && x.sure > 0)
  await set('source', 'band'); await wait(0.3); assert.ok(!(await look()).on); await page.tap('#ana-play'); await wait(8); x = log('test band', await look()); assert.ok(x.on && x.from === 'band' && x.sides === 1)
  await set('source', 'tune'); await page.tap('#ana-play'); await wait(4); x = log('music again', await look()); assert.ok(x.on && x.from === 'tune' && x.sides === 2)
  assert.deepEqual(errors, []); console.log('passed')
} finally { await browser.close(); server.close() }
