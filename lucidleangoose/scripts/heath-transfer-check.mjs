// Lateral transfer in the opt-in spatial AVBD model.
import {writeFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {ana,mira2,streetCast} from './heath-presets.mjs'
import {tissueStart,stateFloats} from '../src/engine/characters/reflex-balance.js'
import {stanceProfile} from '../src/engine/characters/avbd-body.js'
const trials=[ana,mira2].flatMap(p=>[{}, {transfer:1}, {transfer:-1},
  {transfer:1,release:true}, {transfer:1,impulse:-3},{transfer:1,impulse:3},
  {transfer:1,impulse:15},{transfer:1,lift:false},{sideKick:12},{sideKick:45}
].map(c=>({name:p.name,depth:p.depth,...stanceProfile(p),...c})))
for(const [i,p] of streetCast.entries())trials.push({name:p.name,depth:p.depth,...stanceProfile(p),transfer:(i%2?1:-1),release:true})
const {outputFiles}=await build({entryPoints:['src/engine/characters/avbd-body.js'],
  write:false,bundle:true,format:'iife',globalName:'fixture'})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader','--enable-features=Vulkan']})
try{
  const page=await browser.newPage()
  await page.route('https://step.test/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}))
  await page.goto('https://step.test/')
  await page.addScriptTag({content:outputFiles[0].text})
  const result=await page.evaluate(async ({trials,tissueStart,stateFloats})=>{
    const {makeBodyAVBD,bodyHz,parts}=fixture
    const device=await (await navigator.gpu.requestAdapter()).requestDevice()
    const errors=[]
    device.onuncapturederror=e=>errors.push(e.error.message)
    const sim=await makeBodyAVBD(device,trials,1,{spatial:true})
    const n=6*bodyHz
    const motions=(n+1)*sim.memory.size
    // Sample all seven columns of the loaded half of Ana during
    // opposite transfers, with her stationary right side as control. Outputs never enter subsequent commands.
    const columnBytes=7*16*4
    const read=device.createBuffer({size:motions+(n+1)*3*columnBytes,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
    const inputs=trials.map(t=>({depth:t.depth}))
    const started=performance.now()
    function run(start,end){
      const enc=device.createCommandEncoder()
      sim.advanceBatch(2,start===0,inputs,240)
      sim.upload()
      for(let k=start;k<=end;k++){
        sim.encode(enc)
        enc.copyBufferToBuffer(sim.memory,0,read,k*sim.memory.size,sim.memory.size)
        for(let j=0;j<3;j++){
          enc.copyBufferToBuffer(sim.bodies,sim.bindings(j)[0].offset+(tissueStart+(j===2?stateFloats:0))*4,read,
            motions+(3*k+j)*columnBytes,columnBytes)
        }
      }
      device.queue.submit([enc.finish()])
    }
    run(0,0)
    trials.forEach((t,i)=>Object.assign(inputs[i],t))
    run(1,1)
    inputs.forEach(c=>c.sideKick=0)
    run(2,360)
    inputs.forEach(c=>{if(c.release)c.transfer=0;c.sideKick=c.impulse??0})
    run(361,361)
    inputs.forEach(c=>c.sideKick=0)
    run(362,n)
    await read.mapAsync(GPUMapMode.READ)
    if(errors.length)throw Error(errors.join('\n'))
    const elapsed=performance.now()-started
    const a=new Float32Array(read.getMappedRange())
    if(!a.every(Number.isFinite))throw Error('Nonfinite trajectory')
    const output=trials.map((t,j)=>Array.from({length:n+1},(_,k)=>{
      const at=(i,f)=>a[k*sim.memory.size/4+j*sim.strideFloats+16*i+f]
      const load=s=>[0,1,2,3].reduce((x,i)=>x-at(11+s*4+i,9),0)
      const sole=s=>Math.min(...[0,1,2,3].map(i=>at(11+s*4+i,13)))
      const pins=Math.max(...Array.from({length:10},(_,i)=>at(1+i,12)))
      let shear=0
      for(let i=11;i<19;i++){
        shear-=at(i,10)
        if(at(i,9)>0||Math.hypot(at(i,8),at(i,10))>-.75*at(i,9)+.001)throw Error('Friction disk')
      }
      const z=parts.reduce((sum,link,i)=>sum+link[1]*at(i,3),0)
      if(Math.abs(z-at(0,12))>1e-5)throw Error('Incorrect published mass centre')
      return {z,v:at(0,13),roll:at(0,14),y:at(0,1),pitch:at(0,2),shear,pins,
        r:load(0),l:load(1),right:sole(0),left:sole(1),rz:at(5,3),lz:at(6,3),
        flex:at(0,8),sense:at(0,9)}
    }))
    const tissue=Array.from({length:7},(_,site)=>{
      const peak=[0,0]
      let symmetry=0,rest=0
      for(let k=0;k<=n;k++){
        for(let j=0;j<2;j++){
          const start=motions/4+3*k*columnBytes/4+site*16+j*8+2
          const r=a[start+columnBytes/4],l=a[start+columnBytes/2]
          rest=Math.max(rest,Math.abs(a[start]))
          peak[j]=Math.max(peak[j],Math.abs(r))
          symmetry=Math.max(symmetry,Math.abs(r+l))
        }
      }
      return {peak,symmetry,rest}
    })
    read.unmap();read.destroy();sim.destroy()
    return {output,elapsed,tissue}
  },{trials,tissueStart,stateFloats})
  const all=result.output
  if(process.env.TRACE)writeFileSync(process.env.TRACE,JSON.stringify(all))
  console.log('Batch with warmup, step copies and readback ms',Math.round(result.elapsed))
  for(const [i,{peak,symmetry,rest}] of result.tissue.entries()){
    console.log('Lateral column',i,'inner and outer peak mm',peak.map(x=>+(1000*x).toFixed(4)),'symmetry',symmetry)
    assert.ok(rest<1e-6&&symmetry<.00005&&peak[0]>0&&peak[1]>peak[0]&&peak[1]<.015)
  }
  let pins=0,depth=0,slip=0,momentumError=0
  for(const [i,rows] of all.entries()){
    const t=trials[i],end=rows.at(-1),hold=rows[360],name=i+' '+t.name
    const lost=r=>r.y<.99||Math.abs(r.roll)>.6||Math.abs(r.pitch)>.65
    if(t.sideKick||t.impulse){
      const step=t.sideKick?1:361
      // Contact λ is in newtons. Subtract the lateral ground impulse
      // to recover the applied impulse from whole-body momentum.
      const measured=t.massKg*(rows[step].v-rows[step-1].v)-rows[step].shear/120
      momentumError=Math.max(momentumError,Math.abs(measured-(t.sideKick||t.impulse)))
    }
    if(t.impulse===15||t.sideKick===45){
      assert.ok(lost(end)&&end.z>end.rz+.044,name+' recheck recovery limit')
      console.log(name,'loss at',rows.findIndex(lost))
      continue
    }
    assert.ok(rows.every(r=>!lost(r)),name+' fell')
    pins=Math.max(pins,...rows.map(r=>r.pins))
    depth=Math.max(depth,...rows.map(r=>-Math.min(r.right,r.left)))
    assert.ok(Math.abs((end.r+end.l)/t.massKg-9.81)<.10,name+' total normal force')
    if(!t.transfer){
      assert.ok(Math.abs(end.r-end.l)<5&&Math.abs(end.v)<.001,name+' failed to settle')
      if(t.sideKick)assert.ok(rows[1].v>.05&&rows[1].v<t.sideKick/t.massKg+.02,name+' impulse')
      else assert.ok(rows.every(r=>Math.abs(r.z)<1e-5),name+' drift')
      continue
    }
    const free=t.transfer===1?'left':'right',loaded=t.transfer===1?'rz':'lz'
    const load=t.transfer===1?'l':'r'
    if(t.lift===false){
      assert.ok(rows.every(r=>!r.flex)&&hold[load]>10,name+' lift control')
      continue
    }
    const start=rows.findIndex(r=>r.flex!==0)
    assert.ok(start>10&&rows[start].sense*t.transfer>.62,name+' anticipated contact')
    assert.ok(rows[6][load]>t.massKg*5.5,name+' missing opposite push')
    const clear=rows.findIndex(r=>r[free]>.005)
    assert.ok(clear>start&&clear<150,name+' clearance')
    assert.ok(rows.slice(240,361).every(r=>r[free]>.03&&r[load]===0&&
      Math.abs(r.z-r[loaded])<.009),name+' unstable support')
    slip=Math.max(slip,...rows.slice(0,361).map(r=>Math.abs(r[loaded]-rows[0][loaded])))
    if(t.release){
      assert.ok(rows.slice(650).every(r=>Math.abs(r.r-r.l)<.1*(r.r+r.l)),name+' failed to return')
    }else{
      assert.ok(end[free]>.03&&!end[load]&&Math.abs(end.v)<.002,name+' failed to hold')
      if(t.impulse){
        const base=all[trials.findIndex(a=>a.name===t.name&&a.transfer===1&&!a.release&&!a.impulse&&a.lift!==false)]
        assert.ok(Math.sign(t.impulse)*(rows[361].v-base[361].v)>.01,name+' no response')
        assert.ok(Math.abs(end.z-base.at(-1).z)<.001,name+' did not recover')
      }
    }
    console.log(name,'support',t.transfer,'clear tick',clear,'gap mm',+(hold[free]*1000).toFixed(2))
  }
  console.log('Peak pin error, penetration, supporting foot COM lateral excursion mm',
    ...[pins,depth,slip].map(x=>+(1000*x).toFixed(3)))
  console.log('Largest impulse residual N·s',momentumError.toFixed(4))
  assert.ok(momentumError<.1)
  assert.ok(pins<.001&&depth<.001&&slip<.004)
}finally{await browser.close()}
