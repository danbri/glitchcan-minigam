// A freely rotating load with two compliant contacts. The hand can pull
// on either side of the handle. A round bar can turn between those points.
// SI units. Quaternion [x,y,z,w] maps principal axes to the actor frame.
function rotate(q,v,out,sign=1){
  const x=q[0],y=q[1],z=q[2],w=sign*q[3],a=v[0],b=v[1],c=v[2]
  const i=2*(y*c-z*b),j=2*(z*a-x*c),k=2*(x*b-y*a)
  out[0]=a+w*i+y*k-z*j
  out[1]=b+w*j+z*i-x*k
  out[2]=c+w*k+x*j-y*i
}
function omega(q,angularMomentum,inertia,out){
  rotate(q,angularMomentum,out,-1)
  for(let i=0;i<3;i++)out[i]/=inertia[i]
  rotate(q,out,out)
}
// Normalised midpoint integration. Use world angular velocity on the left.
function turn(q,rate,h,out){
  const x=q[0],y=q[1],z=q[2],w=q[3]
  const a=rate[0]*h/2,b=rate[1]*h/2,c=rate[2]*h/2
  out[0]=x+a*w+b*z-c*y
  out[1]=y+b*w+c*x-a*z
  out[2]=z+c*w+a*y-b*x
  out[3]=w-a*x-b*y-c*z
  const n=Math.hypot(out[0],out[1],out[2],out[3])
  for(let i=0;i<4;i++)out[i]/=n
}

export function createHandleGrip({mass,target,inertia,height=.16,span=.044,orientation=[0,0,0,1],
  capture=.025,release=.075,maxForce=500,stiffness=18000,dampingRatio=.85,support}){
  if(![mass,height,span,capture,maxForce,stiffness,...inertia].every(n=>Number.isFinite(n)&&n>0)
    ||!(release>capture)||inertia.length!==3||typeof support!=='function')throw RangeError('Check handle and inertia')
  if(orientation.length!==4||!(Math.abs(Math.hypot(...orientation)-1)<1e-6))throw RangeError('Check orientation')
  const position=[0,height,0],velocity=[0,0,0]
  const rotation=orientation.slice(),mid=[0,0,0,1]
  rotate(rotation,position,position)
  for(let k=0;k<3;k++)position[k]=target[k]-position[k]
  const angularMomentum=[0,0,0],rate=[0,0,0],torque=[0,0,0]
  const anchors=[[-span,height,0],[span,height,0]],arms=[[0,0,0],[0,0,0]]
  const inverse=1/mass+(span*span+height*height)/Math.min(...inertia)
  const nominal=2*dampingRatio*Math.sqrt(stiffness*mass)
  const grip={mass,position,velocity,rotation,angularMomentum,rate,torque,inertia,span,height,
    forceN:0,limited:false,gap:0,state:'ready',radius:support(rotation),floorImpulse:0,
    measure,close,open,step,stop}

  function measure(pads){
    let gap=0
    for(let i=0;i<2;i++){
      const p=pads[i].position,r=arms[i]
      rotate(rotation,anchors[i],r)
      gap=Math.max(gap,Math.hypot(position[0]+r[0]-p[0],position[1]+r[1]-p[1],position[2]+r[2]-p[2]))
    }
    grip.gap=gap
    return gap
  }
  function close(pads){
    if(grip.state==='ready')grip.state=measure(pads)<=capture?'held':'missed'
  }
  function open(){
    if(grip.state==='held')grip.state='released'
  }
  function stop(){
    velocity.fill(0)
    angularMomentum.fill(0)
    rate.fill(0)
    grip.state='landed'
  }
  function pull(pads,h){
    const bound=inverse+Math.max(pads[0].inverseMassBound(),pads[1].inverseMassBound())
    const damping=Math.min(nominal,.9/(h*bound))
    let total=0
    for(let i=0;i<2;i++){
      const r=arms[i],{position:p,velocity:v,force:f}=pads[i]
      for(let k=0;k<3;k++){
        const a=(k+1)%3,b=(k+2)%3
        const u=velocity[k]+rate[a]*r[b]-rate[b]*r[a]
        f[k]=.5*(stiffness*(position[k]+r[k]-p[k])+damping*(u-v[k]))
      }
      total+=Math.hypot(f[0],f[1],f[2])
    }
    // A force couple can cost effort even when the resultant is zero.
    grip.limited=total>maxForce
    const scale=grip.limited?maxForce/total:1
    grip.forceN=total*scale
    for(let i=0;i<2;i++){
      const f=pads[i].force,r=arms[i]
      for(let k=0;k<3;k++)f[k]*=scale
      for(let k=0;k<3;k++){
        const a=(k+1)%3,b=(k+2)%3
        torque[k]-=r[a]*f[b]-r[b]*f[a]
      }
    }
  }
  function step(pads,h){
    pads[0].force.fill(0)
    pads[1].force.fill(0)
    torque.fill(0)
    grip.floorImpulse=grip.forceN=0
    grip.limited=false
    if(grip.state==='ready'||grip.state==='landed')return
    if(grip.state==='held'&&measure(pads)>release)grip.state='slipped'
    omega(rotation,angularMomentum,inertia,rate)
    if(grip.state==='held')pull(pads,h)
    for(let k=0;k<3;k++){
      velocity[k]-=h*((pads[0].force[k]+pads[1].force[k])/mass+(k===1?9.81:0))
      position[k]+=velocity[k]*h
      angularMomentum[k]+=torque[k]*h
    }
    // Momentum is constant in free flight. A non-spherical body's spin
    // axis still changes with its orientation.
    omega(rotation,angularMomentum,inertia,rate)
    turn(rotation,rate,h/2,mid)
    omega(mid,angularMomentum,inertia,rate)
    turn(rotation,rate,h,rotation)
    omega(rotation,angularMomentum,inertia,rate)
    grip.radius=support(rotation)
    if(position[1]<=grip.radius){
      position[1]=grip.radius
      grip.floorImpulse=-mass*velocity[1]
      stop()
    }
  }
  return grip
}
