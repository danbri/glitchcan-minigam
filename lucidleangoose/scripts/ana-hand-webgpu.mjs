// node scripts/ana-hand-webgpu.mjs app /tmp/ana hands [--hardware]
// node scripts/ana-hand-webgpu.mjs app /tmp/ana star --back --active
// node scripts/ana-hand-webgpu.mjs app /tmp/ana star --neck --active
// Replay one deterministic trial. Freeze before changing layers. Never alter
// the body or interpolate a replacement hand to take the photographs.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { chromium } from 'playwright'

const args = process.argv.slice(2), hardware = args.includes('--hardware')
const [build = 'app', output = 'hand-check', drill = 'hands'] = args.filter(x => !x.startsWith('--'))
const palm = args.includes('--palm'), both=args.includes('--both')
assert.ok(!(palm || both) || drill === 'hands', '--palm checks both palm surfaces')
const neck = args.includes('--neck')
assert.ok(!neck || drill==='star' || drill==='reach')
const inspecting = drill === 'hands'
assert.ok(inspecting || ['run', 'box', 'fall', 'star', 'reach'].includes(drill))
const root = resolve(build), origin = 'https://ana.test'
mkdirSync(output, { recursive: true })
const executablePath = process.env.CHROMIUM || ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find(f => existsSync(f))
const browser = await chromium.launch({ executablePath, headless: !hardware, args: hardware ? [] : [
  '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
  '--use-vulkan=swiftshader', '--enable-features=Vulkan',
] })
try {
  const page = await browser.newPage({ viewport: inspecting ? { width: 600, height: 620 } : { width: 800, height: 640 }, isMobile: inspecting, hasTouch: inspecting }), errors = []
  page.setDefaultTimeout(360000)
  page.on('pageerror', e => { errors.push(e.message); console.error(e.message) })
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 400)) })
  await page.route('**/*', route => {
    const url = new URL(route.request().url()), path = resolve(root, decodeURIComponent(url.pathname.slice(1)))
    if (url.origin !== origin || !path.startsWith(root + sep) || !existsSync(path)) {
      errors.push('missing ' + url.href.slice(0, 180))
      return route.abort()
    }
    return route.fulfill({ path })
  })
  await page.addInitScript(inspecting => {
    let current
    Object.defineProperty(window, 'player', { get: () => current, set(p) {
      current = p
      p.scale = inspecting ? 1 : 0.8
      p.paused = true
      cancelAnimationFrame(p.loop)
    } })
  }, inspecting)
  const activity = inspecting ? drill : 'push&drill=' + drill + '&panel=person'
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
  await draw()
  // A host frame is not a physics tick. Wait for each committed batch
  // and refresh the presentation state before photographing either hand.
  async function advance(steps, gesture) {
    return page.evaluate(async ([steps, gesture])=>{
      const ana=player.world.atlas.ana, task=ana.state
      const start=task.physicsTick
      if(gesture!=null) task.settings.find(s=>s.id==='pose').set(gesture)
      for(let i=0;i<steps;++i) {
        await task.advance(1/30)
        ana.advance(0)
      }
      if(!task.gpu || task.physicsTick!==start+steps*8) throw Error('Incomplete GPU interval')
      const s=task.handSample
      if(s[1067]!==35) throw Error('Missing moving palm in renderer')
      const palm=[0,1].map(side=>{
        const o=1068+10*side
        return {
          radiocarpal:s[957+23*side],midcarpal:s[1112+side]*180/Math.PI,
          ring:s[1063+2*side]*180/Math.PI,little:s[1064+2*side]*180/Math.PI,
          activation:s[o],force:s[o+1],origin:Array.from(s.slice(o+4,o+7)),
          insertion:Array.from(s.slice(o+7,o+10))
        }
      })
      return {status:task.says,tick:task.physicsTick,links:Array.from(task.links),palm,
        touch:Array.from(s.slice(588,684)),pulls:Array.from(s.slice(684,956)),
        angles:Array.from(s.slice(956,1002))}
    },[steps,gesture])
  }
  if (inspecting) {
    for (const [pose,name] of ['rest','fist','open','point'].entries()) {
      const menu=page.locator('select').filter({has:page.locator('option',{hasText:'Fist'})})
      await menu.selectOption({label:['Relax','Fist','Open','Point'][pose]},{timeout:5000})
      const state=await advance(15,pose)
      const tick=state.tick
      for(const surface of (both ? [false,true] : [palm])) {
        const prefix=resolve(output,drill+'-'+name+(surface?'-palm':''))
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
          },[side,surface])
          await draw()
          assert.deepEqual(await page.evaluate(() => Array.from(player.world.atlas.ana.state.links)),state.links)
          await page.screenshot({path: prefix+'-'+side+'.png'})
          console.log(drill,tick,side,state.status)
        }
      }
    }
  } else {
    // Reuse the actual panel actions, hiding the sheet only for framing.
    await page.addStyleTag({ content: '#person-layers {visibility:hidden}' })
    for (const phase of (args.includes('--active') ? ['active'] : ['active', 'after'])) {
      const prefix = resolve(output, drill + '-' + phase)
      if (phase === 'after' && drill === 'box')
        await page.evaluate(()=>player.world.atlas.ana.state.push(135,[1,0]))
      await advance(phase==='active'?24:90)
      const data = await page.evaluate(({ shoulders, back, neck }) => {
        const task = player.world.atlas.ana.state
        const s = task.links
        const point = (b, p) => [0,1,2].map(k => s[12*b+k] + p.reduce((v,x,r) => v+x*s[12*b+3+3*k+r],0))
        const { joints, muscles } = task.handAnatomy(point)
        const mid = shoulders ? point(1,[0,.23,0]) : point(4, [0, -.045, 0])
        mid[1] -= .032
        player.controls.target.set(...mid)
        if (neck) {
          const centre = point(1,[0,.345,0])
          player.controls.target.set(...centre)
          player.camera.position.set(...point(1,[-.72,.515,0]))
        } else if (shoulders) player.camera.position.set(mid[0]+(back?-1.32:1.32),mid[1]+.16,mid[2]+.25)
        else player.camera.position.set(mid[0]+.22, mid[1]+.64, mid[2]+.68)
        player.camera.lookAt(...mid)
        player.camera.updateMatrixWorld()
        return { status: task.says, fallen: task.fallen, joints, muscles, links: Array.from(s) }
      }, {shoulders:drill==='star'||drill==='reach',back:args.includes('--back'),neck})
      assert.equal(data.joints.length, 54)
      assert.equal(data.muscles.length, 74)
      assert.equal(data.links.length, 588)
      assert.ok(data.links.every(Number.isFinite))
      console.log(phase, data.status)
      writeFileSync(prefix+'.json', JSON.stringify({ adapter, ...data }, null, 2))
      for (const layer of (neck ? ['Skin'] : ['Dressed', 'Muscles', 'Bones'])) {
        await page.evaluate(k => document.querySelector('.person-quick [value="' + k + '"]').click(), layer)
        if (neck) await page.evaluate(()=>lucidGoose.compositor.setPart('ana','hair','show',{clear:0}))
        await draw()
        await draw()
        const result = await page.evaluate(() => ({
          links: Array.from(player.world.atlas.ana.state.links),
          fault: player.world.atlas.stats.layersError,
          values: Object.fromEntries(lucidGoose.compositor.person('ana').map(l => [l.id, l.clear])),
        }))
        assert.deepEqual(result.links, data.links)
        assert.ok(!result.fault, result.fault)
        if (neck) { assert.equal(result.values.skin,1); assert.equal(result.values.hair,0) }
        else if (layer !== 'Dressed') {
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
