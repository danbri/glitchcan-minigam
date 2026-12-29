// Closed-loop motor parity on real, independent Ana simulations. The Rust
// reference is diagnostic only. GPU excitations advance each body.
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const files = ['controller.wasm', 'motor-gpu.js', 'walk.json', 'sports.json', 'rise.json', 'sprint.json', 'trail.json']
const hardware = process.argv.includes('--hardware')
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: hardware ? [] : ['--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
try {
  const page = await browser.newPage()
  page.on('console', m => console.error(m.text().slice(0, 512)))
  await page.route('**/*', r => {
    const file = new URL(r.request().url()).pathname.slice(1)
    if (!file) return r.fulfill({ body: '<!doctype html>', contentType: 'text/html' })
    if (!files.includes(file)) return r.abort()
    return r.fulfill({ body: readFileSync(new URL('../src/engine/ana/' + file, import.meta.url)),
      contentType: file.endsWith('.js') ? 'text/javascript' : file.endsWith('.wasm') ? 'application/wasm' : 'application/json' })
  })
  await page.goto('https://ana.test/')
  const result = await page.evaluate(async hardware => {
    const { motorBatch } = await import('./motor-gpu.js')
    const adapter = await navigator.gpu.requestAdapter()
    if (!adapter || (hardware && adapter.info.isFallbackAdapter)) throw Error('Requested WebGPU adapter unavailable')
    const device = await adapter.requestDevice()
    device.addEventListener('uncapturederror', e => console.error(e.error.message))
    const batch = await motorBatch(device, 5)
    const module = await WebAssembly.compileStreaming(fetch('./controller.wasm'))
    const [walk, sport, rise, sprint, hill] = await Promise.all(['walk', 'sports', 'rise', 'sprint', 'trail'].map(x => fetch(x + '.json').then(r => r.json())))
    const actors = []
    for (let i = 0; i < 5; i++) {
      const w = new WebAssembly.Instance(module, {}).exports
      const set = (ptr, values) => new Float64Array(w.memory.buffer, ptr, values.length).set(values)
      w.ana_who(0); w.ana_body(2); w.ana_stand(1); w.ana_steps(1)
      set(w.walk_policy(), walk)
      if (i < 2) {
        set(w.trail_start(3000021), i ? hill : sprint)
        if (!i) { set(w.sprint_policy(0), sport.run); set(w.sprint_policy(1), sport.brake) }
        w.ana_tick(690)
      } else if (i === 2) {
        w.ana_walk(1)
        w.ana_tick(140)
      } else {
        set(w.brace_policy(), sport.fall)
        set(w.rise_policy(1), rise)
      }
      actors.push(w)
    }
    let maxError = 0
    const errors = []
    const start = actors.map(w => w.motor_read(0, 0))
    const begin = performance.now()
    // Include the impact. Small command differences can change a landing.
    const recovery = [[], []]
    for (let i = 0; i < 2400; i++) {
      if (i === 144) { actors[3].ana_push(-100, 0); actors[4].ana_push(110, 0) }
      maxError = Math.max(maxError, await batch.step(actors, true, errors))
      for (const [j, phases] of recovery.entries()) {
        const phase = actors[3 + j].rise_status()
        if (phases.at(-1) !== phase) phases.push(phase)
      }
    }
    await batch.step(actors)
    const elapsed = performance.now() - begin
    batch.close()
    return { gpu: adapter.info.architecture, fallback: adapter.info.isFallbackAdapter, elapsed, maxError, errors,
      ticks: actors.map((w, i) => w.motor_read(0, 0) - start[i]),
      finite: actors.every(w => new Float32Array(w.memory.buffer, w.ana_tick(0), 4)[3] === 1),
      recovery, rise: actors.slice(3).map(w => w.rise_status()), steps: actors[0].trail_read(5) }
  }, hardware)
  console.log(result)
  assert.ok(result.finite && result.ticks.every(n => n === 2401) && result.steps > 0)
  for (const phases of result.recovery) assert.deepEqual(phases.slice(0, 3), [0, 1, 2])
  assert.ok(result.rise.every(n => [4, 5, 6].includes(n)))
  assert.ok(result.maxError < 0.0001)
} finally { await browser.close() }
