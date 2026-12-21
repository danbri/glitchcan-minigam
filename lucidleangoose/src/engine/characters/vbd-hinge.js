import {ballOffset,ballSize,ballLayout,ballKernel} from './vbd-ball.js'
export const restOffset=ballOffset+ballSize

// A planar rigid link adds one generalized coordinate to the tet solve.
// Each distal tendon vertex pulls on the same point on the link. Their
// individual rest lengths are set once at assembly, in metres.
// The mesh is already local. Only an explicit pivot is a world point.
// The default is the single spindle fixture's local mounting point.
export function prepareHinge(mesh,config,origin=[0,0,0]){
  const pivot=config.pivot===undefined?[-.032,-.206,0]:
    Array.from(config.pivot??[],(v,i)=>Number.isFinite(v)?v-origin[i]:NaN)
  const {offset=.048,angle=-1.06,lower=-1.57,upper=.9,
    first=mesh.tip,count=mesh.sides+1,stiffness=3500,length=.24,mass=.12,drag=.019}=config
  if(![offset,angle,lower,upper,stiffness,length,mass,drag].every(Number.isFinite)||
    pivot.length!==3||!pivot.every(v=>Number.isFinite(Math.fround(v)))||!Number.isInteger(first)||first<0||
    !Number.isInteger(count)||count<1||first+count>mesh.points.length||
    lower>=upper||angle<lower||angle>upper||length<=0||mass<=0||stiffness<=0||drag<0||
    offset<0||offset>length)throw Error('Invalid tendon or hinge')
  const rear=config.extensor
  const data=new Float32Array(restOffset+(rear?2:1)*count)
  data.set([angle,0,angle,angle],0)
  data.set([...pivot,offset,length,mass,drag,stiffness/count,lower,upper],8)
  new Uint32Array(data.buffer).set([first,count],18)
  for(let i=0;i<count;i++){
    const [x,y,z]=mesh.points[first+i]
    data[restOffset+i]=Math.hypot(x-pivot[0]-offset*Math.cos(angle),y-pivot[1]-offset*Math.sin(angle),z-pivot[2])
    if(!(data[restOffset+i]>1e-6))throw Error('Degenerate tendon')
  }
  if(rear){
    const {first:start,radius,reference,split,shaft}=rear
    if(!Number.isInteger(start)||start<first+count||start+count>mesh.points.length||
      ![radius,reference,shaft].every(Number.isFinite)||radius<=0||radius>length||
      reference<lower||reference>upper||lower<=-Math.PI||shaft<=0||
      !Number.isInteger(split)||split<1||split>=mesh.tets.length)throw Error('Invalid extensor')
    new Uint32Array(data.buffer).set([start,split],20)
    data.set([radius,shaft],22)
    for(let i=0;i<count;i++){
      const [x,y,z]=mesh.points[start+i]
      const free=Math.hypot(x-pivot[0]+radius,y-pivot[1],z-pivot[2])
      data[restOffset+count+i]=free+radius*(Math.PI+reference)
    }
  }
  return data
}

export const hingeLayout=/* wgsl */`
struct Hinge {
  motion:vec4f, // angle, angular velocity, start, inertial prediction
  sensed:vec4f, // total tension, tendon torque, gravity torque, signed arm
  pivot:vec4f,  // centre, insertion offset
  rod:vec4f,    // length, mass, angular damping, spring stiffness per strand
  limits:vec2f, first:u32, count:u32,
  rear:u32, split:u32, radius:f32, shaft:f32,
  reaction:vec4f, // rear tension and torque, contact force and torque
  impact:vec4f, // contact point on shaft and penetration
  ${ballLayout}
  rest:array<f32>
}
// On SwiftShader, native sin/cos moved the insertion by up to 9 um,
// enough to shift cable tension by 31 mN. Keep residuals below the
// force tolerance in the working range. Cosine to x^12, sine to x^13.
fn radial(theta:f32)->vec3f{
  if(abs(theta)>1.571){return vec3f(cos(theta),sin(theta),0.);}
  let z=theta*theta;
  let c=1.+z*(-1./2.+z*(1./24.+z*(-1./720.+z*(1./40320.+z*(-1./3628800.+z/479001600.)))));
  let s=1.+z*(-1./6.+z*(1./120.+z*(-1./5040.+z*(1./362880.+z*(-1./39916800.+z/6227020800.)))));
  return vec3f(c,theta*s,0.);
}
`

// A fixed guide redirects the rear cable onto a circular cam. Its length
// is the straight span plus radius*(pi+q). Virtual work gives -radius*T.
const opposition=/* wgsl */`
fn wrapped(j:u32,p:vec3f)->Block{
  let guide=link.pivot.xyz-vec3f(link.radius,0.,0.);
  let d=p-guide;
  let span=length(d);
  let rest=link.rest[link.count+j]-link.radius*(3.141592654+link.motion.x);
  if(span<=rest||span<1e-9){return Block(vec3f(),mat3x3f());}
  let n=d/span;let s=rest/span;let k=link.rod.w;
  return Block(-k*(span-rest)*n,k*((1.-s)*I+s*outer(n)));
}
fn opposedLoads(unit:vec3f,tangent:vec3f,report:bool)->vec2f{
  var T=0.;var H=0.;
  for(var j=0u;j<link.count;j++){
    let tension=length(wrapped(j,x[link.rear+j].xyz).force);
    T+=tension;
    if(tension>0.){H+=link.rod.w*link.radius*link.radius;}
  }
  if(link.ball.w>0.){
    let b=ballLoad(unit,T,report);
    return vec2f(b.x-T*link.radius,H+b.y);
  }
  // Sphere against the whole capsule, including either end. At the
  // closest interior point the normal is orthogonal to sliding along it.
  let s=clamp(dot(step.probe.xyz-link.pivot.xyz,unit),0.,link.rod.x);
  let point=link.pivot.xyz+s*unit;
  let d=point-step.probe.xyz;let dist=length(d);
  let depth=select(0.,max(0.,link.shaft+step.probe.w-dist),step.probe.w>0.);
  let f=step.floor.y*depth;
  let n=select(-tangent,d/max(dist,1e-9),dist>1e-9);
  let arm=s*dot(tangent,n);
  if(depth>0.){H+=step.floor.y*arm*arm;}
  if(report){
    link.reaction=vec4f(T,-T*link.radius,f,f*arm);
    link.impact=vec4f(point,depth);
  }
  return vec2f(f*arm-T*link.radius,H);
}
`

export function hingeKernel(binding,pair){
  return /* wgsl */`
${hingeLayout}
@group(0) @binding(${binding}) var<storage,read_write> link:Hinge;
${pair?ballKernel:''}
fn predictHinge(){
  let q=link.motion;
  var y=q.x+step.h*q.y;
  ${pair?'if(link.ball.w>0.){y+=predictBall(q);}':''}
  link.motion=vec4f(clamp(y,link.limits.x,link.limits.y),q.y,q.x,y);
}
fn strand(i:u32,delta:vec3f)->Block{
  let ell=length(delta);
  if(ell<=link.rest[i]){return Block(vec3f(),mat3x3f());}
  let k=link.rod.w;let n=delta/ell;let s=link.rest[i]/ell;
  // Force on tissue is opposite the tensile force on the insertion.
  return Block(-k*(ell-link.rest[i])*n,k*((1.-s)*I+s*outer(n)));
}
${pair?opposition:''}
fn loadOnTissue(i:u32,q:vec3f)->Block{
  ${pair?'if(i>=link.rear&&i<link.rear+link.count){return wrapped(i-link.rear,q);}':''}
  if(i<link.first||i>=link.first+link.count){return Block(vec3f(),mat3x3f());}
  let arm=link.pivot.w*radial(link.motion.x);
  return strand(i-link.first,q-(link.pivot.xyz+arm));
}
// Angular gradient uses r' = z cross r. The exact angular curvature
// adds the force dotted with r because r'' = -r. Use its positive
// part for each contribution so the scalar solve remains definite.
fn solveHinge(report:bool){
  let q=link.motion;
  let unit=radial(q.x);
  let tangent=vec3f(-unit.y,unit.x,0.);
  let r=link.pivot.w*unit;let dr=link.pivot.w*tangent;
  let centre=link.pivot.xyz+r;
  let L=link.rod.x;let m=link.rod.y;let h=step.h;
  let gravity=L*(.5*m+step.payload)*step.gravity;
  let tauG=dot(tangent,gravity);
  let inertia=(m/3.+step.payload)*L*L/(h*h);
  let damping=link.rod.z/h;
  var H=inertia+damping+max(0.,dot(unit,gravity));
  var tau=0.;var tension=0.;
  for(var j=0u;j<link.count;j++){
    let b=strand(j,x[link.first+j].xyz-centre);
    let force=-b.force;
    tension+=length(force);
    tau+=dot(dr,force);
    H+=max(0.,dot(dr,b.h*dr)+dot(r,force));
  }
  var otherTorque=0.;
  ${pair?`let extra=opposedLoads(unit,tangent,report);otherTorque=extra.x;H+=extra.y;`:''}
  if(report){
    link.motion.y=(q.x-q.z)/h;
    ${pair?'if(link.ball.w>0.){finishBall();}':''}
    link.sensed=vec4f(tension,tau,tauG,tau/max(tension,1e-12));
  }else{
    let residual=tau+tauG+otherTorque+inertia*(q.w-q.x)-damping*(q.x-q.z);
    link.motion.x=clamp(q.x+residual/H,link.limits.x,link.limits.y);
  }
}
@compute @workgroup_size(1)
fn hingeSweep(){solveHinge(false);}
`
}
