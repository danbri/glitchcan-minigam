// A freely rotating load with two compliant contacts. The hand can pull
// on either side of the handle. A round bar can turn between those points.
// Optionally a second pair across the bar resists rotation under load.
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
  capture=.025,captureSpeed,release=.075,maxForce=500,stiffness=18000,dampingRatio=.85,support,torsion}){
  if(![mass,height,span,capture,maxForce,stiffness,...inertia].every(n=>Number.isFinite(n)&&n>0)
    ||!(release>capture)||inertia.length!==3||typeof support!=='function')throw RangeError('Check handle and inertia')
  if(orientation.length!==4||!(Math.abs(Math.hypot(...orientation)-1)<1e-6))throw RangeError('Check orientation')
  if(captureSpeed!==undefined&&!(Number.isFinite(captureSpeed)&&captureSpeed>0))throw RangeError('Check capture speed')
  if(torsion&&![torsion.stiffness,torsion.damping,torsion.maxTorque].every(n=>Number.isFinite(n)&&n>=0))
    throw RangeError('Check grip torsion')
  const position=[0,height,0],velocity=[0,0,0]
  const rotation=orientation.slice(),mid=[0,0,0,1]
  rotate(rotation,position,position)
  for(let k=0;k<3;k++)position[k]=target[k]-position[k]
  const angularMomentum=[0,0,0],rate=[0,0,0],torque=[0,0,0]
  const anchors=[[-span,height,0],[span,height,0]],arms=[[0,0,0],[0,0,0]]
  const inverse=1/mass+(span*span+height*height)/Math.min(...inertia)
  const nominal=2*dampingRatio*Math.sqrt(stiffness*mass)
  const axis=[0,0,0],rest=[0,0,0],spoke=[0,0,0],sampleRate=[0,0,0]
  const grip={mass,position,velocity,rotation,angularMomentum,rate,torque,inertia,span,height,
    forceN:0,limited:false,gap:0,state:'ready',radius:support(rotation),floorImpulse:0,
    squeeze:1,coupleNm:0,deflection:0,relativeSpeed:0,
    get canClose(){return grip.gap<=capture&&(captureSpeed===undefined||grip.relativeSpeed<=captureSpeed)},
    measure,close,open,step,stop}

  function measure(pads){
    let gap=0,speed=0
    if(captureSpeed!==undefined)omega(rotation,angularMomentum,inertia,sampleRate)
    for(let i=0;i<2;i++){
      const p=pads[i].position,r=arms[i]
      rotate(rotation,anchors[i],r)
      gap=Math.max(gap,Math.hypot(position[0]+r[0]-p[0],position[1]+r[1]-p[1],position[2]+r[2]-p[2]))
      if(captureSpeed!==undefined){
        // A stationary centre can still have a fast-moving handle.
        const v=pads[i].velocity,w=sampleRate
        speed=Math.max(speed,Math.hypot(
          velocity[0]+w[1]*r[2]-w[2]*r[1]-v[0],
          velocity[1]+w[2]*r[0]-w[0]*r[2]-v[1],
          velocity[2]+w[0]*r[1]-w[1]*r[0]-v[2]))
      }
    }
    grip.gap=gap
    grip.relativeSpeed=speed
    return gap
  }
  function close(pads){
    if(grip.state!=='ready')return
    if(torsion){
      diameter(pads)
      rotate(rotation,axis,rest,-1)
    }
    measure(pads)
    grip.state=grip.canClose?'held':'missed'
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
    if(torsion)resist(pads)
  }
  // Two opposed points across the thickness of the grip. Their
  // separation supplies both the wrist reference and the moment arm.
  function diameter(pads){
    if(pads.length!==4)throw RangeError('Torsion needs four pads')
    for(let i=0;i<3;i++)axis[i]=pads[2].position[i]-pads[3].position[i]
    const length=Math.hypot(axis[0],axis[1],axis[2])
    if(!(length>1e-6))throw RangeError('Degenerate grip diameter')
    for(let i=0;i<3;i++)axis[i]/=length
    return length
  }
  function resist(pads){
    const length=diameter(pads)
    const a=pads[2],b=pads[3],force=a.force
    rotate(rotation,rest,spoke)
    let cosine=0,along=0
    for(let i=0;i<3;i++){
      cosine+=axis[i]*spoke[i]
      along+=axis[i]*(a.velocity[i]-b.velocity[i])
    }
    grip.deflection=Math.acos(Math.min(1,Math.max(-1,cosine)))
    // Elastic energy K (1 - axis · spoke). Tangential relative speed
    // is (omegaCase - omegaHand) × axis. A common rigid motion damps
    // nothing. Both forces act through the same segment Jacobians.
    // Relax the spring and damper together as the wrist softens.
    // The absolute safety limits still apply to the resulting effort.
    const squeeze=Math.min(1,Math.max(0,grip.squeeze))
    for(let i=0;i<3;i++){
      const j=(i+1)%3,k=(i+2)%3
      const change=(a.velocity[i]-b.velocity[i]-axis[i]*along)/length
      const slip=rate[j]*axis[k]-rate[k]*axis[j]-change
      force[i]=squeeze*(torsion.stiffness*(spoke[i]-cosine*axis[i])+torsion.damping*slip)
    }
    const demand=Math.hypot(force[0],force[1],force[2])
    const budget=Math.max(0,maxForce-grip.forceN)*length*.5
    const moment=Math.min(demand,torsion.maxTorque,budget)
    const scale=demand>0?moment/(length*demand):0
    for(let i=0;i<3;i++){
      force[i]*=scale
      b.force[i]=-force[i]
    }
    for(let i=0;i<3;i++){
      const j=(i+1)%3,k=(i+2)%3
      torque[i]-=length*(axis[j]*force[k]-axis[k]*force[j])
    }
    grip.limited||=demand>moment
    grip.forceN+=2*moment/length
    grip.coupleNm=moment
  }
  function step(pads,h){
    for(let i=0;i<pads.length;i++)pads[i].force.fill(0)
    torque.fill(0)
    grip.coupleNm=grip.deflection=0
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
