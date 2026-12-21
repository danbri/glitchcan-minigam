var ie=(e,t)=>e.map((r,i)=>r-t[i]),Ce=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],oe=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],ce=e=>e?.length===3&&e.every(Number.isFinite);function fe(e,t={}){let{points:r,tets:i,materials:u=[],fixed:p=[],addedMass:x=[]}=e,s=r.length,l=c=>Number.isInteger(c)&&c>=0&&c<s;if(!s||!i.length||!r.every(ce)||!p.every(l))throw Error("Invalid VBD nodes");let y=new Set(p),z=r.map(()=>new Set),B=r.map(()=>[]),b=new Float64Array(s),F=new Float32Array(20*i.length),d=new Uint32Array(F.buffer),o=0;i.forEach((c,I)=>{if(c.length!==4||!c.every(l))throw Error("Invalid tet "+I);let[k,w,C,M]=c.map(G=>r[G]),H=ie(w,k),W=ie(C,k),V=ie(M,k),T=[oe(W,V),oe(V,H),oe(H,W)],X=Ce(H,T[0]),U=Math.abs(X)/6;if(!(U>1e-15))throw Error("Degenerate rest tet "+I);o+=U;let{mu:J,lambda:D,rho:A,kd:Y=0,fibre:N=[0,1,0],strength:Z=0}={...t,...u[I]};if(![J,D,A,Y,Z].every(Number.isFinite)||J<=0||D<=0||A<=0||Y<0||Z<0||!ce(N)||!Math.hypot(...N))throw Error("Invalid material "+I);d.set(c,20*I),T.forEach((G,Q)=>F.set([...G.map(v=>v/X),[U*J,U*D,Y][Q]],20*I+4+4*Q)),F.set([...N.map(G=>G/Math.hypot(...N)),Z*U],20*I+16),c.forEach((G,Q)=>{b[G]+=A*U/4,B[G].push(4*I+Q);for(let v of c)v!==G&&z[G].add(v)})});let a=new Int32Array(s).fill(-1),f=[],g=r.map((c,I)=>I).filter(c=>!y.has(c));g.sort((c,I)=>z[I].size-z[c].size);for(let c of g){let I=new Set(Array.from(z[c],w=>a[w])),k=0;for(;I.has(k);)k++;a[c]=k,(f[k]??=[]).push(c)}let j=new Float32Array(s*4),q=new Uint32Array(s*4),P=new Uint32Array(4*i.length),E=0,_=f.flat();for(let c=0;c<s;c++){let I=x[c]??0;if(!b[c]||!Number.isFinite(I)||I<0)throw Error("Invalid mass at vertex "+c);b[c]+=I,j.set([...r[c],y.has(c)?0:b[c]],4*c),q.set([E,B[c].length,_[c]??0,0],4*c),P.set(B[c],E),E+=B[c].length}return{vertices:j,index:q,edges:P,elements:F,colors:f,volume:o,mass:b}}var ue=`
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
`;function de(e,t,r,i,u){let p=0,x=e.map(s=>{let l=p;return p+=s.length,l});return`
const starts=array<u32,${x.length+1}>(${[...x,p].map(s=>s+"u")});
const weights=array<f32,${t.length}>(${t.map(s=>s.toExponential(10))});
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
    ${u?`if(lane==0u){solveHinge(false);}
    storageBarrier();`:""}
    ${i?`for(var j=lane;j<arrayLength(&tets);j+=64u){updateVolume(j);}
    storageBarrier();`:""}
  }
}
`}function ve({mode:e="hard",alpha:t=.95,gamma:r=.99,start:i=1,beta:u=1}={}){if(!["hard","finite"].includes(e)||![t,r,i,u].every(Number.isFinite)||t<0||t>1||r<0||r>=1||i<=0||i>1||u<0)throw Error("Invalid AVBD volume parameters");return{mode:e,alpha:t,gamma:r,start:i,beta:u}}function he(e){if(!e)return`
fn bulk(j:u32,J:f32,nominal:f32)->vec2f{return vec2f(nominal*(J-1.),nominal);}
`;let{mode:t,alpha:r,gamma:i,start:u,beta:p}=e;return`
const hard=${t==="hard"};
const alpha:f32=${r.toExponential(10)};
const gamma:f32=${i.toExponential(10)};
const initial:f32=${u.toExponential(10)};
const beta:f32=${p.toExponential(10)};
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
`}function me(e,t){let{pivot:r=[-.032,-.206,0],offset:i=.048,angle:u=-1.06,lower:p=-1.57,upper:x=.9,first:s=e.tip,count:l=e.sides+1,stiffness:y=3500,length:z=.24,mass:B=.12,drag:b=.019}=t;if(![i,u,p,x,y,z,B,b].every(Number.isFinite)||r?.length!==3||!r.every(Number.isFinite)||!Number.isInteger(s)||s<0||!Number.isInteger(l)||l<1||s+l>e.points.length||p>=x||u<p||u>x||z<=0||B<=0||y<=0||b<0||i<0||i>z)throw Error("Invalid tendon or hinge");let F=t.extensor,d=new Float32Array(32+(F?2:1)*l);d.set([u,0,u,u],0),d.set([...r,i,z,B,b,y/l,p,x],8),new Uint32Array(d.buffer).set([s,l],18);for(let o=0;o<l;o++){let[a,f,g]=e.points[s+o];if(d[32+o]=Math.hypot(a-r[0]-i*Math.cos(u),f-r[1]-i*Math.sin(u),g-r[2]),!(d[32+o]>1e-6))throw Error("Degenerate tendon")}if(F){let{first:o,radius:a,reference:f,split:g,shaft:j}=F;if(!Number.isInteger(o)||o<s+l||o+l>e.points.length||![a,f,j].every(Number.isFinite)||a<=0||a>z||f<p||f>x||p<=-Math.PI||j<=0||!Number.isInteger(g)||g<1||g>=e.tets.length)throw Error("Invalid extensor");new Uint32Array(d.buffer).set([o,g],20),d.set([a,j],22);for(let q=0;q<l;q++){let[P,E,_]=e.points[o+q],c=Math.hypot(P-r[0]+a,E-r[1],_-r[2]);d[32+l+q]=c+a*(Math.PI+f)}}return d}var ae=`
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
`,He=`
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
${t?He:""}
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
`}async function xe(e,t,r={}){let{dt:i=1/120,iterations:u=5,spectralRadius:p=0,initialVelocity:x=[0,0,0]}=r;if(!Number.isFinite(i)||i<=0||!Number.isInteger(u)||u<1||u>512||!(p>=0&&p<1))throw Error("Invalid VBD integration parameters");let s=r.avbd?ve(r.avbd):null;if(s&&p)throw Error("AVBD requires spectralRadius=0 to avoid unstable dual updates");let{vertices:l,index:y,edges:z,elements:B,colors:b,mass:F,volume:d}=fe(t,r),o=l.length/4,a=GPUBufferUsage,f=new Float32Array(24*o);for(let v=0;v<o;v++)l[4*v+3]&&(f.set(x,24*v+8),f.set(x,24*v+12));let g=e.limits.minUniformBufferOffsetAlignment,j=new ArrayBuffer(g*(b.length+u+1)),q=[],P=0,E=1;b.forEach((v,n)=>{if(new Uint32Array(j,g*n,1)[0]=P,P+=v.length,v.length>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches")});for(let v=0;v<u;v++)v>0&&(E=v===1?2/(2-p**2):4/(4-p**2*E)),q.push(E),new Float32Array(j,g*(b.length+v),2)[1]=E;let _=r.island===!0&&o<=1024&&b.length>0,c=Math.ceil(t.tets.length/64);if(s&&c>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches");let I=r.avbd?.contacts===!0,k=r.hinge?me(t,r.hinge):null,w=7+ +!!s+Number(I),C=!!r.hinge?.extensor,M=pe(I,k,C)+he(s)+(k?ge(w,C):"")+(_?de(b,q,p>0,s,k):""),H=e.createShaderModule({label:"Vertex block descent",code:M}),W=(await H.getCompilationInfo()).messages.filter(v=>v.type==="error");if(W.length)throw Error(W.map(v=>v.lineNum+" "+v.message).join(`
`));let V=["storage","storage","read-only-storage","read-only-storage","read-only-storage","uniform","uniform"],T=[l,f,B,y,z,new Float32Array(16),j];s&&(V.push("storage"),T.push(new Float32Array(3*t.tets.length)),I&&(V.push("storage"),T.push(new Float32Array(8*o)))),k&&(V.push("storage"),T.push(k));let X=e.createBindGroupLayout({entries:V.map((v,n)=>({binding:n,visibility:GPUShaderStage.COMPUTE,buffer:{type:v,hasDynamicOffset:n===6}}))}),U=e.createPipelineLayout({bindGroupLayouts:[X]}),J=_?["predict","island","finish"]:["predict","relax","finish","accelerate"];s&&J.push(..._?["warm"]:["warm","dual"]),k&&!_&&J.push("hingeSweep");let D=Object.fromEntries(await Promise.all(J.map(async v=>[v,await e.createComputePipelineAsync({layout:U,compute:{module:H,entryPoint:v}})]))),A=T.map((v,n)=>{let h=(V[n]==="uniform"?a.UNIFORM:a.STORAGE)|a.COPY_DST|(n<2||n===w?a.COPY_SRC:0),m=e.createBuffer({size:v.byteLength,usage:h});return e.queue.writeBuffer(m,0,v),m}),Y=e.createBindGroup({layout:X,entries:A.map((v,n)=>({binding:n,resource:{buffer:v,size:n===6?8:v.size}}))}),N=new Float32Array(16);function Z({gravity:v=r.gravity??[0,-9.81,0],floor:n=-1e3,penalty:h=3500,friction:m=.45,epsilon:R=.02,probe:$=[0,0,0,0],shortening:L=0,payload:O=0,antagonist:ne=0}={}){if(N.set(v),N[3]=i,N.set([n,h,m,R],4),N.set($,8),N[12]=L,N[13]=O,N[14]=ne,!N.every(Number.isFinite)||v.length!==3||$.length!==4||$[3]<0||R<=0||m<0||h<0||L<0||L>=1||O<0||ne<0||ne>=1)throw Error("Invalid VBD drive");e.queue.writeBuffer(A[5],0,N)}Z();function G(v,n,h=0){v.copyBufferToBuffer(n,h,A[5],32,16)}function Q(v,n=1,h=null){h&&v.copyBufferToBuffer(h,0,A[5],48,4),C&&h&&v.copyBufferToBuffer(h,4,A[5],56,4);let m=v.beginComputePass(),R=Math.ceil(o/64);m.setBindGroup(0,Y,[0]);for(let $=0;$<n;$++){if(s&&(m.setPipeline(D.warm),m.dispatchWorkgroups(c)),m.setPipeline(D.predict),m.dispatchWorkgroups(R),_)m.setPipeline(D.island),m.dispatchWorkgroups(1);else for(let L=0;L<u;L++){m.setPipeline(D.relax);for(let O=0;O<b.length;O++)m.setBindGroup(0,Y,[O*g]),m.dispatchWorkgroups(b[O].length);p&&(m.setPipeline(D.accelerate),m.setBindGroup(0,Y,[(b.length+L)*g]),m.dispatchWorkgroups(R)),k&&(m.setPipeline(D.hingeSweep),m.dispatchWorkgroups(1)),s&&(m.setPipeline(D.dual),m.dispatchWorkgroups(c))}m.setPipeline(D.finish),m.dispatchWorkgroups(R)}m.end()}return{positions:A[0],history:A[1],colors:b,mass:F,volume:d,dt:i,iterations:u,fused:_,drive:Z,encode:Q,encodeProbe:G,hinge:k?A[w]:null,reset(){e.queue.writeBuffer(A[0],0,l),e.queue.writeBuffer(A[1],0,f),s&&e.queue.writeBuffer(A[7],0,T[7]),I&&e.queue.writeBuffer(A[8],0,T[8]),k&&e.queue.writeBuffer(A[w],0,k)},destroy(){for(let v of A)v.destroy()}}}function ye({layers:e=12,sides:t=12,load:r=.18}={}){if(!Number.isInteger(t)||t<6||t%2||!Number.isInteger(e)||e<6||!Number.isFinite(r)||r<0)throw Error("Invalid VBD specimen");let i=[],u=[],p=[],x=[],s=[],l=[],y=1+2*t,z=.286,B={rho:1060,mu:6500,lambda:45e3,kd:12e-5,strength:54e3},b={rho:1110,mu:48e3,lambda:135e3,kd:12e-5},F={rho:920,mu:1800,lambda:21e3,kd:2e-4},d=(a,f,g)=>a*y+(g-1)*t+(f+t)%t+1;for(let a=0;a<=e;a++){let f=a/e,g=.143-z*f,j=Math.pow(Math.sin(f*Math.PI),1.48)*(1.13-.34*f);i.push([0,g,0]);for(let q of[1,2]){let P=.012+.025*j+(q===2?.005+.005*j:0);for(let E=0;E<t;E++){let _=2*Math.PI*E/t;i.push([P*Math.cos(_),g,.9*P*Math.sin(_)])}}for(let q=0;q<y;q++)a||u.push(q),p.push(a===e?r/y:0)}function o(a,f){let[g,j,q]=a.sort((P,E)=>P-E);x.push([g,j,q,q+y],[g,j,j+y,q+y],[g,g+y,j+y,q+y]);for(let P=0;P<3;P++)s.push([B,F,b][f]),l.push(f)}for(let a=0;a<e;a++)for(let f=0;f<t;f++){let g=d(a,f,1),j=d(a,f+1,1),q=d(a,f,2),P=d(a,f+1,2);o([a*y,g,j],a===0||a===e-1?2:0),o([g,j,P],1),o([g,q,P],1)}return{points:i,tets:x,fixed:u,addedMass:p,materials:s,kinds:l,tip:e*y,row:y,layers:e,sides:t,index:d}}function be(e,t=e.points.flat()){return e.tets.map(([r,i,u,p])=>{let x=a=>[0,1,2].map(f=>t[3*a+f]-t[3*r+f]),[s,l,y]=x(i),[z,B,b]=x(u),[F,d,o]=x(p);return(s*(B*o-b*d)+l*(b*F-z*o)+y*(z*d-B*F))/6})}function we({layers:e=10,sides:t=8}={}){let r=ye({layers:e,sides:t,load:0}),{row:i,tip:u}=r,p=r.points.length,x=[],s=[],l=[],y=[],z=[];for(let[b,F]of[.044,-.034].entries()){let d=b*p;for(let[o,a,f]of r.points)x.push([F+.71*o,a+.203,.8*f]);for(let o of r.fixed)s.push(d+o);for(let o of r.tets)l.push(o.map(a=>d+a));for(let o of r.materials)y.push(o.strength?{...o,strength:85e3}:o);z.push(...r.kinds)}let B={pivot:[0,0,0],angle:-1,lower:-1.57,upper:.72,length:.248,mass:.12,offset:.048,drag:.024,first:u,count:t+1,extensor:{first:p+u,radius:.026,reference:-.55,split:r.tets.length,shaft:.013}};return{points:x,fixed:s,tets:l,materials:y,kinds:z,tip:u,row:i,layers:e,sides:t,hinge:B}}function ee(e){if(e==null)return[0,0,0,0];let t=e*Math.PI/180;return[.2*Math.sin(t),-.2*Math.cos(t),0,.036]}function ze(e,t=54){let r=Math.max(0,Math.min(1,(e+1)/t,(2*t+119-e)/t));return ee(108-57*r*r*(3-2*r))}function ke(e,t){return Me(e,t,0,!0,!0)}var Se=`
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
`;async function Me(e,t,r,i,u=!1){let p=GPUBufferUsage,x=e.createBuffer({size:16,usage:p.STORAGE|p.COPY_DST|p.COPY_SRC}),s=e.createBuffer({size:16,usage:p.UNIFORM|p.COPY_DST}),l=e.createShaderModule({code:`
@group(0) @binding(0) var<storage,read> x:array<vec4f>;
@group(0) @binding(1) var<storage,read_write> signal:vec4f;
@group(0) @binding(2) var<uniform> drive:vec4f;
@compute @workgroup_size(1)
fn sense(){
  ${u?Se:i?`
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
  ${u?"":`
  let request=select(drive.x,effort,drive.z>0.);
  let activation=mix(signal.x,request,1.-exp(-drive.w/.047));
  signal=vec4f(activation,d,rate,select(activation,integral,drive.z>0.));`}
}`}),y=(await l.getCompilationInfo()).messages.filter(d=>d.type==="error");if(y.length)throw Error(y.map(d=>d.message).join(`
`));let z=await e.createComputePipelineAsync({layout:"auto",compute:{module:l,entryPoint:"sense"}}),B=e.createBindGroup({layout:z.getBindGroupLayout(0),entries:[i?t.hinge:t.positions,x,s].map((d,o)=>({binding:o,resource:{buffer:d}}))});function b(){e.queue.writeBuffer(x,0,new Float32Array([0,u?0:.286,0,0]))}function F(d){let o=d.beginComputePass();o.setPipeline(z),o.setBindGroup(0,B),o.dispatchWorkgroups(1),o.end()}return b(),{sensor:x,reset:b,measureDirect(d,o){e.queue.writeBuffer(s,0,new Float32Array([o,0,-1,t.dt])),F(d)},target(d,o,a){e.queue.writeBuffer(s,0,new Float32Array([d,o,+a,t.dt]))},encode(d,o){for(let a=0;a<o;a++)F(d),t.encode(d,1,x)},destroy(){x.destroy(),s.destroy()}}}var Be=`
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
`;async function je(e,t,r,i,u=""){let{sides:p,layers:x,row:s}=i,l=!!i.hinge?.extensor,y=l?2:1,z=GPUBufferUsage,B=e.createBuffer({size:32,usage:z.UNIFORM|z.COPY_DST}),b=new Uint32Array(i.tets.length*8),F=new Float32Array(b.buffer),d=be(i);i.tets.forEach((n,h)=>{b.set(n,8*h),b[8*h+4]=i.kinds[h],F[8*h+5]=1/(6*d[h])});let o=N(b,z.STORAGE),a=e.createBuffer({size:8,usage:z.STORAGE|z.COPY_SRC}),f=e.createShaderModule({code:`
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
const sides=${p};
const row=${s};
const layers=${x};
const PI=3.14159265;
fn eye(q:vec3f)->vec3f{
  let s=sin(lens.yaw);let c=cos(lens.yaw);
  return vec3f(c*q.x+s*q.z,q.y,c*q.z-s*q.x);
}
fn project(q:vec3f)->vec4f{
  ${l?`let scale=min(2.65,lens.aspect*4.6);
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
  ${l?`if(kind==3.){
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
  ${l?`if(v.kind>2.5){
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
${Be}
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
}`}),g=(await f.getCompilationInfo()).messages.filter(n=>n.type==="error");if(g.length)throw Error(g.map(n=>n.lineNum+" "+n.message).join(`
`));let j=[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}],q=[r.positions,B,o];u&&(j.push({binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}),q.push(r.hinge));let P=e.createBindGroupLayout({entries:j}),E=e.createBindGroup({layout:P,entries:j.map(({binding:n},h)=>({binding:n,resource:{buffer:q[h]}}))}),_=e.createPipelineLayout({bindGroupLayouts:[P]}),c=(n,h,m,R)=>e.createRenderPipelineAsync({layout:_,vertex:{module:f,entryPoint:n,buffers:m?[m]:[]},fragment:{module:f,entryPoint:h,targets:[{format:t,blend:R}]},depthStencil:{format:"depth24plus",depthWriteEnabled:!R,depthCompare:"less"}}),I={srcFactor:"one",dstFactor:"one"},[k,w,C,M,H,W]=await Promise.all([c("surface","shade",{arrayStride:16,attributes:[{format:"float32x4",offset:0,shaderLocation:0}]}),c("bound","march",null),c("splat","density",null,{color:I,alpha:I}),c("tet","colour",null),e.createComputePipelineAsync({layout:"auto",compute:{module:f,entryPoint:"extremes"}}),u?c("fixture","finishPart",null):null]),V=e.createBindGroup({layout:H.getBindGroupLayout(0),entries:[[0,r.positions],[2,o],[3,a]].map(([n,h])=>({binding:n,resource:{buffer:h}}))}),T=[],X=[];function U(n,h,m){let R=T.length/4;for(let $=0;$<=n;$++)for(let L=0;L<=h;L++){let O=T.length/4;T.push(...m($/n,L/h)),$&&L&&X.push(O,O-1,O-h-2,O,O-h-2,O-h-1)}return R}let J=l?48:112,D=l?48:96,A=l?56:96;U(J,A,(n,h)=>[n,h,1,0]),U(D,A,(n,h)=>[n,h,2,1]);for(let n of[0,1])U(1,A,(h,m)=>[n,m,1+h,2]),U(D,1,(h,m)=>[h,n,1+m,2]),U(J,1,(h,m)=>[h,n,m,0]);let Y=X.length;U(48,24,(n,h)=>[n,h,0,3]);function N(n,h){let m=e.createBuffer({size:n.byteLength,usage:h|z.COPY_DST});return e.queue.writeBuffer(m,0,n),m}let Z=N(new Float32Array(T),z.VERTEX),G=N(new Uint32Array(X),z.INDEX);function Q(n,h){let m=n.beginComputePass();m.setPipeline(H),m.setBindGroup(0,V),m.dispatchWorkgroups(1),m.end(),n.copyBufferToBuffer(a,0,h,16,8)}function v(n,h,m,R,$,L=0){e.queue.writeBuffer(B,0,new Float32Array([h,m,R,L,...$])),n.setBindGroup(0,E),n.setPipeline(k),n.setVertexBuffer(0,Z),n.setIndexBuffer(G,"uint32"),R<2&&n.drawIndexed(Y,y),$[3]&&n.drawIndexed(X.length-Y,1,Y),W&&(n.setPipeline(W),n.draw(720,l?12+2*i.hinge.count+24+9:12+i.sides+1+7)),R===3&&(n.setPipeline(w),n.draw(6,x*y)),R===2&&(n.setPipeline(C),n.draw(6,i.tets.length)),R===4&&(n.setPipeline(M),n.draw(12,i.tets.length))}return{draw:v,sample:Q}}var qe=`
${ae}
@group(0) @binding(4) var<storage,read> joint:Hinge;
struct Bar {a:vec3f,b:vec3f,ra:f32,rb:f32,tint:vec3f}
`,Te=`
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
`,Ne=`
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
`,Pe=`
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
`,at=qe+Te+Pe,Ie=qe+Ne+Pe;var K=e=>document.getElementById(e),S=K("stage"),le=K("note"),te=K("view"),Ee=new URL(location.href),se=Ee.searchParams,Fe=["cutaway","fat","splats","sdf","volume"];function re(e){S.dataset.failed="true",le.textContent=e.message,le.hidden=!1}function Ae(e){Re(e).catch(re)}async function Re(e){let t=await navigator.gpu?.requestAdapter();if(!t)throw Error("This experiment needs WebGPU. Enable hardware acceleration in Chrome or Edge.");let r=await t.requestDevice();r.onuncapturederror=w=>re(w.error),r.lost.then(()=>re(Error("Device lost. Reload to restart.")));let i=S.getContext("webgpu"),u=navigator.gpu.getPreferredCanvasFormat();i.configure({device:r,format:u,alphaMode:"premultiplied"}),te.selectedIndex=Math.max(0,Fe.indexOf(se.get("view")));let p=0,x=0,s=0,l=0,y=0,z=!1,B=!0,b=0,F,d=-.19,o=0,a=await e({el:K,device:r,format:u,query:se,share:E,redraw:()=>{B=!0}}),{solver:f,controller:g,renderer:j,pair:q}=a,P=r.createBuffer({size:q?56:36,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});function E(){se.set("view",Fe[te.selectedIndex]),a.share(),history.replaceState(null,"",Ee)}function _(){f.reset(),g.reset(),b++,p=x=s=y=0,B=!0,a.reset()}_(),K("reset").onclick=()=>{_(),c(!1)};function c(w){z=w,K("pause").textContent=w?"Resume":"Pause",x=0,B=!0}K("pause").onclick=()=>c(!z),te.onchange=()=>{E(),B=!0},new ResizeObserver(()=>{let w=Math.min(devicePixelRatio,1.7,1600/Math.max(1,S.clientWidth,S.clientHeight));S.width=Math.max(1,Math.round(S.clientWidth*w)),S.height=Math.max(1,Math.round(S.clientHeight*w)),F?.destroy(),F=r.createTexture({size:[S.width,S.height],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT}),B=!0}).observe(S),S.onpointerdown=w=>{S.setPointerCapture(w.pointerId),o=w.clientX},S.onpointermove=w=>{S.hasPointerCapture(w.pointerId)&&(d+=.009*(w.clientX-o),o=w.clientX,B=!0)};async function I(w,C){await P.mapAsync(GPUMapMode.READ);let M=new Float32Array(P.getMappedRange()).slice();if(P.unmap(),C===b){if(!M.every(Number.isFinite))throw Error("Non-finite joint state");K("angle").value=(90+M[0]*180/Math.PI).toFixed(1)+"\xB0",a.measure(M),K("elapsed").textContent=(w*f.dt).toFixed(2)+" s",S.dataset.sampled=w}}function k(w){if(S.dataset.failed||(requestAnimationFrame(k),!F||l>=2||document.hidden))return;z||(s=Math.min(4,s+(x?(w-x)/1e3/f.dt:1))),x=w;let C=z?0:Math.min(Math.floor(s),a.limit?.(p)??4);if(!B&&!C)return;s-=C;let M=r.createCommandEncoder(),{probe:H=[0,0,0,0],payload:W}=a.step(M,p,C);p+=C;let V=M.beginRenderPass({colorAttachments:[{view:i.getCurrentTexture().createView(),clearValue:[0,0,0,0],loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:F.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"discard"}});j.draw(V,S.width/S.height,d,te.selectedIndex,H,W),V.end();let T=(B||w>y)&&P.mapState==="unmapped";T&&(M.copyBufferToBuffer(f.hinge,0,P,0,32),q&&M.copyBufferToBuffer(f.hinge,96,P,32,16),M.copyBufferToBuffer(g.sensor,0,P,q?48:32,q?8:4)),r.queue.submit([M.finish()]),T&&(y=w+90,I(p,b).catch(re)),B=z&&!T,l++,r.queue.onSubmittedWorkDone().then(()=>{l--,S.dataset.failed||(le.hidden=!0)})}requestAnimationFrame(k)}Ae(async({el:e,device:t,format:r,query:i,share:u,redraw:p})=>{let x=we(),s=e("method"),l=e("ball"),y=e("loop"),z=i.get("solver")!=="vbd";s.value=z?"avbd":"vbd";let B=await xe(t,x,{hinge:x.hinge,island:!0,avbd:z?{contacts:!0}:null}),b=await ke(t,B),F=await je(t,r,B,x,Ie),d=GPUBufferUsage,o=t.createBuffer({size:64,usage:d.COPY_DST|d.COPY_SRC}),a=new Float32Array(16),f=["yield","hold","flex","extend"],g,j,q;function P(k){g=f.includes(k)?k:"yield";for(let w of f)e(w).setAttribute("aria-pressed",String(w===g));e("behavior").textContent={yield:"Aim for 60\xB0. Ease off when the ball pushes back.",hold:"Aim for 60\xB0 using angle and speed alone. Watch the rebound.",flex:"Shorten the front muscle by 30%. The rear one stays passive.",extend:"Shorten the rear muscle by 20%. The front one stays passive."}[g],p()}function E(){i.set("action",g),i.set("solver",s.value),y.checked?i.delete("ball"):i.set("ball",l.value)}function _(){j=108,q=ee(j),y.checked=!i.has("ball"),l.value=i.get("ball")??j,P(i.get("action"))}s.onchange=()=>{E(),location.replace("?"+i)};for(let k of f)e(k).onclick=()=>{P(k),u()};l.oninput=()=>{y.checked=!1,p()},l.onchange=y.onchange=u;function c(k,w,C){for(let H=0;H<C;H++){let W=ze((w+H)%828-300),V=y.checked?Math.atan2(W[0],-W[1])*180/Math.PI:+l.value;j+=Math.max(-1.6,Math.min(1.6,V-j)),q=ee(j),a.set(q,4*H)}if(y.checked&&(l.value=j),e("where").value=j.toFixed(0)+"\xB0",C){t.queue.writeBuffer(o,0,a),B.drive({payload:.04}),b.target(g==="flex"?.3:g==="extend"?-.2:0,-Math.PI/6,g==="yield"?2:g==="hold"?1:0);for(let H=0;H<C;H++)B.encodeProbe(k,o,16*H),b.encode(k,1)}return{probe:q,payload:.04}}function I(k){e("contact").value=k[10].toFixed(2)+" N";for(let[w,C,M]of[["front",k[12],k[4]],["rear",k[13],k[8]]])e(w).value=(100*C).toFixed(1)+"%",e(w+"bar").value=C,e(w+"force").value=M.toFixed(2)+" N"}return{solver:B,controller:b,renderer:F,pair:!0,step:c,measure:I,share:E,reset:_}});
