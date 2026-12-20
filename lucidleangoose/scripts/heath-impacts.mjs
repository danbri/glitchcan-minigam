// CHROMIUM=/usr/bin/chromium node scripts/heath-impacts.mjs [--check]
// Use --check to test without writing the fixture.
// Readback for validation only. Run each shot alongside an undisturbed twin.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {Matrix3,Vector3} from 'three'
import {stanceHz as hz, kneeOffset} from '../src/engine/characters/reflex-balance.js'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader','--enable-features=Vulkan']})
try{
  const page=await browser.newPage()
  await page.route('https://heath.test/**',r=>r.fulfill(r.request().isNavigationRequest()?
    {contentType:'text/html',body:'<!doctype html>'}:{contentType:'text/javascript',
      body:readFileSync('src/engine/characters/'+new URL(r.request().url()).pathname.slice(1),'utf8')}))
  await page.goto('https://heath.test/')
  const {adapter,trials}=await page.evaluate(async masses=>{
    const {makeStance,stateFloats,ballStart,stanceHz}=await import('/reflex-balance.js')
    const adapter=await navigator.gpu.requestAdapter()
    const device=await adapter.requestDevice()
    const trials=[]
    for(const kg of masses){
      const shots=[0,1,2],world=await makeStance(device,shots.length,{massKg:kg})
      const frames=4*stanceHz+1
      const log=device.createBuffer({size:world.size*frames,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
      // Settle for two seconds, then capture the last neutral state and every subsequent tick.
      for(let f=-1;f<frames;f++){
        const encoder=device.createCommandEncoder()
        shots.forEach((shot,i)=>world.command(i,{reset:f===-1,ticks:f<=0?stanceHz:1,shot:f===1?shot:0}))
        world.upload()
        world.encode(encoder)
        if(f>=0)encoder.copyBufferToBuffer(world.bodies,0,log,f*world.size,world.size)
        device.queue.submit([encoder.finish()])
      }
      await log.mapAsync(GPUMapMode.READ)
      const all=new Float32Array(log.getMappedRange())
      if(!all.every(Number.isFinite))throw Error('Nonfinite impact state')
      const rows=shots.map((_,i)=>Array.from({length:frames},(_,f)=>{
        const offset=(f*shots.length+i)*stateFloats
        const s=all.subarray(offset,offset+stateFloats)
        if(s[11]!==0||s[7]!==2*stanceHz+f)throw Error('Lost support at '+kg+' kg, lane '+i+', tick '+f)
        return [...s.slice(0,12),...s.slice(32,35),...s.slice(44,50),...s.slice(ballStart,ballStart+8),s[35]]
      }))
      trials.push({kg,rows})
      log.unmap();log.destroy();world.destroy()
    }
    device.destroy()
    return {adapter:adapter.info.description||adapter.info.architecture,trials}
  },[74,66])
  const report={adapter,hz,warmupSeconds:2,secondsAfterLaunch:4,trials:[]}
  for(const {kg,rows:[control,volley,tennis]} of trials){
    report.trials.push(audit('volleyball',kg,volley,control),audit('tennis',kg,tennis,control))
  }
  const json=JSON.stringify(report,(_,v)=>typeof v==='number'?+v.toPrecision(7):v,2)
  console.log(json)
  for(const {contact:c,ball,kg} of report.trials){
    const detail=JSON.stringify({ball,kg,...c})
    assert.ok(Math.abs(c.recoilInvKg-c.analyticInvKg)<1e-5,'Torso recoil '+detail)
    assert.ok(Math.abs(c.shotInvKg-c.analyticInvKg)<1e-5,'Ball impulse '+detail)
    assert.ok(Math.abs(c.restitution-c.targetRestitution)<1e-5,'Relative rebound speed '+detail)
  }
  if(!process.argv.includes('--check'))writeFileSync('docs/people-body/heath-impacts.json',json+'\n')
}finally{await browser.close()}

// Independently sum all four segment centres, linear momenta and angular
// momenta about the ground origin. The solver's angles increase clockwise.
function motion(s,kg){
  let x=0,px=0,py=0,spin=0
  const [kx,ky]=kneeOffset
  let [ax,ay,vx,vy]=s
  for(const [dx,dy,q,w,m,fraction,inertia] of [[.044,-.041,s[4],s[8],2.1,1,.013],
    [kx,ky,s[5],s[9],6.9,.56,.12],[-kx,.88-ky,s[19],s[20],15.5,.57,.31],
    [0,.315,s[6],s[10],49.5,1,3.15]]){
    const rx=dx*Math.cos(q)+dy*Math.sin(q),ry=dy*Math.cos(q)-dx*Math.sin(q)
    const cx=ax+fraction*rx,cy=ay+fraction*ry
    const mx=(vx+fraction*w*ry)*m*kg/74,my=(vy-fraction*w*rx)*m*kg/74
    x+=cx*m/74;px+=mx;py+=my
    spin+=cx*my-cy*mx-inertia*kg/74*w
    if(fraction<1){ax+=rx;ay+=ry;vx+=w*ry;vy-=w*rx}
  }
  return {x,px,py,spin}
}

// With both sole contacts sticking the ankle and foot have zero velocity.
// Assemble the remaining three-angle inertia directly from the translational
// Jacobians of each segment centre and the three central moments of inertia.
function standingContact(kg,b,s,control,nx,ny,along,dt,ballJ){
  const heelN=s[12],toeN=s[13],shearN=s[14]
  assert.ok(heelN>0&&toeN>0&&Math.abs(shearN)<.75*(heelN+toeN),'Contact released or sliding')
  assert.ok(Math.hypot((s[0]-b[0])*hz,(s[1]-b[1])*hz,s[8])<1e-4,'Foot moved during impact')
  const [kx,ky]=kneeOffset
  const tangent=(x,y,q)=>[y*Math.cos(q)-x*Math.sin(q),-x*Math.cos(q)-y*Math.sin(q)]
  const t=[tangent(kx,ky,b[5]),tangent(-kx,.88-ky,b[19]),tangent(0,.315,b[6])]
  const A=new Matrix3(.12,0,0,0,.31,0,0,0,3.15)
  for(const [mass,f] of [[6.9,[.56,0,0]],[15.5,[1,.57,0]],[49.5,[1,1,1]]]){
    for(let i=0;i<3;i++)for(let j=0;j<3;j++){
      A.elements[i+3*j]+=mass*f[i]*f[j]*(t[i][0]*t[j][0]+t[i][1]*t[j][1])
    }
  }
  const J=new Vector3(nx*t[0][0]+ny*t[0][1],nx*t[1][0]+ny*t[1][1],along)
  const analyticInvKg=J.dot(J.clone().applyMatrix3(A.multiplyScalar(kg/74).invert()))

  // Evaluate all point velocities in the impact pose. The stored ankle
  // rates after integration have already been mapped to the new pose.
  const turn=row=>J.x*row[9]+J.y*row[20]+J.z*row[10]
  const before=nx*b[2]+ny*b[3]+turn(b)
  const after=row=>hz*(nx*(row[0]-b[0])+ny*(row[1]-b[1]))+turn(row)
  const j=nx*ballJ[0]+ny*ballJ[1]
  const recoilInvKg=(after(control)-after(s))/j
  const incident=nx*b[25]+ny*(b[26]-9.81*(1/hz-dt))-before
  const separating=nx*s[25]+ny*(s[26]+9.81*dt)-after(s)
  const targetRestitution=b[27],restitution=-separating/incident
  const shotInvKg=-(1+targetRestitution)*incident/j-1/b[24]
  return {heelN,toeN,shearN,analyticInvKg,recoilInvKg,shotInvKg,targetRestitution,restitution}
}

function audit(ball,kg,rows,control){
  const body=rows.map(s=>motion(s,kg))
  const dx=body.map((m,i)=>1000*(m.x-motion(control[i],kg).x))
  const hits=[]
  for(let i=2;i<rows.length;i++){
    const s=rows[i],b=rows[i-1]
    if(s[28]>0&&Math.abs(s[25]-b[25])>.001)hits.push(i)
  }
  assert.equal(hits.length,1,'Expected one horizontal ball impulse')
  const [i]=hits,s=rows[i],b=rows[i-1]
  const [x,y,r,m,vx,vy]=s.slice(21)
  const ballJ=[m*(vx-b[25]),m*(vy-b[26]+9.81/hz)]
  // Remove gravity and the observed ground reactions from the change in body momentum.
  const bodyJ=[body[i].px-body[i-1].px-s[14]/hz,
    body[i].py-body[i-1].py-(s[12]+s[13]-kg*9.81)/hz]
  const error=Math.hypot(ballJ[0]+bodyJ[0],ballJ[1]+bodyJ[1])
  // The fast ball can already have rebounded by the end of the impact tick.
  // Check the incoming trajectory crossed the surface and the outgoing one cleared it.
  const nx=Math.cos(b[6]),ny=-Math.sin(b[6])
  const gap=(x,y)=>(x-b[15])*nx+(y-b[16])*ny-r-.14
  assert.ok(gap(b[21],b[22])>=0 && gap(b[21]+b[25]/hz,b[22]+(b[26]-.5*9.81/hz)/hz)<0)
  assert.ok(gap(x,y)>=-.0001&&gap(x,y)<vx/hz+.001)
  // Backtrack the outgoing ball to the plane of the settled torso. The
  // position at tick end would bias the moment arm for substepped shots.
  const dt=Math.max(0,gap(x,y)/(vx*nx+vy*ny))
  const cx=x-vx*dt,cy=y-(vy+.5*9.81*dt)*dt
  const along=(cy-b[16])*nx-(cx-b[15])*ny
  const contact=standingContact(kg,b,s,control[i],nx,ny,along,dt,ballJ)
  const torque=(b[0]+s[29])*(s[12]+s[13])-body[i-1].x*kg*9.81
  const angularError=Math.abs(body[i].spin-body[i-1].spin-torque/hz+cx*ballJ[1]-cy*ballJ[0])
  const peakMm=Math.min(...dx)
  const finalMm=dx.at(-1)
  const tailMm=Math.max(...dx.slice(-hz).map(Math.abs))
  const result={ball,kg,incidentMps:-b[25],reboundMps:vx,impactMs:1000*(i/hz-dt),
    aboveHipMm:1000*along,contact,ballImpulseNs:ballJ,bodyImpulseNs:bodyJ,
    imbalanceNs:error,angularErrorNms:angularError,peakComShiftMm:peakMm,peakMs:1000*dx.indexOf(peakMm)/hz,
    lastSecondMaxAbsMm:tailMm,finalComShiftMm:finalMm}
  assert.ok(dx.slice(0,i).every(d=>d===0),'Pre-impact divergence')
  assert.ok(vx>0&&b[25]<0&&along>.38&&along<.47,JSON.stringify(result))
  assert.ok(bodyJ[0]<0&&error<.0001&&angularError<.0001,JSON.stringify(result))
  assert.ok(peakMm<-.5&&tailMm<1,JSON.stringify(result))
  return result
}
