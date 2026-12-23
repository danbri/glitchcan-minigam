// The dressed mesh of Ana in the rest pose: node scripts/garments/mesh.mjs <lucidleangoose folder> <out.json>
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url), { chromium } = require('/opt/node-tools/node_modules/playwright'), root = resolve(process.argv[2], '..')
const shell = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell', b = await chromium.launch({ executablePath: shell, args: ['--no-sandbox'] }), page = await b.newPage(); page.on('pageerror', (e) => console.log('ERROR', e.message)); page.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 300)))
const mime = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm' }
await page.route('**/*', (r) => { const u = new URL(r.request().url()), f = join(root, decodeURIComponent(u.pathname)); if (u.pathname === '/page') return r.fulfill({ body: '<p>', contentType: 'text/html' }); if (!existsSync(f)) return r.fulfill({ status: 404 }); r.fulfill({ body: readFileSync(f), contentType: mime[extname(f)] ?? 'application/octet-stream' }) })
await page.goto('https://ana.test/page')
const out = await page.evaluate(async () => { const at = '/lucidleangoose/', F = await import(at + 'docs/studies/rummage/figure.js'), { PEOPLE } = await import(at + 'docs/studies/rummage/people.js'), who = PEOPLE[0]
  const ana = (await WebAssembly.instantiate(await (await fetch(at + 'docs/studies/ana-push/ana.wasm')).arrayBuffer(), {})).instance.exports; ana.ana_who(0); ana.ana_stand(1); const rest = Array.from({ length: 17 }, (_, b) => [0, 1, 2].map((k) => ana.ana_rest(b, k)))
  const m = await F.figure(who, rest), a = m.userData; return { len: who.len, rest, n: a.n, sewn: a.sewn, lists: a.lists.map(([l, t]) => [l, t.length]), index: Array.from(m.geometry.index.array), ...Object.fromEntries(['pos', 'nor', 'part', 'arm', 'flesh', 'bone', 'wt', 'hem'].map((k) => [k, Array.from(a[k], (v) => +v.toFixed(6))])) } })
writeFileSync(process.argv[3], JSON.stringify(out)); console.log(out.n, out.len, out.sewn, JSON.stringify(out.lists), JSON.stringify(out.rest.slice(0, 17).map((r) => r.map((v) => +(v * out.len).toFixed(3))))); await b.close()
