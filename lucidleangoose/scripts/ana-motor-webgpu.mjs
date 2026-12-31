// End-to-end test. Each GPU actor has a separate physics instance.
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { solverContacts } from '../src/engine/ana/contacts-gpu.js'

const seatSweep = process.argv.includes('--seat-sweep')
const getUp = seatSweep || process.argv.includes('--get-up')
const seedAt=process.argv.indexOf('--seed')
const seed=seedAt<0?2511:Number(process.argv[seedAt+1])
if(!Number.isSafeInteger(seed))throw Error('Expected integer seed')
const passive = process.argv.includes('--passive')
const brain = process.argv.includes('--brain')
const stress=process.argv.includes('--reserve-stress')
const reserve=stress||process.argv.includes('--reserve')
const equilibrium = reserve||process.argv.includes('--equilibrium')
const support = equilibrium || process.argv.includes('--support')
// Load the saved policy through the ordinary inference interface. No
// practice bindings, exploration, or JS feedback into the mechanics.
const at=process.argv.indexOf('--checkpoint')
let weights
if(at!==-1){
  if(!brain&&!support&&!getUp)throw Error('Use --checkpoint FILE with --brain, --equilibrium, --get-up or --support')
  const {validate}=await import('./ana-ctrnn.mjs')
  const m=validate(JSON.parse(readFileSync(process.argv[at+1],'utf8')))
  weights=m.actor
  console.error('Frozen CTRNN',m.updates,'updates',m.samples,'samples')
}
// Snapshot the trial with the motor source, before asynchronous shader
// compilation. A later edit must not change the reporting ABI mid-run.
const trialSource = support && readFileSync(new URL('./ana-support-trials.mjs',import.meta.url))
const tissue = process.argv.includes('--tissue')
const star = process.argv.includes('--star')
const oblique = process.argv.includes('--oblique')
// --trace samples the GPU observation buffer before each integration.
// It is an offline diagnostic and never changes the actor inputs.
const trace=process.argv.includes('--trace')
const recovery = trace || process.argv.includes('--recovery')
const cervical = process.argv.includes('--cervical')
const prior = cervical && process.argv.includes('--prior') ? readFileSync(process.argv[process.argv.indexOf('--prior')+1]) : null
const files = ['fall-drill.js','stance.json','retina-gpu.js','ctrnn-gpu.js','thigh-modes.json','palm-modes.json', 'tissue-drive.js', 'forearm-groups.js', 'controller.wasm', 'motor-gpu.js', 'anatomy-gpu.js', 'hip-wrap.js','mechanics-gpu.js', 'contacts-gpu.js', 'hand-gpu.js', 'walk.json', 'sports.json', 'rise.json', 'sprint.json', 'trail.json', 'hand-table.json']
// Test-only shader variant. Keep the same frame and physical solver,
// but walk all muscles in index order on a single invocation.
const thumbs = process.argv.includes('--thumbs')
const stops = process.argv.includes('--stops')
const palms = process.argv.includes('--palm-inertia')
const elastic = palms || process.argv.includes('--elastic')
const mechanics = elastic || process.argv.includes('--mechanics') || thumbs || stops
const parity = process.argv.includes('--parity')
function referenceModule() {
  const source=readFileSync(new URL('../src/engine/ana/motor-gpu.js', import.meta.url),'utf8')
  const serial=source.replace('if(live){recruit(lane);}', 'if(live && lane==0){recruit(lane);}')
    .replace('let first=u32(x(80+lane));','let first=0u;')
    .replaceAll('i=u32(x(${fibres+4}u+5*i))','i++')
  assert.ok(serial.includes('if(live && lane==0){recruit(lane);}') && serial.includes('let first=0u;'))
  assert.equal(serial.split('var i=first;i<${count}u;i++').length,4,'Update the serial reference loop')
  // Stress the last solver and warm-start slots with loaded rows.
  // Prepend inert, separated constraints to the reference only. The
  // ordinary cohort has to produce the identical pose and excitations.
  const marker='work[id].count=count;'
  const dense=`
   if(p(3)<2. && u32(m(7819))<768u){
     let spare=u32(m(7819));
     var empty=Contact();
     empty.a=1001u;empty.b=1001u;empty.gap=1.;empty.bias=1./dt;
     work[id].candidate[spare]=empty;
     let padding=${solverContacts}u-count;
     for(var i=count;i>0u;i--){
       work[id].selected[i-1+padding]=work[id].selected[i-1];
     }
     for(var i=0u;i<padding;i++){work[id].selected[i]=spare;}
     count+=padding;
   }
   ${marker}`
  return serial.replace('code: mechanicsWGSL,',
    'code: mechanicsWGSL.replace('+JSON.stringify(marker)+','+JSON.stringify(dense)+'),')
}
const hardware = process.argv.includes('--hardware')
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: hardware ? [] : ['--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
try {
  const page = await browser.newPage()
  page.on('console', m => console.error(trace ? m.text() : m.text().slice(0, 512)))
  await page.route('**/*', r => {
    const file = new URL(r.request().url()).pathname.slice(1)
    if (!file) return r.fulfill({ body: '<!doctype html>', contentType: 'text/html' })
    if(getUp && ['ana-get-up.mjs','ana-ctrnn.mjs','ana-stability.mjs'].includes(file))
      return r.fulfill({body:readFileSync(new URL(file,import.meta.url)),contentType:'text/javascript'})
    if(getUp && ['src/engine/ana/ctrnn-gpu.js','src/engine/ana/fall-drill.js','src/engine/ana/anatomy-gpu.js'].includes(file))
      return r.fulfill({body:'export * from "/'+file.split('/').at(-1)+'"',contentType:'text/javascript'})
    if (parity && file==='serial.js') return r.fulfill({ body:referenceModule(), contentType:'text/javascript' })
    if (passive && file==='ana-passive-check.mjs')return r.fulfill({body:readFileSync(new URL(file,import.meta.url)),contentType:'text/javascript'})
    if (brain && file==='ana-brain-check.mjs')return r.fulfill({body:readFileSync(new URL(file,import.meta.url)),contentType:'text/javascript'})
    if (support && file==='ana-support-trials.mjs') return r.fulfill({body:trialSource,contentType:'text/javascript'})
    if (mechanics && file==='ana-hand-checks.mjs') return r.fulfill({body:readFileSync(new URL(file,import.meta.url)),contentType:'text/javascript'})
    if (mechanics && file==='docs/studies/hands/hand-frames.json') return r.fulfill({body:readFileSync(new URL('../'+file,import.meta.url)),contentType:'application/json'})
    if(prior && file==='prior.wasm')return r.fulfill({body:prior,contentType:'application/wasm'})
    if (!files.includes(file) && !(mechanics && file==='hand-tissue.js')) return r.abort()
    return r.fulfill({ body: readFileSync(new URL('../src/engine/ana/' + file, import.meta.url)),
      contentType: file.endsWith('.js') ? 'text/javascript' : file.endsWith('.wasm') ? 'application/wasm' : 'application/json' })
  })
  await page.goto('https://ana.test/')
  const result = await page.evaluate(async ({getUp,seatSweep,seed,hardware,parity,mechanics,elastic,palms,brain,passive,support,equilibrium,reserve,stress,weights,thumbs,tissue,stops,cervical,recovery,star,oblique,trace,baseline}) => {
    const { motorBatch, studioActor, corePaths } = await import('./motor-gpu.js')
    const adapter = await navigator.gpu.requestAdapter()
    if (!adapter || (hardware && adapter.info.isFallbackAdapter)) throw Error('Requested WebGPU adapter unavailable')
    const device = await adapter.requestDevice()
    const faults=[]
    device.addEventListener('uncapturederror', e => faults.push(e.error.message))
    const expected=new Map(), maxima={}
    const pressure=[0,1].map(()=>({loaded:0,unloaded:0,rolling:0}))
    const tolerance={thumbRay:2e-6,thumbRate:.00005,centre:2e-6,pointVelocity:.0005,topology:0, capacity:.03, leverage:2e-6, body:.0005, joints:.0005, state:0, massMotion:.0002}
    function field(i){
      if(i>=104 && i<128) return Math.floor((i-104)%12/3)===1 ? 'thumbRate' : 'thumbRay'
      if(i>=92 && i<104) return (i-92)%6<3 ? "centre" : "pointVelocity"
      if(i<128) return i>=80 && i<88 ? 'topology' : 'body'
      if(i<1112) return 'joints'
      if(i<1862) return ['state','capacity','topology','topology','topology'][(i-1112)%5]
      if(i<3014) return i%2===0 ? 'topology' : 'leverage'
      return 'state'
    }
    let samples=0
    function sample(w){
      const ptr=w.gpu_begin()
      if(!ptr) throw Error('Observation oracle unavailable')
      const frame=new Float32Array(w.memory.buffer,ptr,w.gpu_frame_words()).slice()
      w.gpu_abort()
      const ledger=new Float64Array(w.memory.buffer,w.gpu_reference_ledger(),w.gpu_ledger_words()).slice()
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
      for(let side=0;side<2;side++){
        const ray=104+12*side
        if(Math.abs(Math.hypot(...frame.subarray(ray,ray+3))-1)>2e-6)
          throw Error('Missing unit thumb direction on side '+side)
        const j=92+6*side, foot=32+20*side, count=pressure[side]
        if(frame[foot+3]===0 || frame[3]===0){
          if(frame.subarray(j,j+6).some(v=>v!==0)) throw Error('Stale pressure sample')
          count.unloaded++
        }else{
          const distance=Math.hypot(...[0,1,2].map(k=>frame[j+k]-frame[foot+k]))
          if(!(distance<.25)) throw Error('Pressure centre outside foot')
          const rotation=Math.hypot(...[0,1,2].map(k=>frame[j+3+k]-frame[foot+4+k]))
          if(rotation>.01) count.rolling++
          count.loaded++
        }
      }
      for(let i=0;i<ledger.length;i++) check('massMotion',i,ledger[i],ref.ledger[i])
    }
    // Force the overflow path in parity mode and compare against a
    // complete download. The normal trial uses the studio defaults.
    const frames=new Map()
    function traceFrame(w,f){
      // End of the previous integration. Includes the previous sole loads.
      frames.set(w,Array.from(f.subarray(0,104)))
    }
    const raw=new Map()
    const capture=Object.assign((w,f)=>raw.set(w,f.slice()),{lastOnly:true})
    const batch = await motorBatch(device, stops ? 106 : stress ? 24 : 15, {weights,audit:reserve||passive||getUp ? capture : trace ? traceFrame : parity && compare, contactRows:parity?2:undefined})
    const module = await WebAssembly.compileStreaming(fetch('./controller.wasm'))
    if(getUp){
      const trial=await import('./ana-get-up.mjs')
      const result=await trial.getUp(batch,module,studioActor,raw,seed,seatSweep)
      if(faults.length)throw Error(faults.join(' / '))
      batch.close()
      return result
    }
    if(passive){
      const {checkPassive}=await import('./ana-passive-check.mjs')
      const data=await checkPassive(device,batch,module,studioActor,raw)
      if(faults.length)throw Error(faults.join(' / '))
      return data
    }
    if(brain){
      const {checkBrain}=await import('./ana-brain-check.mjs')
      const data=await checkBrain(device,batch,module,studioActor)
      if(faults.length)throw Error(faults.join(' / '))
      return data
    }
    if(support){
      const {supportTrials}=await import('./ana-support-trials.mjs')
      const data=await supportTrials(device,batch,module,studioActor,equilibrium,corePaths,reserve?raw:null,stress)
      if(weights)data.controller='ana-ctrnn-v2'
      if(faults.length)throw Error(faults.join(' / '))
      return data
    }
    if(star){
      const w=new WebAssembly.Instance(module,{}).exports
      w.ana_who(0);w.ana_body(2)
      if(!w.gpu_stand(1,0,0))throw Error('Cannot stand')
      const actor=studioActor(w,'star'), poses=[]
      for(let t=0;t<360;t+=8){
        await batch.step([actor],8)
        const ptr=w.ana_tick(0)
        const a=new Float32Array(w.memory.buffer,ptr,4)
        if(a[1]||!a[3])throw Error('Failed stretch '+t)
        if(t===0||t===352)poses.push(Array.from(new Float32Array(w.memory.buffer,ptr+512*4,204)))
      }
      if(faults.length)throw Error(faults.join())
      const rest=Array.from({length:17},(_,i)=>[0,1,2].map(k=>w.ana_rest(i,k)))
      return {poses,rest}
    }
    if(recovery){
      const pushes=trace ? [[-18,0],[26,0],[0,26]] : oblique ? [16,18,20,-16,-18,-20].flatMap(f=>[[f,4],[f,-4]]) :
        [-1,1].flatMap(d=>[18,26,34].flatMap(f=>[[f*d,0],[0,f*d]]))
      const runs=[[0,0],...pushes].map(push=>({
        push,fall:null,swingMs:null,low:2,steps:0,latePath:0,lateSpeed:0,
      }))
      const impact=oblique?176:120
      const actors=runs.map(()=>{
        const w=new WebAssembly.Instance(module,{}).exports
        w.ana_who(0);w.ana_body(2)
        if(!w.gpu_stand(1,0,0))throw Error('Cannot stand')
        return studioActor(w,'balance')
      })
      // Validate the on-device map against the observations for the same
      // decision. Read the map only in the diagnostic, never in Holosuite.
      const sample=device.createBuffer({size:48*runs.length,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
      async function mapSample(){
        const cmd=device.createCommandEncoder()
        actors.forEach(({runtime:w},i)=>batch.copySupport(w,cmd,sample,i*48))
        device.queue.submit([cmd.finish()])
        await sample.mapAsync(GPUMapMode.READ)
        const data=new Float32Array(sample.getMappedRange().slice(0))
        sample.unmap()
        return data
      }
      if((await mapSample()).some(Boolean))throw Error('Stale support map')
      // A short-lived step can look settled at three seconds and then
      // topple sideways. Follow every survivor for six seconds.
      const interval=trace?1:8, duration=trace?720:1440
      for(let t=0;t<duration;t+=interval){
        if(t===impact)actors.forEach(({runtime:w},i)=>w.ana_push(...runs[i].push))
        // Retire fallen actors. This also exercises moving the other
        // actors between dispatch rows without swapping their maps.
        const active=actors.map((_,i)=>i).filter(i=>!runs[i].fall)
        if(!active.length)throw Error('No standing control')
        const out=await batch.step(active.map(i=>actors[i]),interval)
        const points=t%24===0?await mapSample():null
        active.forEach((i,row)=>{
          const w=actors[i].runtime
          const a=new Float32Array(w.memory.buffer,w.ana_tick(0),208), r=runs[i]
          if(!a[3]||!a.every(Number.isFinite))throw Error('Bad pose')
          if(points){
            const p=points.subarray(12*i,12*i+12)
            if(!p.every(Number.isFinite))throw Error('Nonfinite support map')
            if(out[row].recovery===0){
              if(Number(out[row].phase===2)!==p[7]+p[11])throw Error('Swinging foot mismatch')
              if(t===96 && !(p[6]>.3 && p[10]>.3))throw Error('Missing double support')
              if(trace){
                const f=frames.get(w), mass=f[31]
                const h=Math.max(.5,f[5]-Math.min(f[33],f[53])+.082)
                for(let k=0;k<2;k++){
                  const spin=k?f[88]:-f[90]
                  const capture=f[4+2*k]+f[8+2*k]*Math.sqrt(h/9.81)+spin/(mass*Math.sqrt(9.81*h))
                  if(Math.abs(p[k]-capture)>1e-5)throw Error('Stale capture point')
                  if(Math.abs(p[6+4*k]-f[35+20*k]/(9.81*mass))>1e-5)throw Error('Load mismatch')
                  for(let j=0;j<2;j++)if(p[4+4*k+j]!==f[92+6*k+2*j])throw Error('Pressure mismatch')
                }
              }
            }
          }
          if(trace && t%8===0 && t>=impact && !r.fall){
            const f=frames.get(w)
            const foot=j=>[...f.slice(j,j+4),...f.slice(j+4,j+7)]
            console.log(JSON.stringify({i,t,com:f.slice(4,7),v:f.slice(8,11),up:f.slice(16,19),
              trunk:f.slice(20,23),spin:f.slice(88,91),feet:[foot(32),foot(52)],
              pressure:[f.slice(92,95),f.slice(98,101)],phase:out[row].phase,steps:out[row].steps}))
          }
          if(a[1]&&!r.fall)r.fall=t+interval
          if(t>=impact && out[row].phase===2 && r.swingMs===null)r.swingMs=Math.round((t+interval-impact)/.24)
          r.steps=out[row].steps
          r.low=Math.min(r.low,a[5])
          if(t+interval===duration-120)r.last=r.start=[a[4],a[6]]
          if(t>=duration-120){
            // Net displacement can hide repeated sway. Also measure
            // path length and peak mass-centre speed during settling.
            const m=new Float64Array(w.memory.buffer,w.momentum(),15)
            const speed=Math.hypot(...m.subarray(4,7))/m[0]
            if(!Number.isFinite(speed))throw Error('Invalid mass-centre speed')
            r.lateSpeed=Math.max(r.lateSpeed,speed)
            r.latePath+=Math.hypot(a[4]-r.last[0],a[6]-r.last[1])
            r.last=[a[4],a[6]]
          }
          if(t+interval===duration){
            r.lateTravel=Math.hypot(a[4]-r.start[0],a[6]-r.start[1])
            delete r.start;delete r.last
          }
        })
      }
      sample.destroy()
      if(faults.length)throw Error(faults.join())
      return {runs,duration}
    }
    if(cervical){
      const models=[module]
      if(baseline)models.push(await WebAssembly.compileStreaming(fetch('./prior.wasm')))
      const runs=[], actors=[]
      for(const [index,model] of models.entries())for(const mode of ['balance','dance'])for(const shove of [0,24]){
        const w=new WebAssembly.Instance(model,{}).exports
        w.ana_who(0);w.ana_body(2)
        if(!w.gpu_stand(1,0,0))throw Error('Cannot stand')
        actors.push({mode,runtime:w})
        runs.push({index,mode,shove,fall:null,peak:0,travel:0,low:Infinity,excessDeg:[0,0,0],
          pivot:[0,1,2].map(k=>w.ana_rest(16,k)),poses:[]})
      }
      // Capture only the three moving frames needed for registration.
      for(let tick=0;tick<1440;tick+=4){
        if(tick===120)actors.forEach(({runtime:w},i)=>{
          const impulse=runs[i].shove/Math.hypot(1,.5)
          if(impulse)w.ana_push(-impulse,.5*impulse)
        })
        await batch.step(actors,4)
        actors.forEach(({runtime:w},i)=>{
          const run=runs[i], ptr=w.ana_tick(0)
          const a=new Float32Array(w.memory.buffer,ptr,4), links=new Float32Array(w.memory.buffer,ptr+512*4,204)
          if(!a[3]||!links.every(Number.isFinite))throw Error('Invalid physical frame '+tick)
          if(a[1]&&!run.fall)run.fall=tick+4
          run.low=Math.min(run.low,links[1])
          const hinges=new Float32Array(w.memory.buffer,w.gpu_body_joints()+29*12,9)
          for(let j=0;j<3;j++){
            const [q,lo,hi]=hinges.subarray(3*j,3*j+3)
            if(!(lo<0 && hi>0 && Number.isFinite(q)))throw Error('Missing neck joint report')
            run.excessDeg[j]=Math.max(run.excessDeg[j],Math.max(lo-q,q-hi)*180/Math.PI)
          }
          const up=[0,1,2].map(k=>[0,1,2].reduce((sum,j)=>sum+links[15+3*j+k]*links[196+3*j],0))
          run.peak=Math.max(run.peak,Math.acos(Math.min(1,Math.max(-1,up[1])))*180/Math.PI)
          if(run.up)run.travel+=Math.hypot(...up.map((x,k)=>x-run.up[k]))
          run.up=up
          run.poses.push([...links.subarray(0,24),...links.subarray(192,204)])
        })
      }
      for(const {runtime:w} of actors)if(w.motor_read(0,0)!==1440||w.ana_tick(1)!==0)throw Error('Host took over GPU actor')
      if(faults.length)throw Error(faults.join(' / '))
      batch.close()
      return {runs}
    }
    if (tissue) {
      const { tissueDrive, workOf, fibreWork } = await import('./tissue-drive.js')
      const { terrain, muscleCount, muscleReport, linkCount } = await import('./anatomy-gpu.js')
      const groups = ['forearm', 'hand', 'upper back', 'shoulder', 'chest', 'thigh front', 'calf', 'neck', 'sinew arm', 'abdomen']
      const actors = await Promise.all(['hands','star'].map(async (mode,i) => {
        const runtime = new WebAssembly.Instance(module,{}).exports
        runtime.ana_body(2)
        if (!runtime.gpu_stand(1 - .15*i, 0, 0)) throw Error('Failed to initialize body')
        const drive = tissueDrive(device, (cmd,to) => batch.copyActivation(runtime,cmd,to))
        const output = await drive.bind(groups)
        if (output !== await drive.bind(groups.slice())) throw Error('Unshared muscle groups')
        return { runtime, mode, hand: 1, drive, output }
      }))
      let maxError = 0, checks = 0, reports = 0
      async function check(actor, empty = false) {
        const { runtime:w, drive, output } = actor
        drive.update()
        const muscleBytes=12*muscleCount, linkBytes=empty ? 0 : 72*linkCount
        const read = device.createBuffer({ size:output.size+muscleBytes+linkBytes, usage:GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ })
        const cmd = device.createCommandEncoder()
        batch.copyMuscles(w,cmd,read)
        cmd.copyBufferToBuffer(output,0,read,muscleBytes,output.size)
        const links=empty?null:device.createBuffer({size:linkBytes,usage:GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST})
        if(links){
          batch.copyLinks(w,cmd,links)
          cmd.copyBufferToBuffer(links,0,read,muscleBytes+output.size,linkBytes)
        }
        device.queue.submit([cmd.finish()])
        await read.mapAsync(GPUMapMode.READ)
        const data=read.getMappedRange()
        const measured=new Float32Array(data.slice(muscleBytes,muscleBytes+output.size))
        if(measured.length!==2*groups.length+fibreWork(new Float32Array(muscleCount)).length)throw Error('Wrong tissue recruitment width')
        const mirror=empty ? null : w.gpu_mailbox()
        function same(offset,size,start){
          const actual=new Float32Array(data,offset,size/4)
          const want=empty?new Float32Array(size/4):new Float32Array(w.memory.buffer,mirror+4*start,size/4)
          if(!actual.every((v,i)=>Number.isFinite(v) && v===want[i]))throw Error('Stale actor report at '+start)
        }
        same(0,muscleBytes,muscleReport)
        if(links)same(muscleBytes+output.size,linkBytes,terrain+64)
        links?.destroy()
        reports++
        read.unmap()
        read.destroy()
        let expected = new Float32Array(measured.length)
        if (!empty) {
          const p = w.gpu_pose_begin()
          if (!p) throw Error('Missing mirror pose')
          const commands=new Float32Array(w.memory.buffer,p+4*(terrain-muscleCount),muscleCount)
          expected.set(workOf(groups,commands))
          expected.set(fibreWork(commands),2*groups.length)
          w.gpu_abort()
        }
        for (let i=0; i<measured.length; i++) {
          maxError = Math.max(maxError,Math.abs(measured[i]-expected[i]))
          if (!(maxError < 1e-6)) throw Error('Group '+i+' received '+measured[i]+' expected '+expected[i])
          checks++
        }
        return measured
      }
      await check(actors[0],true)
      await batch.step(actors,4)
      const first = await check(actors[0])
      await batch.step(actors.slice().reverse(),4)
      const active = await check(actors[0])
      const other = await check(actors[1])
      if (!(active[0]>0 && active[1]>0 && first.some((v,i)=>v!==active[i]) && active.some((v,i)=>v!==other[i])))
        throw Error('Constant or missing muscle activity')
      await batch.step([actors[1]],4)
      await check(actors[0])
      batch.release(actors[0].runtime)
      await check(actors[0],true)
      for (const actor of actors) actor.drive.close()
      batch.close()
      if (faults.length) throw Error(faults.join(' / '))
      return { checks, reports, maxError, forearms:[active[0],active[1]] }
    }
    if (thumbs) {
      const {checkThumbRelease}=await import('./ana-hand-checks.mjs')
      const casts=await checkThumbRelease(module,batch,device)
      batch.close()
      if(faults.length) throw Error(faults.join(' / '))
      return {casts,device:adapter.info.architecture}
    }
    if (mechanics) {
      await (await import('./ana-hand-checks.mjs')).checkDigitContact(device)
      // Exercise the same landing detector with known force histories.
      // This fixture has no access to the motor or mechanical state.
      const {gaitWGSL}=await import('./contacts-gpu.js')
      const cases=device.createShaderModule({code:gaitWGSL+`
        @group(0) @binding(0) var<storage,read_write> streaks:array<f32>;
        @compute @workgroup_size(1)
        fn test(@builtin(global_invocation_id) id:vec3u){
          var g=Gait();
          for(var i=0u;i<280;i++){
            let step=i/70;
            let phase=i%70;
            let left=step%2==1 && id.x!=1;
            let loaded=select(vec2f(.9,0.),vec2f(0.,.9),left);
            var feet=select(loaded,vec2f(0.),phase>=56);
            if(id.x==2 && phase>=56){feet=vec2f(.5,.5);}
            if(id.x==3 && phase>=56 && phase<68){feet=loaded;}
            let x=select(.006*f32(i),0.,id.x==4);
            let mode=select(3.,12.,id.x==6 && step>=2);
            g=observeGait(g,mode,id.x!=5 || phase<60,x,feet);
          }
          streaks[id.x]=g.best;
        }`})
      const pipeline=await device.createComputePipelineAsync({layout:'auto',compute:{module:cases,entryPoint:'test'}})
      const output=device.createBuffer({size:28,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC})
      const status=device.createBuffer({size:28,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
      const enc=device.createCommandEncoder(), pass=enc.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(0,device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:output}}]}))
      pass.dispatchWorkgroups(7)
      pass.end()
      enc.copyBufferToBuffer(output,0,status,0,28)
      device.queue.submit([enc.finish()])
      await status.mapAsync(GPUMapMode.READ)
      const streaks=Array.from(new Float32Array(status.getMappedRange()))
      status.unmap()
      output.destroy()
      status.destroy()
      // Alternating flight, hopping, walking, transient unloading,
      // jumping in place, falling, and a change of intent.
      if(streaks.join()!=='3,0,0,0,0,0,1') throw Error('Gait classification '+streaks)
      const build=(boot=0,air=false,initial=null)=>{
        const w=new WebAssembly.Instance(module,{}).exports
        w.ana_who(0)
        w.ana_body(2)
        if(!w.gpu_stand(1,boot,0)) throw Error('Initialisation failed')
        const drives=new Float32Array(150)
        let seeded=false
        const runtime={...w,gpu_begin(){throw Error('CPU observation in live loop')},
          gpu_commit(){throw Error('CPU integration in live loop')},
          gpu_pose_begin(){
            if(seeded) throw Error('Re-uploaded simulated state')
            seeded=true
            const ptr=w.gpu_pose_begin()
            // Initial conditions only. Start in free flight with the right leg raised.
            if(air){
              const p=new Float32Array(w.memory.buffer,ptr,446)
              p[1]+=3
              p[13]=3
              p[32+2*17]=1
            }
            initial?.(new Float32Array(w.memory.buffer,ptr,w.gpu_pose_words()))
            return ptr
          },
          gpu_publish(){
            drives.set(new Float32Array(w.memory.buffer,w.gpu_output(),150))
            w.gpu_publish()
          }}
        return {runtime,w,drives,mode:'balance'}
      }
      function pose({w}){
        const ptr=w.gpu_pose_begin()
        const p=new Float32Array(w.memory.buffer,ptr,446).slice()
        w.gpu_abort()
        return p
      }
      const bound=(name,d,limit)=>{
        if(!(d<=limit)) throw Error(name+' error '+d+' exceeds '+limit)
        maxima[name]=Math.max(maxima[name]??0,d)
      }
      // Fifty-three hinges, two directions each. Start just inside a stop, in
      // flight. After the initial state every tick belongs to WebGPU.
      if(stops) {
        const hands=(await import('./hand-table.json',{with:{type:'json'}})).default.sides
        const trials=[]
        const radians=pair=>pair.map(x=>x*Math.PI/180)
        const groups=hands.map(side=>({
          axes:[side.joints[1][0],side.carpus.axis,side.joints[2][0],...side.arch.map(a=>a.axis)],
          ranges:[radians([-35,40]),side.carpus.limit,radians([-30,20]),...side.arch.map(a=>a.limit)]
        }))
        const neck=[29,30,31]
        groups.push({axes:neck,ranges:[[-45,55],[-65,65],[-40,40]].map(radians)})
        const {w:source}=build()
        const address=source.gpu_model() // May grow WASM memory
        const model=new Float32Array(source.memory.buffer,address,168+12*82)
        // Exercise each SDF-derived scapular contact in both directions.
        // Initial conditions only. Check independent actors before reusing
        // their GPU slots for the distal and cervical impacts below.
        const planes=new Float32Array(source.memory.buffer,address+7912*4,8)
        const blades=[]
        for(let i=0;i<4;i++)for(const direction of [-1,1]){
          const j=78+(i>>1), k=j+2, slope=planes[2*i], intercept=planes[2*i+1]
          const up=i%2?.1:-.045, elevation=intercept-slope*up+.0005
          const actor=build(i,true,p=>{
            p[32+2*j]=elevation
            p[32+2*k]=up
            p[33+2*j]=direction*3
            p[33+2*k]=1
          })
          blades.push({...actor,j,k,slope,intercept,up,elevation,direction})
        }
        await batch.step(blades)
        for(const b of blades){
          const p=pose(b), {j,k,up,elevation,direction,slope,intercept}=b
          const gap=p[32+2*j]+slope*p[32+2*k]-intercept
          for(const [i,q] of [[j,elevation],[k,up]])
            bound('bladeIntegral',Math.abs(p[32+2*i]-q-p[33+2*i]/240),1e-6)
          if(direction<0){
            bound('bladeContact',Math.abs(gap),5e-5)
            if(Math.abs(p[32+2*k]-up)<1e-4)throw Error('Blade did not slide')
          }else if(!(gap>.001))throw Error('Blade did not separate')
          batch.release(b.runtime)
        }
        const digits=hands.map(side=>side.joints.slice(3).map(([j])=>j))
        for(const axes of digits)groups.push({axes,ranges:axes.map(j=>model.slice(168+12*j+3,168+12*j+5))})
        for(const {axes,ranges} of groups) {
          for(const [n,j] of axes.entries()) for(const sign of [-1,1]) {
            const end=ranges[n][+(sign>0)]
            const actor=build(trials.length%4,true,p=>{
              for(const k of axes){p[32+2*k]=0;p[33+2*k]=0}
              p[32+2*j]=end-sign*.001
              p[33+2*j]=sign*50
            })
            trials.push({...actor,j,sign,end})
          }
        }
        await batch.step(trials)
        const reached=[]
        for(const trial of trials){
          const {j,sign,end}=trial
          const q=pose(trial)
          if(q[3]!==1 || !q.every(Number.isFinite))throw Error('Invalid impact state')
          const excess=sign*(q[32+2*j]-end)
          bound('excursion',Math.max(0,excess),.00005)
          if(Math.abs(excess)<.00005)reached.push(trial)
          // Confirm the integrated angle matches the mechanically solved rate.
          bound('integral',Math.abs(q[32+2*j]-(end-sign*.001+q[33+2*j]/240)),1e-6)
        }
        if(!hands.every(h=>reached.some(t=>t.j===h.joints[2][0])))throw Error('Missing lateral stop on a hand: '+JSON.stringify(reached.map(t=>t.j)))
        const cervical=reached.filter(t=>neck.includes(t.j))
        if(cervical.length!==6)throw Error('Missing neck impacts '+JSON.stringify(cervical.map(t=>[t.j,t.sign])))
        await batch.step(trials,8)
        // The wrist check measures a fixed-axis clearance. The neck's
        // admissible interval also changes as the other axes move.
        const digitStops=digits.map(axes=>reached.filter(t=>axes.includes(t.j)))
        const handStops=reached.filter(t=>!neck.includes(t.j)&&!digits.some(axes=>axes.includes(t.j)))
        if(digitStops.some(list=>!list.length))throw Error('Missing finger impacts')
        if(handStops.some(t=>!(t.sign*(t.end-pose(t)[32+2*t.j])>.001)))throw Error('Hand recoil failed')
        const clearance=t=>{
          const p=new Float32Array(t.w.memory.buffer,t.w.gpu_body_joints()+12*t.j,3)
          return t.sign*(p[t.sign<0?1:2]-p[0])
        }
        const recoil=cervical.map(clearance)
        await batch.step(trials,8)
        const gap=cervical.map(clearance)
        await batch.step(trials,8)
        const late=cervical.map(clearance)
        const fingers=digitStops.map(list=>({reached:list.length,
          released:list.filter(t=>t.sign*(t.end-pose(t)[32+2*t.j])>.001).length}))
        if(fingers.some(f=>f.released!==f.reached))throw Error('Finger recoil failed '+JSON.stringify(fingers))
        // Require inward motion away from the moving stop over the
        // sampling interval. At 240 Hz a single rate can change sign.
        if(late.some((x,j)=>!(x>.001 && x>recoil[j])))throw Error('Head stayed loaded '+JSON.stringify({recoil,gap,late}))
        batch.close()
        if(faults.length)throw Error(faults.join(' / '))
        return {stops:trials.length,blades:blades.length,reached:reached.length,recoil,gap,late,fingers,maxima,device:adapter.info.architecture}
      }
      if(elastic){
        const pair=palms?'palms':'thighs',flag=palms?'palmInertia':'elastic'
        const ids=palms?[4,33]:[10,13]
        async function verifySplit(actor,modes){
          const {w}=actor
          const address=w.mass_motion()
          const ledger=new Float64Array(w.memory.buffer,address,w.gpu_ledger_words()).slice()
          const split=await (palms?batch.readPalmMass(actor.runtime):batch.readThighMass(actor.runtime))
          for(const side of [0,1]){
            const [core,soft]=split.slice(2*side,2*side+2)
            if(core.link!==ids[side] || soft.link!==ids[side])throw Error('Wrong link')
            const o=24*ids[side],mass=ledger[o]
            bound('splitMass',Math.abs(mass-core.mass-soft.mass),1e-5)
            bound('splitMass',Math.abs(modes[side].kg-soft.mass),1e-5)
            for(const [key,j] of [['world',1],['worldVelocity',4],['body',10],['bodyVelocity',13]]){
              for(let k=0;k<3;k++){
                const mean=(core.mass*core[key][k]+soft.mass*soft[key][k])/mass
                bound('splitCentre',Math.abs(mean-ledger[o+j+k]),1e-5)
              }
            }
            const gap=Math.hypot(...core.world.map((x,k)=>x-soft.world[k]))
            bound('splitTravel',Math.abs(gap-Math.abs(modes[side].offset)),1e-6)
          }
        }
        const actors=[build(0,true),build(3,true),build(0,true),build(),build()]
        for(const i of [0,1,3])actors[i][flag]=true
        const first=await batch.step(actors)
        const start=actors.slice(0,2).map((a,i)=>measure(a,first[i][pair]))
        bound('bootMass',Math.abs(start[1][0]-start[0][0]-3),1e-5)
        const peak=[0,0],last=[]
        let reaction=0
        for(let frame=0;frame<12;frame++){
          const order=frame%2?actors:actors.slice().reverse()
          const state=await batch.step(order,8)
          for(const [i,a] of actors.entries()){
            const modes=state[order.indexOf(a)][pair]
            if(!a[flag] && modes.some(row=>Object.values(row).some(x=>x!==0)))throw Error('Cross-actor tissue state')
            if(i>1)continue
            await verifySplit(a,modes)
            const m=measure(a,modes),s=start[i]
            for(let j=0;j<3;j++){
              bound('angularDrift',Math.abs(m[7+j]-s[7+j]),.001)
              bound('linearDrift',Math.abs(m[4+j]-s[4+j]+(j===1?m[0]*9.81*(frame+1)*8/240:0)),.01)
            }
            last[i]=[s[0],s[8],m[8],s[10],m[10]]
            modes.forEach(({offset,potential,dissipation},side)=>{
              if(!(potential>=0 && dissipation>=0))throw Error('Active damping')
              peak[side]=Math.max(peak[side],Math.abs(offset))
            })
          }
          const a=pose(actors[0]),b=pose(actors[2])
          for(const j of palms?[8,52]:[17])reaction=Math.max(reaction,Math.abs(a[32+2*j]-b[32+2*j]))
        }
        if(!peak.every(x=>x>1e-4 && x<(palms?.02:.08)) || !(reaction>1e-5))throw Error('Missing or excessive response '+JSON.stringify({peak,reaction}))
        for(const a of actors)batch.release(a.runtime)
        console.log(JSON.stringify({pair,peak,reaction,maxima}))
        const cases=(palms?['balance','dance','hands','box']:['balance','dance','walk','run','balance']).flatMap((mode,j)=>[false,true].map(elastic=>{
          const actor=build()
          Object.assign(actor,{mode,[flag]:elastic,hand:mode==='hands'?1:0})
          return {actor,origin:pose(actor)[0],history:{mode,elastic,shove:j===4,peak:0,fall:null,distance:0}}
        }))
        // The same intents and environment in adjacent slots. Pair a
        // rigid and compliant actor for each task, without resetting on falls.
        for(let t=0;t<(palms?480:720);t+=8){
          if(t===120)for(const {actor,history} of cases)if(history.shove)actor.w.ana_push(-50,0)
          const rows=await batch.step(cases.map(c=>c.actor),8)
          cases.forEach(({actor,origin,history:h},i)=>{
            const modes=rows[i][pair]
            h.peak=Math.max(h.peak,...modes.map(row=>Math.abs(row.offset)))
            const frame=new Float32Array(actor.w.memory.buffer,actor.w.ana_tick(0),4)
            if(frame[1] && h.fall===null)h.fall=t+8
            h.distance=pose(actor)[0]-origin
          })
        }
        const trials=cases.map(c=>c.history)
        console.log(JSON.stringify(trials))
        if(trials.some(h=>h.elastic ? !(h.peak>0 && h.peak<.10) : h.peak!==0))
          throw Error('Invalid passive response')
        if(trials.slice(0,4).some(h=>h.fall))throw Error('Lost balance in unforced trial')
        batch.close()
        if(faults.length)throw Error(faults.join(' / '))
        return {mechanics:true,maxima,peak,hipDifference:reaction,spin:last,trials}
      }
      const {checkHands,landmarks}=await import('./ana-hand-checks.mjs')
      const skin=checkHands(device,batch,bound)
      const subject=build(), oracle=build(), h=oracle.w
      for(let step=0;step<16;step++){
        await batch.step([subject])
        await skin.tick(subject)
        h.gpu_begin()
        new Float32Array(h.memory.buffer,h.gpu_output(),150).set(subject.drives)
        if(h.gpu_commit()) throw Error('Rust reference rejected command')
        const a=pose(subject), b=pose(oracle)
        for(let i=0;i<346;i++){
          const d=Math.abs(a[i]-b[i])
          if(i>=23 && i<26) bound('load',d,.1)
          else if(i>=196) bound('activation',d,2e-6)
          else if(i>=32 && i%2) bound('angularRate',d,.005)
          else bound('pose',d,.0001)
        }
      }
      const single=build(), grouped=build()
      for(const a of [single,grouped]){a.palmInertia=true;a.w.ana_push(12,-7)}
      let serialState, batchState
      for(let i=0;i<32;i++) serialState=await batch.step([single])
      for(let i=0;i<4;i++) batchState=await batch.step([grouped],8)
      if(JSON.stringify(serialState)!==JSON.stringify(batchState)) throw Error('Substeps changed motor report')
      const lag=await skin.compare(single,grouped)
      const a=pose(single), b=pose(grouped)
      if(a[3]!==32 || !a.every((v,i)=>v===b[i]) || !single.drives.every((v,i)=>v===grouped.drives[i]))
        throw Error('Substeps changed shove timing, physics or recruitment')
      // Compare the GPU totals with a separate sum of link momenta after
      // recomputing all world transforms and velocities in double precision.
      function measure({w},modes){
        const ptr=w.momentum()
        const m=new Float64Array(w.memory.buffer,ptr,15).slice()
        w.gpu_begin()
        w.gpu_abort()
        const lp=w.gpu_reference_ledger(), rp=w.ana_tick(0)
        const l=new Float64Array(w.memory.buffer,lp,w.gpu_ledger_words()).slice()
        const r=new Float32Array(w.memory.buffer,rp,512+1246+60)
        const totals=new Float64Array(12)
        if(l.length!==60*24) throw Error('Missing forearm mass')
        for(let i=0;i<l.length/24;i++){
          // The internal right elbow frame follows the public skin sample.
          const o=24*i, j=512+(i>=58?1140+12*(i-58):i>=56?1114+12*(i-56):i>=54?1088+12*(i-54):i>=49?1002+12*(i-49):12*i)+3
          if(modes && (palms ? i===4 || i===33 : i===10 || i===13)){
            // Independently split the original Rust rigid mass, advancing
            // the mobile fraction along palm Z or thigh X.
            const axis=palms?2:0
            const {kg,offset,speed,relativeKinetic}=modes[+(i===33||i===13)]
            const f=kg/l[o]
            if(!(palms?f>.2 && f<.4:f>.5 && f<.8)) throw Error('Invalid mass split '+JSON.stringify({i,f,modes}))
            const x=[r[j+axis],r[j+3+axis],r[j+6+axis]]
            const reduced=kg*(1-f)
            bound('relativeEnergy',Math.abs(relativeKinetic-.5*reduced*speed**2),.0001)
            let energy=0
            for(let d=0;d<3;d++){
              const y=(d+1)%3,z=(d+2)%3
              const value=(l[o+7+y]*x[z]-l[o+7+z]*x[y])*offset+speed*x[d]
              energy+=.5*((l[o]-kg)*l[o+4+d]**2+kg*(l[o+4+d]+value)**2)
              l[o+1+d]+=f*offset*x[d]
              l[o+4+d]+=f*value
            }
            l[o+22]=energy
            // Keep the spin energy consistent with the shifted inertia.
            const axial=l[o+7]*x[0]+l[o+8]*x[1]+l[o+9]*x[2]
            l[o+23]+=.5*reduced*offset**2*(l[o+7]**2+l[o+8]**2+l[o+9]**2-axial**2)
            for(const a of palms?[19,20]:[20,21])l[o+a]+=reduced*offset**2
          }
          totals[0]+=l[o]
          for(let k=0;k<3;k++){
            const y=(k+1)%3,z=(k+2)%3
            totals[1+k]+=l[o]*l[o+1+k]/m[0]
            totals[4+k]+=l[o]*l[o+4+k]
            totals[7+k]+=l[o]*((l[o+1+y]-m[1+y])*l[o+4+z]-(l[o+1+z]-m[1+z])*l[o+4+y])
            const spin=r[j+k]*l[o+7]+r[j+3+k]*l[o+8]+r[j+6+k]*l[o+9]
            for(let d=0;d<3;d++) totals[7+d]+=r[j+3*d+k]*l[o+19+k]*spin
            totals[10]+=l[o+19+k]*r[j+3+k]**2
          }
          totals[10]+=l[o]*((l[o+1]-m[1])**2+(l[o+3]-m[3])**2)
          totals[11]+=l[o+22]+l[o+23]
        }
        for(let i=0;i<12;i++) bound('totals',Math.abs(m[i]-totals[i]),.001)
        return totals
      }
      const flight=[build(0,true),build(3,true)]
      await batch.step(flight)
      const first=flight.map(actor=>measure(actor))
      for(let i=0;i<12;i++) await batch.step(flight,8)
      const spin=flight.map((actor,i)=>{
        const m=measure(actor), s=first[i]
        for(let j=0;j<3;j++){
          bound('angularDrift',Math.abs(m[7+j]-s[7+j]),.001)
          bound('linearDrift',Math.abs(m[4+j]-s[4+j]+(j===1?m[0]*9.81*96/240:0)),.01)
        }
        if(Math.abs(m[10]-s[10])<.01 || Math.abs(s[8])<1) throw Error('Insufficient change in rotational inertia')
        return {mass:m[0],inertia:[s[10],m[10]],angular:[s[8],m[8]]}
      })
      bound('bootMass',Math.abs(spin[1].mass-spin[0].mass-3),1e-6)
      // Audit both hands in the same trial. Use the fitted model's
      // coupled limits, including spread as each knuckle flexes.
      const moving=['hands','box','dance','star'].map(mode=>({...build(),mode}))
      const hands=(await import('./hand-table.json',{with:{type:'json'}})).default.sides
      const shoulder=[0,1].map(()=>({peak:0,mm:0,force:0,upward:0,serratus:0}))
      const groups={girdle:[78,79,80,81],neck:[29,30,31],arms:[3,4,5,6,13,14,15,16]}
      for(const [i,side] of ['right','left'].entries()){
        const hand=hands[i].joints.map(j=>j[0])
        groups[side+'Palm']=hands[i].arch.map(a=>a.axis)
        groups[side+'Wrist']=[...hand.slice(0,3),hands[i].carpus.axis]
        groups[side+'Thumb']=hand.slice(19)
        groups[side+'Fingers']=hand.slice(3,19)
      }
      // These actors differ only by a lateral impulse through the chest.
      // Require motion at the neck AND differential recruitment of the
      // two pairs of cervical paths during opposite disturbances.
      const lateral=[build(),build()]
      const tilt=lateral.map(()=>({peak:0,drive:0}))
      const angles={}
      const frames={poses:[],rest:Array.from({length:60},(_,i)=>[0,1,2].map(k=>moving[0].w.ana_rest(i,k)))}
      const shapes=[], sample=[], hold=[[],[],[],[]]
      const opening=[0,1].map(()=>({peak:0,settled:0}))
      for(let t=0;t<480;t+=4){
        moving[0].hand=[0,1,2,3][Math.floor(t/120)]
        if(t===32) lateral.forEach(({w},i)=>w.ana_push(0,i?-12:12))
        await batch.step([...moving,...lateral],4)
        if(t>=32 && t<152) lateral.forEach((actor,i)=>{
          const p=pose(actor), angle=p[32+2*31]*180/Math.PI
          const d=actor.drives, drive=d[34]+d[35]-d[70]-d[71]
          if(!Number.isFinite(angle+drive)) throw Error('Invalid neck response')
          if(Math.abs(angle)>Math.abs(tilt[i].peak)) tilt[i].peak=angle
          if(Math.abs(drive)>Math.abs(tilt[i].drive)) tilt[i].drive=drive
        })
        for(const {w,mode} of moving){
          const p=w.gpu_begin()
          const f=new Float32Array(w.memory.buffer,p,w.gpu_frame_words()).slice()
          w.gpu_abort()
          if(mode==='star'){
            const s=new Float32Array(w.memory.buffer,w.ana_tick(0)+512*4,1246)
            for(const [side,o] of shoulder.entries()){
              const a=s[1138+side], upper=side?8:2
              bound('elevation',Math.abs(a-f[128+12*(78+side)]),1e-6)
              const rest=frames.rest
              // Measure socket rise relative to the moving chest, independently
              // of the angle and of the visual guide transform.
              let rise=0
              for(let k=0;k<3;k++) rise+=(s[upper*12+k]-s[12+k])*s[16+3*k]
              o.peak=Math.max(o.peak,a*180/Math.PI)
              o.mm=Math.max(o.mm,1000*(rise-rest[upper][1]+rest[1][1]))
              o.force=Math.max(o.force,s[1167+40*side])
              bound('upward',Math.abs(s[1164+side]-f[128+12*(80+side)]),1e-6)
              o.upward=Math.max(o.upward,s[1164+side]*180/Math.PI)
              o.serratus=Math.max(o.serratus,s[1187+40*side])
            }
          }
          const ptr=w.gpu_body_joints()
          if(!ptr) throw Error('Missing GPU joint report')
          const measured=new Float32Array(w.memory.buffer,ptr,96)
          for(let j=0;j<32;j++) for(let k=0;k<3;k++)
            bound('display',Math.abs(measured[3*j+k]-f[128+12*j+[0,2,3][k]]),2e-6)
          for(const [region,axes] of Object.entries(groups)) for(const j of axes){
            const d=128+j*12, q=f[d]
            const excess=Math.max(0,q-f[d+3],f[d+2]-q)*180/Math.PI
            if(!Number.isFinite(excess)) throw Error('Invalid '+region)
            if(!angles[region] || excess>angles[region].excess) angles[region]={excess,mode,t:t+4,j}
          }
          if(t%120===116) frames.poses.push(Array.from(new Float32Array(w.memory.buffer,w.ana_tick(0)+512*4,1246)))
          // Reconstruct the ray from the physical result, independently
          // of the input to recruitment. Check release as well as the hold.
          if(mode==='hands' && t>=240 && t<360){
            opening.forEach((o,i)=>{
              const a=104+12*i
              o.peak=Math.max(o.peak,Math.hypot(...f.subarray(a+3,a+6)))
              o.ray=Array.from(f.subarray(a,a+3))
              const [radial,distal,dorsal]=o.ray
              if(radial>.45 && distal<-.7 && dorsal>-.36 && dorsal<-.12){
                if(!o.settled) o.settled=t+4-240
              }else o.settled=0
            })
          }
          if(mode==='hands' && t%120>=60){
            const pair=landmarks(w)
            hold[Math.floor(t/120)].push(pair.flatMap(s=>[s.local[2],...s.pads]))
            if(t%120===116) shapes.push(pair)
          }
          if(mode==='hands' && t%120===116) sample.push(hands.map(s=>s.joints.map(([j])=>Math.round(f[128+j*12]*180/Math.PI))))
        }
      }
      // A single snapshot may hide a limit cycle. Measure the distance
      // of every distal pad from its own moving palm over the last 250 ms.
      const variation=hold.map(rows=>rows[0].map((_,i)=>{
        const mean=rows.reduce((a,p)=>a+p[i],0)/rows.length
        return Math.sqrt(rows.reduce((a,p)=>a+(p[i]-mean)**2,0)/rows.length)
      }))
      if(!variation.flat().every(x=>x<3)) throw Error('Digit instability in mm '+JSON.stringify(variation))
      if(tilt.some(({peak,drive},i)=>Math.abs(peak)<1 || Math.abs(drive)<.05 ||
        Math.sign(peak)!==(i?1:-1) || peak*drive>=0))
        throw Error('Missing bilateral neck response '+JSON.stringify(tilt))
      // Deviations are measured against compliant stops. A motionless
      // hand or a saturated thumb would also pass a range-only check.
      for(const [name,{excess,j}] of Object.entries(angles)){
        if(excess>(name.endsWith('Fingers')?3:1)) throw Error(name+' joint '+j+' exceeds limit by '+excess+' degrees '+JSON.stringify(angles[name]))
      }
      for(let side=0;side<2;side++){
        const [rest,fist,open,point]=sample.map(pair=>pair[side])
        const o=opening[side], tip=shapes[2][side].local
        // Regression bounds for this reference hand. Avoid a wide hook,
        // a forced flat thumb, slow creep or a violent initial release.
        if(!o.settled || o.settled>60 || o.peak>9 || tip[0]<55 || tip[2]<-48 || tip[2]>-20 ||
          Math.abs(open[20])>=19 || shapes[2][side].gap<15)
          throw Error('Thumb release on side '+side+' '+JSON.stringify({o,tip,open}))
        if(Math.abs(rest[19])>20 || Math.abs(rest[20])>16) throw Error('Thumb resting at limit on side '+side+' '+rest.slice(19))
        for(let j=3;j<19;j+=4){
          if(fist[j]+fist[j+2]-open[j]-open[j+2]<45) throw Error('Finger did not flex on side '+side+' at '+j)
        }
        // Pad endpoints projected onto the palm normal, in mm. Reject
        // both a loose hook and an endpoint driven into the palm plane.
        // This is a geometric bound, not a contact force measurement.
        const pads=shapes[1][side].pads
        if(!pads.every(z=>z>=-42 && z<=-16))
          throw Error('Incomplete or penetrating closure on side '+side+' '+pads)
        // The thumb must fold across the index/middle rays and
        // finish near their surfaces. Allow a few mm for compliance.
        const {gap,local}=shapes[1][side]
        if(!(gap>=-5 && gap<=8 && Math.abs(local[0])<18 && local[1]>-108))
          throw Error('Thumb not opposed on side '+side+' '+JSON.stringify(shapes[1][side]))
        if(point[3]+point[5]+30>point[11]+point[13]) throw Error('Index failed to separate on side '+side)
      }
      if(faults.length) throw Error(faults.join(' / '))
      batch.close()
      if(!shoulder.every(o=>o.peak>2 && o.mm>5 && o.force>10 && o.upward>2 && o.serratus>10))
        throw Error('Missing loaded shoulder elevation '+JSON.stringify(shoulder))
      return {mechanics:true,shoulder,opening,streaks,maxima,spin,tilt,angles,sample,lag,shapes,variation,frames}
    }
    if (parity) {
      const reference=await (await import('./serial.js')).motorBatch(device,12,{contactRows:126})
      const cohort=()=>Array.from({length:12},(_,i)=>{
        const w=new WebAssembly.Instance(module,{}).exports
        w.ana_who(i)
        w.ana_body(2)
        if (!w.gpu_stand(.8+.03*i,i%4,0)) throw Error('Invalid reference body')
        const drives=new Float32Array(150)
        // The solver must advance on-device. Capture the commands only
        // after dispatch, while publishing the display mirror.
        const runtime={...w,gpu_commit(){throw Error('Host performed mechanical integration')},gpu_publish(){
          drives.set(new Float32Array(w.memory.buffer,w.gpu_output(),150))
          return w.gpu_publish()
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
        for(let i=0;i<a.length;i++){
          const read=({runtime:w})=>new Float32Array(w.memory.buffer,w.ana_tick(0),512+1246)
          const live=read(a[i]), full=read(b[i])
          // Unused ground contact slots do not form part of the pose.
          if(!live.every((x,k)=>(k>=270+4*live[2] && k<512) || x===full[k]))
            throw Error('Contact mirror mismatch at tick '+t+' actor '+i)
        }
        if(JSON.stringify(parallel)!==JSON.stringify(serial)) throw Error('Status divergence at tick '+t)
        for(let i=0;i<a.length;i++) for(let j=0;j<a[i].drives.length;j++){
          if(a[i].drives[j]!==b[i].drives[j]) throw Error('Drive divergence at tick '+t+', actor '+i+', muscle '+j)
          comparisons++
        }
      }
      if(faults.length) throw Error(faults.join(' / '))
      batch.close()
      reference.close()
      return {comparisons,samples,pressure,transfers:batch.transfers,dense:reference.transfers,maxima,device:adapter.info.architecture}
    }
    const actors = ['balance','walk','trail','sprint','rise','dance','box','hands','chair','balance','chair','dance','sprint','sprint','run'].map((mode,i) => {
      const w = new WebAssembly.Instance(module, {}).exports
      w.ana_who(i===9 ? 2 : 0); w.ana_body(2); if (!w.gpu_stand(i===9 ? .96 : 1, i===10 ? 3 : 0, 0)) throw Error('Boot initialisation failed')
      if (i===2||i===3) w.trail_start(3000021)
      if(i===12||i===13) w.trail_start(i===12 ? 38 : 9124)
      return studioActor(w,mode,{hand:1})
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
        if(result[i].runRequested && !s.runTick) {
          s.runTick=tick+1
          s.runLoads=s.steps
        }
        if(result[i].aerialSteps>=2 && !s.runningTick) s.runningTick=tick+1
        s.bestAerialSteps=result[i].bestAerialSteps
        s.forwardLandings=result[i].forwardLandings
        // A stricter posture threshold excludes most of the forward
        // displacement of the pelvis during a fall.
        if(!s.fall && !a[1] && a[5]>.85 && a[23]>.85)
          s.uprightX=Math.max(s.uprightX??0,a[4]-s.startX)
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
    const [fresh]=await batch.step([studioActor(replacement,'balance')])
    if(fresh.recovery!==0 || fresh.steps!==0) throw Error('Reused slot retained state')
    if(faults.length) throw Error(faults.join(' / '))
    batch.close()
    return {elapsed,transfers:batch.transfers,device:adapter.info.architecture,states:states.map(s=>({...s,phases:[...s.phases]}))}
  }, {getUp,seatSweep,seed,hardware,parity,mechanics,elastic,palms,brain,passive,support,equilibrium,reserve,stress,weights,thumbs,tissue,stops,cervical,recovery,star,oblique,trace,baseline:!!prior})
  if(cervical){
    const {layerRig,carry,boneIndex,NM}=await import('../src/engine/characters/layer-rig.js')
    const info=JSON.parse(readFileSync(new URL('../src/engine/ana/bone-rig.json',import.meta.url)))
    const {rest}=JSON.parse(readFileSync(new URL('./layers/ana-poses.json',import.meta.url)))
    for(const run of result.runs){
      rest[16]=run.pivot
      const inside=layerRig(info,rest), m=new Float32Array(NM*12)
      for(let i=0;i<NM;i++)m.set([1,0,0,0,0,1,0,0,0,0,1,0],i*12)
      run.discMm=0
      for(const links of run.poses){
        for(const [j,b] of [0,1,16].entries())for(let r=0;r<3;r++){
          const v=12*j+3+3*r, row=links.slice(v,v+3)
          m.set([...row,links[12*j+r]-row.reduce((s,x,k)=>s+x*rest[b][k],0)],12*b+4*r)
        }
        const frames=inside(m)
        info.disc.slice(17).forEach((p,i)=>{
          const a=boneIndex('v:'+(17+i)), q=carry(frames,a+1,p)
          run.discMm=Math.max(run.discMm,1000*Math.hypot(...carry(frames,a,p).map((x,k)=>x-q[k])))
        })
      }
      delete run.poses;delete run.up
    }
  }
  if(mechanics && !thumbs && !stops && !elastic) {
    const {registration}=await import('./ana-hand-registration.mjs')
    result.registration=registration(result.frames)
    delete result.frames
  }
  if(star) {
    // Replay a held pose, eliminating acceleration. Measure only the
    // extra passive displacement due to tension. No input to the actor.
    const {layerRig,NM}=await import('../src/engine/characters/layer-rig.js')
    const {createSwing,SWING}=await import('../src/engine/characters/swing.js')
    const {readHeadSdf}=await import('../src/engine/characters/skin-shell.js')
    const {skinOf}=await import('../src/engine/characters/soft-bind.js')
    const data=readFileSync(new URL('../public/characters/ana-tissue.bin',import.meta.url))
    const file=await readHeadSdf(data.buffer.slice(data.byteOffset,data.byteOffset+data.length))
    const info=JSON.parse(readFileSync(new URL('../src/engine/ana/bone-rig.json',import.meta.url)))
    const inside=layerRig(info,result.rest)
    const {node,at,part}=skinOf(file)
    const bodies=[createSwing(file),createSwing(file,{...SWING,tension:0}),createSwing(file)]
    bodies[2].setSurfaceScale(.95)
    result.held=result.poses.map(links=>{
      const m=new Float32Array(NM*12)
      for(let i=0;i<NM;i++)m.set([1,0,0,0,0,1,0,0,0,0,1,0],i*12)
      for(let j=0;j<17;j++)for(let r=0;r<3;r++){
        const v=12*j+3+3*r, row=links.slice(v,v+3)
        m.set([...row,links[12*j+r]-row.reduce((s,x,k)=>s+x*result.rest[j][k],0)],12*j+4*r)
      }
      const frame=inside(m)
      for(const body of bodies){
        body.follow(0,frame,true)
        for(let k=0;k<36;k++)body.follow(1/60,frame)
      }
      function region(low,high,a=0,b=1){
        const mm=[]
        for(const [i,j] of node.entries())if(!part[i] && at[3*i]>.02 && at[3*i+1]>low && at[3*i+1]<high){
          const delta=[0,1,2].map(k=>bodies[a].way[3*j+k]-bodies[b].way[3*j+k])
          mm.push(1000*Math.hypot(...delta))
        }
        assert.ok(mm.length>10 && mm.every(Number.isFinite))
        mm.sort((a,b)=>a-b)
        return {points:mm.length,median:mm[mm.length>>1],p95:mm[Math.floor(.95*mm.length)],max:mm.at(-1)}
      }
      return {elbowSpan:Math.abs(links[38]-links[110]),chest:region(1.2,1.41),abdomen:region(1,1.18),
        shorteningOnly:{chest:region(1.2,1.41,2,0),abdomen:region(1,1.18,2,0)}}
    })
    delete result.poses;delete result.rest
  }
  if(recovery){
    // Do not count a late tumble or a motionless fall as a catch.
    const trials=result.runs.slice(1)
    const standing=trials.filter(r=>!r.fall && r.low>.8)
    const settled=standing.filter(r=>r.lateTravel<.05 && r.latePath<.075 && r.lateSpeed<.20)
    result.recovery={trials:trials.length,standing:standing.length,settled:settled.length,
      settledWithStep:settled.filter(r=>r.steps>0).length}
  }
  console.log(JSON.stringify(result))
  if(getUp){
    assert.equal(result.runs.length,seatSweep?8:7)
    assert.ok(result.runs.every(r=>r.ticks===2159&&r.pushes.length===1))
    if(!seatSweep){
      assert.ok(result.runs[1].switched>result.runs[1].fall)
      assert.equal(result.runs[2].switched-result.runs[2].landed,480)
    }
  }else if(passive){
    assert.equal(result.trials.length,12)
    for(const s of result.trials){
      assert.ok(s.error<1e-4 && Number.isFinite(s.peakAngle))
      if(!s.enabled)assert.equal(s.store,0)
      if(s.mode==='relax'){
        assert.equal(s.lateForce,0)
        assert.ok(s.height<.5)
        if(s.enabled)assert.ok(s.store>.01 && s.released>.01)
      }
      if(s.mode==='balance'||s.mode==='nudge')assert.ok(s.height>.8 && s.up>.9)
    }
  }else if(brain){
    const {runs,probes:p}=result
    const [duplicate,quiet,left,right,sound]=p[8]
    assert.deepEqual(duplicate,quiet)
    assert.ok(left.x.leftPop>right.x.leftPop && right.x.rightPop>left.x.rightPop)
    assert.notDeepEqual(left.u,right.u)
    assert.ok(sound.x.sound>0 && sound.x.windSide>0)
    assert.ok(p[160][2].x.leftPop===0 && p[160][3].x.rightPop===0)
    assert.ok(quiet.x.activation>0 && quiet.x.legCommand>0)
    for(const key of ['reserve','length']){
      const values=Object.values(p).map(rows=>rows[1].x[key])
      assert.ok(values.every(v=>Math.abs(v)<1) && Math.max(...values)-Math.min(...values)>1e-5,key+' saturated')
    }
    assert.ok(runs.every(s=>s.peak>0 && s.peak<=2 && !s.fall && s.lastSpeed<.20))
  }else if(support){
    if(stress){
      assert.equal(result.cases.length,24)
      for(let i=0;i<24;i+=2){
        const [base,trial]=result.cases.slice(i,i+2)
        assert.deepEqual(base.push,trial.push)
        assert.ok(!base.settled||trial.settled,'Lost recovery '+base.push)
      }
    }else if(reserve){
      assert.equal(result.cases.length,14)
      assert.ok(result.cases.every(s=>s.settled && s.effort.samples===15 && Number.isFinite(s.effort.opposed)))
    }else if(equilibrium){
      const [base,...rest]=result.cases
      assert.equal(rest.length,10)
      assert.equal(rest.at(-1).travel,base.travel,'Actor state leaked into quiet stance')
      assert.notEqual(rest.at(-2).travel,base.travel,'Custom standing profile had no effect')
      assert.ok(result.cases.slice(0,5).every(s=>s.settled && s.effort.samples===15))
    }else assert.equal(result.cases.length,15)
    if(!stress)assert.ok(!result.cases[0].fall && result.cases[0].settled)
    assert.ok(result.cases.every(s=>s.peakPad>0 && Number.isFinite(s.travel)))
  }else if(star){
    const [initial,raised]=result.held
    assert.ok(raised.elbowSpan>initial.elbowSpan+.1)
    for(const region of ['chest','abdomen']){
      assert.ok(raised[region].p95>initial[region].p95+.1,region+' tension did not increase')
      assert.ok(raised.shorteningOnly[region].p95>0 && raised.shorteningOnly[region].max<10)
      assert.ok(raised[region].max<10,region+' excessive passive shift')
    }
  }else if(trace){
    assert.ok(!result.runs[0].fall)
  }else if(recovery){
    assert.ok(!result.runs[0].fall && result.runs[0].steps===0)
    assert.equal(result.runs.length,13)
    assert.ok(result.runs.every(r=>r.fall || Number.isFinite(r.lateTravel)))
    if(!oblique){
      assert.ok(result.recovery.settled>=4,'Lost pressure or step recovery')
      const back=result.runs.find(r=>r.push[0]===-18)
      assert.ok(!back.fall && back.low>.8 && back.steps>0 && back.lateTravel<.05 &&
        back.latePath<.075 && back.lateSpeed<.20,'Backward step failed to settle')
    }
    for(const r of result.runs.filter(r=>Math.abs(r.push[1])===18 || r.push[0]===18 && !oblique)){
      assert.ok(!r.fall && r.low>.8 && r.lateTravel<.05,'Lost light shove recovery')
    }
  } else if(cervical) {
    for(const run of result.runs.filter(r=>!r.index)){
      assert.ok(run.discMm<(run.shove?3:.2), 'Cervical registration '+JSON.stringify(run))
      assert.ok(run.excessDeg.every(d=>d<1), 'Coupled neck limits '+JSON.stringify(run))
      assert.ok(run.travel>(run.mode==='dance'?.4:.01), 'Missing head movement')
      if(!run.shove){
        assert.equal(run.fall,null)
        assert.ok(run.peak<10)
      }
    }
  } else if(tissue) {assert.equal(result.checks,336);assert.equal(result.reports,6)}
  else if(stops) { assert.equal(result.stops,106); assert.equal(result.blades,8) }
  else if(thumbs) {
    const hands=result.casts.flat()
    assert.equal(hands.length,24)
    for(const {clearance,deepest,held,maximum} of hands){
      const [rest,raised,closed,open,released]=clearance
      // Geometric regression limits for these scaled capsule models.
      // A still hand could pass the free-space checks alone.
      for(const {mm,q} of clearance)assert.ok(Number.isFinite(mm) && q.every(Number.isFinite))
      for(const {mm} of [rest,raised,open,released])assert.ok(mm>10 && mm<40)
      assert.ok(closed.mm>=-2 && closed.mm<0)
      // Force and geometry are separate checks. An unpowered fist or
      // a transient pressure spike must not pass on rest geometry alone.
      assert.ok(deepest.depth>0 && deepest.depth<2.5 && deepest.pair.every(Number.isFinite))
      assert.ok(maximum>0 && maximum<15)
      assert.ok(held[1]>0 && held[3]>0)
      for(const i of [0,2,4])assert.equal(held[i],0)
      assert.ok(Math.abs(rest.mm-released.mm)<2)
    }
  }
  else if(mechanics) assert.equal(result.mechanics,true)
  else if(parity) {
    const {batches,spills,peakContacts,rows,bytes}=result.transfers
    assert.ok(spills>0 && spills<batches && rows>=peakContacts)
    assert.ok(bytes<result.samples*4*(4096+154+60*24))
    assert.equal(result.dense.peakConstraints,solverContacts)
    assert.ok(result.dense.peakContacts<solverContacts)
    assert.equal(result.comparisons,432000)
    assert.equal(result.samples,12*240)
    for(const p of result.pressure) assert.ok(p.loaded && p.unloaded && p.rolling)
  }
  else {
    const {states} = result
    assert.ok(states.every(s=>s.max>1))
    for (const i of [0,5,6,7,8,9,10,11]) assert.ok(!states[i].fall, 'Fell in exercise '+i)
    assert.ok(states[8].min<.93 && states[8].min!==states[10].min)
    assert.ok(Math.abs(states[10].mass-states[8].mass-3)<2e-5)
    assert.ok(Math.abs(states[0].mass-states[9].mass)>1)
    // The first mobile-shoulder build passed the old 840-tick gate,
    // then toppled at ticks 1674–1724. Require the entire eight seconds
    // and measure travel without credit for a collapsing pelvis.
    for(const i of [1,2,3,12,13,14]) {
      const s=states[i]
      if(i===3 || i>=12) assert.ok(s.runTick>700 && s.runLoads>=2 && s.runTick<(s.fallTick ?? 1920))
      assert.ok(!s.fall, 'Actor '+i+' fell at tick '+s.fallTick)
      assert.ok(s.loadedBeforeFall>=6 && s.beforeFallX>.20 && s.uprightX>.20,
        'Insufficient loaded steps or upright travel for actor '+i)
    }
    assert.ok(states[4].fall && states[4].phases.includes(2))
  }
} finally { await browser.close() }
