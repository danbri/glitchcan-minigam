// CHROMIUM=/usr/bin/chromium node scripts/heath-side.mjs
// Readback here is strictly for validation. Opposing pulses, held drive and loss of support.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { readFileSync,writeFileSync } from 'node:fs'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader','--enable-features=Vulkan']})
try {
  const page=await browser.newPage()
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,400))})
  await page.route('https://heath.test/**',r=>r.fulfill(r.request().isNavigationRequest()?
    {contentType:'text/html',body:'<!doctype html>'}:{contentType:'text/javascript',
      body:readFileSync('src/engine/characters/'+new URL(r.request().url()).pathname.slice(1),'utf8')}))
  await page.goto('https://heath.test/')
  const output=await page.evaluate(async ()=>{
    const {makeStance,stateFloats,sideStart,tissueStart}=await import('/reflex-balance.js')
    const adapter=await navigator.gpu.requestAdapter()
    const device=await adapter.requestDevice()
    const cases=[{}, {shift:1}, {shift:-1}, {shift:1,reflex:false}, {shift:1,friction:0},
      {shift:1,drive:0}, {drive:0}, {shift:1,bend:true}]
    const world=await makeStance(device,cases.length)
    const frames=1680
    const log=device.createBuffer({size:world.size*frames,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
    for(let f=0;f<frames;f++){
      const e=device.createCommandEncoder()
      cases.forEach(({shift=0,bend,...rest},i)=>world.command(i,{reset:f===0,ticks:1,
        shift:(rest.drive===0||f>=240&&f<720)?shift:0,stimulus:6,amplitude:bend&&f>=360&&f<600?.4:0,...rest}))
      world.upload();world.encode(e)
      e.copyBufferToBuffer(world.bodies,0,log,f*world.size,world.size)
      device.queue.submit([e.finish()])
    }
    await log.mapAsync(GPUMapMode.READ)
    const all=new Float32Array(log.getMappedRange())
    if(!all.every(Number.isFinite))throw Error('Nonfinite state')
    const rows=cases.map((_,i)=>Array.from({length:frames},(_,f)=>{
      const b=(f*cases.length+i)*stateFloats
      const row=all.subarray(b,b+stateFloats)
      return [row[7],row[11],row[45]-row[1],row[32]+row[33],row[tissueStart+16*3+10],...row.slice(sideStart,sideStart+20),row[5],row[48],row[6],row[9],row[49],row[10],row[1],row[3]]
    }))
    log.unmap();log.destroy();world.destroy();device.destroy()
    return {rows,cases,adapter:adapter.info.description||adapter.info.architecture}
  })
  if(process.env.SIDE_TRACE)writeFileSync(process.env.SIDE_TRACE,JSON.stringify(output))
  audit(output.rows,output.adapter)
}finally{await browser.close()}

import {halfStance,ankleShift,lateralPaths} from '../src/engine/characters/reflex-lateral.js'

// Reconstruct each mass centre and spin about the ground using observed
// angles and rates. This calculation never reads internal solver torques.
function momentum(s){
  const [a,b,c,wa,wb,wc,y0,v0]=s.slice(25)
  const l=.42722*Math.cos(a)+.00554*Math.sin(a)
  const u=.45278*Math.cos(b)-.00554*Math.sin(b)
  const dl=wa*(.00554*Math.cos(a)-.42722*Math.sin(a))
  const du=wb*(-.00554*Math.cos(b)-.45278*Math.sin(b))
  let p=0,h=.43*s[6],zMass=0
  const sin=Math.sin(s[5]),cos=Math.cos(s[5]),w=s[6]
  for(const [m,r,dr,dy=0,dv=0] of [[6.9,.56*l,.56*dl],[15.5,l+.57*u,dl+.57*du],
     [49.5,l+u,dl+du,.315*Math.cos(c),-.315*wc*Math.sin(c)]]){
    const y=y0+r*cos+dy,z=r*sin
    const vy=v0+dr*cos-r*sin*w+dv,vz=dr*sin+r*cos*w
    p+=m*vz;h+=m*(y*vz-z*vy);zMass+=m*z
  }
  return {p,h,zMass}
}

// Independently differentiate each length. No sign reversal is allowed
// through the tested frontal range of +/- 0.12 radians.
function arm(i,t){
  const {femur:f,pelvis:p}=lateralPaths[i%2]
  const side=i<2?1:-1
  function length(q){
    const z=side*(f[2]-halfStance-ankleShift*f[1]/.88)
    return Math.hypot(p[0]-f[0],p[1]-f[1]*Math.cos(q)+z*Math.sin(q),
      side*(p[2]-halfStance)-f[1]*Math.sin(q)-z*Math.cos(q))
  }
  return (length(t-.00001)-length(t+.00001))/.00002
}
function audit(rows,adapter){
  const [rest,right,left,frozen,slip,passive,off,bend]=rows
  const hip=s=>1000*s[2]*s[7]
  const max=(rows,fn)=>Math.max(...rows.map(s=>Math.abs(fn(s))))
  const summarize=rows=>({hipMm:max(rows,hip),rightPeakN:max(rows,s=>s[10]),
    rightHoldN:rows[719][10],leftHoldN:rows[719][9],bellyMm:max(rows,s=>1000*s[4]),
    finalHipMm:hip(rows.at(-1)),positiveWorkJ:rows.at(-1)[23],ticks:rows.at(-1)[0]})
  let linear=0,angular=0,mirror=0,armError=0
  for(const [i,s] of right.entries()){
    const a=left[i]
    mirror=Math.max(mirror,Math.abs(a[9]-s[10]),Math.abs(a[10]-s[9]))
    const predicted=s.slice(17,21).reduce((sum,tension,j)=>sum+tension*arm(j,right[Math.max(i-1,0)][5]),0)
    armError=Math.max(armError,Math.abs(predicted-s[21]))
    if(i===0)continue
    const u=momentum(right[i-1]),v=momentum(s)
    const ground=halfStance*(s[10]-s[9])+s[12]*(s[9]+s[10])
    linear=Math.max(linear,Math.abs((v.p-u.p)*240-s[11]))
    angular=Math.max(angular,Math.abs((v.h-u.h)*240-9.81*u.zMass+ground))
  }
  const result={adapter,kg:74,hz:240,neutralArmsMm:[0,1,2,3].map(j=>arm(j,0)*1000),
    right:summarize(right),left:summarize(left),bend:summarize(bend),
    firstRightN:right[240][10],mirrorErrorN:mirror,torqueErrorNm:armError,
    linearErrorN:linear,angularErrorNm:angular,frozenTicks:frozen.at(-1)[0],frictionlessTicks:slip.at(-1)[0]}
  console.log(JSON.stringify(result,(_,v)=>typeof v==='number'?+v.toPrecision(7):v,2))
  for(const a of [right,left,bend]){
    assert.ok(a.every(s=>s[1]===0&&Math.min(s[9],s[10])>0))
    assert.ok(max(a,hip)>40&&max(a,hip)<60&&Math.abs(hip(a.at(-1)))<.2)
    assert.ok(max(a,s=>s[4])>.0005)
  }
  assert.ok(passive.every((s,i)=>s.every((v,j)=>v===off[i][j])))
  assert.ok(slip.at(-1)[1]===1&&slip.at(-1)[0]===240)
  assert.ok(frozen.at(-1)[1]===1)
  assert.equal(max(rest,hip),0)
  assert.ok(right[240][9]>right[240][10]&&right[719][10]>right[719][9]+250)
  assert.ok(right.slice(240,253).every(s=>s[24]===0)&&right[253][24]<0)
  assert.ok(mirror<.05&&armError<.001&&linear<.02&&angular<.1)
  for(let j=0;j<4;j++)for(let k=-120;k<=120;k++)
    assert.ok(arm(j,k/1000)*[-1,1,1,-1][j]>.03)
}
