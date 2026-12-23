// The clothes of Ana in a built app: node scripts/ana-dressed-check.mjs [app folder]
// She starts dressed. In a built page her underwear stays with skin and fat whatever the list, an address or an agent sets. "Skin" shows skin and underwear, "Dressed" gives the first picture
// back, the plain suit is gone, and an old address that names the suit still opens. Numbers only: this check saves no picture. Software WebGPU, small canvas. Exit code 1 when a rule is broken.
// The rules: src/engine/person-layers.js and shipped.js; the reason: skill body-layers.
import { existsSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { chromium } from 'playwright'
import { fromShort, setPart, toShort } from '../src/engine/compositor.js'
const root = resolve(process.argv[2] ?? 'app'), browser = await chromium.launch({ executablePath: ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find((f) => existsSync(f)), args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
const twice = new Set(), all = new Set(), sent = new Set(); let bad = 0; const check = (what, ok, more = '') => { console.log((ok ? 'ok    ' : 'WRONG ') + what + (more ? '  ' + more : '')); bad += !ok }
async function open(at, { block = null, search = '' } = {}) {
  const page = await browser.newPage({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true }), wrong = []; page.setDefaultTimeout(180000)
  page.on('pageerror', (e) => wrong.push(e.message)); page.on('console', (m) => m.type() === 'error' && wrong.push(m.text().slice(0, 200)))
  await page.route('**/*', (r) => { const u = new URL(r.request().url()), path = resolve(root, decodeURIComponent(u.pathname.slice(1))); sent.add(u.pathname); if (block?.test(u.pathname)) return r.abort(); return path.startsWith(root + sep) && existsSync(path) ? r.fulfill({ path }) : (wrong.push('no file ' + u.pathname), r.abort()) })
  await page.addInitScript(() => { let current; Object.defineProperty(window, 'player', { get: () => current, set(p) { current = p; p.scale = 0.2; p.paused = true; cancelAnimationFrame(p.loop) } })
    window.shaders = []; const make = GPUDevice.prototype.createShaderModule; GPUDevice.prototype.createShaderModule = function (d) { shaders.push([d.label ?? '', d.code]); return make.call(this, d) }
  })
  await page.goto('https://dressed.test/index.html?offscreen&renderer=webgpu' + search + at); await page.waitForFunction(() => window.ready && window.lucidGoose?.compositor?.tools)
  const read = () => page.evaluate(async () => {
    for (let i = 0; i < 2; i++) { player.last = null; player.stillFrame = null; player.frame(performance.now()); while (player.stage.busy || player.stage.pending) await new Promise((r) => setTimeout(r, 10)); await player.world.atlas.layersReady() }
    const l = lucidGoose.compositor.person('ana'), g = (id) => l.find((x) => x.id === id), c = (id) => g(id)?.clear ?? 0, u = g('underwear'), mm = (id) => (c(id) > 0 ? g(id).ops.push?.mm ?? 0 : 0)
    return { shirt: c('shirt'), trousers: c('trousers'), shoes: c('shoes'), skin: c('skin'), fat: c('fat'), underwear: u.clear, cut: !!u.ops.cut, blur: !!(u.ops.blur || u.ops.glow), push: u.ops.push?.mm ?? 0, bodyPush: Math.max(0, mm('skin'), mm('fat')), own: ['skin', 'fat'].some((id) => c(id) > 0 && (g(id).ops.blur || g(id).ops.glow)), suit: c('form'), drawn: player.world.atlas.ana.nodes.drawn ?? null, error: player.world.atlas.stats.layersError ?? null, stopped: !!player.suspended }
  })
  // In WGSL "--" and "++" are one sign each: "x--15." is a fault for a strict browser, but Chromium takes it as "x - -15.".
  const signs = async () => { for (const [label, code] of await page.evaluate(() => shaders)) { all.add(code); for (const m of code.replace(/\/\*[^]*?\*\//g, ' ').replace(/\/\/.*/g, ' ').matchAll(/.{0,40}(--|\+\+)\s*[\w.(].{0,30}/g)) twice.add(label + ': ' + m[0].trim()) } }
  // The dressed picture as numbers, to compare two of them in the page.
  const keep = (name) => page.evaluate((name) => { const c = player.outputCanvas; (window.kept ??= {})[name] = c.getContext('2d').getImageData(0, 0, c.width, c.height).data }, name)
  const differ = (a, b) => page.evaluate(([a, b]) => { const x = kept[a], y = kept[b]; let n = 0; for (let i = 0; i < x.length; i += 4) n += Math.max(Math.abs(x[i] - y[i]), Math.abs(x[i + 1] - y[i + 1]), Math.abs(x[i + 2] - y[i + 2])) > 8; return n / (x.length / 4) }, [a, b])
  return { page, wrong, read, signs, keep, differ, set: (parts) => page.evaluate((parts) => { for (const [id, op, v] of parts) lucidGoose.compositor.setPart('ana', id, op, v) }, parts), tool: (name, args) => page.evaluate(([name, args]) => lucidGoose.compositor.tools.call(name, args), [name, args]) }
}
const fine = (s) => !s.error && !s.stopped, dressed = (s) => fine(s) && s.shirt === 1 && s.trousers === 1 && s.shoes === 1 && s.skin === 1 && !s.suit
// The clothes are away; skin or fat is there with the whole underwear on it. A push of the body and a picture of its own (blur, glow) would go over the garment.
const bared = (s) => fine(s) && s.shirt === 0 && s.trousers === 0 && s.shoes === 0 && s.underwear === 1 && !s.cut && !s.blur && !s.own && s.push >= s.bodyPush && !s.suit && !!s.drawn?.underwear && !s.drawn.suit && (s.drawn.skin || s.drawn.fat), tell = (what, ok, s) => check(what, ok, ok ? '' : JSON.stringify(s))
for (const at of ['#ana', '#ana?do=push&view=whole', '#ana?do=dance']) { const a = await open(at), s = await a.read(); check('dressed at the start: ' + at, dressed(s) && !a.wrong.length, a.wrong.join(' | ')); await a.signs(); await a.page.close() }
const show = (clear, ...k) => k.map((id) => [id, 'show', { clear }]), bare = show(0, 'shirt', 'trousers', 'belt', 'shoes'), off = (...k) => show(0, ...k), CUT = ['underwear', 'cut', { axis: 'height', at: -1, keep: 'below' }], IN = ['underwear', 'push', { mm: -20 }], OUT = ['skin', 'push', { mm: 60 }]
const states = { 'nothing more': [], 'underwear away': off('underwear'), 'cut of the underwear': [CUT], 'underwear pushed in': [IN], 'underwear blurred': [['underwear', 'blur', { radius: 24 }]], 'skin pushed out': [OUT], 'skin blurred': [['skin', 'blur', { radius: 24 }]], 'skin with glow': [['skin', 'glow', { amount: 2 }]], 'fat only': off('skin'), 'fat blurred': [...off('skin'), ['fat', 'blur', { radius: 24 }]], 'fat pushed out': [...off('skin'), ['fat', 'push', { mm: 60 }]] }
const graph = (...parts) => parts.reduce((g, [id, op, v]) => setPart(g, 'ana', id, op, v), fromShort('main@person.finish')), worst = [...bare, CUT, IN, OUT, ...off('underwear')], short = toShort(graph(...worst))
{ // the list of layers and the tools for agents
  const a = await open('#ana?do=push&view=whole'); await a.read()
  await a.page.getByRole('button', { name: 'Layers', exact: true }).tap(); const press = async (k) => { await a.page.locator('#person-layers').getByRole('button', { name: 'Show from: ' + k }).tap(); return a.read() }
  // The first picture for the comparison is made with the list open and by the same button, so that the camera is the same.
  let s = await press('Dressed'); await a.read(); await a.keep('start'); s = await press('Skin'); tell('"Skin": skin and underwear, no suit', bared(s) && s.skin === 1, s)
  s = await press('Dressed'); await a.read(); await a.keep('again'); const part = await a.differ('start', 'again'); tell('"Dressed": all clothes', dressed(s), s); check('"Dressed" gives the same picture before and after', part < 0.005, (100 * part).toFixed(2) + ' % of the points differ by more than 8 levels')
  await a.set(bare); for (const [name, parts] of Object.entries(states)) { await a.set(parts); s = await a.read(); tell('underwear stays, by the list: ' + name, bared(s), s); await a.set(parts.map(([id, op]) => [id, op, null])); await a.set(bare) }
  let said; for (const [layer, operation, values] of worst) said = await a.tool('set_person_layer', { layer, operation, values }); s = await a.read(); tell('underwear stays, tool set_person_layer', bared(s) && said.clear === 1, s)
  for (const [name, args] of [['short form', { short }], ['graph', { graph: graph(...worst) }]]) { await a.tool('set_compositor', { preset: 'default' }); await a.tool('set_compositor', args); s = await a.read(); tell('underwear stays, tool set_compositor, ' + name, bared(s), s) }
  check('no error on the page', !a.wrong.length, a.wrong.join(' | ')); await a.signs(); await a.page.close()
}
const comp = (short) => '#ana?do=push&view=whole&comp=' + encodeURIComponent(short)
for (const [name, at, more] of [['after #', comp(short), {}], ['before #', '#ana?do=push&view=whole', { search: '&comp=' + encodeURIComponent(short) }]]) { const a = await open(at, more), s = await a.read(); tell('underwear stays, address with comp= ' + name, bared(s) && !a.wrong.length, { ...s, wrong: a.wrong }); await a.signs(); await a.page.close() }
{ // Without the file of the underwear neither skin nor fat of the body is in the picture (nodes.drawn: what the picture draws).
  const a = await open('#ana?do=push&view=whole', { block: /ana-underwear[^/]*\.bin$/ }); await a.read(); await a.set(bare)
  for (const [name, parts] of [['skin', []], ['fat only', off('skin')]]) { await a.set(parts); await a.read(); const s = await a.read(); tell('without the file of the underwear: no ' + name, !!s.drawn && !s.drawn.skin && !s.drawn.fat && !s.drawn.suit && !s.stopped, s) }
  await a.signs(); await a.page.close()
}
for (const old of ['P.ana.form:c1.shirt:c0.trousers:c0.shoes:c0~main@person.finish', 'P.ana.form:c0.shirt:c0~main@person.finish', 'P.ana.form:q.shirt:c0.trousers:c0.shoes:c0~main@person.finish']) { const a = await open(comp(old)), s = await a.read(); tell('an old address with the suit opens: ' + old.slice(0, 40), fine(s) && !s.suit && !s.drawn?.suit && !a.wrong.length, { ...s, wrong: a.wrong }); await a.signs(); await a.page.close() }
const suit = [...sent].filter((f) => /ana-suit/.test(f)); check('the file of the suit is not asked for', !suit.length, suit.join(' '))
check('no double sign in ' + all.size + ' shaders', all.size > 10 && !twice.size, [...twice].slice(0, 12).join(' | '))
await browser.close(); console.log(bad ? bad + ' failed' : 'all passed'); process.exitCode = +!!bad
