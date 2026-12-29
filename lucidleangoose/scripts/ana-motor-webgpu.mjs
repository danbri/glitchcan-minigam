// End-to-end test. Each GPU actor has a separate physics instance.
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const files = ['controller.wasm', 'motor-gpu.js', 'anatomy-gpu.js', 'walk.json', 'sports.json', 'rise.json', 'sprint.json', 'trail.json', 'hand-table.json']
// Test-only shader variant. Keep the same frame and physical solver,
// but walk all muscles in index order on a single invocation.
const parity = process.argv.includes('--parity')
function referenceModule() {
  const source=readFileSync(new URL('../src/engine/ana/motor-gpu.js', import.meta.url),'utf8')
  const serial=source.replace('if(live){recruit(lane);}', 'if(live && lane==0){recruit(lane);}')
    .replace('let first=u32(x(80+lane));','let first=0u;')
    .replaceAll('i=u32(x(${fibres+4}u+5*i))','i++')
  assert.ok(serial.includes('if(live && lane==0){recruit(lane);}') && serial.includes('let first=0u;'))
  assert.equal(serial.split('var i=first;i<140;i++').length,4,'Update the serial reference loop')
  return serial
}
const hardware = process.argv.includes('--hardware')
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: hardware ? [] : ['--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
try {
  const page = await browser.newPage()
  page.on('console', m => console.error(m.text().slice(0, 512)))
  await page.route('**/*', r => {
    const file = new URL(r.request().url()).pathname.slice(1)
    if (!file) return r.fulfill({ body: '<!doctype html>', contentType: 'text/html' })
    if (parity && file==='serial.js') return r.fulfill({ body:referenceModule(), contentType:'text/javascript' })
    if (!files.includes(file)) return r.abort()
    return r.fulfill({ body: readFileSync(new URL('../src/engine/ana/' + file, import.meta.url)),
      contentType: file.endsWith('.js') ? 'text/javascript' : file.endsWith('.wasm') ? 'application/wasm' : 'application/json' })
  })
  await page.goto('https://ana.test/')
  const result = await page.evaluate(async ({hardware,parity}) => {
    const { motorBatch } = await import('./motor-gpu.js')
    const adapter = await navigator.gpu.requestAdapter()
    if (!adapter || (hardware && adapter.info.isFallbackAdapter)) throw Error('Requested WebGPU adapter unavailable')
    const device = await adapter.requestDevice()
    const faults=[]
    device.addEventListener('uncapturederror', e => faults.push(e.error.message))
    const expected=new Map(), maxima={}
    const tolerance={topology:0, capacity:.03, leverage:2e-6, body:.0005, joints:.0005, state:0, massMotion:.0002}
    function field(i){
      if(i<128) return i>=80 && i<88 ? 'topology' : 'body'
      if(i<980) return 'joints'
      if(i<1680) return ['state','capacity','topology','topology','topology'][(i-980)%5]
      if(i<2704) return i%2===0 ? 'topology' : 'leverage'
      return 'state'
    }
    let samples=0
    function sample(w){
      const ptr=w.gpu_begin()
      if(!ptr) throw Error('Observation oracle unavailable')
      const frame=new Float32Array(w.memory.buffer,ptr,w.gpu_frame_words()).slice()
      w.gpu_abort()
      const ledger=new Float64Array(w.memory.buffer,w.mass_motion(),49*24).slice()
      expected.set(w,{frame,ledger})
    }
    function compare(w,frame,ledger){
      const ref=expected.get(w)
      if(!ref) throw Error('Missing physical reference')
      expected.delete(w)
      samples++
      function check(name,i,a,b){
        const error=Math.abs(a-b)
        maxima[name]=Math.max(maxima[name]??0,error)
        if(!(error<=tolerance[name])) throw Error(name+' at '+i+' sample '+samples+': '+a+' vs '+b)
      }
      for(let i=0;i<frame.length;i++){
        if(i>=72 && i<78) continue // Host dispatch metadata
        check(field(i),i,frame[i],ref.frame[i])
      }
      for(let i=0;i<ledger.length;i++) check('massMotion',i,ledger[i],ref.ledger[i])
    }
    const batch = await motorBatch(device, 14, {audit:parity && compare})
    const module = await WebAssembly.compileStreaming(fetch('./controller.wasm'))
    if (parity) {
      const reference=await (await import('./serial.js')).motorBatch(device,12)
      const cohort=()=>Array.from({length:12},(_,i)=>{
        const w=new WebAssembly.Instance(module,{}).exports
        w.ana_who(i)
        w.ana_body(2)
        if (!w.gpu_stand(.8+.03*i,i%4,0)) throw Error('Invalid reference body')
        const drives=new Float32Array(140)
        // Capture the actual excitations immediately before integration.
        const runtime={...w,gpu_commit(){
          drives.set(new Float32Array(w.memory.buffer,w.gpu_output(),140))
          return w.gpu_commit()
        }}
        return {runtime, drives, mode:['dance','chair','box','walk','hands','flow'][i%6],hand:i%4}
      })
      const a=cohort(), b=cohort()
      let comparisons=0
      for(let t=0;t<240;t++){
        // Repeat with different anatomy in the same runtime and slot.
        if(t===80) for(const {runtime:w} of [a[1],b[1]]) {
          w.ana_who(6)
          w.ana_body(2)
          if(!w.gpu_stand(.9,0,3)) throw Error('Anatomy replacement failed')
          w.trail_start(9124)
        }
        if(t===125) for(const actor of a.concat(b)) actor.runtime.ana_push(20,8)
        for(const actor of a) sample(actor.runtime)
        if(t%2) {a.reverse();b.reverse()}
        const parallel=await batch.step(a), serial=await reference.step(b)
        if(JSON.stringify(parallel)!==JSON.stringify(serial)) throw Error('Status divergence at tick '+t)
        for(let i=0;i<a.length;i++) for(let j=0;j<a[i].drives.length;j++){
          if(a[i].drives[j]!==b[i].drives[j]) throw Error('Drive divergence at tick '+t+', actor '+i+', muscle '+j)
          comparisons++
        }
      }
      if(faults.length) throw Error(faults.join(' / '))
      batch.close()
      reference.close()
      return {comparisons,samples,maxima,device:adapter.info.architecture}
    }
    const actors = ['balance','walk','trail','sprint','rise','dance','box','hands','chair','balance','chair','dance','sprint','sprint'].map((mode,i) => {
      const w = new WebAssembly.Instance(module, {}).exports
      w.ana_who(i===9 ? 2 : 0); w.ana_body(2); if (!w.gpu_stand(i===9 ? .96 : 1, i===10 ? 3 : 0, 0)) throw Error('Boot initialisation failed')
      if (i===2||i===3) w.trail_start(3000021)
      if(i===12||i===13) w.trail_start(i===12 ? 38 : 9124)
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
        if(tick===0) s.startX=a[4]
        if(result[i].runStarted && !s.runTick) s.runTick=tick+1
        if(!s.fall && a[1]) s.fallTick=tick+1
        if(!s.fall && !a[1]) {s.beforeFallX=a[4]-s.startX; s.loadedBeforeFall=result[i].steps}
        s.fall ||= !!a[1]
        s.x=a[4];s.y=a[5];s.phase=result[i].phase;s.steps=result[i].steps
        s.phases.add(result[i].recovery)
      }
      if(tick%120===119) console.log([tick,...states.map(s=>[s.x.toFixed(2),s.y.toFixed(2),s.steps,s.phase].join('/'))].join(' '))
    }
    if (states[5].x !== states[11].x || states[5].max !== states[11].max) throw Error('Actor interference')
    const elapsed=performance.now()-start
    // Abort an in-flight batch by restarting its last actor. The first
    // actor must neither advance nor remember the rejected command.
    const twin=actors[11], active=actors[5], other=actors[4]
    const pending=batch.step([{...active,mode:'box'},other])
    other.runtime.gpu_stand(1,0,0)
    let rejected=false
    try { await pending } catch(e) { rejected=e.message.includes('stale motor tick') }
    if(!rejected || !active.runtime.gpu_supported() || active.runtime.motor_read(0,0)!==1920)
      throw Error('Cancelled tick leaked into physics')
    // The two identical dancers run out of phase while the other is
    // omitted. Both must reproduce exactly the same forces afterwards.
    for (const actor of [active,twin]) for(let i=0;i<12;i++) await batch.step([actor])
    function tensions({runtime:w}) {
      const ptr=w.motor_paths(0)
      return new Float64Array(w.memory.buffer,ptr,288)
    }
    const a=tensions(active), b=tensions(twin)
    if(!a.every((x,i)=>x===b[i])) throw Error('Cancelled or omitted actor lost its GPU memory')
    batch.release(other.runtime)
    const replacement=new WebAssembly.Instance(module,{}).exports
    replacement.ana_body(2)
    replacement.gpu_stand(1,0,0)
    const [fresh]=await batch.step([{runtime:replacement,mode:'balance'}])
    if(fresh.recovery!==0 || fresh.steps!==0) throw Error('Reused slot retained state')
    if(faults.length) throw Error(faults.join(' / '))
    batch.close()
    return {elapsed,device:adapter.info.architecture,states:states.map(s=>({...s,phases:[...s.phases]}))}
  }, {hardware,parity})
  console.log(JSON.stringify(result))
  if(parity) {
    assert.equal(result.comparisons,403200)
    assert.equal(result.samples,12*240)
  }
  else {
    const {states} = result
    assert.ok(states.every(s=>s.max>1))
    for (const i of [0,5,6,7,8,9,10,11]) assert.ok(!states[i].fall, 'Fell in exercise '+i)
    assert.ok(states[8].min<.93 && states[8].min!==states[10].min)
    assert.ok(Math.abs(states[10].mass-states[8].mass-3)<1e-8)
    assert.ok(Math.abs(states[0].mass-states[9].mass)>1)
    // A contact after toppling or a shuffle in place cannot pass.
    for(const i of [1,2,3,12,13]) {
      const s=states[i]
      if(i===3 || i>=12) assert.ok(s.runTick>700 && s.runTick<(s.fallTick ?? 1920))
      assert.ok(s.loadedBeforeFall>=4 && s.beforeFallX>.12 && (s.fallTick ?? 1920)>840,
        'Insufficient steps, travel or time to first fall for actor '+i)
    }
    assert.ok(states[4].fall && states[4].phases.includes(2))
  }
} finally { await browser.close() }
