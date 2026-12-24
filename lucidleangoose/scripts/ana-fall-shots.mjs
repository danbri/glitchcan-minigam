// Pictures of a fall in the balance task, with a fixed clock: node scripts/ana-fall-shots.mjs <app folder> <out folder> <width x height> '<name>|<push N·s>|<x,z>|<seconds, seconds, ...>|<yaw, pitch, distance>' ...
// After the push she falls and lies; the last word can be 'stop' (a fault on purpose, then Stand up) or 'faint'. Software WebGPU, one browser at a time.
import { existsSync, mkdirSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { chromium } from 'playwright'
const [folder, out, size, ...shots] = process.argv.slice(2), root = resolve(folder), [w, h] = size.split('x').map(Number); mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ executablePath: ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find((f) => existsSync(f)), args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader'] })
try {
  for (const shot of shots) {
    const [name, push, way, times, view, last] = shot.split('|'), page = await browser.newPage({ viewport: { width: w, height: h } }), errors = []
    page.setDefaultTimeout(300000); page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 400)))
    await page.route('**/*', (r) => { const u = new URL(r.request().url()), p = resolve(root, decodeURIComponent(u.pathname.slice(1))); return u.hostname === 'localhost' && p.startsWith(root + sep) && existsSync(p) ? r.fulfill({ path: p }) : r.abort() })
    await page.addInitScript(() => { let c; Object.defineProperty(window, 'player', { get: () => c, set(p) { c = p; p.scale = 1; p.paused = true; cancelAnimationFrame(p.loop) } }) })
    await page.goto('http://localhost:1/index.html?offscreen&renderer=webgpu#ana?do=push'); await page.waitForFunction(() => window.ready || !document.querySelector('#error').hidden)
    await page.addStyleTag({ content: 'body *{visibility:hidden!important} canvas{visibility:visible!important}' }) // only the picture
    const draw = () => page.evaluate(async () => { player.world.step(0); player.last = null; player.stillFrame = null; player.frame(performance.now()); while (player.stage.busy || player.stage.pending) await new Promise((r) => setTimeout(r, 4)); await player.stage.device.queue.onSubmittedWorkDone() })
    const go = (n) => page.evaluate((n) => { for (let i = 0; i < n; i++) player.world.step(1 / 60) }, n)
    const look = () => page.evaluate(([yaw, pitch, r]) => { const c = player.camera.position, t = player.controls.target, a = player.world.atlas.ana.pivot('body'); t.set(a[0], Math.max(0.12, a[1] * 0.8), a[2]); c.set(t.x + r * Math.cos(pitch) * Math.cos(yaw), t.y + r * Math.sin(pitch), t.z + r * Math.cos(pitch) * Math.sin(yaw)); player.camera.lookAt(t) }, view.split(',').map(Number))
    const says = () => page.evaluate(() => [document.querySelector('#place')?.textContent, player.world.atlas.ana.state?.says ?? ''].join(' / '))
    await go(60); if (last === 'faint') await page.evaluate(() => player.world.atlas.ana.state.settings.find((s) => s.id === 'limp').run()); else await page.evaluate(([n, d]) => player.world.atlas.ana.push(n, d), [+push, way.split(',').map(Number)])
    let at = 0; for (const [i, t] of times.split(',').map(Number).entries()) { await go(Math.round((t - at) * 60)); at = t; await look(); await draw(); await look(); await draw(); await page.screenshot({ path: `${out}/${name}-${i}.png` }) }
    if (last === 'stop') { await page.evaluate(() => player.world.atlas.ana.state.fail()); await go(30); console.log(name, 'after the stop:', await says()); await page.evaluate(() => player.world.atlas.ana.state.again()); await go(90); console.log(name, 'after Stand up:', await says()); await look(); await draw(); await page.screenshot({ path: `${out}/${name}-up.png` }) }
    console.log(name, await says(), errors.slice(0, 4).join(' | ')); await page.close()
  }
} finally { await browser.close() }
