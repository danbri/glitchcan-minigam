// Reconstruct both tensile paths from the solved mesh and the reaction
// from sphere/line geometry. Check mechanics independently of the servo.
import {elbow,sweep} from '../src/engine/characters/vbd-elbow.js'
import {volumes} from '../src/engine/characters/vbd-spindle.js'
import assert from 'node:assert/strict'

export async function checkElbow(run,island,avbd){
  const body=elbow(),{hinge}=body,dt=1/120
  const opts={island,avbd,hinge,dt,steps:120,jointsOnly:true}
  const deg=180/Math.PI
  for(const [shortening,antagonist] of [[0,0],[.25,0],[0,.25],[.25,.25]]){
    const {joints,ms}=await run(body,{...opts,gravity:[0,0,0]},{shortening,antagonist})
    const [q,,,,front,tau,,,rear,counter]=joints.at(-1)
    const change=deg*(q-hinge.angle)
    console.log('Pair',JSON.stringify({shortening,antagonist,change,front,rear,tau,counter,ms}))
    if(!shortening&&!antagonist)assert.ok(Math.abs(change)<.1)
    else if(!antagonist)assert.ok(change>45&&tau>.06)
    else if(!shortening)assert.ok(change< -25&&counter< -.08)
    else assert.ok(front>5&&rear>9&&Math.abs(tau+counter)<.01)
  }
  const payload=.04,penalty=3500
  const seq=[{payload,penalty,probe:sweep(-1)},...Array.from({length:228},(_,i)=>({at:i+300,payload,penalty,probe:sweep(i)}))]
  const {length:L,mass,drag,offset,angle,first,count,extensor}=hinge
  const {radius:R,reference,shaft}=extensor
  const inertia=(mass/3+payload)*L*L,rest=volumes(body)
  const distance=([x,y,z],a,b)=>Math.hypot(x-a,y-b,z)
  const checks=[]
  for(const servo of [1,2]){
    const {frames,joints,ms}=await run(body,{...opts,steps:828,servo,jointsOnly:false},seq)
    let balance=0,tensionError=0,torqueError=0,contactError=0,min=1,max=1
    for(const [t,xyz] of frames.entries()){
      const [q,w,,prediction,front,tau,g,,rear,counter,f,contact,x,y,,depth]=joints[t]
      const c=Math.cos(q),s=Math.sin(q)
      const ratios=volumes(body,xyz).map((v,i)=>v/rest[i])
      min=Math.min(min,...ratios);max=Math.max(max,...ratios)
      let pull=0,back=0,turn=0
      const point=i=>xyz.slice(3*i,3*i+3)
      for(let j=0;j<count;j++){
        const a=first+j,b=extensor.first+j,p=point(a)
        const len=distance(p,c*offset,s*offset)
        const slack=distance(body.points[a],offset*Math.cos(angle),offset*Math.sin(angle))
        const T=Math.max(0,len-slack)*3500/count
        turn+=T*offset*(c*p[1]-s*p[0])/len
        pull+=T
        back+=Math.max(0,distance(point(b),-R,0)-distance(body.points[b],-R,0)+R*(q-reference))*3500/count
      }
      const [px,py,,r]=sweep(t-300)
      // Distance from a point to the infinite line by signed area.
      // Clamp to either endpoint if the perpendicular falls off the beam.
      const axial=c*px+s*py,h=Math.min(L,Math.max(0,axial))
      const d=axial===h?Math.abs(c*py-s*px):Math.hypot(px-h*c,py-h*s)
      const pressure=penalty*Math.max(0,r+shaft-d)
      const moment=pressure*h*(s*px-c*py)/d
      assert.ok(Math.hypot(x-h*c,y-h*s)<1e-6&&Math.abs(depth-pressure/penalty)<1e-6)
      tensionError=Math.max(tensionError,Math.abs(front-pull),Math.abs(rear-back))
      torqueError=Math.max(torqueError,Math.abs(tau-turn),Math.abs(counter+R*back),Math.abs(contact-moment))
      contactError=Math.max(contactError,Math.abs(pressure-f))
      assert.ok(q>hinge.lower&&q<hinge.upper)
      balance=Math.max(balance,Math.abs(turn-R*back+moment+g-drag*w-inertia*(q-prediction)/dt**2))
    }
    const lift=i=>90+deg*joints.at(i)[0]
    const held=joints.slice(414,474).reduce((s,j)=>s+j[10],0)/60
    const peak=Math.max(...joints.map(j=>j[10]))
    const rebound=Math.max(...joints.slice(474).map(j=>90+deg*j[0]))-60
    console.log('Sweep',JSON.stringify({servo,ms,min,max,balance,torqueError,tensionError,contactError,
      before:lift(299),pressed:lift(473),after:lift(-1),held,peak,rebound,drive:joints[473][16]}))
    assert.ok(min>.5&&max<1.6&&tensionError<.0005&&torqueError<.00005&&contactError<.0005&&balance<.00015)
    assert.ok(Math.abs(lift(299)-60)<2&&Math.abs(lift(-1)-60)<2&&lift(473)<38&&peak>3&&peak/penalty<.003)
    checks.push({held,rebound})
  }
  assert.ok(checks[1].held<.65*checks[0].held&&checks[1].rebound<.6*checks[0].rebound)
}
