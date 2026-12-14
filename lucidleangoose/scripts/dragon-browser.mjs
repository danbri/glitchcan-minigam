import { chromium } from 'playwright'
import { readFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { sexprToScene } from '../src/engine/lucid-sexpr.js'
const captures = process.env.CAPTURES
if (captures) mkdirSync(captures, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: [
    '--enable-unsafe-swiftshader',
    '--enable-unsafe-webgpu',
    '--use-vulkan=swiftshader',
    '--enable-features=Vulkan',
    '--use-angle=swiftshader',
  ],
})
const errors = []
const root = process.env.SITE_ROOT || fileURLToPath(new URL('../dist', import.meta.url)),
  offline = process.env.OFFLINE
try {
  const p = await browser.newPage({ viewport: { width: 1180, height: 760 } })
  p.setDefaultTimeout(80000)
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text().slice(0, 1000))
      console.error(errors.at(-1))
    }
  })
  await p.route('**/*', (r) => {
    const u = new URL(r.request().url())
    if (u.origin !== 'https://meridian.test' || (offline && u.pathname !== '/')) {
      errors.push(u.href.slice(0, 160))
      return r.abort()
    }
    return r.fulfill({ path: offline || root + (u.pathname === '/' ? '/index.html' : u.pathname) })
  })
  async function snap(name) {
    if (captures) await p.screenshot({ path: captures + '/' + name + '.png' })
    assert.deepEqual(errors, [])
  }
  const open = async (route) => {
    await p.goto('https://meridian.test/#' + route)
    await p.waitForFunction(() => window.ready && document.getElementById('loading').hidden)
  }
  const editor = async () => {
    await p.waitForSelector('#node-editor[open]')
    await p.waitForSelector('.ne-map:not([hidden]), .ne-node')
    await p.waitForSelector('#node-preview canvas')
    assert.equal(await p.isDisabled('#node-apply'), false)
  }
  await open('nodes')
  await editor()
  await snap('nodes')
  const n = await p.locator('.ne-node').count()
  await p.click('#node-add')
  await p.click('.ne-choice[data-op="box"]')
  assert.equal(await p.locator('.ne-node').count(), n + 1)
  await p.click('#node-undo')
  assert.equal(await p.locator('.ne-node').count(), n)
  await p.click('#node-redo')
  assert.equal(await p.locator('.ne-node').count(), n + 1)
  await p.click('#node-undo')
  await p.click('#node-fit')
  // Replace one child via the graph sockets. Reusing an output preserves sharing.
  await p.click('.ne-node[data-op="torus"] .ne-out')
  await p.click('.ne-node[data-op="union"] [data-port="children[0]"] .ne-in')
  await p.click('#node-export')
  const [download] = await Promise.all([p.waitForEvent('download'), p.click('#node-json')])
  const doc = JSON.parse(readFileSync(await download.path()))
  assert.notEqual(doc.root.children[0].type, 'sphere')
  await p.click('#node-undo')
  await p.click('#node-apply')
  await p.waitForSelector('#node-editor', { state: 'detached' })
  await p.waitForFunction(
    () => window.ready && player.world.objects.get('sdf')?.toLucid().root.children[0].type === 'sphere',
  )
  console.log('Starter, add, undo, redo, rewire, JSON, apply OK')
  await open('dragon')
  await p.waitForFunction(
    () => player.world?.dragon && document.querySelector('h1').textContent === 'Squibb',
  )
  await p.click('#play')
  await snap('dragon')
  await p.click('#nodes')
  await editor()
  await p.click('#node-instinct')
  assert.equal(await p.getAttribute('#node-instinct', 'aria-pressed'), 'true')
  assert.equal(await p.locator('.ne-node .ne-signal').count(), 9)
  await p.click('#node-cast')
  await p.waitForFunction(
    () =>
      Number(document.querySelector('[data-node="/rig/derived/fury"] .ne-signal')?.textContent) > 0.4,
  )
  await snap('instinct')
  await p.click('#node-lure')
  await p.waitForSelector('#node-cast', { state: 'hidden' })
  await p.click('#node-root')
  await snap('lure')
  await p.click('#node-instinct')
  await p.click('#node-dragon')
  const input = p.locator('.ne-node[data-node="/params/temper"] [data-port="value"] input').first()
  await input.fill('1.37')
  await input.blur()
  await p.click('#node-export')
  const [sexpr] = await Promise.all([p.waitForEvent('download'), p.click('#node-sexpr')])
  const saved = readFileSync(await sexpr.path())
  assert.equal(sexprToScene(saved.toString()).params.temper.value, 1.37)
  await p.click('#node-apply')
  await p.waitForSelector('#node-editor', { state: 'detached' })
  assert.equal(await p.evaluate(() => player.world.dragon.getGraph().params.temper.value), 1.37)
  await p.click('#cast')
  await p.waitForFunction(() => player.world.dragon.mind.lure.bounces > 0)
  await p.waitForFunction(() => player.world.dragon.mind.pose.fire > 0.2)
  await p.evaluate(() => document.getElementById('play').click())
  await snap('fire')
  await p.click('#dragon-close')
  assert.ok(await p.isHidden('#dragon-sound'))
  await p.click('#scene-sound')
  await p.waitForSelector('#scene-sound[aria-pressed=true]')
  await p.click('#scene-sound')
  await p.waitForSelector('#scene-sound[aria-pressed=false]')
  await p.click('#reset')
  await p.setViewportSize({ width: 390, height: 844 })
  await p.setInputFiles('#asset', { name: 'instinct.sexpr', mimeType: 'text/plain', buffer: saved })
  await p.waitForFunction(() => window.ready && player.world?.dragon?.mind.pose.time === 0)
  assert.ok(await p.evaluate(() => player.world.dragon.mind.pose.head.z > 4))
  await snap('mobile')
  assert.equal(await p.evaluate(() => player.world.dragon.getGraph().params.temper.value), 1.37)
  await p.click('#nodes')
  await editor()
  await snap('mobile-nodes')
  await p.click('#node-close')
  await p.waitForSelector('#node-editor', { state: 'detached' })
  await p.mouse.click(230, 290)
  await p.waitForFunction(() => player.world.dragon.mind.lure.visible)
  await p.click('#scene-picker')
  await p.locator('#scene-library #worlds').getByRole('button', { name: 'Pip', exact: true }).click()
  await p.waitForFunction(() => window.ready && document.querySelector('h1').textContent === 'Pip')
  assert.equal(await p.locator('#dragon-actions').isVisible(), false)
  assert.ok(await p.isHidden('#scene-sound'))
  assert.deepEqual(errors, [])
  console.log(
    'Dragon, edited sensor response, S-expression export and reimport, audio, mobile launch and exit OK',
  )
} finally {
  await browser.close()
}
