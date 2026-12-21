var ne=(e,t)=>e.map((r,i)=>r-t[i]),Ee=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],ie=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],ce=e=>e?.length===3&&e.every(Number.isFinite);function fe(e,t={}){let{points:r,tets:i,materials:v=[],fixed:g=[],addedMass:x=[]}=e,a=r.length,m=s=>Number.isInteger(s)&&s>=0&&s<a;if(!a||!i.length||!r.every(ce)||!g.every(m))throw Error("Invalid VBD nodes");let z=new Set(g),y=r.map(()=>new Set),k=r.map(()=>[]),b=new Float64Array(a),B=new Float32Array(20*i.length),l=new Uint32Array(B.buffer),c=0;i.forEach((s,P)=>{if(s.length!==4||!s.every(m))throw Error("Invalid tet "+P);let[E,j,V,T]=s.map(U=>r[U]),O=ne(j,E),X=ne(V,E),L=ne(T,E),C=[ie(X,L),ie(L,O),ie(O,X)],Y=Ee(O,C[0]),R=Math.abs(Y)/6;if(!(R>1e-15))throw Error("Degenerate rest tet "+P);c+=R;let{mu:J,lambda:M,rho:A,kd:W=0,fibre:N=[0,1,0],strength:Z=0}={...t,...v[P]};if(![J,M,A,W,Z].every(Number.isFinite)||J<=0||M<=0||A<=0||W<0||Z<0||!ce(N)||!Math.hypot(...N))throw Error("Invalid material "+P);l.set(s,20*P),C.forEach((U,Q)=>B.set([...U.map(f=>f/Y),[R*J,R*M,W][Q]],20*P+4+4*Q)),B.set([...N.map(U=>U/Math.hypot(...N)),Z*R],20*P+16),s.forEach((U,Q)=>{b[U]+=A*R/4,k[U].push(4*P+Q);for(let f of s)f!==U&&y[U].add(f)})});let o=new Int32Array(a).fill(-1),u=[],w=r.map((s,P)=>P).filter(s=>!z.has(s));w.sort((s,P)=>y[P].size-y[s].size);for(let s of w){let P=new Set(Array.from(y[s],j=>o[j])),E=0;for(;P.has(E);)E++;o[s]=E,(u[E]??=[]).push(s)}let I=new Float32Array(a*4),q=new Uint32Array(a*4),h=new Uint32Array(4*i.length),F=0,_=u.flat();for(let s=0;s<a;s++){let P=x[s]??0;if(!b[s]||!Number.isFinite(P)||P<0)throw Error("Invalid mass at vertex "+s);b[s]+=P,I.set([...r[s],z.has(s)?0:b[s]],4*s),q.set([F,k[s].length,_[s]??0,0],4*s),h.set(k[s],F),F+=k[s].length}return{vertices:I,index:q,edges:h,elements:B,colors:u,volume:c,mass:b}}var ue=`
struct Normal { load:f32, stiffness:f32, bias:f32, overlap:f32 }
struct Pair { plane:Normal, sphere:Normal }
@group(0) @binding(8) var<storage,read_write> normals:array<Pair>;

// Retain the previous violation only for a continuing contact. A probe
// newly pushed into tissue has no pre-existing error to forgive.
fn warmNormal(u:Normal,depth:f32)->Normal{
  let k=step.floor.y;
  if(depth<0.||k==0.){return Normal(0.,k,0.,0.);}
  return Normal(alpha*gamma*u.load,max(k,gamma*u.stiffness),alpha*u.overlap,0.);
}
fn warmContacts(i:u32,p:vec3f){
  let u=normals[i];
  normals[i]=Pair(warmNormal(u.plane,step.floor.x-p.y),
    warmNormal(u.sphere,step.probe.w-distance(p,step.probe.xyz)));
}
fn advanceNormal(u:Normal,depth:f32)->Normal{
  let c=depth-u.bias;
  let force=max(0.,u.load+u.stiffness*c);
  // Stiffness increment equal to the nominal penalty per 10 mm error.
  let k=u.stiffness+select(0.,100.*step.floor.y*abs(c),force>0.);
  return Normal(force,k,u.bias,max(depth,0.));
}
fn advanceContacts(i:u32,p:vec3f){
  let u=normals[i];
  normals[i].plane=advanceNormal(u.plane,step.floor.x-p.y);
  if(step.probe.w>0.){
    normals[i].sphere=advanceNormal(u.sphere,step.probe.w-distance(p,step.probe.xyz));
  }else{normals[i].sphere=Normal();}
}
// Eq. 14 with compression positive and a lower force bound of zero.
fn response(u:Normal,depth:f32)->vec2f{
  let c=depth-u.bias;
  let force=u.load+u.stiffness*c;
  if(force<0.){return vec2f(0.,-u.load/c);}
  return vec2f(force,u.stiffness);
}
fn contact(i:u32,p:vec3f,change:vec3f)->Block{
  let state=normals[i];
  let plane=response(state.plane,step.floor.x-p.y);
  let up=vec3f(0,1,0);
  var f=plane.x*up;
  var H=plane.y*outer(up);
  // Retain the baseline smooth sliding law for an isolated comparison
  // of normal compliance. It uses the current compressive force.
  if(plane.x>0.){
    let u=vec3f(change.x,0,change.z);
    let r=length(u);let eps=step.floor.w*step.h;
    let ratio=select((2.-r/eps)/eps,1./max(r,eps),r>=eps);
    let friction=step.floor.z*plane.x*ratio;
    H+=friction*(I-outer(up));f-=friction*u;
  }
  if(step.probe.w>0.){
    let d=p-step.probe.xyz;let r=length(d);
    let sphere=response(state.sphere,step.probe.w-r);
    let n=select(vec3f(1,0,0),d/max(r,1e-9),r>1e-9);
    H+=sphere.y*outer(n);f+=sphere.x*n;
    // Section 3.5. Replace the geometric curvature of the sphere
    // by the norms of its columns, keeping a positive block.
    if(r>1e-9&&sphere.x>0.){
      let g=sphere.x/r*sqrt(max(vec3f(0.),vec3f(1.)-n*n));
      H[0].x+=g.x;H[1].y+=g.y;H[2].z+=g.z;
    }
  }
  return Block(f,H);
}
`;var _e=`
// One-sided quadratic contact. Tangential IPC smoothing (14\u201317)
// uses relative displacement against the stationary horizontal plane.
fn contact(i:u32,p:vec3f,change:vec3f)->Block{
  let height=step.floor.x-p.y;let k=step.floor.y;
  var H=mat3x3f();var f=vec3f(0.);
  if(height>0.){
    let normal=vec3f(0,1,0);
    let u=vec3f(change.x,0,change.z);
    let r=length(u);let eps=step.floor.w*step.h;
    let ratio=select((2.-r/eps)/eps,1./max(r,eps),r>=eps);
    let friction=step.floor.z*k*height*ratio;
    H=k*outer(normal)+friction*(I-outer(normal));
    f=k*height*normal-friction*u;
  }
  if(step.probe.w>0.){
    let d=p-step.probe.xyz;let r=length(d);
    if(r<step.probe.w){
      let n=select(vec3f(1,0,0),d/max(r,1e-9),r>1e-9);
      H+=k*outer(n);f+=k*(step.probe.w-r)*n;
    }
  }
  return Block(f,H);
}
`,pe=(e,t,r)=>`
struct History {
  start:vec4f, inertial:vec4f, speed:vec4f, prior:vec4f,
  previous:vec4f, older:vec4f
}
struct Tet { id:vec4u, a:vec4f, b:vec4f, c:vec4f, fibre:vec4f }
struct Parameters {
  gravity:vec3f,h:f32,
  // plane height, penalty N/m, friction, static velocity scale m/s
  floor:vec4f,
  // Centre and radius of a spherical indenter. Zero radius disables it.
  probe:vec4f,
  shortening:f32,payload:f32,antagonist:f32
}
struct Phase { start:u32, omega:f32 }
@group(0) @binding(0) var<storage,read_write> x:array<vec4f>;
@group(0) @binding(1) var<storage,read_write> history:array<History>;
@group(0) @binding(2) var<storage,read> tets:array<Tet>;
@group(0) @binding(3) var<storage,read> nodes:array<vec4u>;
@group(0) @binding(4) var<storage,read> incident:array<u32>;
@group(0) @binding(5) var<uniform> step:Parameters;
@group(0) @binding(6) var<uniform> phase:Phase;
const I=mat3x3f(vec3f(1,0,0),vec3f(0,1,0),vec3f(0,0,1));
fn outer(v:vec3f)->mat3x3f{return mat3x3f(v*v.x,v*v.y,v*v.z);}
@compute @workgroup_size(64)
fn predict(@builtin(global_invocation_id) id:vec3u){
  let i=id.x;
  ${t?"if(i==0u){predictHinge();}":""}
  if(i>=arrayLength(&x)||x[i].w==0.){return;}
  ${e?"warmContacts(i,x[i].xyz);":""}
  let g=step.gravity;let h=step.h;
  let v=history[i].speed.xyz;
  let scale=clamp(dot(v-history[i].prior.xyz,g)/(h*max(dot(g,g),1e-18)),0.,1.);
  let coast=x[i].xyz+h*v;
  history[i].start=x[i];
  history[i].inertial=vec4f(coast+h*h*g,0.);
  x[i]=vec4f(coast+scale*h*h*g,x[i].w);
  history[i].previous=x[i];history[i].older=x[i];
}
// For an affine tet dF = dx_i g_i^T. det(F) is affine in this
// particular rank-one direction. Its local second derivative vanishes.
struct Block {force:vec3f,h:mat3x3f}
fn deformation(e:Tet)->mat3x3f{
  let p=x[e.id.x].xyz;
  return mat3x3f(x[e.id.y].xyz-p,x[e.id.z].xyz-p,x[e.id.w].xyz-p)*transpose(mat3x3f(e.a.xyz,e.b.xyz,e.c.xyz));
}
fn element(entry:u32,change:vec3f)->Block{
  let e=tets[entry>>2u];
  let a=e.a.xyz;let b=e.b.xyz;let c=e.c.xyz;
  let g=mat4x3f(-a-b-c,a,b,c)[entry&3u];
  let F=deformation(e);
  let cof=mat3x3f(cross(F[1],F[2]),cross(F[2],F[0]),cross(F[0],F[1]));
  let J=dot(F[0],cof[0]);let d=cof*g;
  let mu=e.a.w;let pressure=bulk(entry>>2u,J,e.b.w);
  var grad=mu*(F*g)+(pressure.x-mu)*d;
  var H=mu*dot(g,g)*I+pressure.y*outer(d);
  // Optional tension-only actuator. This is an additional constitutive
  // term for Lucid Goose, outside the paper's isotropic test material.
  if(e.fibre.w>0.){
    let u=F*e.fibre.xyz;let r=length(u);
    let goal=1.-${r?"select(step.shortening,step.antagonist,(entry>>2u)>=link.split)":"step.shortening"};
    if(r>goal){
      let normal=u/r;let lever=dot(g,e.fibre.xyz);
      grad+=e.fibre.w*lever*(r-goal)*normal;
      H+=e.fibre.w*lever*lever*((1.-goal/r)*I+(goal/r)*outer(normal));
    }
  }
  let loss=e.c.w/step.h;
  return Block(-grad-loss*(H*change),(1.+loss)*H);
}
${e?ue:_e}
fn applyBlock(i:u32,change:vec3f,block:Block){
  let p=x[i];
  var c=contact(i,p.xyz,change);
  ${t?`let strandLoad=loadOnTissue(i,p.xyz);
  c.force+=strandLoad.force;c.h+=strandLoad.h;`:""}
  let inertia=p.w/(step.h*step.h);
  let f=block.force+c.force+inertia*(history[i].inertial.xyz-p.xyz);
  let H=block.h+c.h+inertia*I;
  let a=cross(H[1],H[2]);let d=dot(H[0],a);
  if(abs(d)>1e-12){
    let dx=vec3f(dot(a,f),dot(cross(H[2],H[0]),f),dot(cross(H[0],H[1]),f))/d;
    x[i]=vec4f(p.xyz+dx,p.w);
  }
  ${e?"advanceContacts(i,x[i].xyz);":""}
}
var<workgroup> parts:array<Block,16>;
@compute @workgroup_size(16)
fn relax(@builtin(workgroup_id) group:vec3u,@builtin(local_invocation_index) lane:u32){
  let i=nodes[phase.start+group.x].z;
  let node=nodes[i];
  let change=x[i].xyz-history[i].start.xyz;
  var b=Block(vec3f(0.),mat3x3f());
  for(var j=lane;j<node.y;j+=16u){
    let t=element(incident[node.x+j],change);
    b.force+=t.force;b.h+=t.h;
  }
  parts[lane]=b;
  for(var s=8u;s>0u;s>>=1u){
    workgroupBarrier();
    if(lane<s){
      parts[lane].force+=parts[lane+s].force;
      parts[lane].h+=parts[lane+s].h;
    }
  }
  if(lane!=0u){return;}
  applyBlock(i,change,parts[0]);
}
@compute @workgroup_size(64)
fn accelerate(@builtin(global_invocation_id) id:vec3u){
  let i=id.x;
  if(i>=arrayLength(&x)||x[i].w==0.){return;}
  extrapolate(i,phase.omega);
}
fn extrapolate(i:u32,omega:f32){
  let p=x[i];let q=history[i].older.xyz;
  let hit=p.y<=step.floor.x||distance(p.xyz,step.probe.xyz)<step.probe.w;
  let vel=select(omega,1.,hit||history[i].previous.w<0.);
  x[i]=vec4f(q+vel*(p.xyz-q),p.w);
  history[i].older=history[i].previous;
  history[i].previous=vec4f(x[i].xyz,select(1.,-1.,hit));
}
@compute @workgroup_size(64)
fn finish(@builtin(global_invocation_id) id:vec3u){
  let i=id.x;
  ${t?"if(i==0u){solveHinge(true);}":""}
  if(i>=arrayLength(&x)||x[i].w==0.){return;}
  history[i].prior=history[i].speed;
  history[i].speed=vec4f((x[i].xyz-history[i].start.xyz)/step.h,0.);
}
`;function de(e,t,r,i,v){let g=0,x=e.map(a=>{let m=g;return g+=a.length,m});return`
const starts=array<u32,${x.length+1}>(${[...x,g].map(a=>a+"u")});
const weights=array<f32,${t.length}>(${t.map(a=>a.toExponential(10))});
@compute @workgroup_size(64)
fn island(@builtin(local_invocation_index) lane:u32){
  for(var k=0u;k<${t.length}u;k++){
    for(var c=0u;c<${x.length}u;c++){
      for(var j=starts[c]+lane;j<starts[c+1u];j+=64u){
        let i=nodes[j].z;
        let node=nodes[i];
        let change=x[i].xyz-history[i].start.xyz;
        var b=Block(vec3f(0.),mat3x3f());
        for(var l=0u;l<node.y;l++){
          let t=element(incident[node.x+l],change);
          b.force+=t.force;b.h+=t.h;
        }
        applyBlock(i,change,b);
      }
      storageBarrier();
    }
    ${r?`for(var i=lane;i<arrayLength(&x);i+=64u){
      if(x[i].w>0.){extrapolate(i,weights[k]);}
    }
    storageBarrier();`:""}
    ${v?`if(lane==0u){solveHinge(false);}
    storageBarrier();`:""}
    ${i?`for(var j=lane;j<arrayLength(&tets);j+=64u){updateVolume(j);}
    storageBarrier();`:""}
  }
}
`}function ve({mode:e="hard",alpha:t=.95,gamma:r=.99,start:i=1,beta:v=1}={}){if(!["hard","finite"].includes(e)||![t,r,i,v].every(Number.isFinite)||t<0||t>1||r<0||r>=1||i<=0||i>1||v<0)throw Error("Invalid AVBD volume parameters");return{mode:e,alpha:t,gamma:r,start:i,beta:v}}function me(e){if(!e)return`
fn bulk(j:u32,J:f32,nominal:f32)->vec2f{return vec2f(nominal*(J-1.),nominal);}
`;let{mode:t,alpha:r,gamma:i,start:v,beta:g}=e;return`
const hard=${t==="hard"};
const alpha:f32=${r.toExponential(10)};
const gamma:f32=${i.toExponential(10)};
const initial:f32=${v.toExponential(10)};
const beta:f32=${g.toExponential(10)};
struct Volume { multiplier:f32, stiffness:f32, bias:f32 }
@group(0) @binding(7) var<storage,read_write> volumes:array<Volume>;

// Once per time step, before prediction. Read x_t even for pins.
// A finite constraint has zero bias and no Lagrange multiplier.
@compute @workgroup_size(64)
fn warm(@builtin(global_invocation_id) id:vec3u){
  let j=id.x;
  if(j>=arrayLength(&tets)){return;}
  let e=tets[j];let u=volumes[j];
  let k=max(initial*e.b.w,gamma*u.stiffness);
  var bias=0.;
  if(hard){bias=alpha*(determinant(deformation(e))-1.);}
  volumes[j]=Volume(alpha*gamma*u.multiplier,k,bias);
}

// Return the pressure coefficient and its derivative for one local
// block. The Hessian of the volume constraint itself is zero here.
fn bulk(j:u32,J:f32,nominal:f32)->vec2f{
  let u=volumes[j];
  return vec2f(u.multiplier+u.stiffness*(J-1.-u.bias),u.stiffness);
}

// All colours have finished. Each tet has a single writer and sees the
// same final positions. No limit on the bilateral pressure multiplier.
fn updateVolume(j:u32){
  let e=tets[j];let u=volumes[j];
  let C=determinant(deformation(e))-1.-u.bias;
  let k=u.stiffness+beta*e.b.w*abs(C);
  if(hard){
    volumes[j]=Volume(u.multiplier+u.stiffness*C,k,u.bias);
  }else{
    volumes[j]=Volume(0.,min(e.b.w,k),0.);
  }
}
@compute @workgroup_size(64)
fn dual(@builtin(global_invocation_id) id:vec3u){
  if(id.x<arrayLength(&tets)){updateVolume(id.x);}
}
`}function he(e,t){let{pivot:r=[-.032,-.206,0],offset:i=.048,angle:v=-1.06,lower:g=-1.57,upper:x=.9,first:a=e.tip,count:m=e.sides+1,stiffness:z=3500,length:y=.24,mass:k=.12,drag:b=.019}=t;if(![i,v,g,x,z,y,k,b].every(Number.isFinite)||r?.length!==3||!r.every(Number.isFinite)||!Number.isInteger(a)||a<0||!Number.isInteger(m)||m<1||a+m>e.points.length||g>=x||v<g||v>x||y<=0||k<=0||z<=0||b<0||i<0||i>y)throw Error("Invalid tendon or hinge");let B=t.extensor,l=new Float32Array(32+(B?2:1)*m);l.set([v,0,v,v],0),l.set([...r,i,y,k,b,z/m,g,x],8),new Uint32Array(l.buffer).set([a,m],18);for(let c=0;c<m;c++){let[o,u,w]=e.points[a+c];if(l[32+c]=Math.hypot(o-r[0]-i*Math.cos(v),u-r[1]-i*Math.sin(v),w-r[2]),!(l[32+c]>1e-6))throw Error("Degenerate tendon")}if(B){let{first:c,radius:o,reference:u,split:w,shaft:I}=B;if(!Number.isInteger(c)||c<a+m||c+m>e.points.length||![o,u,I].every(Number.isFinite)||o<=0||o>y||u<g||u>x||g<=-Math.PI||I<=0||!Number.isInteger(w)||w<1||w>=e.tets.length)throw Error("Invalid extensor");new Uint32Array(l.buffer).set([c,w],20),l.set([o,I],22);for(let q=0;q<m;q++){let[h,F,_]=e.points[c+q],s=Math.hypot(h-r[0]+o,F-r[1],_-r[2]);l[32+m+q]=s+o*(Math.PI+u)}}return l}var ae=`
struct Hinge {
  motion:vec4f, // angle, angular velocity, start, inertial prediction
  sensed:vec4f, // total tension, tendon torque, gravity torque, signed arm
  pivot:vec4f,  // centre, insertion offset
  rod:vec4f,    // length, mass, angular damping, spring stiffness per strand
  limits:vec2f, first:u32, count:u32,
  rear:u32, split:u32, radius:f32, shaft:f32,
  reaction:vec4f, // rear tension and torque, contact force and torque
  impact:vec4f, // contact point on shaft and penetration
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
`,Ae=`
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
`;function ge(e,t){return`
${ae}
@group(0) @binding(${e}) var<storage,read_write> link:Hinge;
fn predictHinge(){
  let q=link.motion;
  let y=q.x+step.h*q.y;
  link.motion=vec4f(clamp(y,link.limits.x,link.limits.y),q.y,q.x,y);
}
fn strand(i:u32,delta:vec3f)->Block{
  let ell=length(delta);
  if(ell<=link.rest[i]){return Block(vec3f(),mat3x3f());}
  let k=link.rod.w;let n=delta/ell;let s=link.rest[i]/ell;
  // Force on tissue is opposite the tensile force on the insertion.
  return Block(-k*(ell-link.rest[i])*n,k*((1.-s)*I+s*outer(n)));
}
${t?Ae:""}
fn loadOnTissue(i:u32,q:vec3f)->Block{
  ${t?"if(i>=link.rear&&i<link.rear+link.count){return wrapped(i-link.rear,q);}":""}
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
  ${t?"let extra=opposedLoads(unit,tangent,report);otherTorque=extra.x;H+=extra.y;":""}
  if(report){
    link.motion.y=(q.x-q.z)/h;
    link.sensed=vec4f(tension,tau,tauG,tau/max(tension,1e-12));
  }else{
    let residual=tau+tauG+otherTorque+inertia*(q.w-q.x)-damping*(q.x-q.z);
    link.motion.x=clamp(q.x+residual/H,link.limits.x,link.limits.y);
  }
}
@compute @workgroup_size(1)
fn hingeSweep(){solveHinge(false);}
`}async function xe(e,t,r={}){let{dt:i=1/120,iterations:v=5,spectralRadius:g=0,initialVelocity:x=[0,0,0]}=r;if(!Number.isFinite(i)||i<=0||!Number.isInteger(v)||v<1||v>512||!(g>=0&&g<1))throw Error("Invalid VBD integration parameters");let a=r.avbd?ve(r.avbd):null;if(a&&g)throw Error("AVBD requires spectralRadius=0 to avoid unstable dual updates");let{vertices:m,index:z,edges:y,elements:k,colors:b,mass:B,volume:l}=fe(t,r),c=m.length/4,o=GPUBufferUsage,u=new Float32Array(24*c);for(let f=0;f<c;f++)m[4*f+3]&&(u.set(x,24*f+8),u.set(x,24*f+12));let w=e.limits.minUniformBufferOffsetAlignment,I=new ArrayBuffer(w*(b.length+v+1)),q=[],h=0,F=1;b.forEach((f,n)=>{if(new Uint32Array(I,w*n,1)[0]=h,h+=f.length,f.length>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches")});for(let f=0;f<v;f++)f>0&&(F=f===1?2/(2-g**2):4/(4-g**2*F)),q.push(F),new Float32Array(I,w*(b.length+f),2)[1]=F;let _=r.island===!0&&c<=1024&&b.length>0,s=Math.ceil(t.tets.length/64);if(a&&s>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches");let P=r.avbd?.contacts===!0,E=r.hinge?he(t,r.hinge):null,j=7+ +!!a+Number(P),V=!!r.hinge?.extensor,T=pe(P,E,V)+me(a)+(E?ge(j,V):"")+(_?de(b,q,g>0,a,E):""),O=e.createShaderModule({label:"Vertex block descent",code:T}),X=(await O.getCompilationInfo()).messages.filter(f=>f.type==="error");if(X.length)throw Error(X.map(f=>f.lineNum+" "+f.message).join(`
`));let L=["storage","storage","read-only-storage","read-only-storage","read-only-storage","uniform","uniform"],C=[m,u,k,z,y,new Float32Array(16),I];a&&(L.push("storage"),C.push(new Float32Array(3*t.tets.length)),P&&(L.push("storage"),C.push(new Float32Array(8*c)))),E&&(L.push("storage"),C.push(E));let Y=e.createBindGroupLayout({entries:L.map((f,n)=>({binding:n,visibility:GPUShaderStage.COMPUTE,buffer:{type:f,hasDynamicOffset:n===6}}))}),R=e.createPipelineLayout({bindGroupLayouts:[Y]}),J=_?["predict","island","finish"]:["predict","relax","finish","accelerate"];a&&J.push(..._?["warm"]:["warm","dual"]),E&&!_&&J.push("hingeSweep");let M=Object.fromEntries(await Promise.all(J.map(async f=>[f,await e.createComputePipelineAsync({layout:R,compute:{module:O,entryPoint:f}})]))),A=C.map((f,n)=>{let p=(L[n]==="uniform"?o.UNIFORM:o.STORAGE)|o.COPY_DST|(n<2||n===j?o.COPY_SRC:0),d=e.createBuffer({size:f.byteLength,usage:p});return e.queue.writeBuffer(d,0,f),d}),W=e.createBindGroup({layout:Y,entries:A.map((f,n)=>({binding:n,resource:{buffer:f,size:n===6?8:f.size}}))}),N=new Float32Array(16);function Z({gravity:f=r.gravity??[0,-9.81,0],floor:n=-1e3,penalty:p=3500,friction:d=.45,epsilon:S=.02,probe:$=[0,0,0,0],shortening:D=0,payload:G=0,antagonist:re=0}={}){if(N.set(f),N[3]=i,N.set([n,p,d,S],4),N.set($,8),N[12]=D,N[13]=G,N[14]=re,!N.every(Number.isFinite)||f.length!==3||$.length!==4||$[3]<0||S<=0||d<0||p<0||D<0||D>=1||G<0||re<0||re>=1)throw Error("Invalid VBD drive");e.queue.writeBuffer(A[5],0,N)}Z();function U(f,n,p=0){f.copyBufferToBuffer(n,p,A[5],32,16)}function Q(f,n=1,p=null){p&&f.copyBufferToBuffer(p,0,A[5],48,4),V&&p&&f.copyBufferToBuffer(p,4,A[5],56,4);let d=f.beginComputePass(),S=Math.ceil(c/64);d.setBindGroup(0,W,[0]);for(let $=0;$<n;$++){if(a&&(d.setPipeline(M.warm),d.dispatchWorkgroups(s)),d.setPipeline(M.predict),d.dispatchWorkgroups(S),_)d.setPipeline(M.island),d.dispatchWorkgroups(1);else for(let D=0;D<v;D++){d.setPipeline(M.relax);for(let G=0;G<b.length;G++)d.setBindGroup(0,W,[G*w]),d.dispatchWorkgroups(b[G].length);g&&(d.setPipeline(M.accelerate),d.setBindGroup(0,W,[(b.length+D)*w]),d.dispatchWorkgroups(S)),E&&(d.setPipeline(M.hingeSweep),d.dispatchWorkgroups(1)),a&&(d.setPipeline(M.dual),d.dispatchWorkgroups(s))}d.setPipeline(M.finish),d.dispatchWorkgroups(S)}d.end()}return{positions:A[0],history:A[1],colors:b,mass:B,volume:l,dt:i,iterations:v,fused:_,drive:Z,encode:Q,encodeProbe:U,hinge:E?A[j]:null,reset(){e.queue.writeBuffer(A[0],0,m),e.queue.writeBuffer(A[1],0,u),a&&e.queue.writeBuffer(A[7],0,C[7]),P&&e.queue.writeBuffer(A[8],0,C[8]),E&&e.queue.writeBuffer(A[j],0,E)},destroy(){for(let f of A)f.destroy()}}}function ye({layers:e=12,sides:t=12,load:r=.18}={}){if(!Number.isInteger(t)||t<6||t%2||!Number.isInteger(e)||e<6||!Number.isFinite(r)||r<0)throw Error("Invalid VBD specimen");let i=[],v=[],g=[],x=[],a=[],m=[],z=1+2*t,y=.286,k={rho:1060,mu:6500,lambda:45e3,kd:12e-5,strength:54e3},b={rho:1110,mu:48e3,lambda:135e3,kd:12e-5},B={rho:920,mu:1800,lambda:21e3,kd:2e-4},l=(o,u,w)=>o*z+(w-1)*t+(u+t)%t+1;for(let o=0;o<=e;o++){let u=o/e,w=.143-y*u,I=Math.pow(Math.sin(u*Math.PI),1.48)*(1.13-.34*u);i.push([0,w,0]);for(let q of[1,2]){let h=.012+.025*I+(q===2?.005+.005*I:0);for(let F=0;F<t;F++){let _=2*Math.PI*F/t;i.push([h*Math.cos(_),w,.9*h*Math.sin(_)])}}for(let q=0;q<z;q++)o||v.push(q),g.push(o===e?r/z:0)}function c(o,u){let[w,I,q]=o.sort((h,F)=>h-F);x.push([w,I,q,q+z],[w,I,I+z,q+z],[w,w+z,I+z,q+z]);for(let h=0;h<3;h++)a.push([k,B,b][u]),m.push(u)}for(let o=0;o<e;o++)for(let u=0;u<t;u++){let w=l(o,u,1),I=l(o,u+1,1),q=l(o,u,2),h=l(o,u+1,2);c([o*z,w,I],o===0||o===e-1?2:0),c([w,I,h],1),c([w,q,h],1)}return{points:i,tets:x,fixed:v,addedMass:g,materials:a,kinds:m,tip:e*z,row:z,layers:e,sides:t,index:l}}function be(e,t=e.points.flat()){return e.tets.map(([r,i,v,g])=>{let x=o=>[0,1,2].map(u=>t[3*o+u]-t[3*r+u]),[a,m,z]=x(i),[y,k,b]=x(v),[B,l,c]=x(g);return(a*(k*c-b*l)+m*(b*B-y*c)+z*(y*l-k*B))/6})}function we(e,t){return Ce(e,t,0,!0)}var He=`
  let dt=drive.w;
  let contact=mix(signal.w,x[6].w,1.-exp(-dt/.04));
  let error=drive.y-x[0].x;
  let relief=select(0.,clamp(contact,-.8,.8),drive.z>1.);
  // Unload the obstructed direction, including the stored integral.
  let I=clamp(signal.z+dt*(.54*error+1.35*relief),-.32,.32);
  let effort=I+.15*error-.017*x[0].y+.33*relief;
  var request=vec2f(max(drive.x,0.),max(-drive.x,0.));
  if(drive.z>0.){request=clamp(.035+vec2f(effort,-effort),vec2f(.035),vec2f(.36));}
  signal=vec4f(mix(signal.xy,request,1.-exp(-dt/.047)),select(0.,I,drive.z>0.),contact);
`;async function Ce(e,t,r,i,v=!1){let g=GPUBufferUsage,x=e.createBuffer({size:16,usage:g.STORAGE|g.COPY_DST|g.COPY_SRC}),a=e.createBuffer({size:16,usage:g.UNIFORM|g.COPY_DST}),m=e.createShaderModule({code:`
@group(0) @binding(0) var<storage,read> x:array<vec4f>;
@group(0) @binding(1) var<storage,read_write> signal:vec4f;
@group(0) @binding(2) var<uniform> drive:vec4f;
@compute @workgroup_size(1)
fn sense(){
  ${v?He:i?`
  let d=x[0].x;
  let e=drive.y-d;
  let rate=x[0].y;
  let integral=clamp(signal.w+drive.w*.52*e,0.,.36);
  let effort=clamp(integral+.14*e-.016*rate,0.,.36);`:`
  let d=distance(x[0].xyz,x[${r}].xyz);
  // Direct mode observes the stress test after its final solve.
  if(drive.z<0.){signal=vec4f(drive.x,d,0.,drive.x);return;}
  let v=(d-signal.y)/drive.w;
  let e=d-drive.y;
  // Bounded proportional and integral effort with a leaky velocity estimate.
  let rate=mix(signal.z,v,.16);
  let integral=clamp(signal.w+drive.w*17.*e,0.,.36);
  let effort=clamp(integral+2.4*e+.054*rate,0.,.36);`}
  ${v?"":`
  let request=select(drive.x,effort,drive.z>0.);
  let activation=mix(signal.x,request,1.-exp(-drive.w/.047));
  signal=vec4f(activation,d,rate,select(activation,integral,drive.z>0.));`}
}`}),z=(await m.getCompilationInfo()).messages.filter(l=>l.type==="error");if(z.length)throw Error(z.map(l=>l.message).join(`
`));let y=await e.createComputePipelineAsync({layout:"auto",compute:{module:m,entryPoint:"sense"}}),k=e.createBindGroup({layout:y.getBindGroupLayout(0),entries:[i?t.hinge:t.positions,x,a].map((l,c)=>({binding:c,resource:{buffer:l}}))});function b(){e.queue.writeBuffer(x,0,new Float32Array([0,v?0:.286,0,0]))}function B(l){let c=l.beginComputePass();c.setPipeline(y),c.setBindGroup(0,k),c.dispatchWorkgroups(1),c.end()}return b(),{sensor:x,reset:b,measureDirect(l,c){e.queue.writeBuffer(a,0,new Float32Array([c,0,-1,t.dt])),B(l)},target(l,c,o){e.queue.writeBuffer(a,0,new Float32Array([l,c,+o,t.dt]))},encode(l,c){for(let o=0;o<c;o++)B(l),t.encode(l,1,x)},destroy(){x.destroy(),a.destroy()}}}var ze=`
fn sweptBall(q:vec3f,a:vec4f,b:vec4f)->vec4f{
  let edge=b.xyz-a.xyz;
  let span=length(edge);
  let dr=b.w-a.w;
  if(abs(dr)>=span){return select(a,b,dr>0.);}
  let axis=edge/span;
  let x=dot(q-a.xyz,axis);
  let d=length((q-a.xyz)-x*axis);
  let s=x+dr*d*inverseSqrt(max(1e-18,span*span-dr*dr));
  return mix(a,b,clamp(s/span,0.,1.));
}
fn sectionDistance(q:vec3f,a:vec4f,b:vec4f)->f32{
  let centre=sweptBall(q,a,b);
  return length(q-centre.xyz)-centre.w;
}
`;async function ke(e,t,r,i,v=""){let{sides:g,layers:x,row:a}=i,m=!!i.hinge?.extensor,z=m?2:1,y=GPUBufferUsage,k=e.createBuffer({size:32,usage:y.UNIFORM|y.COPY_DST}),b=new Uint32Array(i.tets.length*8),B=new Float32Array(b.buffer),l=be(i);i.tets.forEach((n,p)=>{b.set(n,8*p),b[8*p+4]=i.kinds[p],B[8*p+5]=1/(6*l[p])});let c=N(b,y.STORAGE),o=e.createBuffer({size:8,usage:y.STORAGE|y.COPY_SRC}),u=e.createShaderModule({code:`
struct Lens {aspect:f32, yaw:f32, mode:f32, touch:f32, probe:vec4f}
@group(0) @binding(0) var<storage,read> p:array<vec4f>;
@group(0) @binding(1) var<uniform> lens:Lens;
struct Cell {ids:vec4u,kind:u32,inverse:f32}
@group(0) @binding(2) var<storage,read> cells:array<Cell>;
@group(0) @binding(3) var<storage,read_write> stats:vec2f;
fn ratio(cell:Cell)->f32{
  let ids=cell.ids;let a=p[ids.x].xyz;
  return dot(p[ids.y].xyz-a,cross(p[ids.z].xyz-a,p[ids.w].xyz-a))*cell.inverse;
}
var<workgroup> ranges:array<vec2f,64>;
@compute @workgroup_size(64)
fn extremes(@builtin(local_invocation_index) lane:u32){
  var r=vec2f(1e30,-1e30);
  for(var i=lane;i<arrayLength(&cells);i+=64u){
    let j=ratio(cells[i]);
    r=vec2f(min(r.x,j),max(r.y,j));
  }
  ranges[lane]=r;
  for(var stride=32u;stride>0u;stride>>=1u){
    workgroupBarrier();
    if(lane<stride){
      let b=ranges[lane+stride];
      r=vec2f(min(r.x,b.x),max(r.y,b.y));ranges[lane]=r;
    }
  }
  if(lane==0u){stats=r;}
}
const sides=${g};
const row=${a};
const layers=${x};
const PI=3.14159265;
fn eye(q:vec3f)->vec3f{
  let s=sin(lens.yaw);let c=cos(lens.yaw);
  return vec3f(c*q.x+s*q.z,q.y,c*q.z-s*q.x);
}
fn project(q:vec3f)->vec4f{
  ${m?`let scale=min(2.65,lens.aspect*4.6);
  return vec4f((q.x-.104*cos(lens.yaw))*scale/lens.aspect,(q.y-.037)*scale,.5-q.z,1.);`:v?`let scale=min(2.68,lens.aspect*4.);
  return vec4f((q.x-.055*cos(lens.yaw))*scale/lens.aspect,(q.y+.151)*scale,.5-q.z,1.);`:`
  let zoom=min(4.91,lens.aspect*9.);
  return vec4f(q.x*zoom/lens.aspect,(q.y+.008)*zoom,.5-q.z,1);`}
}
${v}
fn cubic(a:vec3f,b:vec3f,c:vec3f,d:vec3f,t:f32)->vec3f{
  return b+.5*t*((c-a)+t*((2.*a-5.*b+4.*c-d)+t*(3.*(b-c)+d-a)));
}
var<private> offset:i32;
fn slice(i:i32,ring:i32,a:f32)->vec3f{
  let start=offset+clamp(i,0,layers)*row;
  if(ring==0){return p[start].xyz;}
  let s=fract(a)*f32(sides);let k=i32(s)+sides;
  let base=start+1+(ring-1)*sides;
  return cubic(p[base+(k-1)%sides].xyz,p[base+k%sides].xyz,
    p[base+(k+1)%sides].xyz,p[base+(k+2)%sides].xyz,fract(s));
}
fn at(t:f32,a:f32,r:i32)->vec3f{
  let y=t*f32(layers);let j=i32(y);
  return cubic(slice(j-1,r,a),slice(j,r,a),slice(j+1,r,a),slice(j+2,r,a),fract(y));
}
struct Vertex {@builtin(position) clip:vec4f,@location(0) q:vec3f,@location(1) uv:vec2f,@location(2) kind:f32}
@vertex fn surface(@location(0) v:vec4f,@builtin(instance_index) body:u32)->Vertex{
  offset=i32(body)*(layers+1)*row;
  var a=v.x;let t=v.y;let kind=v.w;
  let partial=lens.mode<.5;
  var q=vec3f(0.);
  if(kind==3.){
    let s=sin(PI*t);
    q=lens.probe.xyz+lens.probe.w*vec3f(s*cos(2.*PI*a),cos(PI*t),s*sin(2.*PI*a));
  }else{
    if(partial&&kind>.5){a=.218+.071*sin(5.*t-.34)+.52*a;}
    let r=i32(v.z);
    q=at(t,a,r);
    if(fract(v.z)>0.){q=mix(q,at(t,a,r+1),fract(v.z));}
  }
  q=eye(q);
  ${m?`if(kind==3.){
    // Pass the analytic normal and measured load to the ball material.
    return Vertex(project(q),q-eye(lens.probe.xyz),vec2f(a,t),3.+min(1.,joint.reaction.z*.5));
  }`:""}
  return Vertex(project(q),q,vec2f(a,t),kind);
}
fn hash(v:vec2f)->f32{
  let r=fract(vec3f(v.xyx)*vec3f(.1031,.103,.0973));
  let h=r+dot(r,r.yzx+33.33);
  return fract((h.x+h.y)*h.z);
}
fn noise(v:vec2f)->f32{
  let cell=floor(v);let f=smoothstep(vec2f(0),vec2f(1),fract(v));
  return mix(mix(hash(cell),hash(cell+vec2f(1,0)),f.x),
    mix(hash(cell+vec2f(0,1)),hash(cell+1.),f.x),f.y);
}
@fragment fn shade(v:Vertex)->@location(0) vec4f{
  let uv=v.uv;
  let a=uv.x;let t=uv.y;
  let end=min(t,1.-t);
  var n=normalize(cross(dpdy(v.q),dpdx(v.q)));
  ${m?`if(v.kind>2.5){
    let normal=normalize(v.q);
    let base=mix(vec3f(.27,.78,.71),vec3f(1.,.49,.19),v.kind-3.);
    let sun=normalize(vec3f(-.52,.68,.58));
    let spec=pow(max(0.,dot(normal,normalize(sun+vec3f(0,0,1)))),44.);
    let rim=pow(1.-abs(normal.z),3.);
    let colour=base*(.64+.42*dot(normal,sun))+.37*spec+.21*rim;
    return vec4f(colour,1.);
  }`:""}
  n=select(-n,n,n.z>0.);
  let fiber=a*107.+.45*sin(t*8.+a*23.)+.3*noise(vec2f(a*47.,t*14.));
  let grain=noise(vec2f(3.*fiber,t*27.));
  let line=.5+.5*cos(6.28318*fiber);
  let wet=noise(vec2f(a*23.,t*8.));
  let tendon=1.-smoothstep(.072,.222,end-.035*wet-.041*line*grain);
  let fascia=pow(line,14.)*(.24+.43*grain);
  var rgb=mix(vec3f(.52,.108,.089),vec3f(.88,.336,.236),.45*grain+.34*wet+.21*line);
  rgb=mix(rgb,vec3f(.97,.837,.68),min(1.,tendon+.53*fascia));
  var gloss=.24+.24*grain;
  let cell=vec2f(a*47.,t*59.);
  var dist=1.;
  for(var i=-1;i<=1;i++){for(var j=-1;j<=1;j++){
    let k=vec2f(f32(i),f32(j));let id=floor(cell)+k;
    let r=k+vec2f(hash(id),hash(id+8.2))*.75+.125-fract(cell);
    dist=min(dist,dot(r,r));
  }}
  if(v.kind>.5){
    let gold=vec3f(.945,.64,.308);
    rgb=mix(gold,vec3f(1.,.88,.596),min(1.,dist+.46*wet+.09*grain));
    gloss=.145+.15*wet;
    if(v.kind>1.5){rgb*=.86;}
    if(v.kind>2.5){rgb=vec3f(.38,.78,.74);gloss=.48;}
  }
  let bump=select(.13*line+.075*grain,.36*dist,v.kind>.5);
  if(v.kind<2.5){n=normalize(n+vec3f(bump-.112,.046*grain,0));}
  let key=normalize(vec3f(-.69,.58,.59));
  let rim=pow(1.-abs(n.z),2.);
  let highlight=pow(max(0.,dot(n,normalize(key+vec3f(0,0,1)))),24.);
  let stripe=pow(max(0.,dot(n,normalize(vec3f(.94,.15,.32)))),6.);
  let light=.52+.52*dot(n,key)+.18*rim;
  let fill=vec3f(.25,.38,.44)*stripe+.22*rim;
  return vec4f(rgb*light+fill+gloss*highlight,1.);
}
${ze}
struct FieldIn {
  @builtin(position) clip:vec4f,@location(0) q:vec3f,
  @location(1) @interpolate(flat) a:vec4f,@location(2) @interpolate(flat) b:vec4f
}
fn section(k:i32)->vec4f{
  let centre=p[k*row].xyz;
  var r=0.;
  for(var j=0;j<sides;j++){r+=distance(centre,p[k*row+1+sides+j].xyz);}
  return vec4f(eye(centre),r/f32(sides));
}
@vertex fn bound(@builtin(vertex_index) j:u32,@builtin(instance_index) k:u32)->FieldIn{
  let index=i32(k)+i32(k)/layers;
  let a=section(index);let b=section(index+1);
  let corner=array<vec2f,6>(vec2f(0,0),vec2f(1,0),vec2f(1,1),vec2f(0,0),vec2f(1,1),vec2f(0,1))[j];
  let xy=mix(min(a.xy-a.w,b.xy-b.w),max(a.xy+a.w,b.xy+b.w),corner);
  let q=vec3f(xy,max(a.z+a.w,b.z+b.w)+.001);
  return FieldIn(project(q),q,a,b);
}
struct Hit {@location(0) rgb:vec4f,@builtin(frag_depth) z:f32}
@fragment fn march(v:FieldIn)->Hit{
  let a=v.a;let b=v.b;
  var q=v.q;
  let end=min(a.z-a.w,b.z-b.w);
  for(var i=0;i<48;i++){
    let h=sectionDistance(q,a,b);
    if(h<.00002){
      let n=normalize(q-sweptBall(q,a,b).xyz);
      let diffuse=.7+.48*dot(n,normalize(vec3f(-.63,.62,.7)));
      let rim=pow(1.-abs(n.z),3.);
      let spec=pow(max(0.,dot(n,normalize(vec3f(-.32,.45,1.)))),35.);
      return Hit(vec4f(vec3f(.48,.78,.76)*diffuse+.38*spec+.35*rim,1.),.5-q.z);
    }
    q.z-=h;
    if(q.z<end){break;}
  }
  discard;return Hit(vec4f(0.),1.);
}
// One anisotropic splat per tetrahedron. The projected covariance is
// the second moment about its current centroid, including shear.
struct Dot {@builtin(position) pos:vec4f,@location(0) uv:vec2f,@location(1) col:vec3f}
@vertex fn splat(@builtin(vertex_index) j:u32,@builtin(instance_index) i:u32)->Dot{
  let ids=cells[i].ids;let kind=cells[i].kind;
  let a=eye(p[ids.x].xyz);let b=eye(p[ids.y].xyz);let c=eye(p[ids.z].xyz);let d=eye(p[ids.w].xyz);
  let q=.25*(a+b+c+d);
  let X=vec4f(a.x,b.x,c.x,d.x)-q.x;let Y=vec4f(a.y,b.y,c.y,d.y)-q.y;
  let l=sqrt(dot(X,X)+.000006);
  let off=dot(X,Y)/l;
  let k=sqrt(max(0.,dot(Y,Y)-off*off)+.000006);
  let corner=array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(1,1),vec2f(-1,-1),vec2f(1,1),vec2f(-1,1))[j];
  let extent=.79*vec2f(l*corner.x,off*corner.x+k*corner.y);
  let tint=array<vec3f,3>(vec3f(.97,.27,.17),vec3f(1.,.77,.37),vec3f(.81,.92,.95))[kind];
  return Dot(project(q+vec3f(extent,0)),corner,tint*(.95+q.z*9.));
}
@fragment fn density(v:Dot)->@location(0) vec4f{
  let f=.092*exp(-6.*dot(v.uv,v.uv));
  return vec4f(v.col*f,f);
}
// Expose the actual piecewise affine elements, without interpolating
// pressure through a material interface. Hide the near half to see inside.
struct Face {
  @builtin(position) clip:vec4f,@location(0) q:vec3f,
  @location(1) bary:vec3f,@location(2) @interpolate(flat) J:f32
}
@vertex fn tet(@builtin(vertex_index) j:u32,@builtin(instance_index) i:u32)->Face{
  let cell=cells[i];let ids=cell.ids;
  let centre=eye(.25*(p[ids.x]+p[ids.y]+p[ids.z]+p[ids.w]).xyz);
  let corner=array<u32,12>(0,1,2,0,3,1,1,3,2,2,3,0)[j];
  let q=mix(centre,eye(p[ids[corner]].xyz),.98);
  let bary=array<vec3f,3>(vec3f(1,0,0),vec3f(0,1,0),vec3f(0,0,1))[j%3u];
  let clip=select(project(q),vec4f(2,2,2,1),centre.z>eye(p[(ids.x/u32(row))*u32(row)].xyz).z);
  return Face(clip,q,bary,ratio(cell));
}
@fragment fn colour(v:Face)->@location(0) vec4f{
  let n=normalize(cross(dpdy(v.q),dpdx(v.q)));
  let edge=v.bary/max(fwidth(v.bary),vec3f(1e-5));
  let inside=smoothstep(.05,.85,min(edge.x,min(edge.y,edge.z)));
  let tint=select(vec3f(.09,.62,1.),vec3f(1.,.35,.08),v.J>1.);
  let rgb=mix(vec3f(.73,.82,.77),tint,smoothstep(.0,.08,abs(v.J-1.)));
  let light=.57+.43*abs(dot(n,normalize(vec3f(-.4,.57,.83))));
  return vec4f(select(rgb*light*(.48+.52*inside),vec3f(1.,0.,.6),v.J<=0.),1.);
}`}),w=(await u.getCompilationInfo()).messages.filter(n=>n.type==="error");if(w.length)throw Error(w.map(n=>n.lineNum+" "+n.message).join(`
`));let I=[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}],q=[r.positions,k,c];v&&(I.push({binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}),q.push(r.hinge));let h=e.createBindGroupLayout({entries:I}),F=e.createBindGroup({layout:h,entries:I.map(({binding:n},p)=>({binding:n,resource:{buffer:q[p]}}))}),_=e.createPipelineLayout({bindGroupLayouts:[h]}),s=(n,p,d,S)=>e.createRenderPipelineAsync({layout:_,vertex:{module:u,entryPoint:n,buffers:d?[d]:[]},fragment:{module:u,entryPoint:p,targets:[{format:t,blend:S}]},depthStencil:{format:"depth24plus",depthWriteEnabled:!S,depthCompare:"less"}}),P={srcFactor:"one",dstFactor:"one"},[E,j,V,T,O,X]=await Promise.all([s("surface","shade",{arrayStride:16,attributes:[{format:"float32x4",offset:0,shaderLocation:0}]}),s("bound","march",null),s("splat","density",null,{color:P,alpha:P}),s("tet","colour",null),e.createComputePipelineAsync({layout:"auto",compute:{module:u,entryPoint:"extremes"}}),v?s("fixture","finishPart",null):null]),L=e.createBindGroup({layout:O.getBindGroupLayout(0),entries:[[0,r.positions],[2,c],[3,o]].map(([n,p])=>({binding:n,resource:{buffer:p}}))}),C=[],Y=[];function R(n,p,d){let S=C.length/4;for(let $=0;$<=n;$++)for(let D=0;D<=p;D++){let G=C.length/4;C.push(...d($/n,D/p)),$&&D&&Y.push(G,G-1,G-p-2,G,G-p-2,G-p-1)}return S}let J=m?48:112,M=m?48:96,A=m?56:96;R(J,A,(n,p)=>[n,p,1,0]),R(M,A,(n,p)=>[n,p,2,1]);for(let n of[0,1])R(1,A,(p,d)=>[n,d,1+p,2]),R(M,1,(p,d)=>[p,n,1+d,2]),R(J,1,(p,d)=>[p,n,d,0]);let W=Y.length;R(48,24,(n,p)=>[n,p,0,3]);function N(n,p){let d=e.createBuffer({size:n.byteLength,usage:p|y.COPY_DST});return e.queue.writeBuffer(d,0,n),d}let Z=N(new Float32Array(C),y.VERTEX),U=N(new Uint32Array(Y),y.INDEX);function Q(n,p){let d=n.beginComputePass();d.setPipeline(O),d.setBindGroup(0,L),d.dispatchWorkgroups(1),d.end(),n.copyBufferToBuffer(o,0,p,16,8)}function f(n,p,d,S,$,D=0){e.queue.writeBuffer(k,0,new Float32Array([p,d,S,D,...$])),n.setBindGroup(0,F),n.setPipeline(E),n.setVertexBuffer(0,Z),n.setIndexBuffer(U,"uint32"),S<2&&n.drawIndexed(W,z),$[3]&&n.drawIndexed(Y.length-W,1,W),X&&(n.setPipeline(X),n.draw(720,m?12+2*i.hinge.count+24+9:12+i.sides+1+7)),S===3&&(n.setPipeline(j),n.draw(6,x*z)),S===2&&(n.setPipeline(V),n.draw(6,i.tets.length)),S===4&&(n.setPipeline(T),n.draw(12,i.tets.length))}return{draw:f,sample:Q}}var Be=`
${ae}
@group(0) @binding(4) var<storage,read> joint:Hinge;
struct Bar {a:vec3f,b:vec3f,ra:f32,rb:f32,tint:vec3f}
`,Ne=`
fn segment(i:u32)->Bar{
  let u=radial(joint.motion.x);
  let z=vec3f(0,0,1);
  // The pin projects 27 mm along the axis, putting the strand fan in
  // front of the shaft. Translation along z leaves the z moment intact.
  let pivot=joint.pivot.xyz-.027*z;
  let fixed=pivot-.035*z;
  let tip=pivot+joint.rod.x*u;
  let insert=joint.pivot.xyz+joint.pivot.w*u;
  let cap=p[0].xyz;
  let steel=vec3f(.39,.54,.56);
  let enamel=vec3f(.1,.23,.26);
  let amber=vec3f(.98,.51,.12);
  let ivory=vec3f(.9,.81,.64);
  let loadRadius=select(0.,.009+.012*lens.touch/.12,lens.touch>0.);
  switch i {
    case 0u:{return Bar(fixed,fixed+vec3f(0,.36,0),.008,.008,steel);}
    case 1u:{return Bar(fixed+vec3f(0,.36,0),cap-.004*z,.012,.012,enamel);}
    case 2u:{return Bar(cap-vec3f(0,.005,0),cap+vec3f(0,.01,0),.020,.018,steel);}
    case 3u:{return Bar(fixed-.009*z,pivot-.008*z,.016,.016,enamel);}
    case 4u:{return Bar(pivot,tip,.011,.006,ivory);}
    case 5u:{return Bar(pivot-.012*z,pivot+.013*z,.019,.019,steel);}
    case 6u:{return Bar(pivot+.013*z,pivot+.015*z,.011,.011,enamel);}
    case 7u:{return Bar(pivot+.015*z,pivot+.016*z,.004,.004,steel);}
    case 8u:{return Bar(insert-.034*z,insert+.004*z,.006,.006,amber);}
    case 9u:{return Bar(tip-.008*z,tip+.008*z,.009,.009,steel);}
    case 10u:{return Bar(tip-.015*z,tip+.015*z,loadRadius,loadRadius,amber);}
    case 11u:{return Bar(tip+.015*z,tip+.016*z,.4*loadRadius,.4*loadRadius,enamel);}
    default:{
      // Fifteen degree graduations on the fixed back plane.
      if(i>=12u+joint.count){
        let index=i-12u-joint.count;
        let dir=radial((f32(index)-6.)*PI/12.);
        let r=select(.0011,.00155,index%2u==0u);
        let a=fixed+.264*dir;
        return Bar(a,a+dir*select(.007,.014,index%2u==0u),r,r,select(steel,amber,index==4u));
      }
      let start=p[joint.first+i-12u].xyz;
      return Bar(start,insert,.00175,.00082,ivory);
    }
  }
}
`,Se=`
fn segment(i:u32)->Bar{
  let q=joint.motion.x;
  let u=radial(q);let z=vec3f(0,0,1);
  let pivot=joint.pivot.xyz;let tip=pivot+joint.rod.x*u;
  let insert=pivot+joint.pivot.w*u;
  let steel=vec3f(.45,.61,.63);let enamel=vec3f(.14,.29,.31);
  let gold=vec3f(1.,.62,.19);let ivory=vec3f(.95,.84,.68);
  let R=joint.radius;let a=p[0].xyz;let b=p[(layers+1)*row].xyz;
  let rear=pivot-.047*z;
  switch i {
    case 0u:{return Bar(rear,rear+vec3f(0,a.y,0),.012,.009,steel);}
    case 1u:{return Bar(b-.047*z,a-.047*z,.009,.009,steel);}
    case 2u:{return Bar(a-.05*z,a+.013*z,.013,.013,enamel);}
    case 3u:{return Bar(b-.05*z,b+.013*z,.013,.013,enamel);}
    case 4u:{return Bar(pivot,tip,joint.shaft,joint.shaft,ivory);}
    case 5u:{return Bar(rear,pivot+.014*z,R-.001,R-.001,steel);}
    case 6u:{return Bar(pivot+.014*z,pivot+.016*z,.017,.017,enamel);}
    case 7u:{return Bar(pivot+.016*z,pivot+.019*z,.006,.006,gold);}
    case 8u:{return Bar(insert-.015*z,insert+.015*z,.006,.006,gold);}
    case 9u:{return Bar(tip-.015*z,tip+.015*z,.013,.013,gold);}
    case 10u:{return Bar(tip+.015*z,tip+.016*z,.006,.006,enamel);}
    case 11u:{return Bar(pivot+R*u,pivot+R*u+.017*z,.003,.003,gold);}
    default:{
      var j=i-12u;
      if(j<joint.count){return Bar(p[joint.first+j].xyz,insert,.00165,.00105,ivory);}
      j-=joint.count;
      if(j<joint.count){return Bar(p[joint.rear+j].xyz,pivot-vec3f(R,0,0),.00165,.00105,ivory);}
      j-=joint.count;
      if(j<24u){
        let t=PI+f32(j)*(PI+q)/24.;
        return Bar(pivot+R*radial(t),pivot+R*radial(t+(PI+q)/24.),.002,.002,ivory);
      }
      j-=24u;
      let dir=radial((f32(j)-6.)*PI/12.);
      let mark=rear+.27*dir;
      return Bar(mark,mark+dir*select(.008,.017,j%2u==0u),.00145,.00145,select(steel,gold,j==4u));
    }
  }
}
`,qe=`
struct HardwareVertex {
  @builtin(position) clip:vec4f,@location(0) n:vec3f,
  @location(1) tint:vec3f,@location(2) metal:f32
}
@vertex fn fixture(@builtin(vertex_index) j:u32,@builtin(instance_index) i:u32)->HardwareVertex{
  let b=segment(i);
  // Five strips: cap, bevel, wall, bevel, cap.
  let corner=array<u32,6>(0,1,2,1,3,2)[j%6u];
  let tier=j/144u+corner/2u;
  let angle=2.*PI*f32((j/6u)%24u+corner%2u)/24.;
  let axis=normalize(b.b-b.a);
  let baseAxis=select(vec3f(0,0,1),vec3f(1,0,0),abs(axis.z)>.9);
  let e=normalize(cross(axis,baseAxis));
  let radialDir=cos(angle)*e+sin(angle)*cross(axis,e);
  let sign=select(-1.,1.,tier>=3u);
  let k=min(tier,5u-tier);
  let radius=select(b.ra,b.rb,tier>=3u);
  let bevel=min(.12*radius,.3*distance(b.a,b.b));
  let centre=select(b.a,b.b,tier>=3u);
  let surfacePoint=centre+radialDir*array<f32,3>(0.,radius-bevel,radius)[k]-
    select(0.,bevel,k==2u)*sign*axis;
  let normal=select(sign*axis,radialDir,k==2u);
  return HardwareVertex(project(eye(surfacePoint)),eye(normal),b.tint,select(1.,.22,i>=12u||i==4u));
}
@fragment fn finishPart(v:HardwareVertex)->@location(0) vec4f{
  let n=normalize(v.n);
  let fill=.57+.4*dot(n,normalize(vec3f(-.47,.65,.7)));
  let gloss=pow(max(0.,dot(n,normalize(vec3f(-.48,.48,.94)))),25.);
  let rim=pow(1.-abs(n.z),3.);
  let colour=v.tint*fill+v.metal*(.5*gloss+.18*rim+.13*smoothstep(.62,.76,n.y));
  return vec4f(colour,1.);
}
`,je=Be+Ne+qe,rt=Be+Se+qe;var K=e=>document.getElementById(e),H=K("stage"),se=K("note"),ee=K("view"),Ie=new URL(location.href),oe=Ie.searchParams,Pe=["cutaway","fat","splats","sdf","volume"];function te(e){H.dataset.failed="true",se.textContent=e.message,se.hidden=!1}function Fe(e){Te(e).catch(te)}async function Te(e){let t=await navigator.gpu?.requestAdapter();if(!t)throw Error("This experiment needs WebGPU. Enable hardware acceleration in Chrome or Edge.");let r=await t.requestDevice();r.onuncapturederror=j=>te(j.error),r.lost.then(()=>te(Error("Device lost. Reload to restart.")));let i=H.getContext("webgpu"),v=navigator.gpu.getPreferredCanvasFormat();i.configure({device:r,format:v,alphaMode:"premultiplied"}),ee.selectedIndex=Math.max(0,Pe.indexOf(oe.get("view")));let g=0,x=0,a=0,m=0,z=0,y=!1,k=!0,b=0,B,l=-.19,c=0,o=await e({el:K,device:r,format:v,query:oe,share:F,redraw:()=>{k=!0}}),{solver:u,controller:w,renderer:I,pair:q}=o,h=r.createBuffer({size:q?56:36,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});function F(){oe.set("view",Pe[ee.selectedIndex]),o.share(),history.replaceState(null,"",Ie)}function _(){u.reset(),w.reset(),b++,g=x=a=z=0,k=!0,o.reset()}_(),K("reset").onclick=()=>{_(),s(!1)};function s(j){y=j,K("pause").textContent=j?"Resume":"Pause",x=0,k=!0}K("pause").onclick=()=>s(!y),ee.onchange=()=>{F(),k=!0},new ResizeObserver(()=>{let j=Math.min(devicePixelRatio,1.7,1600/Math.max(1,H.clientWidth,H.clientHeight));H.width=Math.max(1,Math.round(H.clientWidth*j)),H.height=Math.max(1,Math.round(H.clientHeight*j)),B?.destroy(),B=r.createTexture({size:[H.width,H.height],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT}),k=!0}).observe(H),H.onpointerdown=j=>{H.setPointerCapture(j.pointerId),c=j.clientX},H.onpointermove=j=>{H.hasPointerCapture(j.pointerId)&&(l+=.009*(j.clientX-c),c=j.clientX,k=!0)};async function P(j,V){await h.mapAsync(GPUMapMode.READ);let T=new Float32Array(h.getMappedRange()).slice();if(h.unmap(),V===b){if(!T.every(Number.isFinite))throw Error("Non-finite joint state");K("angle").value=(90+T[0]*180/Math.PI).toFixed(1)+"\xB0",o.measure(T),K("elapsed").textContent=(j*u.dt).toFixed(2)+" s",H.dataset.sampled=j}}function E(j){if(H.dataset.failed||(requestAnimationFrame(E),!B||m>=2||document.hidden))return;y||(a=Math.min(4,a+(x?(j-x)/1e3/u.dt:1))),x=j;let V=y?0:Math.min(Math.floor(a),o.limit?.(g)??4);if(!k&&!V)return;a-=V;let T=r.createCommandEncoder(),{probe:O=[0,0,0,0],payload:X}=o.step(T,g,V);g+=V;let L=T.beginRenderPass({colorAttachments:[{view:i.getCurrentTexture().createView(),clearValue:[0,0,0,0],loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:B.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"discard"}});I.draw(L,H.width/H.height,l,ee.selectedIndex,O,X),L.end();let C=(k||j>z)&&h.mapState==="unmapped";C&&(T.copyBufferToBuffer(u.hinge,0,h,0,32),q&&T.copyBufferToBuffer(u.hinge,96,h,32,16),T.copyBufferToBuffer(w.sensor,0,h,q?48:32,q?8:4)),r.queue.submit([T.finish()]),C&&(z=j+90,P(g,b).catch(te)),k=y&&!C,m++,r.queue.onSubmittedWorkDone().then(()=>{m--,H.dataset.failed||(se.hidden=!0)})}requestAnimationFrame(E)}var le=["pull","rest","hold"];Fe(async({el:e,device:t,format:r,query:i,share:v,redraw:g})=>{let x=e("pin"),a=e("mass");["0","24","48"].includes(i.get("pin"))&&(x.value=i.get("pin"));let m=+x.value/1e3;a.value=i.get("load")??40;let z=ye({load:0}),y=await xe(t,z,{hinge:{offset:m},island:!0,avbd:{contacts:!0}}),k=await we(t,y),b=await ke(t,r,y,z,je),B="rest",l=!0;function c(){i.set("load",a.value),i.set("pin",x.value),i.set("action",l?"pull":B)}function o(h){B=h==="hold"&&m===0?"pull":h,e("lockRow").hidden=B!=="hold",e("lock").checked=!1;for(let F of le)e(F).setAttribute("aria-pressed",String(B===F));g()}e("hold").disabled=!m;for(let h of le)e(h).onclick=()=>{l=!1,o(h),v()};function u(){let h=i.get("action");l=!le.includes(h)||h==="pull",o(l?"rest":h)}x.onchange=()=>{i.set("pin",x.value),i.set("load",a.value),location.replace("?"+i)},e("grams").value=a.value+" g",a.oninput=()=>{e("grams").value=a.value+" g",g()},a.onchange=v;function w([h,,,,F,_,s,P,E]){e("drive").value=(E*100).toFixed(1)+"%",e("force").value=F.toFixed(2)+" N",e("torque").value=_.toFixed(3)+" N\xB7m",e("gravity").value=(Math.abs(s)<5e-4?0:s).toFixed(3)+" N\xB7m",e("arm").value=(P*1e3).toFixed(1)+" mm"}function I(h){return l&&h>=90&&(l=!1,o("pull")),l?90-h:4}function q(h,F,_){let s=a.value*.001;return y.drive({payload:s}),k.target(B==="pull"?.32:0,-Math.PI/6,B==="hold"),B==="hold"&&e("lock").checked?_&&y.encode(h,_,k.sensor):k.encode(h,_),{payload:s}}return{controller:k,renderer:b,solver:y,limit:I,reset:u,step:q,measure:w,share:c}});
