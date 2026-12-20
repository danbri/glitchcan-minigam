// Reconstruct tendon traction from the saved specimen geometry, using
// moments about the pivot rather than the GPU's tangent projection.
import {spindle,volumes} from '../src/engine/characters/vbd-spindle.js'
import assert from 'node:assert/strict'
export async function checkHinge(run,island,avbd){
  const body={...spindle({load:0}),index:undefined},rest=volumes(body)
  const pivot=[-.032,-.206,0],angle=-1.06,stiffness=3500,length=.24,mass=.12,drag=.019
  const first=body.tip,count=body.sides+1
  const dt=1/120
  const changes=[]
  for(const [offset,payload] of [[.048,0],[.048,.04],[.048,.12],[0,.04]]){
    const hinge={pivot,angle,offset,stiffness,length,mass,drag,first,count}
    const {frames,joints,ms}=await run(body,{island,avbd,hinge,dt,steps:300},
      [{at:0,payload},{at:90,shortening:.32,payload},{at:210,payload}])
    const insertion=q=>[pivot[0]+offset*Math.cos(q),pivot[1]+offset*Math.sin(q),0]
    const slack=body.points.slice(first,first+count).map(p=>Math.hypot(...p.map((x,i)=>x-insertion(angle)[i])))
    let tensionError=0,gravityError=0,min=1,max=1,error=0,balance=0,peak=0
    for(const [t,f] of frames.entries()){
      const [q,w,previous,predicted,force,torque,weight,arm]=joints[t]
      assert.ok(joints[t].every(Number.isFinite))
      const j=volumes(body,f).map((v,i)=>v/rest[i])
      min=Math.min(min,...j);max=Math.max(max,...j)
      const a=insertion(q)
      const total=[0,0,0]
      let pull=0
      for(let i=0;i<count;i++){
        const d=a.map((x,k)=>f[3*(first+i)+k]-x)
        const l=Math.hypot(...d)
        const tension=Math.max(0,l-slack[i])*stiffness/count
        pull+=tension
        d.forEach((x,k)=>{total[k]+=x*tension/l})
      }
      const m=(a[0]-pivot[0])*total[1]-(a[1]-pivot[1])*total[0]
      const g=-9.81*length*(mass/2+payload)*Math.cos(q)
      error=Math.max(error,Math.abs(torque-m))
      peak=Math.max(peak,force)
      tensionError=Math.max(tensionError,Math.abs(force-pull))
      gravityError=Math.max(gravityError,Math.abs(weight-g))
      assert.ok(Math.abs(arm)<=offset+.000001)
      assert.ok(Math.abs(w-(q-previous)/dt)<1e-4)
      if(t)assert.ok(Math.abs(predicted-previous-dt*joints[t-1][1])<1e-6)
      if(q> -1.56999&&q<.89999){
        const inertia=(mass/3+payload)*length**2
        balance=Math.max(balance,Math.abs(m+g-drag*w-inertia*(q-predicted)/dt**2))
      }
      if(!offset)assert.equal(torque,0)
    }
    const change=(joints[209][0]-joints[89][0])*180/Math.PI
    const fall=(joints[209][0]-joints[299][0])*180/Math.PI
    const [q,,,,force,torque,weight,arm]=joints[209]
    console.log('Hinge',JSON.stringify({offset,payload,change,fall,min,max,tensionError,gravityError,error,balance,peak,q,force,torque,weight,arm,ms}))
    assert.ok(min>.5&&max<1.6&&error<.00005&&tensionError<.0005&&gravityError<.00001&&balance<.0001)
    if(offset)assert.ok(change>40&&fall>40&&torque>.08)
    else assert.ok(Math.abs(change)<1&&force>5)
    changes.push(change)
  }
  assert.ok(changes[0]>changes[1]&&changes[1]>changes[2])
  for(const freezeAt of [300,600]){
    const {joints}=await run(body,{island,avbd,hinge:{},dt,steps:600,servo:true,jointsOnly:true,freezeAt},
      [{at:0,payload:.04},{at:300,payload:.12}])
    const lift=i=>90+joints[i][0]*180/Math.PI
    const low=Math.min(...joints.slice(300).map((_,i)=>lift(300+i)))
    console.log('Hold from 40 to 120 g',JSON.stringify({freezeAt,low,start:lift(299),end:lift(599),
      effort0:joints[299][8],effort1:joints[599][8],force0:joints[299][4],force1:joints[599][4]}))
    assert.ok(Math.abs(lift(299)-60)<2&&low<55)
    if(freezeAt===300)assert.ok(lift(599)<55&&joints[299][8]===joints[599][8])
    else assert.ok(Math.abs(lift(599)-60)<2&&joints[599][8]>joints[299][8])
  }
}
