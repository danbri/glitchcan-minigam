// End-to-end test. Each GPU actor has a separate physics instance.
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const files = ['controller.wasm', 'motor-gpu.js', 'walk.json', 'sports.json', 'rise.json', 'sprint.json', 'trail.json', 'hand-table.json']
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
    const batch = await motorBatch(device, 12)
    const module = await WebAssembly.compileStreaming(fetch('./controller.wasm'))
    const actors = ['balance','walk','trail','sprint','rise','dance','box','hands','chair','balance','chair','dance'].map((mode,i) => {
      const w = new WebAssembly.Instance(module, {}).exports
      w.ana_who(i===9 ? 2 : 0); w.ana_body(2); if (!w.gpu_stand(i===9 ? .96 : 1, i===10 ? 3 : 0, 0)) throw Error('Boot initialisation failed')
      if (i===2||i===3) w.trail_start(3000021)
      return {mode,runtime:w, hand:1}
    })
    const start=performance.now()
    const states = actors.map(()=>({max:0,min:2,fall:false,phases:new Set()}))
    for(let tick=0;tick<1920;tick++){
      if(tick===144)actors[4].runtime.ana_push(-100,0)
      const flipped=tick%2===1
      const result=await batch.step(flipped ? actors.slice().reverse() : actors)
      if(flipped)result.reverse()
      for(const [i,{runtime:w}] of actors.entries()){
        const p=w.ana_tick(0)
        const a=new Float32Array(w.memory.buffer,p,208)
        const path=new Float64Array(w.memory.buffer,w.motor_paths(0),288)
        if(!a[3] || !a.every(Number.isFinite) || !path.every(Number.isFinite)) throw Error('Nonfinite actor '+i+' at tick '+tick)
        const s=states[i]
        if(tick===1919) {
          if(w.motor_read(0,0)!==1920 || w.ana_tick(1)!==0) throw Error('Host took over GPU actor')
          const ptr=w.momentum()
          const total=new Float64Array(w.memory.buffer,ptr,15)
          if(!total.every(Number.isFinite)) throw Error('Nonfinite momentum')
          s.mass=total[0]
        }
        s.max=Math.max(s.max,...path.subarray(72,144))
        s.min=Math.min(s.min,a[5])
        s.fall ||= !!a[1]
        s.x=a[4];s.y=a[5];s.phase=result[i].phase;s.steps=result[i].steps
        s.phases.add(result[i].recovery)
      }
      if(tick%120===119) console.log([tick,...states.map(s=>[s.x.toFixed(2),s.y.toFixed(2),s.steps,s.phase].join('/'))].join(' '))
    }
    if (states[5].x !== states[11].x || states[5].max !== states[11].max) throw Error('Actor interference')
    batch.close()
    return {elapsed:performance.now()-start,device:adapter.info.architecture,states:states.map(s=>({...s,phases:[...s.phases]}))}
  }, hardware)
  console.log(JSON.stringify(result))
  const {states} = result
  assert.ok(states.every(s=>s.max>1))
  for (const i of [0,5,6,7,8,9,10,11]) assert.ok(!states[i].fall, 'Fell in exercise '+i)
  assert.ok(states[8].min<.93 && states[8].min!==states[10].min)
  assert.ok(Math.abs(states[10].mass-states[8].mass-3)<1e-8)
  assert.ok(Math.abs(states[0].mass-states[9].mass)>1)
  for(const i of [1,2,3]) assert.ok(states[i].steps>=2)
  assert.ok(states[4].fall && states[4].phases.includes(2))
} finally { await browser.close() }
