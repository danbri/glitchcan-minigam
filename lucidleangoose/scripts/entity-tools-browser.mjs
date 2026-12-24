// The entity tools on the built app, through a stand-in for the browser's WebMCP, WebGPU in software:
// SITE_ROOT=<dist> CAPTURE=<folder> node scripts/entity-tools-browser.mjs [dragon fox gull crumble sparring ana]
// One character of each kind: list, select, anatomy sheet, layers, tree value, undo, camera, pictures. Ana stays dressed.
import assert from 'node:assert/strict'
import { existsSync, writeFileSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { chromium } from 'playwright'

const root = resolve(process.env.SITE_ROOT || 'dist'), origin = 'https://goose.test'
const executablePath = process.env.CHROMIUM || ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find((f) => existsSync(f))
const CASES = {
  dragon: { id: 'squibb', hash: '#dragon' },
  fox: { id: 'fox', hash: '#fox' },
  gull: { id: 'gull', hash: '#gull' },
  crumble: { id: 'crumble', hash: '#crumble', solver: true },
  sparring: { id: 'silverFox', hash: '#sparring', solver: true },
  ana: { id: 'ana', hash: '#ana?view=whole', solver: true },
}
const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(CASES)
const browser = await chromium.launch({ executablePath, args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
let failed = 0
try {
  for (const name of names) {
    const { id, hash, solver } = CASES[name], page = await browser.newPage({ viewport: { width: 640, height: 480 } }), errors = []
    page.setDefaultTimeout(240000)
    page.on('pageerror', (e) => errors.push(e.stack || e.message))
    await page.route('**/*', (r) => { const u = new URL(r.request().url()), p = resolve(root, decodeURIComponent(u.pathname.slice(1))); return u.origin === origin && p.startsWith(root + sep) && existsSync(p) ? r.fulfill({ path: p }) : r.abort() })
    await page.addInitScript(() => {
      const tools = (window.pageTools = new Map())
      window.toolManager = { registerTool(t, { signal }) { tools.set(t.name, t); signal?.addEventListener('abort', () => tools.delete(t.name)) } }
      let current; Object.defineProperty(window, 'player', { get: () => current, set(p) { current = p; p.scale = 0.4 } })
    })
    const use = (tool, args = {}) => page.evaluate(([t, a]) => pageTools.get(t).execute(a), [tool, args])
    const ok = async (tool, args) => { const r = await use(tool, args); assert.ok(!r.isError, tool + ' ' + JSON.stringify(args ?? {}) + ': ' + r.structuredContent?.error); return r.structuredContent }
    const no = async (tool, args, why) => { const r = await use(tool, args); assert.ok(r.isError, tool + ' was not refused'); assert.match(r.structuredContent.error, why) }
    const picture = async (args, save) => {
      const t0 = Date.now(), r = await use('capture_view', args); assert.ok(!r.isError, 'capture_view: ' + r.structuredContent?.error)
      const image = r.content.find((c) => c.type === 'image'); assert.ok(image?.data.length > 2000); assert.equal(image.mimeType, args.format === 'png' ? 'image/png' : 'image/jpeg'); assert.equal(r.structuredContent.image, undefined)
      const { spread } = await page.evaluate(async ([d, m]) => { const i = new Image(); i.src = 'data:' + m + ';base64,' + d; await i.decode(); const c = document.createElement('canvas'); c.width = 64; c.height = 48; const g = c.getContext('2d'); g.drawImage(i, 0, 0, 64, 40); const p = g.getImageData(0, 0, 64, 36).data; let lo = 255, hi = 0; for (let k = 0; k < p.length; k += 4) { const v = p[k] + p[k + 1] + p[k + 2]; lo = Math.min(lo, v / 3); hi = Math.max(hi, v / 3) } return { spread: hi - lo } }, [image.data, image.mimeType])
      assert.ok(spread > 12, 'the picture is empty: ' + spread)
      if (save && process.env.CAPTURE) writeFileSync(resolve(process.env.CAPTURE, name + '-' + save + (args.format === 'png' ? '.png' : '.jpg')), Buffer.from(image.data, 'base64'))
      console.log('  picture', JSON.stringify(args), r.structuredContent.width + 'x' + r.structuredContent.height, Date.now() - t0, 'ms')
      return r.structuredContent
    }
    const step = async (what, f) => { try { await f(); console.log('  ok', what) } catch (e) { failed++; console.log('  FAILED', what, '-', String(e.message).slice(0, 700)) } }
    await page.goto(origin + '/index.html?offscreen&renderer=webgpu' + hash)
    await page.waitForFunction(() => window.ready || !document.querySelector('#error').hidden)
    console.log('==', name, await page.evaluate(() => location.hash + ' ' + document.querySelector('#error').textContent))
    const eye = () => page.evaluate(() => player.camera.position.toArray().map((v) => +v.toFixed(4)))
    await step('list', async () => {
      const r = await ok('list_characters'), c = r.characters.find((x) => x.id === id); assert.ok(c, r.characters.map((x) => x.id).join()); console.log('   ', JSON.stringify(c.has), 'selected', r.selected)
      assert.equal(c.has.anatomy, !!solver); assert.ok(c.has.tree)
    })
    await step('a selection needs the grant', () => no('select_character', { id }, /not-granted/))
    await step('pictures of the character do not move the view', async () => {
      if (name === 'ana') await page.evaluate(() => { player.paused = true })
      const before = await eye(); await picture({ character: id, width: 640 }, 'character'); await picture({ character: id, turn_deg: 120, zoom: 1.5, format: 'png', width: 400, height: 400 }, 'turned')
      if (name === 'ana' || name === 'dragon') assert.deepEqual(await eye(), before)
      if (name === 'ana') { await picture({ character: 'ana', part: 'face', width: 512, height: 512 }, 'face'); await picture({ character: 'ana', part: 'hands', width: 480 }, 'hands') }
      const big = await picture({ character: id, width: 2048, height: 2048 }); assert.ok(big.limited && big.width * (big.height - 60) <= 2.5e6)
      await picture({ character: id, width: 480, look: 'lines' }, 'lines')
      await picture({}, 'view'); await picture({ width: 320 }, 'view-small')
    })
    await page.evaluate(() => lucidGoose.cameras.grant('browser-agent'))
    await step('select, with the anatomy sheet', async () => {
      const r = await ok('select_character', { id, open: 'anatomy' }); assert.ok(r.selected)
      const s = await page.evaluate(() => ({ hidden: document.querySelector('#anat-panel').hidden, title: document.querySelector('#anat-panel strong').textContent, ways: [...document.querySelectorAll('#anat-panel [aria-label=Edit] button')].filter((b) => !b.hidden).map((b) => b.textContent), opener: document.querySelector('#anatomy-open').hidden }))
      console.log('   ', JSON.stringify(s)); assert.ok(!s.hidden && s.title.includes(r.name) && s.ways.includes('Nodes') && s.ways.includes('Values')); assert.equal(s.ways.includes('Layers'), name === 'ana')
      if (process.env.CAPTURE) await page.screenshot({ path: resolve(process.env.CAPTURE, name + '-sheet.png') })
    })
    await step('anatomy', async () => {
      const r = await ok('get_anatomy', { character: id, limit: 3 })
      if (solver) { assert.ok(r.page.total > 3 && r.bones.length === 3); const f = await ok('get_anatomy', { character: id, search: r.bones[1].name, limit: 2 }); assert.ok(f.page.total >= 1) }
      else assert.match(r.note, /No bones/)
    })
    await step('tree: read, set, conflict, undo, redo', async () => {
      const m = await ok('lucid_get_model'); console.log('   ', m.name, 'revision', m.revision); assert.ok(m.editable)
      const { slots, total } = await ok('lucid_list_slots', { xpath: '//params/*', search: name === 'ana' ? 'nose' : 'params', limit: 200 }); const slot = slots.find((s) => s.type === 'number' && s.value > 0.01) ?? (await ok('lucid_list_slots', { search: 'radi', limit: 400 })).slots.find((s) => s.type === 'number' && s.value > 0.01)
      assert.ok(slot, 'no number in ' + total); const value = +(slot.value * 1.02).toFixed(5), was = await ok('lucid_get_model')
      const e = await ok('lucid_set_slot', { path: slot.path, value, revision: was.revision }); assert.equal((await ok('lucid_get_slot', { path: slot.path })).value, value)
      await no('lucid_set_slot', { path: slot.path, value: slot.value, revision: was.revision }, /changed/)
      const u = await ok('lucid_undo', { revision: e.revision }); assert.equal((await ok('lucid_get_slot', { path: slot.path })).value, slot.value)
      const d = await ok('lucid_redo', { revision: u.revision }); await ok('lucid_undo', { revision: d.revision })
    })
    await step('layers and parts: read, set, conflict, undo, redo', async () => {
      const r = await ok('get_person_layers', { person: id }); console.log('   ', r.figure, r.layers.length, 'layers,', r.parts.total, 'parts', r.parts.list.slice(0, 4).map((p) => p.part).join())
      if (name === 'ana') {
        const s = await ok('set_person_layer', { person: 'ana', layer: 'hair', operation: 'grade', values: { bright: 1.4 }, revision: r.revision }); assert.equal(s.ops.grade.bright, 1.4)
        await no('set_person_layer', { person: 'ana', layer: 'hair', operation: 'grade', values: { bright: 1 }, revision: r.revision }, /changed/)
        await ok('set_compositor', { undo: true }); assert.equal((await ok('get_person_layers', { person: 'ana', search: 'hair' })).layers.find((l) => l.layer === 'hair').ops.grade, undefined); await ok('set_compositor', { redo: true }); await ok('set_compositor', { undo: true })
        return
      }
      if (solver) { const s = await ok('set_person_layer', { person: id, layer: 'bones', operation: 'show', values: { clear: 1 } }); assert.equal(s.clear, 1) }
      const p = r.parts.list.at(-1); assert.ok(p, 'no parts'); const now = async () => (await ok('get_person_layers', { person: id, search: p.part })).parts.list.find((x) => x.part === p.part).on
      const s = await ok('set_person_layer', { person: id, layer: p.part, operation: 'show', values: { clear: 0 } }); assert.equal(s.on, false)
      await ok('set_compositor', { undo: true }); assert.equal(await now(), p.on); await ok('set_compositor', { redo: true }); assert.equal(await now(), false); await ok('set_compositor', { undo: true })
    })
    await step('steer', async () => {
      if (name !== 'ana') { const c = await ok('list_characters', { id }); if (c.cues[0]) await ok('steer_character', { id, cue: c.cues[0] }); return }
      const s = (await ok('steer_character', { id, expressions: { Smile: 0.6, 'Worried brows': 0.3 }, expression: 'Wink', wear: { shirt: 'linen' } })).state
      assert.equal(s.expressions.held.Smile, 0.6); assert.equal(s.wears.shirt, 'linen'); assert.match(await page.evaluate(() => location.hash), /mix=.*smile/)
      await no('steer_character', { id, task: 'fly' }, /Unknown task/); await no('steer_character', { id, wear: { shirt: 'none' } }, /Unknown shirt/)
      const t = (await ok('steer_character', { id, task: 'hands' })).state; assert.equal(t.task, 'hands'); const set = t.settings.find((x) => x.kind === 'choice'); await ok('steer_character', { id, settings: { [set.id]: set.choices.at(-1) } })
      const b = (await ok('steer_character', { id, task: 'push' })).state; assert.ok(b.cues.some((c) => c.id === 'push')); await ok('steer_character', { id, cue: 'push' })
      await page.evaluate(() => { player.world.atlas.ana.advance(0.4) }); await picture({ character: 'ana', part: 'face', width: 512, height: 512 }, 'smile')
    })
    await step('camera', async () => {
      const own = await ok('go_to', { place: id, animate: false }); assert.equal(own.camera.id, 'look:browser-agent'); await picture({ camera: 'look:browser-agent', width: 480 }, 'own-camera')
      if (name === 'ana') { const f = await ok('go_to', { place: 'ana', part: 'face', camera: 'person' }); assert.equal(f.part, 'face'); assert.equal(await page.evaluate(() => player.world.atlas.view), 'face') }
      else if (solver) { const b = (await ok('get_anatomy', { character: id, kinds: ['bones'], limit: 1 })).bones[0]; await ok('go_to', { place: id, part: b.id, animate: false }) }
    })
    await step('open values and layers, then close', async () => {
      await ok('select_character', { id, open: 'values' }); assert.ok(await page.evaluate(() => !document.querySelector('#live-panel').hidden))
      if (name === 'ana') { await ok('select_character', { id, open: 'layers' }); assert.ok(await page.evaluate(() => !document.querySelector('#person-layers').hidden)) }
      await ok('select_character', { id, open: 'close' }); assert.ok(await page.evaluate(() => document.querySelector('#live-panel').hidden && document.querySelector('#anat-panel').hidden && document.querySelector('#person-layers').hidden))
    })
    await step('long press card', async () => {
      const r = await page.evaluate((id) => { const e = lucidGoose.entities.find(id), o = e.own?.object ?? e.provider?.object ?? player.world.objects.get(id === 'squibb' ? 'dragon' : id); const a = lucidGoose.anatomy.cardActions({ object: o }); return [a.map((x) => x.label).join(), lucidGoose.anatomy.cardName({ object: o })] }, id)
      assert.equal(r[0], 'Anatomy'); assert.ok(r[1])
    })
    await step('no page errors', () => assert.deepEqual(errors, []))
    await page.close()
  }
} finally { await browser.close() }
console.log(failed ? failed + ' failed' : 'all passed')
process.exitCode = failed ? 1 : 0
