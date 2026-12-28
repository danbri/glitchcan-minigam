// node scripts/ana-hand-webgpu.mjs app /tmp/ana run [--hardware]
// Replay one deterministic trial. Freeze before changing layers. Never alter
// the body or interpolate a replacement hand to take the photographs.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { chromium } from 'playwright'

const args = process.argv.slice(2), hardware = args.includes('--hardware')
const [build = 'app', output = 'hand-check', drill = 'run'] = args.filter(x => !x.startsWith('--'))
const palm = args.includes('--palm')
assert.ok(!palm || drill === 'pick', '--palm checks the first apple')
const grasp = ['bin', 'pick'].includes(drill)
assert.ok(grasp || ['run', 'box', 'fall'].includes(drill))
const root = resolve(build), origin = 'https://ana.test'
mkdirSync(output, { recursive: true })
const executablePath = process.env.CHROMIUM || ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find(f => existsSync(f))
const browser = await chromium.launch({ executablePath, headless: !hardware, args: hardware ? [] : [
  '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
  '--use-vulkan=swiftshader', '--enable-features=Vulkan',
] })
try {
  const page = await browser.newPage({ viewport: grasp ? { width: 600, height: 620 } : { width: 800, height: 640 }, isMobile: grasp, hasTouch: grasp }), errors = []
  page.setDefaultTimeout(180000)
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 400)) })
  await page.route('**/*', route => {
    const url = new URL(route.request().url()), path = resolve(root, decodeURIComponent(url.pathname.slice(1)))
    if (url.origin !== origin || !path.startsWith(root + sep) || !existsSync(path)) {
      errors.push('missing ' + url.href.slice(0, 180))
      return route.abort()
    }
    return route.fulfill({ path })
  })
  await page.addInitScript(grasp => {
    let current
    Object.defineProperty(window, 'player', { get: () => current, set(p) {
      current = p
      p.scale = grasp ? 1 : 0.8
      p.paused = true
      cancelAnimationFrame(p.loop)
    } })
  }, grasp)
  const activity = grasp ? drill : 'push&solver=walk&drill=' + drill + '&panel=person'
  await page.goto(origin + '/index.html?offscreen&renderer=webgpu#ana?do=' + activity)
  await page.waitForFunction(() => window.ready && window.player?.world.atlas?.ana || document.querySelector('#error')?.hidden === false)
  const adapter = await page.evaluate(async () => {
    const device = player.stage.device
    device.addEventListener('uncapturederror', e => console.error(e.error.message))
    await player.world.atlas.ana.layers.softly
    const info = device.adapterInfo
    return info && [info.vendor, info.architecture, info.description, info.isFallbackAdapter]
  })
  console.log('WebGPU', adapter)
  if (hardware) assert.ok(adapter && !adapter[3] && !/swiftshader/i.test(adapter.join(' ')), 'Hardware adapter required')
  async function draw() {
    await page.evaluate(async () => {
      await player.world.atlas.layersReady()
      player.last = null
      player.stillFrame = null
      player.frame(performance.now())
    })
    await page.waitForFunction(() => !player.stage.busy && !player.stage.pending)
    await page.evaluate(() => player.stage.device.queue.onSubmittedWorkDone())
    assert.deepEqual(errors, [])
  }
  if (drill === 'pick') await page.evaluate(index => player.world.atlas.ana.state.start(index), palm ? 0 : 2)
  await draw()
  // Record both surfaces at precisely the same physics tick. Keep the
  // normal wardrobe, objects, branches and shadows for these task views.
  if (grasp) {
    let tick = 0
    for (const target of drill === 'bin' ? [36,58] : palm ? [30,60] : [24,70]) {
      const state = await page.evaluate(steps => {
        const ana = player.world.atlas.ana
        for (let i=0; i<steps; ++i) ana.advance(1/30)
        const s = ana.state.handSample
        return { status: ana.state.says, links: Array.from(ana.state.links),
          touch: Array.from(s.slice(588,684)), pulls: Array.from(s.slice(684,956)),
          angles: Array.from(s.slice(956,1002)) }
      }, target-tick)
      tick = target
      const prefix = resolve(output, drill+'-'+tick)
      writeFileSync(prefix+'.json',JSON.stringify({ adapter, ...state },null,2))
      for (const side of ['right','left']) {
        await page.evaluate(([side, palm]) => {
          const ana = player.world.atlas.ana, s = ana.state.links
          const o = side==='right' ? 48 : 396, sign = side==='right' ? 1 : -1
          const mid = [0,1,2].map(i => ana.who.len*(s[o+i]-.078*s[o+4+3*i]))
          const eye = mid.map((x,i) => x+sign*(palm ? -.476 : .476)*s[o+5+3*i]+(palm ? .155 : -.142)*s[o+3+3*i]+[.08,.05,sign*.08][i])
          player.controls.target.set(...mid)
          player.camera.position.set(...eye)
          player.camera.lookAt(...mid)
          player.camera.updateMatrixWorld()
        },[side,palm])
        await draw()
        assert.deepEqual(await page.evaluate(() => Array.from(player.world.atlas.ana.state.links)),state.links)
        await page.screenshot({path: prefix+'-'+side+'.png'})
        console.log(drill,tick,side,state.status)
      }
    }
  } else {
    // Reuse the actual panel actions, hiding the sheet only for framing.
    await page.addStyleTag({ content: '#person-layers {visibility:hidden}' })
    for (const phase of ['active', 'after']) {
      const prefix = resolve(output, drill + '-' + phase)
      const data = await page.evaluate(([phase, drill]) => {
        const task = player.world.atlas.ana.state
        if (phase === 'after' && drill === 'box') task.push(135, [1, 0])
        for (let i = 0; i < (phase === 'active' ? 24 : 90); i++) player.world.step(1 / 30)
        const s = task.links
        const point = (b, p) => [0,1,2].map(k => s[12*b+k] + p.reduce((v,x,r) => v+x*s[12*b+3+3*k+r],0))
        const { joints, muscles } = task.handAnatomy(point)
        const mid = point(4, [0, -.045, 0])
        mid[1] -= .032
        player.controls.target.set(...mid)
        player.camera.position.set(mid[0]+.22, mid[1]+.64, mid[2]+.68)
        player.camera.lookAt(...mid)
        player.camera.updateMatrixWorld()
        return { status: task.says, fallen: task.fallen, joints, muscles, links: Array.from(s) }
      }, [phase, drill])
      assert.equal(data.joints.length, 46)
      assert.equal(data.muscles.length, 68)
      assert.equal(data.links.length, 588)
      assert.ok(data.links.every(Number.isFinite))
      console.log(phase, data.status)
      writeFileSync(prefix+'.json', JSON.stringify({ adapter, ...data }, null, 2))
      for (const layer of ['Dressed', 'Muscles', 'Bones']) {
        await page.evaluate(k => document.querySelector('.person-quick [value="' + k + '"]').click(), layer)
        await draw()
        await draw()
        const result = await page.evaluate(() => ({
          links: Array.from(player.world.atlas.ana.state.links),
          fault: player.world.atlas.stats.layersError,
          values: Object.fromEntries(lucidGoose.compositor.person('ana').map(l => [l.id, l.clear])),
        }))
        assert.deepEqual(result.links, data.links)
        assert.ok(!result.fault, result.fault)
        if (layer !== 'Dressed') {
          assert.equal(result.values.skin, 0)
          assert.equal(result.values.fat, 0)
          assert.equal(result.values.muscles, +(layer === 'Muscles'))
        }
        await page.screenshot({path: prefix + '-' + layer + '.png'})
        console.log(layer, 'unchanged pose')
      }
    }
  }
} finally { await browser.close() }
