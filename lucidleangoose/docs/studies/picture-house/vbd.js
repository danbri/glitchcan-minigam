var ie=(e,t)=>e.map((i,o)=>i-t[o]),qe=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],ae=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],ce=e=>e?.length===3&&e.every(Number.isFinite);function fe(e,t={}){let{points:i,tets:o,materials:u=[],fixed:h=[],addedMass:y=[]}=e,f=i.length,x=l=>Number.isInteger(l)&&l>=0&&l<f;if(!f||!o.length||!i.every(ce)||!h.every(x))throw Error("Invalid VBD nodes");let b=new Set(h),z=i.map(()=>new Set),B=i.map(()=>[]),m=new Float64Array(f),I=new Float32Array(20*o.length),g=new Uint32Array(I.buffer),a=0;o.forEach((l,q)=>{if(l.length!==4||!l.every(x))throw Error("Invalid tet "+q);let[S,G,J,ee]=l.map(T=>i[T]),V=ie(G,S),Z=ie(J,S),$=ie(ee,S),L=[ae(Z,$),ae($,V),ae(V,Z)],Y=qe(V,L[0]),N=Math.abs(Y)/6;if(!(N>1e-15))throw Error("Degenerate rest tet "+q);a+=N;let{mu:X,lambda:M,rho:r,kd:k=0,fibre:P=[0,1,0],strength:H=0}={...t,...u[q]};if(![X,M,r,k,H].every(Number.isFinite)||X<=0||M<=0||r<=0||k<0||H<0||!ce(P)||!Math.hypot(...P))throw Error("Invalid material "+q);g.set(l,20*q),L.forEach((T,K)=>I.set([...T.map(c=>c/Y),[N*X,N*M,k][K]],20*q+4+4*K)),I.set([...P.map(T=>T/Math.hypot(...P)),H*N],20*q+16),l.forEach((T,K)=>{m[T]+=r*N/4,B[T].push(4*q+K);for(let c of l)c!==T&&z[T].add(c)})});let s=new Int32Array(f).fill(-1),v=[],w=i.map((l,q)=>q).filter(l=>!b.has(l));w.sort((l,q)=>z[q].size-z[l].size);for(let l of w){let q=new Set(Array.from(z[l],G=>s[G])),S=0;for(;q.has(S);)S++;s[l]=S,(v[S]??=[]).push(l)}let C=new Float32Array(f*4),E=new Uint32Array(f*4),F=new Uint32Array(4*o.length),A=0,_=v.flat();for(let l=0;l<f;l++){let q=y[l]??0;if(!m[l]||!Number.isFinite(q)||q<0)throw Error("Invalid mass at vertex "+l);m[l]+=q,C.set([...i[l],b.has(l)?0:m[l]],4*l),E.set([A,B[l].length,_[l]??0,0],4*l),F.set(B[l],A),A+=B[l].length}return{vertices:C,index:E,edges:F,elements:I,colors:v,volume:a,mass:m}}var ue=`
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
`;var Pe=`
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
`,pe=(e,t,i)=>`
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
    let goal=1.-${i?"select(step.shortening,step.antagonist,(entry>>2u)>=link.split)":"step.shortening"};
    if(r>goal){
      let normal=u/r;let lever=dot(g,e.fibre.xyz);
      grad+=e.fibre.w*lever*(r-goal)*normal;
      H+=e.fibre.w*lever*lever*((1.-goal/r)*I+(goal/r)*outer(normal));
    }
  }
  let loss=e.c.w/step.h;
  return Block(-grad-loss*(H*change),(1.+loss)*H);
}
${e?ue:Pe}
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
`;function de(e,t,i,o,u){let h=0,y=e.map(f=>{let x=h;return h+=f.length,x});return`
const starts=array<u32,${y.length+1}>(${[...y,h].map(f=>f+"u")});
const weights=array<f32,${t.length}>(${t.map(f=>f.toExponential(10))});
@compute @workgroup_size(64)
fn island(@builtin(local_invocation_index) lane:u32){
  for(var k=0u;k<${t.length}u;k++){
    for(var c=0u;c<${y.length}u;c++){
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
    ${i?`for(var i=lane;i<arrayLength(&x);i+=64u){
      if(x[i].w>0.){extrapolate(i,weights[k]);}
    }
    storageBarrier();`:""}
    ${u?`if(lane==0u){solveHinge(false);}
    storageBarrier();`:""}
    ${o?`for(var j=lane;j<arrayLength(&tets);j+=64u){updateVolume(j);}
    storageBarrier();`:""}
  }
}
`}function ve({mode:e="hard",alpha:t=.95,gamma:i=.99,start:o=1,beta:u=1}={}){if(!["hard","finite"].includes(e)||![t,i,o,u].every(Number.isFinite)||t<0||t>1||i<0||i>=1||o<=0||o>1||u<0)throw Error("Invalid AVBD volume parameters");return{mode:e,alpha:t,gamma:i,start:o,beta:u}}function he(e){if(!e)return`
fn bulk(j:u32,J:f32,nominal:f32)->vec2f{return vec2f(nominal*(J-1.),nominal);}
`;let{mode:t,alpha:i,gamma:o,start:u,beta:h}=e;return`
const hard=${t==="hard"};
const alpha:f32=${i.toExponential(10)};
const gamma:f32=${o.toExponential(10)};
const initial:f32=${u.toExponential(10)};
const beta:f32=${h.toExponential(10)};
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
`}function me(e,t){let{pivot:i=[-.032,-.206,0],offset:o=.048,angle:u=-1.06,lower:h=-1.57,upper:y=.9,first:f=e.tip,count:x=e.sides+1,stiffness:b=3500,length:z=.24,mass:B=.12,drag:m=.019}=t;if(![o,u,h,y,b,z,B,m].every(Number.isFinite)||i?.length!==3||!i.every(Number.isFinite)||!Number.isInteger(f)||f<0||!Number.isInteger(x)||x<1||f+x>e.points.length||h>=y||u<h||u>y||z<=0||B<=0||b<=0||m<0||o<0||o>z)throw Error("Invalid tendon or hinge");let I=t.extensor,g=new Float32Array(32+(I?2:1)*x);g.set([u,0,u,u],0),g.set([...i,o,z,B,m,b/x,h,y],8),new Uint32Array(g.buffer).set([f,x],18);for(let a=0;a<x;a++){let[s,v,w]=e.points[f+a];if(g[32+a]=Math.hypot(s-i[0]-o*Math.cos(u),v-i[1]-o*Math.sin(u),w-i[2]),!(g[32+a]>1e-6))throw Error("Degenerate tendon")}if(I){let{first:a,radius:s,reference:v,split:w,shaft:C}=I;if(!Number.isInteger(a)||a<f+x||a+x>e.points.length||![s,v,C].every(Number.isFinite)||s<=0||s>z||v<h||v>y||h<=-Math.PI||C<=0||!Number.isInteger(w)||w<1||w>=e.tets.length)throw Error("Invalid extensor");new Uint32Array(g.buffer).set([a,w],20),g.set([s,C],22);for(let E=0;E<x;E++){let[F,A,_]=e.points[a+E],l=Math.hypot(F-i[0]+s,A-i[1],_-i[2]);g[32+x+E]=l+s*(Math.PI+v)}}return g}var Be=`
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
`,je=`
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
${Be}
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
${t?je:""}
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
`}async function xe(e,t,i={}){let{dt:o=1/120,iterations:u=5,spectralRadius:h=0,initialVelocity:y=[0,0,0]}=i;if(!Number.isFinite(o)||o<=0||!Number.isInteger(u)||u<1||u>512||!(h>=0&&h<1))throw Error("Invalid VBD integration parameters");let f=i.avbd?ve(i.avbd):null;if(f&&h)throw Error("AVBD requires spectralRadius=0 to avoid unstable dual updates");let{vertices:x,index:b,edges:z,elements:B,colors:m,mass:I,volume:g}=fe(t,i),a=x.length/4,s=GPUBufferUsage,v=new Float32Array(24*a);for(let c=0;c<a;c++)x[4*c+3]&&(v.set(y,24*c+8),v.set(y,24*c+12));let w=e.limits.minUniformBufferOffsetAlignment,C=new ArrayBuffer(w*(m.length+u+1)),E=[],F=0,A=1;m.forEach((c,n)=>{if(new Uint32Array(C,w*n,1)[0]=F,F+=c.length,c.length>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches")});for(let c=0;c<u;c++)c>0&&(A=c===1?2/(2-h**2):4/(4-h**2*A)),E.push(A),new Float32Array(C,w*(m.length+c),2)[1]=A;let _=i.island===!0&&a<=1024&&m.length>0,l=Math.ceil(t.tets.length/64);if(f&&l>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches");let q=i.avbd?.contacts===!0,S=i.hinge?me(t,i.hinge):null,G=7+ +!!f+Number(q),J=!!i.hinge?.extensor,ee=pe(q,S,J)+he(f)+(S?ge(G,J):"")+(_?de(m,E,h>0,f,S):""),V=e.createShaderModule({label:"Vertex block descent",code:ee}),Z=(await V.getCompilationInfo()).messages.filter(c=>c.type==="error");if(Z.length)throw Error(Z.map(c=>c.lineNum+" "+c.message).join(`
`));let $=["storage","storage","read-only-storage","read-only-storage","read-only-storage","uniform","uniform"],L=[x,v,B,b,z,new Float32Array(16),C];f&&($.push("storage"),L.push(new Float32Array(3*t.tets.length)),q&&($.push("storage"),L.push(new Float32Array(8*a)))),S&&($.push("storage"),L.push(S));let Y=e.createBindGroupLayout({entries:$.map((c,n)=>({binding:n,visibility:GPUShaderStage.COMPUTE,buffer:{type:c,hasDynamicOffset:n===6}}))}),N=e.createPipelineLayout({bindGroupLayouts:[Y]}),X=_?["predict","island","finish"]:["predict","relax","finish","accelerate"];f&&X.push(..._?["warm"]:["warm","dual"]),S&&!_&&X.push("hingeSweep");let M=Object.fromEntries(await Promise.all(X.map(async c=>[c,await e.createComputePipelineAsync({layout:N,compute:{module:V,entryPoint:c}})]))),r=L.map((c,n)=>{let p=($[n]==="uniform"?s.UNIFORM:s.STORAGE)|s.COPY_DST|(n<2||n===G?s.COPY_SRC:0),d=e.createBuffer({size:c.byteLength,usage:p});return e.queue.writeBuffer(d,0,c),d}),k=e.createBindGroup({layout:Y,entries:r.map((c,n)=>({binding:n,resource:{buffer:c,size:n===6?8:c.size}}))}),P=new Float32Array(16);function H({gravity:c=i.gravity??[0,-9.81,0],floor:n=-1e3,penalty:p=3500,friction:d=.45,epsilon:R=.02,probe:D=[0,0,0,0],shortening:O=0,payload:W=0,antagonist:ne=0}={}){if(P.set(c),P[3]=o,P.set([n,p,d,R],4),P.set(D,8),P[12]=O,P[13]=W,P[14]=ne,!P.every(Number.isFinite)||c.length!==3||D.length!==4||D[3]<0||R<=0||d<0||p<0||O<0||O>=1||W<0||ne<0||ne>=1)throw Error("Invalid VBD drive");e.queue.writeBuffer(r[5],0,P)}H();function T(c,n,p=0){c.copyBufferToBuffer(n,p,r[5],32,16)}function K(c,n=1,p=null){p&&c.copyBufferToBuffer(p,0,r[5],48,4),J&&p&&c.copyBufferToBuffer(p,4,r[5],56,4);let d=c.beginComputePass(),R=Math.ceil(a/64);d.setBindGroup(0,k,[0]);for(let D=0;D<n;D++){if(f&&(d.setPipeline(M.warm),d.dispatchWorkgroups(l)),d.setPipeline(M.predict),d.dispatchWorkgroups(R),_)d.setPipeline(M.island),d.dispatchWorkgroups(1);else for(let O=0;O<u;O++){d.setPipeline(M.relax);for(let W=0;W<m.length;W++)d.setBindGroup(0,k,[W*w]),d.dispatchWorkgroups(m[W].length);h&&(d.setPipeline(M.accelerate),d.setBindGroup(0,k,[(m.length+O)*w]),d.dispatchWorkgroups(R)),S&&(d.setPipeline(M.hingeSweep),d.dispatchWorkgroups(1)),f&&(d.setPipeline(M.dual),d.dispatchWorkgroups(l))}d.setPipeline(M.finish),d.dispatchWorkgroups(R)}d.end()}return{positions:r[0],history:r[1],colors:m,mass:I,volume:g,dt:o,iterations:u,fused:_,drive:H,encode:K,encodeProbe:T,hinge:S?r[G]:null,reset(){e.queue.writeBuffer(r[0],0,x),e.queue.writeBuffer(r[1],0,v),f&&e.queue.writeBuffer(r[7],0,L[7]),q&&e.queue.writeBuffer(r[8],0,L[8]),S&&e.queue.writeBuffer(r[G],0,S)},destroy(){for(let c of r)c.destroy()}}}function ye({layers:e=12,sides:t=12,load:i=.18}={}){if(!Number.isInteger(t)||t<6||t%2||!Number.isInteger(e)||e<6||!Number.isFinite(i)||i<0)throw Error("Invalid VBD specimen");let o=[],u=[],h=[],y=[],f=[],x=[],b=1+2*t,z=.286,B={rho:1060,mu:6500,lambda:45e3,kd:12e-5,strength:54e3},m={rho:1110,mu:48e3,lambda:135e3,kd:12e-5},I={rho:920,mu:1800,lambda:21e3,kd:2e-4},g=(s,v,w)=>s*b+(w-1)*t+(v+t)%t+1;for(let s=0;s<=e;s++){let v=s/e,w=.143-z*v,C=Math.pow(Math.sin(v*Math.PI),1.48)*(1.13-.34*v);o.push([0,w,0]);for(let E of[1,2]){let F=.012+.025*C+(E===2?.005+.005*C:0);for(let A=0;A<t;A++){let _=2*Math.PI*A/t;o.push([F*Math.cos(_),w,.9*F*Math.sin(_)])}}for(let E=0;E<b;E++)s||u.push(E),h.push(s===e?i/b:0)}function a(s,v){let[w,C,E]=s.sort((F,A)=>F-A);y.push([w,C,E,E+b],[w,C,C+b,E+b],[w,w+b,C+b,E+b]);for(let F=0;F<3;F++)f.push([B,I,m][v]),x.push(v)}for(let s=0;s<e;s++)for(let v=0;v<t;v++){let w=g(s,v,1),C=g(s,v+1,1),E=g(s,v,2),F=g(s,v+1,2);a([s*b,w,C],s===0||s===e-1?2:0),a([w,C,F],1),a([w,E,F],1)}return{points:o,tets:y,fixed:u,addedMass:h,materials:f,kinds:x,tip:e*b,row:b,layers:e,sides:t,index:g}}function be(e,t=e.points.flat()){return e.tets.map(([i,o,u,h])=>{let y=s=>[0,1,2].map(v=>t[3*s+v]-t[3*i+v]),[f,x,b]=y(o),[z,B,m]=y(u),[I,g,a]=y(h);return(f*(B*a-m*g)+x*(m*I-z*a)+b*(z*g-B*I))/6})}function oe(e,t=0){let i=e%120,o=i>=30&&i<90;if(t>0&&i>=30&&i<90+t){let u=Math.min(1,(i-(o?29:89))/t),h=u*u*(3-2*u);return{shortening:i<60?.36:0,penalty:900,probe:[o?.1-.036*h:.064+.036*h,-.008,0,.035]}}return{shortening:i<60?.36:0,penalty:900,probe:o?[.064,-.008,0,.035]:[0,0,0,0]}}function we(e,t,i){return Ie(e,t,i,!1)}var Fe=`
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
`;async function Ie(e,t,i,o,u=!1){let h=GPUBufferUsage,y=e.createBuffer({size:16,usage:h.STORAGE|h.COPY_DST|h.COPY_SRC}),f=e.createBuffer({size:16,usage:h.UNIFORM|h.COPY_DST}),x=e.createShaderModule({code:`
@group(0) @binding(0) var<storage,read> x:array<vec4f>;
@group(0) @binding(1) var<storage,read_write> signal:vec4f;
@group(0) @binding(2) var<uniform> drive:vec4f;
@compute @workgroup_size(1)
fn sense(){
  ${u?Fe:o?`
  let d=x[0].x;
  let e=drive.y-d;
  let rate=x[0].y;
  let integral=clamp(signal.w+drive.w*.52*e,0.,.36);
  let effort=clamp(integral+.14*e-.016*rate,0.,.36);`:`
  let d=distance(x[0].xyz,x[${i}].xyz);
  // Direct mode observes the stress test after its final solve.
  if(drive.z<0.){signal=vec4f(drive.x,d,0.,drive.x);return;}
  let v=(d-signal.y)/drive.w;
  let e=d-drive.y;
  // Bounded proportional and integral effort with a leaky velocity estimate.
  let rate=mix(signal.z,v,.16);
  let integral=clamp(signal.w+drive.w*17.*e,0.,.36);
  let effort=clamp(integral+2.4*e+.054*rate,0.,.36);`}
  ${u?"":`
  let request=select(drive.x,effort,drive.z>0.);
  let activation=mix(signal.x,request,1.-exp(-drive.w/.047));
  signal=vec4f(activation,d,rate,select(activation,integral,drive.z>0.));`}
}`}),b=(await x.getCompilationInfo()).messages.filter(g=>g.type==="error");if(b.length)throw Error(b.map(g=>g.message).join(`
`));let z=await e.createComputePipelineAsync({layout:"auto",compute:{module:x,entryPoint:"sense"}}),B=e.createBindGroup({layout:z.getBindGroupLayout(0),entries:[o?t.hinge:t.positions,y,f].map((g,a)=>({binding:a,resource:{buffer:g}}))});function m(){e.queue.writeBuffer(y,0,new Float32Array([0,u?0:.286,0,0]))}function I(g){let a=g.beginComputePass();a.setPipeline(z),a.setBindGroup(0,B),a.dispatchWorkgroups(1),a.end()}return m(),{sensor:y,reset:m,measureDirect(g,a){e.queue.writeBuffer(f,0,new Float32Array([a,0,-1,t.dt])),I(g)},target(g,a,s){e.queue.writeBuffer(f,0,new Float32Array([g,a,+s,t.dt]))},encode(g,a){for(let s=0;s<a;s++)I(g),t.encode(g,1,y)},destroy(){y.destroy(),f.destroy()}}}var ke=`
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
`;async function ze(e,t,i,o,u=""){let{sides:h,layers:y,row:f}=o,x=!!o.hinge?.extensor,b=x?2:1,z=GPUBufferUsage,B=e.createBuffer({size:32,usage:z.UNIFORM|z.COPY_DST}),m=new Uint32Array(o.tets.length*8),I=new Float32Array(m.buffer),g=be(o);o.tets.forEach((n,p)=>{m.set(n,8*p),m[8*p+4]=o.kinds[p],I[8*p+5]=1/(6*g[p])});let a=P(m,z.STORAGE),s=e.createBuffer({size:8,usage:z.STORAGE|z.COPY_SRC}),v=e.createShaderModule({code:`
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
const sides=${h};
const row=${f};
const layers=${y};
const PI=3.14159265;
fn eye(q:vec3f)->vec3f{
  let s=sin(lens.yaw);let c=cos(lens.yaw);
  return vec3f(c*q.x+s*q.z,q.y,c*q.z-s*q.x);
}
fn project(q:vec3f)->vec4f{
  ${x?`let scale=min(2.65,lens.aspect*4.6);
  return vec4f((q.x-.104*cos(lens.yaw))*scale/lens.aspect,(q.y-.037)*scale,.5-q.z,1.);`:u?`let scale=min(2.68,lens.aspect*4.);
  return vec4f((q.x-.055*cos(lens.yaw))*scale/lens.aspect,(q.y+.151)*scale,.5-q.z,1.);`:`
  let zoom=min(4.91,lens.aspect*9.);
  return vec4f(q.x*zoom/lens.aspect,(q.y+.008)*zoom,.5-q.z,1);`}
}
${u}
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
  ${x?`if(kind==3.){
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
  ${x?`if(v.kind>2.5){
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
${ke}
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
}`}),w=(await v.getCompilationInfo()).messages.filter(n=>n.type==="error");if(w.length)throw Error(w.map(n=>n.lineNum+" "+n.message).join(`
`));let C=[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}],E=[i.positions,B,a];u&&(C.push({binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}),E.push(i.hinge));let F=e.createBindGroupLayout({entries:C}),A=e.createBindGroup({layout:F,entries:C.map(({binding:n},p)=>({binding:n,resource:{buffer:E[p]}}))}),_=e.createPipelineLayout({bindGroupLayouts:[F]}),l=(n,p,d,R)=>e.createRenderPipelineAsync({layout:_,vertex:{module:v,entryPoint:n,buffers:d?[d]:[]},fragment:{module:v,entryPoint:p,targets:[{format:t,blend:R}]},depthStencil:{format:"depth24plus",depthWriteEnabled:!R,depthCompare:"less"}}),q={srcFactor:"one",dstFactor:"one"},[S,G,J,ee,V,Z]=await Promise.all([l("surface","shade",{arrayStride:16,attributes:[{format:"float32x4",offset:0,shaderLocation:0}]}),l("bound","march",null),l("splat","density",null,{color:q,alpha:q}),l("tet","colour",null),e.createComputePipelineAsync({layout:"auto",compute:{module:v,entryPoint:"extremes"}}),u?l("fixture","finishPart",null):null]),$=e.createBindGroup({layout:V.getBindGroupLayout(0),entries:[[0,i.positions],[2,a],[3,s]].map(([n,p])=>({binding:n,resource:{buffer:p}}))}),L=[],Y=[];function N(n,p,d){let R=L.length/4;for(let D=0;D<=n;D++)for(let O=0;O<=p;O++){let W=L.length/4;L.push(...d(D/n,O/p)),D&&O&&Y.push(W,W-1,W-p-2,W,W-p-2,W-p-1)}return R}let X=x?48:112,M=x?48:96,r=x?56:96;N(X,r,(n,p)=>[n,p,1,0]),N(M,r,(n,p)=>[n,p,2,1]);for(let n of[0,1])N(1,r,(p,d)=>[n,d,1+p,2]),N(M,1,(p,d)=>[p,n,1+d,2]),N(X,1,(p,d)=>[p,n,d,0]);let k=Y.length;N(48,24,(n,p)=>[n,p,0,3]);function P(n,p){let d=e.createBuffer({size:n.byteLength,usage:p|z.COPY_DST});return e.queue.writeBuffer(d,0,n),d}let H=P(new Float32Array(L),z.VERTEX),T=P(new Uint32Array(Y),z.INDEX);function K(n,p){let d=n.beginComputePass();d.setPipeline(V),d.setBindGroup(0,$),d.dispatchWorkgroups(1),d.end(),n.copyBufferToBuffer(s,0,p,16,8)}function c(n,p,d,R,D,O=0){e.queue.writeBuffer(B,0,new Float32Array([p,d,R,O,...D])),n.setBindGroup(0,A),n.setPipeline(S),n.setVertexBuffer(0,H),n.setIndexBuffer(T,"uint32"),R<2&&n.drawIndexed(k,b),D[3]&&n.drawIndexed(Y.length-k,1,k),Z&&(n.setPipeline(Z),n.draw(720,x?12+2*o.hinge.count+24+9:12+o.sides+1+7)),R===3&&(n.setPipeline(G),n.draw(6,y*b)),R===2&&(n.setPipeline(J),n.draw(6,o.tets.length)),R===4&&(n.setPipeline(ee),n.draw(12,o.tets.length))}return{draw:c,sample:K}}var j=e=>document.getElementById(e),U=j("specimen"),se=j("note"),te=j("view"),Q=new URLSearchParams(location.search),le=!1;function re(e){le=!0,se.hidden=!1,se.textContent=e.message,U.dataset.failed="true"}async function Ce(){let e=await navigator.gpu?.requestAdapter();if(!e)throw Error("This test requires WebGPU. Enable hardware acceleration in current Chrome or Edge.");let t=await e.requestDevice();t.onuncapturederror=r=>re(r.error),t.lost.then(()=>re(Error("Device lost. Reload to restart.")));let i=U.getContext("webgpu"),o=navigator.gpu.getPreferredCanvasFormat();i.configure({device:t,format:o,alphaMode:"premultiplied"});let u=Q.get("solver")==="avbd",h=ye(),y=await xe(t,h,{iterations:5,spectralRadius:u?0:.85,avbd:u?{contacts:!0}:null,island:Q.get("island")!=="0"}),f=await we(t,y,h.tip),x=await ze(t,o,y,h),b=t.createBuffer({size:24,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),z,B=!1,m=!0,I=!1,g=-.28,a=0,s=0,v=0,w=0,C=0;new ResizeObserver(()=>{let r=Math.min(devicePixelRatio,1.6,1600/Math.max(U.clientWidth,U.clientHeight));U.width=Math.max(1,Math.round(U.clientWidth*r)),U.height=Math.max(1,Math.round(U.clientHeight*r)),z?.destroy(),z=t.createTexture({size:[U.width,U.height],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT}),m=!0}).observe(U);let E=["cutaway","fat","splats","sdf","volume"];te.selectedIndex=Math.max(0,E.indexOf(Q.get("view"))),te.onchange=()=>{let r=new URL(location.href);r.searchParams.set("view",E[te.selectedIndex]),j("legend").hidden=te.selectedIndex!==4,history.replaceState(null,"",r),m=!0},te.onchange();let F=j("drive"),A=j("press"),_=!1,l=!1,q=0,S=t.createBuffer({size:1920,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC}),G=[6,15,30].includes(+Q.get("travel"))?+Q.get("travel"):0;G&&t.queue.writeBuffer(S,0,new Float32Array(Array.from({length:120},(r,k)=>oe(k,G).probe).flat())),j("travel").value=G,j("travel").onchange=()=>{let r=new URL(location.href);r.searchParams.set("travel",j("travel").value),location.replace(r)};let J=j("method");J.value=u?"avbd":"vbd",J.onchange=()=>{let r=new URL(location.href);r.searchParams.set("solver",J.value),r.searchParams.set("drive",F.value),r.searchParams.set("press",A.value),r.searchParams.set("hold",I?"1":"0"),r.searchParams.delete("tick"),_&&B&&a>0&&r.searchParams.set("tick",a),location.replace(r)};function ee(){j("setting").value=F.value+(I?" mm":"%"),j("depth").value=+A.value?A.value+" mm":"Off"}function V(r,k){I=r,j("label").textContent=r?"Target length":"Fibre shortening",j("hold").setAttribute("aria-pressed",String(r)),F.min=r?246:0,F.max=r?300:36,F.value=k,ee(),m=!0}j("contract").onclick=()=>V(!1,32),j("release").onclick=()=>V(!1,0),j("hold").onclick=()=>V(!I,I?18:260);let Z=Q.get("hold")==="1";A.value=Q.get("press")??0,V(Z,Q.get("drive")??(Z?260:18)),F.oninput=A.oninput=()=>{ee(),m=!0};let $;U.onpointerdown=r=>{U.setPointerCapture(r.pointerId),$=r.clientX},U.onpointermove=r=>{U.hasPointerCapture(r.pointerId)&&(g+=.009*(r.clientX-$),$=r.clientX,m=!0)};function L(r){B=r,j("pause").textContent=B?"Resume":"Pause",s=0,m=!0,j("step").hidden=!B,_&&Y()}function Y(){let r=new URL(location.href);B&&a&&a<=720?r.searchParams.set("tick",a):r.searchParams.delete("tick"),history.replaceState(null,"",r)}j("pause").onclick=()=>{_&&a===720&&N(!0),q=0,L(!B)},j("step").onclick=()=>{_&&a===720&&N(!0),l=!0,m=!0};function N(r){_=r,y.reset(),f.reset(),A.value=0,a=v=s=C=q=0,g=-.28,V(!1,18),l=!1,j("cycle").setAttribute("aria-pressed",String(r)),j("cycle").textContent=r?"End test":"Load test",j("phase").hidden=!r,j("pathLabel").style.display=r?"flex":"none",document.body.classList.toggle("testing",r);let k=new URL(location.href);for(let P of["tick","drive","press","hold","test"])k.searchParams.delete(P);r&&k.searchParams.set("test","cycle"),history.replaceState(null,"",k)}if(j("reset").onclick=()=>N(!1),j("cycle").onclick=()=>{N(!_),L(!1)},Q.get("test")==="cycle"){N(!0);let r=Number(Q.get("tick"));Number.isInteger(r)&&r>0&&r<=720&&(q=r)}async function X(r){await b.mapAsync(GPUMapMode.READ);let[k,P,,,H,T]=new Float32Array(b.getMappedRange());if(b.unmap(),![P,H,T].every(Number.isFinite))throw Error("Lost finite tissue positions.");j("range").value=(100*H).toFixed(1)+"\u2013"+(100*T).toFixed(1)+"%",j("length").value=(P*1e3).toFixed(1)+" mm",j("effort").value=(k*100).toFixed(1)+"%",j("time").value=(r*y.dt).toFixed(2)+" s",U.dataset.sampled=r,U.dataset.length=P}function M(r){if(le||(requestAnimationFrame(M),!z||w>=2||document.hidden))return;B||(v=Math.min(4,v+(s?(r-s)/1e3/y.dt:1))),s=r;let k=B?Number(l):Math.floor(v);if(_&&(k=Math.min(k,30-a%30,q?q-a:1/0)),!m&&!k)return;B||(v-=k),l=!1;let P=t.createCommandEncoder(),H=_?oe(Math.max(0,a+k-1),G):{probe:+A.value?[.082-A.value*.001,-.008,0,.035]:[0,0,0,0],penalty:900};if(y.drive(H),_){if(F.value=H.shortening*100,A.value=H.probe[3]?18:0,ee(),G)for(let n=0;n<k;n++)y.encodeProbe(P,S,16*((a+n)%120)),y.encode(P);else k&&y.encode(P,k);f.measureDirect(P,H.shortening),j("phase").textContent="Step "+(a+k)+" \xB7 "+(H.shortening?"36% shortening":"Relax")+(H.probe[3]?" \xB7 "+Math.max(0,82-1e3*H.probe[0]).toFixed(1)+" mm":" \xB7 Probe off")}else f.target(I?0:F.value*.01,I?F.value*.001:.26,I),f.encode(P,k);a+=k,_&&(a===q||a===720)&&k?(q=0,L(!0)):_&&B&&k&&Y();let T=P.beginRenderPass({colorAttachments:[{view:i.getCurrentTexture().createView(),clearValue:[0,0,0,0],loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:z.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"discard"}});x.draw(T,U.width/U.height,g,te.selectedIndex,H.probe),T.end();let K=(m||r>C)&&b.mapState==="unmapped";K&&(P.copyBufferToBuffer(f.sensor,0,b,0,16),x.sample(P,b)),t.queue.submit([P.finish()]),K&&(C=r+125,X(a).catch(re)),m=B&&!K,w++;let c=a;t.queue.onSubmittedWorkDone().then(()=>{w--,le||(se.hidden=!0,U.dataset.ticks=c)})}requestAnimationFrame(M)}Ce().catch(re);
