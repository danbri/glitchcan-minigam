// A free ball against the union of tapered capsules on one rigid segment.
// At a strike we use one pressure centre, the deepest point on that union.
// The ball and the segment receive opposite forces at the same point.
import { createSegmentLoad } from './segment-load.js'
import { Quaternion, Vector3 } from 'three'

// Minimise |P - A - u (B-A)| - (r1 + u (r2-r1)). In the interior,
// the axial component of the unit normal is minus the radius slope.
export function nearestTaper(p,links,n){
  let gap=Infinity
  for(let i=0;i<links.length;i++){
    const {A,B,r1,r2}=links[i]
    const x=B[0]-A[0],y=B[1]-A[1],z=B[2]-A[2],dr=r2-r1
    const a=p[0]-A[0],b=p[1]-A[1],c=p[2]-A[2]
    const len2=x*x+y*y+z*z
    let u
    if(len2<=dr*dr)u=dr>0?1:0
    else{
      const along=(a*x+b*y+c*z)/len2
      const d=a-x*along,e=b-y*along,f=c-z*along
      u=Math.min(1,Math.max(0,along+dr*Math.sqrt((d*d+e*e+f*f)/(len2*(len2-dr*dr)))))
    }
    const dx=a-u*x,dy=b-u*y,dz=c-u*z
    const distance=Math.sqrt(dx*dx+dy*dy+dz*dz)
    const test=distance-r1-dr*u
    if(test<gap){
      gap=test
      n.id=links[i].id
      n[0]=distance?dx/distance:0
      n[1]=distance?dy/distance:1
      n[2]=distance?dz/distance:0
    }
  }
  return gap
}

export function createBallStrike(sim,site,hand,ball,{stiffness=24000,damping=.095,friction=.42}={}){
  const {mass,radius,inertia,position,velocity,rotation,rate}=ball
  if(![mass,radius,inertia,stiffness].every(v=>Number.isFinite(v)&&v>0)||
    ![damping,friction].every(v=>Number.isFinite(v)&&v>=0))throw RangeError('Invalid ball properties')
  const offset=site.offset.slice(),load=createSegmentLoad(sim,{...site,offset})
  const {force}=load,n=[0,0,0],point=[0,0,0],slip=[0,0,0]
  const q=new Quaternion(),delta=new Quaternion(),axis=new Vector3()
  const strike={step,load,force,point,normal:n,depth:0,speed:0,normalN:0,pitchTorque:0,rollTorque:0}
  function step(h,free){
    force.fill(0)
    strike.pitchTorque=strike.rollTorque=strike.normalN=strike.depth=strike.speed=0
    if(ball.state!=='air')return
    // Lock the fingers in their curled pose. A changing curl would also
    // require the velocity of the phalanges relative to the wrist.
    hand.pose(sim,null,0,1)
    const depth=radius-nearestTaper(position,hand.links,n)
    if(depth>0){
      strike.depth=depth
      const arm=Math.max(0,radius-depth/2)
      for(let i=0;i<3;i++)point[i]=position[i]-arm*n[i]
      hand.offsetAt(point,offset)
      load.sample(free)
      let vn=0
      for(let i=0;i<3;i++){
        const j=(i+1)%3,k=(i+2)%3
        slip[i]=velocity[i]-load.velocity[i]-arm*(rate[j]*n[k]-rate[k]*n[j])
        vn+=slip[i]*n[i]
      }
      // Compression-dependent damping, no tensile reaction. Limit
      // tangential effort by Coulomb friction and the impulse needed
      // to arrest slip. Use a conservative bound on hand mobility.
      strike.speed=vn
      const fn=strike.normalN=stiffness*depth*Math.max(0,1-damping*vn)
      let v2=0
      for(let i=0;i<3;i++){
        slip[i]-=vn*n[i]
        v2+=slip[i]*slip[i]
      }
      const mobility=1/mass+arm*arm/inertia+load.inverseMassBound()
      const drag=Math.min(friction*fn/Math.max(1e-9,Math.sqrt(v2)),1/(h*mobility))
      for(let i=0;i<3;i++)force[i]=-fn*n[i]+drag*slip[i]
      load.apply()
      strike.pitchTorque=load.pitchTorque
      strike.rollTorque=load.rollTorque
      for(let i=0;i<3;i++){
        const j=(i+1)%3,k=(i+2)%3
        rate[i]+=h*arm*(n[j]*force[k]-n[k]*force[j])/inertia
      }
    }
    for(let i=0;i<3;i++){
      velocity[i]-=h*(force[i]/mass+(i===1?9.81:0))
      position[i]+=h*velocity[i]
    }
    const spin=axis.fromArray(rate).length()
    if(spin>0)q.fromArray(rotation).premultiply(delta.setFromAxisAngle(axis.multiplyScalar(1/spin),spin*h)).normalize().toArray(rotation)
  }
  return strike
}
