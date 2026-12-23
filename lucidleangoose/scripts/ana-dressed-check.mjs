// Is Ana dressed at the start of a built app, and does her underwear stay with skin and fat whatever a person, an address or an agent sets? node scripts/ana-dressed-check.mjs [app folder]
// Numbers only: this check saves no picture. Software WebGPU, small canvas. Exit code 1 when a rule is broken. The rules: src/engine/person-layers.js; the reason: skill body-layers.
import { existsSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { chromium } from 'playwright'
import { fromShort, setPart, toShort } from '../src/engine/compositor.js'
const root = resolve(process.argv[2] ?? 'app'), browser = await chromium.launch({ executablePath: ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find((f) => existsSync(f)), args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
const twice = new Set(), all = new Set(); let bad = 0; const check = (what, ok, more = '') => { console.log((ok ? 'ok    ' : 'WRONG ') + what + (more ? '  ' + more : '')); bad += !ok }
async function open(at, { block = null, search = '' } = {}) {
  const page = await browser.newPage({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true }), wrong = []; page.setDefaultTimeout(180000)
  page.on('pageerror', (e) => wrong.push(e.message)); page.on('console', (m) => m.type() === 'error' && wrong.push(m.text().slice(0, 200)))
  await page.route('**/*', (r) => { const u = new URL(r.request().url()), path = resolve(root, decodeURIComponent(u.pathname.slice(1))); if (block?.test(u.pathname)) return r.abort(); return path.startsWith(root + sep) && existsSync(path) ? r.fulfill({ path }) : (wrong.push('no file ' + u.pathname), r.abort()) })
  await page.addInitScript(() => { let current; Object.defineProperty(window, 'player', { get: () => current, set(p) { current = p; p.scale = 0.2; p.paused = true; cancelAnimationFrame(p.loop) } })
    window.shaders = []; const make = GPUDevice.prototype.createShaderModule; GPUDevice.prototype.createShaderModule = function (d) { shaders.push([d.label ?? '', d.code]); return make.call(this, d) }
  })
  await page.goto('https://dressed.test/index.html?offscreen&renderer=webgpu' + search + at); await page.waitForFunction(() => window.ready && window.lucidGoose?.compositor?.tools)
  const read = () => page.evaluate(async () => {
    for (let i = 0; i < 2; i++) { player.last = null; player.stillFrame = null; player.frame(performance.now()); while (player.stage.busy || player.stage.pending) await new Promise((r) => setTimeout(r, 10)); await player.world.atlas.layersReady() }
    const l = lucidGoose.compositor.person('ana'), g = (id) => l.find((x) => x.id === id), c = (id) => g(id).clear, u = g('underwear'), mm = (id) => (c(id) > 0 ? g(id).ops.push?.mm ?? 0 : 0)
    return { shirt: c('shirt'), trousers: c('trousers'), shoes: c('shoes'), skin: c('skin'), fat: c('fat'), underwear: u.clear, cut: !!u.ops.cut, blur: !!(u.ops.blur || u.ops.glow), push: u.ops.push?.mm ?? 0, bodyPush: Math.max(0, mm('skin'), mm('fat')), own: ['skin', 'fat'].some((id) => c(id) > 0 && (g(id).ops.blur || g(id).ops.glow)), state: u.state, drawn: player.world.atlas.ana.nodes.drawn ?? null, error: player.world.atlas.stats.layersError ?? null, stopped: !!player.suspended }
  })
  // In WGSL "--" and "++" are one sign each: "x--15." is a fault for a strict browser, but Chromium takes it as "x - -15.".
  const signs = async () => { for (const [label, code] of await page.evaluate(() => shaders)) { all.add(code); for (const m of code.replace(/\/\*[^]*?\*\//g, ' ').replace(/\/\/.*/g, ' ').matchAll(/.{0,40}(--|\+\+)\s*[\w.(].{0,30}/g)) twice.add(label + ': ' + m[0].trim()) } }
  return { page, wrong, read, signs, set: (parts) => page.evaluate((parts) => { for (const [id, op, v] of parts) lucidGoose.compositor.setPart('ana', id, op, v) }, parts), tool: (name, args) => page.evaluate(([name, args]) => lucidGoose.compositor.tools.call(name, args), [name, args]) }
}
// A picture of its own (blur, glow) for skin or fat goes over the garment.
const locked = (s) => s.underwear === 1 && !s.cut && !s.blur && !s.own && s.push >= s.bodyPush && !!s.drawn?.underwear && !s.drawn.suit && !s.error && !s.stopped, tell = (name, s, more = true) => check('underwear stays, clothes away: ' + name, locked(s) && more && s.shirt === 0 && s.trousers === 0, locked(s) ? '' : JSON.stringify(s))
for (const at of ['#ana', '#ana?do=push&view=whole', '#ana?do=dance']) { const a = await open(at), s = await a.read(); check('dressed at the start: ' + at, s.shirt === 1 && s.trousers === 1 && s.shoes === 1 && s.underwear === 1 && !a.wrong.length, a.wrong.join(' | ')); await a.signs(); await a.page.close() }
const off = (...k) => k.map((id) => [id, 'show', { clear: 0 }]), bare = off('shirt', 'trousers', 'belt', 'shoes', 'form'), CUT = ['underwear', 'cut', { axis: 'height', at: -1, keep: 'below' }], IN = ['underwear', 'push', { mm: -20 }], OUT = ['skin', 'push', { mm: 60 }]
const states = { 'nothing more': [], 'underwear away': off('underwear'), 'cut of the underwear': [CUT], 'underwear pushed in': [IN], 'underwear blurred': [['underwear', 'blur', { radius: 24 }]], 'skin pushed out': [OUT], 'skin blurred': [['skin', 'blur', { radius: 24 }]], 'skin with glow': [['skin', 'glow', { amount: 2 }]], 'fat only': off('skin'), 'fat blurred': [...off('skin'), ['fat', 'blur', { radius: 24 }]], 'fat pushed out': [...off('skin'), ['fat', 'push', { mm: 60 }]] }
const graph = (...parts) => parts.reduce((g, [id, op, v]) => setPart(g, 'ana', id, op, v), fromShort('main@person.finish')), short = toShort(graph(...bare, CUT, IN, OUT, ...off('underwear')))
{ // the list of layers and the tools for agents
  const a = await open('#ana?do=push&view=whole'); await a.set(bare)
  for (const [name, parts] of Object.entries(states)) { await a.set(parts); tell(name, await a.read()); await a.set(parts.map(([id, op]) => [id, op, null])); await a.set(bare) }
  const said = []; for (const [layer, operation, values] of [...bare, CUT, IN, OUT, ...off('underwear')]) said.push(await a.tool('set_person_layer', { layer, operation, values })); tell('tool set_person_layer', await a.read(), said.at(-1).clear === 1)
  await a.tool('set_compositor', { preset: 'default' }); await a.tool('set_compositor', { short }); tell('tool set_compositor, short form', await a.read())
  await a.tool('set_compositor', { preset: 'default' }); await a.tool('set_compositor', { graph: graph(...bare, CUT, IN, OUT, ...off('underwear')) }); tell('tool set_compositor, graph', await a.read())
  check('no error on the page', !a.wrong.length, a.wrong.join(' | ')); await a.signs(); await a.page.close()
}
for (const [name, at, more] of [['address, comp= after #', '#ana?do=push&view=whole&comp=' + encodeURIComponent(short), {}], ['address, comp= before #', '#ana?do=push&view=whole', { search: '&comp=' + encodeURIComponent(short) }]]) { const a = await open(at, more); tell(name, await a.read(), !a.wrong.length); if (a.wrong.length) console.log('      ' + a.wrong.join(' | ')); await a.signs(); await a.page.close() }
{ // When the file of the underwear does not come, the plain suit is there in place of skin and fat (nodes.drawn: what the picture draws).
  const a = await open('#ana?do=push&view=whole', { block: /ana-underwear[^/]*\.bin$/ }); await a.read(); await a.set(bare)
  for (const [name, parts] of [['skin', []], ['fat only', off('skin')]]) { await a.set(parts); await a.read(); const s = await a.read(), d = s.drawn; check('without the file of the underwear: suit, no ' + name, !!d && d.suit && !d.skin && !d.fat && !s.stopped, JSON.stringify(d)) }
  await a.signs(); await a.page.close()
}
check('no double sign in ' + all.size + ' shaders', all.size > 10 && !twice.size, [...twice].slice(0, 6).join(' | '))
await browser.close(); console.log(bad ? bad + ' failed' : 'all passed'); process.exitCode = +!!bad
