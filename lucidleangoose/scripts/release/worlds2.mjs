// node worlds.mjs <app dir> : opens each world of the app in WebGPU, says ready, first drawn frame, console errors
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright')
import { existsSync } from 'node:fs'; import { resolve } from 'node:path'
const root = resolve(process.argv[2]), routes = process.argv.slice(3)
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox','--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan'] })
for (const hash of routes) {
  const p = await b.newPage({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true }); const errors = [], missing = []
  p.on('pageerror', (e) => errors.push('PAGE ' + String(e.stack || e).slice(0, 260))); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 200)) })
  await p.route('**/*', (r) => { const u = new URL(r.request().url()), f = resolve(root, decodeURIComponent(u.pathname.slice(1)) || 'index.html'); const ok = u.hostname === 'ana.test' && existsSync(f); if (!ok) missing.push(u.pathname.slice(-60)); return ok ? r.fulfill({ path: f }) : r.abort() })
  const t = Date.now(); let ready = null
  try { await p.goto('https://ana.test/index.html?offscreen&renderer=webgpu' + hash); await p.waitForFunction(() => window.ready, null, { timeout: 75000 }); ready = Date.now() - t; await p.waitForTimeout(1500) } catch (e) { errors.push('TIMEOUT ' + String(e).slice(0, 100)) }
  const s = await p.evaluate(() => ({ h: document.querySelector('h1')?.textContent, err: document.querySelector('#error')?.hidden ? '' : document.querySelector('#error')?.textContent.slice(0, 160), hash: location.hash, nodes: !!document.querySelector('#node-editor')?.open })).catch(() => ({}))
  console.log(JSON.stringify({ hash, ready, ...s, errors: [...new Set(errors)].slice(0, 4), missing: [...new Set(missing)].slice(0, 3) })); await p.close()
}
await b.close()
