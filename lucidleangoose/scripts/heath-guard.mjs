// CHROMIUM=/usr/bin/chromium node scripts/heath-guard.mjs
// Paired trials. Read the solver at every tick, with no feedback from the test.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {groundAt} from '../src/engine/characters/heath-ground.js'
import {halfStance} from '../src/engine/characters/reflex-lateral.js'
import {stanceHz as hz} from '../src/engine/characters/reflex-balance.js'

const kg=74, rc=.315*49.5/kg, inertia=3.15+49.5*.315*(.315-rc)
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader','--enable-features=Vulkan']})
try{
  const page=await browser.newPage()
  await page.route('https://heath.test/**',r=>r.fulfill(r.request().isNavigationRequest()?
    {contentType:'text/html',body:'<!doctype html>'}:{contentType:'text/javascript',
      body:readFileSync('src/engine/characters/'+new URL(r.request().url()).pathname.slice(1),'utf8')}))
  await page.goto('https://heath.test/')
  const {adapter,trials}=await page.evaluate(async ({kg,hz})=>{
    const {makeStance,stateFloats,ballStart,clothStart}=await import('/reflex-balance.js')
    const {gaitCode}=await import('/heath-gait.js')
    const adapter=await navigator.gpu.requestAdapter(),device=await adapter.requestDevice()
    const trials=[]
    for(const run of [false,true]){
      const world=await makeStance(device,2,{massKg:kg,gait:gaitCode(run)})
      const count=2*hz+1
      const log=device.createBuffer({size:world.size*count*3,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
      for(const shot of [0,1,2])for(let i=-1;i<count;i++){
        const encoder=device.createCommandEncoder()
        world.command(0,{reset:i===-1,ticks:i<=0?hz:1,shot:i===1?shot:0})
        world.upload()
        world.encode(encoder)
        if(i>=0)encoder.copyBufferToBuffer(world.bodies,0,log,(shot*count+i)*world.size,world.size)
        device.queue.submit([encoder.finish()])
      }
      await log.mapAsync(GPUMapMode.READ)
      const data=new Float32Array(log.getMappedRange())
      if(!data.every(Number.isFinite))throw Error('Nonfinite state')
      trials.push([0,1,2].map(shot=>Array.from({length:count},(_,i)=>{
        const offset=(shot*count+i)*2*stateFloats
        const s=data.subarray(offset,offset+2*stateFloats)
        if(s[7]!==2*hz+i||s[11]||s[stateFloats+11])throw Error('Lost support at tick '+i)
        const same=s.every((v,j)=>j>=ballStart&&j<ballStart+8||v===data[2*i*stateFloats+j])
        const part=(a,n)=>Array.from(s.subarray(a,a+n))
        return {same,q:s[6],w:s[10],x:s[44],y:s[45],vx:s[36],vy:s[37],top:part(46,2),
          ball:part(ballStart,8),guard:part(ballStart+20,4),arms:[0,stateFloats].map(a=>part(a+ballStart+12,4)),
          cloth:part(clothStart,16),knees:[s[50],s[stateFloats+50]],
          feet:[0,stateFloats].map(a=>[s[a],s[a+4],...part(a+32,4)])}
      })))
      log.unmap();log.destroy();world.destroy()
    }
    device.destroy()
    return {adapter:adapter.info.description||adapter.info.architecture,trials}
  },{kg,hz})
  const results=trials.flatMap(([control,volley,tennis],i)=>
    [volley,tennis].map((rows,j)=>audit(control,rows,i?'run':'walk',j?'tennis':'volleyball')))
  const json=JSON.stringify({adapter,kg,hz,warmupSeconds:2,secondsAfterLaunch:2,results},
    (_,v)=>typeof v==='number'?+v.toPrecision(7):v,2)
  console.log(json)
  for(const t of results){
    assert.ok(t.guardDelayTicks===12&&t.peakGuard>.1&&t.endGuard<.03)
    assert.ok(t.elbowFlexionGainDeg>5&&t.pitchChangeDeg>1&&t.hipDropMm>1&&t.cadenceDropPercent>.1)
    assert.ok(t.angularErrorNms<.0001&&t.maxTickErrorNms<.0001&&t.linearErrorNs<.0001)
    assert.ok(t.maxHemLagMm>5&&t.maxHemLagMm<45.01&&t.hemChangeMm>.1)
    assert.ok(t.bagChangeMm>.1&&t.capeChangeDeg>.05)
  }
  writeFileSync('docs/people-body/heath-guard.json',json+'\n')
}finally{await browser.close()}

// Clockwise spin around the whole COM includes the two relative arm rotors.
function spin(s){
  return s.arms.reduce((h,a)=>h+.41*a[2]+.083*a[3],inertia*s.w)
}
function groundImpulse(b,s){
  const x=b.x+rc*Math.sin(b.q),y=b.y+rc*Math.cos(b.q)
  return s.feet.reduce((h,[,,heel,toe,shear,cop],i)=>{
    const [ankle,q]=b.feet[i]
    const px=ankle+cop*Math.cos(q)-.082*Math.sin(q)
    const py=groundAt([px,i?-halfStance:halfStance])[0]
    return h+((py-y)*shear-(px-x)*(heel+toe))/hz
  },0)
}

function audit(control,rows,motion,ball){
  const hits=rows.flatMap((s,i)=>i&&rows[i-1].ball[4]<0&&s.ball[4]>0?[i]:[])
  assert.equal(hits.length,1)
  const [i]=hits,b=rows[i-1],s=rows[i],twin=control[i]
  assert.equal(rows.findIndex(r=>!r.same),i,'Body must first change at physical impact')
  assert.deepEqual(s.feet,twin.feet,'Ground reactions must match at impact')
  assert.ok(control.every(r=>r.guard[1]===0))
  const onset=rows.findIndex(r=>r.guard[1]>0)
  assert.equal(rows.findIndex(r=>r.guard[0]>0),onset)
  const [x,y,r,m,vx,vy]=b.ball
  const jx=m*(vx-s.ball[4]),jy=m*(vy-9.81/hz-s.ball[5])
  // Reconstruct the ball centre before penetration correction. It lies
  // on the same line of action as the torso contact. Test the moving axis
  // at each substep (one for standard volleyball, two for standard tennis).
  const steps=ball==='volleyball'?1:2
  let spinImpulse
  for(let k=1;k<=steps;k++){
    const t=k/(hz*steps)
    const bx=x+t*vx,by=y+t*(vy-.5*9.81*t)
    const ax=b.top[0]-b.x,ay=b.top[1]-b.y
    const u=ax+t*b.w*ay,v=ay-t*b.w*ax
    const dx=bx-b.x-t*b.vx,dy=by-b.y-t*b.vy
    const along=(u*dx+v*dy)/Math.hypot(u,v)
    if(along>0&&along<.55&&Math.abs(dx*v-dy*u)/Math.hypot(u,v)<r+.14){
      spinImpulse=(by-b.y-rc*Math.cos(b.q))*jx-(bx-b.x-rc*Math.sin(b.q))*jy
      break
    }
  }
  assert.ok(spinImpulse<0)
  const angularErrorNms=Math.abs(spin(s)-spin(twin)-spinImpulse)
  const px=a=>kg*(a.vx+rc*Math.cos(a.q)*a.w)
  const py=a=>kg*(a.vy-rc*Math.sin(a.q)*a.w)
  const linearErrorNs=Math.hypot(px(s)-px(twin)-jx,py(s)-py(twin)-jy)
  const peak=f=>Math.max(...rows.map((a,k)=>f(a,control[k],k)))
  const maxTickErrorNms=peak((a,_,k)=>k===0?0:
    Math.abs(spin(a)-spin(rows[k-1])-groundImpulse(rows[k-1],a)-(k===i?spinImpulse:0)))
  const degrees=180/Math.PI
  const change=idx=>peak((a,c)=>Math.hypot(a.cloth[idx]-c.cloth[idx],a.cloth[idx+1]-c.cloth[idx+1]))
  return {motion,ball,impactMs:i*1000/hz,guardDelayTicks:onset-i,
    peakGuard:peak(a=>a.guard[1]),endGuard:rows.at(-1).guard[1],
    elbowFlexionGainDeg:degrees*peak((a,c)=>Math.max(...a.arms.map((r,j)=>c.arms[j][1]-r[1]))),
    pitchChangeDeg:degrees*peak((a,c)=>Math.abs(a.q-c.q)),hipDropMm:1000*peak((a,c)=>c.y-a.y),
    cadenceDropPercent:100*peak((a,c)=>1-a.guard[3]/c.guard[3]),
    maxHemLagMm:1000*peak(a=>Math.max(...a.knees.map((x,j)=>Math.abs(.5*(x-a.x)-a.cloth[j])))),
    hemChangeMm:1000*change(0),bagChangeMm:1000*change(4),packChangeMm:1000*change(8),
    capeChangeDeg:degrees*change(12),
    impulseNs:[jx,jy],spinImpulseNms:spinImpulse,angularErrorNms,maxTickErrorNms,linearErrorNs}
}
