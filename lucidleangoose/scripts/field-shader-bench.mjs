// node scripts/field-shader-bench.mjs [old/field-shader.js [old/field-gpu.js [old/field-program.js]]]
// TAPER_PROXY=1 instead pairs the current shader with the offline sphere-guard experiment.
// Supply the old driver too when comparing different buffer layouts.
// Identical live graph, pose, camera, resolution and readback in each
// trial. Timings include queue completion on SwiftShader, not headset FPS.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import squibb from '../public/dragon/squibb.json' with { type: 'json' }
import { proxyWGSL } from './sdf-cell-plan.js'

const baseline = process.argv[2] && (await readFile(process.argv[2], 'utf8'))
const proxy = process.env.TAPER_PROXY === '1'
if (proxy) assert.equal(process.argv.length, 2, 'Use TAPER_PROXY without an old module')
const engine = (name) => readFile(new URL('../src/engine/' + name + '.js', import.meta.url), 'utf8')
// Use the two spare tally words only during a separate untimed draw.
const oldDriver = proxy
  ? (await engine('field-gpu')).replace("'steps', 'kept'", "'steps', 'kept', 'attempted', 'skipped'")
  : process.argv[3] && (await readFile(process.argv[3], 'utf8'))
async function proxySource() {
  const shader = await engine('field-shader')
  const anchor = 'let other=sampleShape(fields[first+j],p)*signField;'
  assert.equal(shader.split(anchor).length, 2, 'Expected one distance-only operand loop')
  // The whole tapered hull is inside a ball centred halfway along its
  // axis with radius halfLength + maxRadius. The running union is -d.
  // Only change scalar marching. Leave all material and normal work intact.
  return shader.replace(
    anchor,
    `
   if(isUnion && j>0u && fields[first+j].origin.w==1.){
     ${'${profile ? "atomicAdd(&tally[tallyAt+6u],1u);" : ""}'}
     let dim=fields[first+j].dim.xyz;
     let r=dim.y+max(dim.x,dim.z)+1e-5;
     let a=-d;
     let v=p-fields[first+j].origin.xyz;
     let l2=dot(v,v);
     if(${proxyWGSL}){
       ${'${profile ? "atomicAdd(&tally[tallyAt+7u],1u);" : ""}'}
       continue;
     }
   }
   ${anchor}`,
  )
}
const oldProgram = process.argv[4] && (await readFile(process.argv[4], 'utf8'))
const samples = Number(process.env.SAMPLES ?? 5)
assert.ok(Number.isSafeInteger(samples) && samples > 0)
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: [
    '--enable-unsafe-webgpu',
    '--enable-unsafe-swiftshader',
    '--use-angle=swiftshader',
    '--use-vulkan=swiftshader',
    '--enable-features=Vulkan',
  ],
})
async function fixture(mode, source) {
  const page = await browser.newPage()
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.error(msg.text())
  })
  await page.route('**/*', async (route) => {
    const path = new URL(route.request().url()).pathname
    if (path === '/')
      return route.fulfill({
        contentType: 'text/html',
        body: '<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script>',
      })
    if (!/^\/(src|node_modules\/three)\/[a-z0-9_./-]+\.js$/i.test(path)) return route.abort()
    const override =
      source &&
      {
        '/src/engine/field-shader.js': source,
        '/src/engine/field-gpu.js': oldDriver,
        '/src/engine/field-program.js': oldProgram,
      }[path]
    const body = override || (await readFile(new URL('..' + path, import.meta.url)))
    return route.fulfill({ contentType: 'application/javascript', body })
  })
  await page.goto('https://lucid.test/?offscreen&fields=' + mode)
  const info = await page.evaluate(async (model) => {
    const { fieldStage } = await import('/src/engine/field-gpu.js')
    const { compileField } = await import('/src/engine/field-program.js')
    const { PerspectiveCamera, Scene } = await import('three')
    const program = compileField(model)
    let sky = false
    const world = {
      scene: new Scene(),
      character: true,
      fieldView: () => ({ programs: sky ? [] : [program] }),
    }
    const canvas = document.createElement('canvas')
    canvas.width = 96
    canvas.height = 72
    const camera = new PerspectiveCamera(38.5, 4 / 3, 0.08, 520)
    let error
    const stage = await fieldStage(canvas, (e) => (error = e))
    if (!stage.readback) throw Error('This benchmark expects SwiftShader readback.')
    window.countProxy = async (view) => {
      const frames = () => stage.fieldProfile()[0]?.frames ?? 0
      const before = frames()
      stage.fieldOptions.profile = true
      await window.draw(view, false)
      stage.fieldOptions.profile = false
      const start = performance.now()
      while (frames() === before) {
        if (performance.now() - start > 10000) throw Error('Missing proxy counters')
        await new Promise((r) => setTimeout(r, 5))
      }
      const regions = stage.fieldProfile()[0].regions
      const sum = (key) => regions.reduce((total, r) => total + r[key], 0)
      return { attempted: sum('attempted'), skipped: sum('skipped'), steps: sum('steps') }
    }
    window.draw = async (view, collect) => {
      sky = view === 'background'
      if (view === 'wide') {
        camera.position.set(5.6, 4.55, 16.7)
        camera.lookAt(0, 3.22, 1.35)
      } else {
        camera.position.set(0, 4, 8)
        camera.lookAt(0, 4, 2)
      }
      const start = performance.now()
      stage.render(world, camera)
      while (stage.pending) await new Promise((r) => setTimeout(r, 1))
      if (error) throw error
      if (collect)
        return [...canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data]
      return performance.now() - start
    }
    return { mode: stage.fieldMode, probe: stage.fieldTest }
  }, squibb)
  assert.equal(info.mode, mode)
  assert.match(info.probe, /pass/)
  const background = await page.evaluate(() => window.draw('background', true))
  return { page, background, times: [] }
}
function difference(a, b, i) {
  return Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2])
}
function compare(old, current) {
  let sum = 0,
    large = 0,
    union = 0,
    common = 0
  for (let i = 0; i < old.pixels.length; i += 4) {
    const a = difference(old.pixels, old.background, i) > 24
    const b = difference(current.pixels, current.background, i) > 24
    if (!a && !b) continue
    union++
    if (a && b) common++
    const d = difference(old.pixels, current.pixels, i)
    sum += d
    if (d > 72) large++
  }
  assert.ok(union > 0, 'Actor missing in both fixtures')
  return {
    bodyIoU: +(common / union).toFixed(4),
    bodyMeanRgbError: +(sum / (union * 3)).toFixed(3),
    pixelsOver24: large,
  }
}
try {
  for (const mode of ['portable', 'standard']) {
    const tests = []
    if (baseline || proxy) tests.push(await fixture(mode, baseline))
    tests.push(await fixture(mode, proxy ? await proxySource() : undefined))
    for (const view of ['wide', 'near']) {
      for (const t of tests) {
        t.times = []
        t.pixels = await t.page.evaluate((v) => window.draw(v, true), view)
      }
      for (let i = 0; i < samples; i++) {
        for (const t of i % 2 ? [...tests].reverse() : tests) {
          t.times.push(await t.page.evaluate((v) => window.draw(v, false), view))
        }
      }
      const medians = tests.map((t) =>
        Math.round(t.times.sort((a, b) => a - b)[Math.floor(samples / 2)]),
      )
      let counters
      if (proxy) {
        counters = await tests[1].page.evaluate((v) => window.countProxy(v), view)
        assert.ok(counters.skipped > 0 && counters.attempted >= counters.skipped)
        assert.deepEqual(tests[1].pixels, tests[0].pixels, 'Proxy changed a rendered byte')
      }
      console.log({
        mode,
        view,
        samples,
        ms: medians,
        ...((baseline || proxy) && compare(tests[0], tests[1])),
        ...counters,
      })
    }
    for (const t of tests) await t.page.close()
  }
} finally {
  await browser.close()
}
