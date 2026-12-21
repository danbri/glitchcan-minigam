import {elbow,toss} from '../src/engine/characters/vbd-elbow.js'
import {spindle,volumes} from '../src/engine/characters/vbd-spindle.js'
import assert from 'node:assert/strict'

const h=1/120,payload=.04
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0]
const add=(a,b,k=1)=>a.map((x,i)=>x+k*b[i])
const norm=a=>Math.hypot(...a)
const axis=q=>[Math.cos(q),Math.sin(q),0]
const lift=j=>90+180*j[0]/Math.PI
const maxAbs=(a,b)=>Math.max(a,Math.abs(b))

// Each independent shot starts at rest in zero gravity. In the beam frame
// solve the ray vs the side or end cap by the Pythagorean theorem. Several
// shots begin AND end outside the capsule if sampled only at the two ends.
async function impacts(run,body,opts){
  const {hinge}=body,{angle,length:L,mass,extensor}=hinge
  const u=axis(angle),v=[-u[1],u[0],0]
  const inertia=(mass/3+payload)*L*L
  const ball=toss(),R=ball.radius+extensor.shaft
  const cases=[
    ['crossing',.16,0,20,.75],['elastic',.15,0,-18,1],['inelastic',.16,0,15,0],
    ['round tip',L+.021,0,18,.75],['glancing',L+.043,0,18,.75],
    ['out of plane',.14,.028,17,.7],['miss',L+R+.0005,0,20,.75],
    ['pivot',-.015,0,18,.5],['gentle',.16,0,.08,.7]
  ]
  const launches=cases.map(([,x,z,speed,restitution],at)=>{
    const start=(Math.abs(speed)<1?R+.0001:.063)*Math.sign(speed)
    const position=add(add([0,0,z],u,x),v,start)
    return {at,reset:true,payload,launch:{...ball,position,velocity:v.map(a=>-a*speed),restitution}}
  })
  const {joints}=await run(body,{...opts,steps:cases.length,gravity:[0,0,0],jointsOnly:true},launches)
  for(const [i,[name,x,z,speed,e]] of cases.entries()){
    const j=joints[i],{position,velocity}=launches[i].launch
    const t=j[28],impulse=j[29],moment=j[30]
    const s=Math.min(L,Math.max(0,x)),span=R*R-z*z-(s-x)**2
    const delta=add(j.slice(20,23),velocity,-1).map(a=>ball.mass*a)
    const centre=j.slice(16,19)
    if(span<0){
      assert.ok(t<0&&impulse===0&&norm(delta)<1e-6)
    }else if(name==='gentle'){
      const q=axis(j[0]),r=q.map(a=>a*Math.min(L,Math.max(0,dot(q,centre))))
      const overlap=R-norm(add(centre,r,-1))
      assert.ok(t<0&&impulse>0&&Math.abs(impulse-3500*h*overlap)<2e-6)
      assert.ok(Math.abs(moment+cross(r,delta))<1e-6)
    }else{
      const at=(.063-Math.sqrt(span))/Math.abs(speed)
      const r=u.map(a=>a*s)
      const n=add(add(position,velocity,at),r,-1).map(a=>a/R)
      const arm=cross(r,n),vn=dot(velocity,n)
      const J=-(1+e)*vn/(1/ball.mass+arm*arm/inertia)
      const outgoing=add(velocity,n,J/ball.mass)
      const expected=add(add(position,velocity,at),outgoing,h-at)
      assert.ok(Math.abs(t-at/h)<.0001&&Math.abs(impulse-J)<.00015,name)
      assert.ok(norm(add(delta,n,-J))<.0002&&norm(add(centre,expected,-1))<.00002,name)
      assert.ok(Math.abs(moment+cross(r,delta))<.00005,name)
      // Kinetic energy jump across the impulse, before tissue and drag.
      const energy=.5*(ball.mass*(dot(j.slice(20,23),j.slice(20,23))-dot(velocity,velocity))+moment**2/inertia)
      assert.ok(Math.abs(energy-.5*(1-e)*J*vn)<.002,name)
    }
    console.log('Impact',JSON.stringify({name,t,impulse,moment}))
  }
}

export async function checkBall(run,island,avbd){
  const body=elbow(),{hinge}=body,rest=volumes(body)
  const opts={island,avbd,hinge,dt:h,ballTrace:true}
  await impacts(run,body,opts)
  const inertia=(hinge.mass/3+payload)*hinge.length**2
  const grav=[0,-9.81,0]
  for(const name of ['tennis','volley','heavier']){
    // Same initial state and restitution as the tennis shot. Change only
    // inertia so a change in outcome can't be attributed to the throw.
    const launch=name==='heavier'?{...toss(),mass:.105}:toss(name)
    const {joints,frames,ms}=await run(body,{...opts,steps:600,servo:2},[{payload},{at:300,payload,launch}])
    let low=90,high=0,minJ=1,maxJ=1,worst=0,reaction=0,balance=0,flightError=0
    let previous=launch.velocity,start=launch.position
    const hits=[]
    for(let i=300;i<joints.length;i++){
      const j=joints[i],prev=joints[i-1]
      const ratios=volumes(body,frames[i]).map((v,k)=>v/rest[k])
      minJ=Math.min(minJ,...ratios);maxJ=Math.max(maxJ,...ratios)
      low=Math.min(low,lift(j));high=Math.max(high,lift(j))
      const [q,w]=j,t=j[28],J=j[29],moment=j[30],n=j.slice(32,35)
      const y=add(previous,grav,h)
      const delta=add(j.slice(20,23),y,-1).map(x=>x*launch.mass)
      const point=j.slice(12,15)
      if(t>=0){
        // Check that the hit is on the moving capsule and closing.
        const r=axis(prev[0]+prev[1]*t*h).map(x=>x*j[35])
        const c=add(start,y,t*h)
        assert.ok(norm(add(point,r,-1))<1e-6&&j[31]<0)
        assert.ok(Math.abs(norm(add(c,r,-1))-launch.radius-hinge.extensor.shaft)<2e-6)
        const approach=dot(y,n)-prev[1]*cross(r,n)
        const rebound=dot(j.slice(20,23),n)-(prev[1]+moment/inertia)*cross(r,n)
        assert.ok(Math.abs(rebound+launch.restitution*approach)<2e-5)
        hits.push({tick:i,t,J,moment,approach,rebound})
      }
      assert.ok(q>hinge.lower&&q<hinge.upper)
      const expected=add(add(start,y,h),delta,(1-Math.max(0,t))*h/launch.mass)
      flightError=Math.max(flightError,norm(add(j.slice(16,19),expected,-1)))
      worst=Math.max(worst,norm(add(delta,n,-J)))
      reaction=maxAbs(reaction,moment+cross(point,delta))
      const tissue=j[5]+j[6]+j[9]-hinge.drag*(q-prev[0])/h
      balance=maxAbs(balance,inertia*(w-prev[1])-h*tissue-moment)
      previous=j.slice(20,23);start=j.slice(16,19)
    }
    const final=lift(joints.at(-1)),before=lift(joints[299])
    console.log('Throw',JSON.stringify({name,ms,before,low,high,final,minJ,maxJ,worst,reaction,balance,flightError,hits}))
    assert.ok(hits.length===1&&Math.abs(before-60)<2&&Math.abs(final-60)<2)
    assert.ok(minJ>.5&&maxJ<1.65&&worst<2e-6&&reaction<1e-6&&balance<2e-6&&flightError<1e-6)
    assert.ok(name==='tennis'?low>20&&low<40:name==='volley'?low<20:low<30&&hits[0].J>.25)
  }
}

// Only CPU positions move. The readback and feedback paths stay in the
// same local frame, so compare every sample without undoing a translation.
export async function checkJointDistance(run,island,avbd){
  const body=elbow(),single={...spindle({load:0}),index:undefined}
  const opts={island,avbd,hinge:body.hinge,dt:h,ballTrace:true}
  const pair={...opts,steps:600,servo:2,jointsOnly:true}
  const launch=[{payload},{at:300,payload,launch:toss()}]
  const one={island,avbd,hinge:{pivot:[-.032,-.206,0]},dt:h,steps:240,jointsOnly:true}
  const flex=[{payload},{at:90,payload,shortening:.32},{at:210,payload}]
  const near=(await run(body,pair,launch)).joints
  const nearSingle=(await run(single,one,flex)).joints
  const hits=rows=>rows.flatMap((j,k)=>j[19]>0&&j[28]>=0?[k]:[])
  assert.equal(hits(near).length,1)
  assert.ok(nearSingle[209][0]-nearSingle[89][0]>.3)
  for(const d of [1e4,1e6]){
    const worldOrigin=[d,-d/2,d/4]
    const move=p=>add(p,worldOrigin)
    const moved=(mesh,options,sequence)=>{
      const hinge={...options.hinge,pivot:move(options.hinge.pivot)}
      const world={...mesh,points:mesh.points.map(move),hinge}
      return run(world,{...options,hinge,worldOrigin},sequence.map(input=>
        input.launch?{...input,launch:{...input.launch,position:move(input.launch.position)}}:input))
    }
    await impacts(moved,body,opts)
    const far=(await moved(body,pair,launch)).joints
    const farSingle=(await moved(single,one,flex)).joints
    assert.deepEqual(hits(far),hits(near))
    const maximum=(a,b,...cols)=>Math.max(...a.map((j,k)=>Math.max(...cols.map(i=>Math.abs(j[i]-b[k][i])))))
    const angle=maximum(near,far,0),singleAngle=maximum(nearSingle,farSingle,0)
    const tension=maximum(near,far,4,8),torque=maximum(near,far,5,9)
    const centre=maximum(near,far,16,17,18),impulse=maximum(near,far,29)
    const time=h*maximum(near,far,28)
    console.log('Distance',JSON.stringify({island,avbd:!!avbd,d,angle,singleAngle,tension,torque,centre,impulse,time}))
    assert.ok(angle<1e-4&&singleAngle<1e-4&&tension<.005&&torque<.0002)
    assert.ok(centre<.00025&&impulse<1e-5&&time<1e-6)
  }
}
