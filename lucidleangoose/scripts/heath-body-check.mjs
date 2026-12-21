// Verify the actual GPU trajectory, including pins and unilateral contacts.
import {chromium} from 'playwright'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
const {outputFiles}=await build({entryPoints:['src/engine/characters/avbd-body.js'],
  write:false,bundle:true,format:'iife',globalName:'fixture'})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader','--enable-features=Vulkan']})
try{
  const page=await browser.newPage()
  page.on('console',m=>console.log(m.text().slice(0,400)))
  await page.route('https://stance.test/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}))
  await page.goto('https://stance.test/')
  await page.addScriptTag({content:outputFiles[0].text})
  const data=await page.evaluate(async({counts,kick,mass})=>{
    const {makeBodyAVBD,bodyStride,parts}=fixture
    const device=await (await navigator.gpu.requestAdapter()).requestDevice()
    const errors=[],results=[]
    device.onuncapturederror=e=>errors.push(e.error.message)
    for(const count of counts){
      const sim=await makeBodyAVBD(device,mass,count)
      const read=device.createBuffer({size:sim.memory.size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
      async function step(steps=1,kick=0,reset=false){
        const enc=device.createCommandEncoder()
        sim.command(0,{ticks:2*steps,reset,kick});sim.upload();sim.encode(enc)
        enc.copyBufferToBuffer(sim.memory,0,read,0,read.size)
        device.queue.submit([enc.finish()])
        await read.mapAsync(GPUMapMode.READ)
        const a=new Float32Array(read.getMappedRange())
        if(!a.every(Number.isFinite))throw Error('Nonfinite state')
        const inspect=j=>{
          const at=(i,k)=>a[j*bodyStride+16*i+k]
          const y=at(0,1),tilt=at(0,2),x=at(0,0)
          const contacts=[11,12,13,14]
          const pins=Math.max(...parts.slice(1).map((_,k)=>Math.hypot(at(k+1,12),at(k+1,13))))
          const heel=-at(11,9)-at(13,9),toe=-at(12,9)-at(14,9)
          const penetration=Math.max(0,...contacts.map(i=>-at(i,13)))
          const com=parts.reduce((s,p,i)=>s+p[1]*at(i,0),0)
          return {x,y,tilt,com,pins,penetration,heel,toe,knee:at(3,2)-at(1,2),ankle:at(5,2)-at(3,2),
            hip:at(1,2)-tilt,arm:at(7,2)-tilt,elbow:at(9,2)-at(7,2),tip:at(11,12)}
        }
        const v=inspect(0)
        if(count>1){
          v.control=inspect(count-1)
          for(let j=1;j<count-1;j++){
            if(Math.abs(inspect(j).tilt-v.control.tilt)>1e-5)throw Error('Untouched controls diverged')
          }
        }
        for(let j=0;j<count;j++)for(let i=11;i<=14;i++){
          const k=j*bodyStride+16*i+8
          if(a[k+1]>0||Math.abs(a[k])>-.75*a[k+1]+.001)throw Error('Invalid friction cone')
        }
        read.unmap()
        return v
      }
      await step(1,0,true)
      let frame=0
      const rows=[]
      const visit=async(n,kick=0)=>{
        const r=await step(n,kick)
        frame+=n
        console.log([count,frame,...Object.values(r).filter(x=>typeof x==='number').map(x=>+x.toFixed(5))].join(' '))
        rows.push(r)
      }
      if(count<=16){
        for(const n of [1,9,20,30,60,120])await visit(n)
        await visit(1,kick)
        for(const n of [5,12,18,24,60,120,120])await visit(n)
      }
      const times=[]
      for(let i=0;i<9;i++){
        const start=performance.now()
        await step(2)
        times.push(performance.now()-start)
      }
      console.log('two ticks plus readback in ms',count,JSON.stringify(times))
      results.push({count,rows,times})
      sim.destroy();read.destroy()
    }
    if(errors.length)throw Error(errors.join('\n'))
    return results
  },{counts:(process.env.COUNTS||'2,16').split(',').map(Number),kick:Number(process.env.KICK??13),mass:Number(process.env.MASS??110)})
  const mass=Number(process.env.MASS??110),kick=Number(process.env.KICK??13)
  for(const {count,rows,times} of data){
    console.log(count,'bodies, median two ticks with readback',times.slice().sort((a,b)=>a-b)[4].toFixed(2),'ms')
    if(!rows.length)continue
    const rest=rows[5]
    assert.ok(rest.y>1.2&&Math.abs(rest.tilt)<.08)
    assert.ok(Math.max(...rows.map(r=>r.pins))<.001,'separated joint')
    assert.ok(Math.max(...rows.map(r=>r.penetration))<.001,'foot below floor')
    assert.ok(Math.abs((rest.heel+rest.toe)/mass-9.81)<.12,'ground force')
    if(Math.abs(kick)/mass>=.1&&Math.abs(kick)/mass<=.18){
      const direction=Math.sign(kick),after=rows[8],last=rows.at(-1)
      assert.ok((after.x-rest.x)*direction>.012,'no trunk response')
      assert.ok((after.toe-rest.toe)*direction>mass,'no pressure response')
      for(const joint of ['hip','knee','ankle','elbow']){
        assert.ok(Math.abs(after[joint]-rest[joint])>.001,'rigid '+joint)
      }
      assert.ok(Math.abs(last.tilt-rest.tilt)<.008,'did not recover')
      if(count>1)assert.ok(Math.abs(after.control.tilt-rest.tilt)<.005,'push leaked to neighbour')
    }
  }
}finally{await browser.close()}
