// Test of the packed file as a user gets it: npm pack, install in an empty folder, Node, three bundlers, a CDN address
// (another origin) and headless Chromium with a real press; and the sound of the page's own player against the package.
//   CHROME=<chromium> PLAYWRIGHT=<folder of playwright> node test/pack.mjs <empty work folder> [name of a case]
import { execFileSync } from 'node:child_process'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'

const here = (p) => fileURLToPath(new URL(p, import.meta.url))
if (!process.argv[2]) throw new Error('usage: node test/pack.mjs <empty work folder> [case]')
const work = resolve(process.argv[2])
const only = process.argv[3]
const { name } = JSON.parse(readFileSync(here('../package.json')))
mkdirSync(work, { recursive: true })
const run = (cmd, args, cwd = work) => execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] })

// 1. Pack and install
const tgz = run('npm', ['pack', '--silent', '--pack-destination', work], here('..')).trim().split('\n').pop()
writeFileSync(work + '/package.json', '{"private":true,"type":"module"}')
run('npm', ['install', '--no-audit', '--no-fund', '--silent', './' + tgz, 'esbuild', 'vite', 'webpack', 'webpack-cli'])
console.log('installed', tgz, readdirSync(`${work}/node_modules/${name}/dist`).length, 'files in dist')

// 2. Node
writeFileSync(work + '/say.js', `import { synthesize } from '${name}'\nconst s = await synthesize('Hello there.', { voice: 'woman2' })\nconsole.log('node:', s.samples.constructor.name, s.samples.length, s.phones.map((p) => p.phone).join(' '))\n`)
process.stdout.write(run('node', ['say.js']))

// 3. The pages. test/case.js imports the scoped name; another name of the package goes in here.
for (const f of ['page.js', 'case.js']) writeFileSync(`${work}/${f}`, readFileSync(here(f), 'utf8').replace('@foafos/geckospeach', name))
const html = (head) => `<!doctype html><meta charset="utf-8"><title>test</title><body>${head}`
const site = (d, head) => (mkdirSync(`${work}/${d}`, { recursive: true }), writeFileSync(`${work}/${d}/index.html`, html(head)))
const map = (url) => `<script type="importmap">{"imports":{"${name}":"${url}"}}</script><script type="module" src="/case.js"></script>`
run('npx', ['esbuild', 'case.js', '--bundle', '--splitting', '--minify', '--format=esm', '--outdir=es', '--log-level=warning'])
site('es', '<script type="module" src="case.js"></script>')
writeFileSync(work + '/index.html', html('<script type="module" src="/case.js"></script>'))
run('npx', ['vite', 'build', '--outDir', 'vt', '--base', './', '--logLevel', 'error'])
run('npx', ['webpack', './case.js', '--mode', 'production', '-o', 'wp', '--stats', 'errors-only'])
site('wp', '<script src="main.js"></script>')

const TYPES = { html: 'text/html', js: 'text/javascript', json: 'application/json' }
const repo = here('../../../')
const serve = (cors, log = []) => {
  const s = createServer((q, r) => {
    const p = decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')
    log.push(p)
    try {
      const b = readFileSync(p.startsWith('/geckopeach/') ? repo + p : work + p)
      r.writeHead(200, { 'content-type': TYPES[p.split('.').pop()] || 'application/octet-stream', ...(cors ? { 'access-control-allow-origin': '*' } : {}) })
      r.end(b)
    } catch {
      r.writeHead(404)
      r.end()
    }
  }).listen(0)
  return { s, log, at: `http://localhost:${s.address().port}` }
}
const own = serve(false)
const cdn = serve(true)
site('same', map(`/node_modules/${name}/dist/index.js`))
site('cdn', map(`${cdn.at}/node_modules/${name}/dist/index.js`))
// The page's own player, against the package
writeFileSync(work + '/live.js', `import { NetVoice } from '/geckopeach/src/net-player.js'
import { synthesize, voices } from '${name}'
import { record, compare } from '/page.js'
document.body.innerHTML = '<button>Speak</button>'
document.querySelector('button').onclick = async () => {
  const out = [], TEXT = 'Hello there. She sells sea shells.'
  try {
    const ctx = new AudioContext({ sampleRate: 48000 })
    ctx.resume()
    const v = await NetVoice.create({ context: ctx, voice: 'man3' })
    await v.lexiconReady
    out.push({ state: ctx.state, rate: ctx.sampleRate })
    for (const { id, rate, pitch } of voices) {
      await v.setVoice(id)
      const y = await record(ctx, v.output, () => v.speak(TEXT, { rate, pitch }))
      out.push({ id, gaps: v.gaps, ...compare(y, (await synthesize(TEXT, { voice: id })).samples, 1.12) })
    }
  } catch (e) { out.push({ error: String(e && e.stack) }) }
  window.result = out
}
`)
site('live', map(`/node_modules/${name}/dist/index.js`).replace('/case.js', '/live.js'))

const req = createRequire(import.meta.url)
const { chromium } = req(process.env.PLAYWRIGHT || 'playwright')
const browser = await chromium.launch({ headless: true, ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ['--no-sandbox', '--autoplay-policy=user-gesture-required'] })
let bad = 0
const CASES = { same: '/same/?stop', worklet: `/same/?worklet=/node_modules/${name}/dist/worklet.js`, cdn: '/cdn/', esbuild: '/es/', vite: '/vt/', webpack: '/wp/', 'page of today': '/live/' }
for (const [k, path] of Object.entries(CASES)) {
  if (only && only !== k) continue
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => m.type() === 'error' && !/favicon/.test(m.location().url) && errors.push(m.text()))
  await page.goto(own.at + path)
  await page.click('button')
  await page.waitForFunction(() => window.result, null, { timeout: 120000 })
  const r = await page.evaluate(() => window.result)
  const said = r.filter((x) => x.id)
  const ok = !errors.length && r[0].state === 'running' && r[0].rate === 48000 && said.length === 2 && said.every((x) => x.diff < 1e-6 && x.peak > 0.05) && r.every((x) => !x.error && !(x.stopped > 2500))
  if (!ok) bad++
  console.log(ok ? 'ok  ' : 'FAIL', k.padEnd(14), JSON.stringify(ok ? r.slice(1) : r), errors.join(' | '))
  await page.close()
}
if (!cdn.log.some((p) => p.endsWith('words.js')) && !only) (bad++, console.log('FAIL: nothing came from the other origin'))
await browser.close()
own.s.close()
cdn.s.close()
process.exit(bad ? 1 : 0)
