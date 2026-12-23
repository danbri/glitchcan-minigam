// Does the built app start? node scripts/start-built.mjs <app folder> ["#ana?do=push&view=whole" ...]   Software WebGPU, about 5 s for each address. For the release run: a circle of imports
// stops only the built app, not the Node tests (tests/ana-imports.test.js finds the circles that we know how to find). Exit code 1 when a page shows an error or misses a file.
import { existsSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { chromium } from 'playwright'
const [folder, ...list] = process.argv.slice(2), root = resolve(folder ?? 'app'); if (!existsSync(root + '/index.html')) { console.error('Give the folder of a build'); process.exit(2) }
const browser = await chromium.launch({ executablePath: ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find((f) => existsSync(f)), args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
for (const at of list.length ? list : ['#ana?do=push&view=whole', '#ana?do=push&view=whole&panel=person']) {
  const page = await browser.newPage({ viewport: { width: 390, height: 780 } }), wrong = []; page.on('pageerror', (e) => wrong.push(e.message)); page.on('console', (m) => m.type() === 'error' && wrong.push(m.text().slice(0, 300)))
  await page.route('**/*', (r) => { const u = new URL(r.request().url()), path = resolve(root, decodeURIComponent(u.pathname.slice(1))); return path.startsWith(root + sep) && existsSync(path) ? r.fulfill({ path }) : (wrong.push('no file ' + u.pathname), r.abort()) })
  await page.goto('http://localhost:1/index.html?offscreen&renderer=webgpu' + at)
  await page.waitForFunction(() => window.ready || !document.querySelector('#error').hidden, null, { timeout: 180000 }).catch(() => wrong.push('not ready after 3 minutes'))
  const seen = await page.evaluate(() => ({ error: document.querySelector('#error').hidden ? '' : document.querySelector('#error').textContent.slice(0, 300), world: !!window.player?.world })); if (seen.error) wrong.push(seen.error); if (!seen.world) wrong.push('no world')
  console.log((wrong.length ? 'WRONG ' : 'starts ') + at + ' ' + wrong.join(' | ')); if (wrong.length) process.exitCode = 1; await page.close()
}
await browser.close()
