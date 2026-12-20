var re=(e,t)=>e.map((i,s)=>i-t[s]),ke=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],ne=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],se=e=>e?.length===3&&e.every(Number.isFinite);function le(e,t={}){let{points:i,tets:s,materials:l=[],fixed:d=[],addedMass:y=[]}=e,c=i.length,w=u=>Number.isInteger(u)&&u>=0&&u<c;if(!c||!s.length||!i.every(se)||!d.every(w))throw Error("Invalid VBD nodes");let k=new Set(d),E=i.map(()=>new Set),P=i.map(()=>[]),h=new Float64Array(c),p=new Float32Array(20*s.length),x=new Uint32Array(p.buffer),f=0;s.forEach((u,z)=>{if(u.length!==4||!u.every(w))throw Error("Invalid tet "+z);let[I,T,Y,$]=u.map(g=>i[g]),O=re(T,I),G=re(Y,I),R=re($,I),V=[ne(G,R),ne(R,O),ne(O,G)],W=ke(O,V[0]),U=Math.abs(W)/6;if(!(U>1e-15))throw Error("Degenerate rest tet "+z);f+=U;let{mu:D,lambda:H,rho:n,kd:b=0,fibre:r=[0,1,0],strength:o=0}={...t,...l[z]};if(![D,H,n,b,o].every(Number.isFinite)||D<=0||H<=0||n<=0||b<0||o<0||!se(r)||!Math.hypot(...r))throw Error("Invalid material "+z);x.set(u,20*z),V.forEach((g,a)=>p.set([...g.map(B=>B/W),[U*D,U*H,b][a]],20*z+4+4*a)),p.set([...r.map(g=>g/Math.hypot(...r)),o*U],20*z+16),u.forEach((g,a)=>{h[g]+=n*U/4,P[g].push(4*z+a);for(let B of u)B!==g&&E[g].add(B)})});let v=new Int32Array(c).fill(-1),m=[],C=i.map((u,z)=>z).filter(u=>!k.has(u));C.sort((u,z)=>E[z].size-E[u].size);for(let u of C){let z=new Set(Array.from(E[u],T=>v[T])),I=0;for(;z.has(I);)I++;v[u]=I,(m[I]??=[]).push(u)}let S=new Float32Array(c*4),N=new Uint32Array(c*4),_=new Uint32Array(4*s.length),F=0,A=m.flat();for(let u=0;u<c;u++){let z=y[u]??0;if(!h[u]||!Number.isFinite(z)||z<0)throw Error("Invalid mass at vertex "+u);h[u]+=z,S.set([...i[u],k.has(u)?0:h[u]],4*u),N.set([F,P[u].length,A[u]??0,0],4*u),_.set(P[u],F),F+=P[u].length}return{vertices:S,index:N,edges:_,elements:p,colors:m,volume:f,mass:h}}var ce=`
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
`;var ze=`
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
`,fe=(e,t)=>`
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
  shortening:f32,payload:f32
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
    let goal=1.-step.shortening;
    if(r>goal){
      let normal=u/r;let lever=dot(g,e.fibre.xyz);
      grad+=e.fibre.w*lever*(r-goal)*normal;
      H+=e.fibre.w*lever*lever*((1.-goal/r)*I+(goal/r)*outer(normal));
    }
  }
  let loss=e.c.w/step.h;
  return Block(-grad-loss*(H*change),(1.+loss)*H);
}
${e?ce:ze}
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
`;function ue(e,t,i,s,l){let d=0,y=e.map(c=>{let w=d;return d+=c.length,w});return`
const starts=array<u32,${y.length+1}>(${[...y,d].map(c=>c+"u")});
const weights=array<f32,${t.length}>(${t.map(c=>c.toExponential(10))});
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
    ${l?`if(lane==0u){solveHinge(false);}
    storageBarrier();`:""}
    ${s?`for(var j=lane;j<arrayLength(&tets);j+=64u){updateVolume(j);}
    storageBarrier();`:""}
  }
}
`}function pe({mode:e="hard",alpha:t=.95,gamma:i=.99,start:s=1,beta:l=1}={}){if(!["hard","finite"].includes(e)||![t,i,s,l].every(Number.isFinite)||t<0||t>1||i<0||i>=1||s<=0||s>1||l<0)throw Error("Invalid AVBD volume parameters");return{mode:e,alpha:t,gamma:i,start:s,beta:l}}function de(e){if(!e)return`
fn bulk(j:u32,J:f32,nominal:f32)->vec2f{return vec2f(nominal*(J-1.),nominal);}
`;let{mode:t,alpha:i,gamma:s,start:l,beta:d}=e;return`
const hard=${t==="hard"};
const alpha:f32=${i.toExponential(10)};
const gamma:f32=${s.toExponential(10)};
const initial:f32=${l.toExponential(10)};
const beta:f32=${d.toExponential(10)};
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
`}function he(e,t){let{pivot:i=[-.032,-.206,0],offset:s=.048,angle:l=-1.06,lower:d=-1.57,upper:y=.9,first:c=e.tip,count:w=e.sides+1,stiffness:k=3500,length:E=.24,mass:P=.12,drag:h=.019}=t;if(![s,l,d,y,k,E,P,h].every(Number.isFinite)||i?.length!==3||!i.every(Number.isFinite)||!Number.isInteger(c)||c<0||!Number.isInteger(w)||w<1||c+w>e.points.length||d>=y||l<d||l>y||E<=0||P<=0||k<=0||h<0||s<0||s>E)throw Error("Invalid tendon or hinge");let p=new Float32Array(20+w);p.set([l,0,l,l],0),p.set([...i,s,E,P,h,k/w,d,y],8),new Uint32Array(p.buffer).set([c,w],18);for(let x=0;x<w;x++){let[f,v,m]=e.points[c+x];if(p[20+x]=Math.hypot(f-i[0]-s*Math.cos(l),v-i[1]-s*Math.sin(l),m-i[2]),!(p[20+x]>1e-6))throw Error("Degenerate tendon")}return p}var qe=`
struct Hinge {
  motion:vec4f, // angle, angular velocity, start, inertial prediction
  sensed:vec4f, // total tension, tendon torque, gravity torque, signed arm
  pivot:vec4f,  // centre, insertion offset
  rod:vec4f,    // length, mass, angular damping, spring stiffness per strand
  limits:vec2f, first:u32, count:u32, rest:array<f32>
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
`;function ve(e){return`
${qe}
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
fn loadOnTissue(i:u32,q:vec3f)->Block{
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
  if(report){
    link.motion.y=(q.x-q.z)/h;
    link.sensed=vec4f(tension,tau,tauG,tau/max(tension,1e-12));
  }else{
    let residual=tau+tauG+inertia*(q.w-q.x)-damping*(q.x-q.z);
    link.motion.x=clamp(q.x+residual/H,link.limits.x,link.limits.y);
  }
}
@compute @workgroup_size(1)
fn hingeSweep(){solveHinge(false);}
`}async function me(e,t,i={}){let{dt:s=1/120,iterations:l=5,spectralRadius:d=0,initialVelocity:y=[0,0,0]}=i;if(!Number.isFinite(s)||s<=0||!Number.isInteger(l)||l<1||l>512||!(d>=0&&d<1))throw Error("Invalid VBD integration parameters");let c=i.avbd?pe(i.avbd):null;if(c&&d)throw Error("AVBD requires spectralRadius=0 to avoid unstable dual updates");let{vertices:w,index:k,edges:E,elements:P,colors:h,mass:p,volume:x}=le(t,i),f=w.length/4,v=GPUBufferUsage,m=new Float32Array(24*f);for(let a=0;a<f;a++)w[4*a+3]&&(m.set(y,24*a+8),m.set(y,24*a+12));let C=e.limits.minUniformBufferOffsetAlignment,S=new ArrayBuffer(C*(h.length+l+1)),N=[],_=0,F=1;h.forEach((a,B)=>{if(new Uint32Array(S,C*B,1)[0]=_,_+=a.length,a.length>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches")});for(let a=0;a<l;a++)a>0&&(F=a===1?2/(2-d**2):4/(4-d**2*F)),N.push(F),new Float32Array(S,C*(h.length+a),2)[1]=F;let A=i.island===!0&&f<=1024&&h.length>0,u=Math.ceil(t.tets.length/64);if(c&&u>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches");let z=i.avbd?.contacts===!0,I=i.hinge?he(t,i.hinge):null,T=7+ +!!c+Number(z),Y=fe(z,I)+de(c)+(I?ve(T):"")+(A?ue(h,N,d>0,c,I):""),$=e.createShaderModule({label:"Vertex block descent",code:Y}),O=(await $.getCompilationInfo()).messages.filter(a=>a.type==="error");if(O.length)throw Error(O.map(a=>a.lineNum+" "+a.message).join(`
`));let G=["storage","storage","read-only-storage","read-only-storage","read-only-storage","uniform","uniform"],R=[w,m,P,k,E,new Float32Array(16),S];c&&(G.push("storage"),R.push(new Float32Array(3*t.tets.length)),z&&(G.push("storage"),R.push(new Float32Array(8*f)))),I&&(G.push("storage"),R.push(I));let V=e.createBindGroupLayout({entries:G.map((a,B)=>({binding:B,visibility:GPUShaderStage.COMPUTE,buffer:{type:a,hasDynamicOffset:B===6}}))}),W=e.createPipelineLayout({bindGroupLayouts:[V]}),U=A?["predict","island","finish"]:["predict","relax","finish","accelerate"];c&&U.push(...A?["warm"]:["warm","dual"]),I&&!A&&U.push("hingeSweep");let D=Object.fromEntries(await Promise.all(U.map(async a=>[a,await e.createComputePipelineAsync({layout:W,compute:{module:$,entryPoint:a}})]))),H=R.map((a,B)=>{let L=(G[B]==="uniform"?v.UNIFORM:v.STORAGE)|v.COPY_DST|(B<2||B===T?v.COPY_SRC:0),q=e.createBuffer({size:a.byteLength,usage:L});return e.queue.writeBuffer(q,0,a),q}),n=e.createBindGroup({layout:V,entries:H.map((a,B)=>({binding:B,resource:{buffer:a,size:B===6?8:a.size}}))}),b=new Float32Array(16);function r({gravity:a=i.gravity??[0,-9.81,0],floor:B=-1e3,penalty:L=3500,friction:q=.45,epsilon:Z=.02,probe:Q=[0,0,0,0],shortening:K=0,payload:J=0}={}){if(b.set(a),b[3]=s,b.set([B,L,q,Z],4),b.set(Q,8),b[12]=K,b[13]=J,!b.every(Number.isFinite)||a.length!==3||Q.length!==4||Q[3]<0||Z<=0||q<0||L<0||K<0||K>=1||J<0)throw Error("Invalid VBD drive");e.queue.writeBuffer(H[5],0,b)}r();function o(a,B,L=0){a.copyBufferToBuffer(B,L,H[5],32,16)}function g(a,B=1,L=null){L&&a.copyBufferToBuffer(L,0,H[5],48,4);let q=a.beginComputePass(),Z=Math.ceil(f/64);q.setBindGroup(0,n,[0]);for(let Q=0;Q<B;Q++){if(c&&(q.setPipeline(D.warm),q.dispatchWorkgroups(u)),q.setPipeline(D.predict),q.dispatchWorkgroups(Z),A)q.setPipeline(D.island),q.dispatchWorkgroups(1);else for(let K=0;K<l;K++){q.setPipeline(D.relax);for(let J=0;J<h.length;J++)q.setBindGroup(0,n,[J*C]),q.dispatchWorkgroups(h[J].length);d&&(q.setPipeline(D.accelerate),q.setBindGroup(0,n,[(h.length+K)*C]),q.dispatchWorkgroups(Z)),I&&(q.setPipeline(D.hingeSweep),q.dispatchWorkgroups(1)),c&&(q.setPipeline(D.dual),q.dispatchWorkgroups(u))}q.setPipeline(D.finish),q.dispatchWorkgroups(Z)}q.end()}return{positions:H[0],history:H[1],colors:h,mass:p,volume:x,dt:s,iterations:l,fused:A,drive:r,encode:g,encodeProbe:o,hinge:I?H[T]:null,reset(){e.queue.writeBuffer(H[0],0,w),e.queue.writeBuffer(H[1],0,m),c&&e.queue.writeBuffer(H[7],0,R[7]),z&&e.queue.writeBuffer(H[8],0,R[8]),I&&e.queue.writeBuffer(H[T],0,I)},destroy(){for(let a of H)a.destroy()}}}function ge({layers:e=12,sides:t=12,load:i=.18}={}){if(!Number.isInteger(t)||t<6||t%2||!Number.isInteger(e)||e<6||!Number.isFinite(i)||i<0)throw Error("Invalid VBD specimen");let s=[],l=[],d=[],y=[],c=[],w=[],k=1+2*t,E=.286,P={rho:1060,mu:6500,lambda:45e3,kd:12e-5,strength:54e3},h={rho:1110,mu:48e3,lambda:135e3,kd:12e-5},p={rho:920,mu:1800,lambda:21e3,kd:2e-4},x=(v,m,C)=>v*k+(C-1)*t+(m+t)%t+1;for(let v=0;v<=e;v++){let m=v/e,C=.143-E*m,S=Math.pow(Math.sin(m*Math.PI),1.48)*(1.13-.34*m);s.push([0,C,0]);for(let N of[1,2]){let _=.012+.025*S+(N===2?.005+.005*S:0);for(let F=0;F<t;F++){let A=2*Math.PI*F/t;s.push([_*Math.cos(A),C,.9*_*Math.sin(A)])}}for(let N=0;N<k;N++)v||l.push(N),d.push(v===e?i/k:0)}function f(v,m){let[C,S,N]=v.sort((_,F)=>_-F);y.push([C,S,N,N+k],[C,S,S+k,N+k],[C,C+k,S+k,N+k]);for(let _=0;_<3;_++)c.push([P,p,h][m]),w.push(m)}for(let v=0;v<e;v++)for(let m=0;m<t;m++){let C=x(v,m,1),S=x(v,m+1,1),N=x(v,m,2),_=x(v,m+1,2);f([v*k,C,S],v===0||v===e-1?2:0),f([C,S,_],1),f([C,N,_],1)}return{points:s,tets:y,fixed:l,addedMass:d,materials:c,kinds:w,tip:e*k,row:k,layers:e,sides:t,index:x}}function ye(e,t=e.points.flat()){return e.tets.map(([i,s,l,d])=>{let y=v=>[0,1,2].map(m=>t[3*v+m]-t[3*i+m]),[c,w,k]=y(s),[E,P,h]=y(l),[p,x,f]=y(d);return(c*(P*f-h*x)+w*(h*p-E*f)+k*(E*x-P*p))/6})}function ie(e,t=0){let i=e%120,s=i>=30&&i<90;if(t>0&&i>=30&&i<90+t){let l=Math.min(1,(i-(s?29:89))/t),d=l*l*(3-2*l);return{shortening:i<60?.36:0,penalty:900,probe:[s?.1-.036*d:.064+.036*d,-.008,0,.035]}}return{shortening:i<60?.36:0,penalty:900,probe:s?[.064,-.008,0,.035]:[0,0,0,0]}}function xe(e,t,i){return Pe(e,t,i,!1)}async function Pe(e,t,i,s){let l=GPUBufferUsage,d=e.createBuffer({size:16,usage:l.STORAGE|l.COPY_DST|l.COPY_SRC}),y=e.createBuffer({size:16,usage:l.UNIFORM|l.COPY_DST}),c=e.createShaderModule({code:`
@group(0) @binding(0) var<storage,read> x:array<vec4f>;
@group(0) @binding(1) var<storage,read_write> signal:vec4f;
@group(0) @binding(2) var<uniform> drive:vec4f;
@compute @workgroup_size(1)
fn sense(){
  ${s?`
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
  let request=select(drive.x,effort,drive.z>0.);
  let activation=mix(signal.x,request,1.-exp(-drive.w/.047));
  signal=vec4f(activation,d,rate,select(activation,integral,drive.z>0.));
}`}),w=(await c.getCompilationInfo()).messages.filter(p=>p.type==="error");if(w.length)throw Error(w.map(p=>p.message).join(`
`));let k=await e.createComputePipelineAsync({layout:"auto",compute:{module:c,entryPoint:"sense"}}),E=e.createBindGroup({layout:k.getBindGroupLayout(0),entries:[s?t.hinge:t.positions,d,y].map((p,x)=>({binding:x,resource:{buffer:p}}))});function P(){e.queue.writeBuffer(d,0,new Float32Array([0,.286,0,0]))}function h(p){let x=p.beginComputePass();x.setPipeline(k),x.setBindGroup(0,E),x.dispatchWorkgroups(1),x.end()}return P(),{sensor:d,reset:P,measureDirect(p,x){e.queue.writeBuffer(y,0,new Float32Array([x,0,-1,t.dt])),h(p)},target(p,x,f){e.queue.writeBuffer(y,0,new Float32Array([p,x,+f,t.dt]))},encode(p,x){for(let f=0;f<x;f++)h(p),t.encode(p,1,d)},destroy(){d.destroy(),y.destroy()}}}var be=`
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
`;async function we(e,t,i,s,l=""){let{sides:d,layers:y,row:c}=s,w=GPUBufferUsage,k=e.createBuffer({size:32,usage:w.UNIFORM|w.COPY_DST}),E=new Uint32Array(s.tets.length*8),P=new Float32Array(E.buffer),h=ye(s);s.tets.forEach((r,o)=>{E.set(r,8*o),E[8*o+4]=s.kinds[o],P[8*o+5]=1/(6*h[o])});let p=U(E,w.STORAGE),x=e.createBuffer({size:8,usage:w.STORAGE|w.COPY_SRC}),f=e.createShaderModule({code:`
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
const sides=${d};
const row=${c};
const layers=${y};
const PI=3.14159265;
fn eye(q:vec3f)->vec3f{
  let s=sin(lens.yaw);let c=cos(lens.yaw);
  return vec3f(c*q.x+s*q.z,q.y,c*q.z-s*q.x);
}
fn project(q:vec3f)->vec4f{
  ${l?`let scale=min(2.68,lens.aspect*4.);
  return vec4f((q.x-.055*cos(lens.yaw))*scale/lens.aspect,(q.y+.151)*scale,.5-q.z,1.);`:`
  let zoom=min(4.91,lens.aspect*9.);
  return vec4f(q.x*zoom/lens.aspect,(q.y+.008)*zoom,.5-q.z,1);`}
}
${l}
fn cubic(a:vec3f,b:vec3f,c:vec3f,d:vec3f,t:f32)->vec3f{
  return b+.5*t*((c-a)+t*((2.*a-5.*b+4.*c-d)+t*(3.*(b-c)+d-a)));
}
fn slice(i:i32,ring:i32,a:f32)->vec3f{
  let start=clamp(i,0,layers)*row;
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
@vertex fn surface(@location(0) v:vec4f)->Vertex{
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
${be}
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
  let a=section(i32(k));let b=section(i32(k)+1);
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
}`}),v=(await f.getCompilationInfo()).messages.filter(r=>r.type==="error");if(v.length)throw Error(v.map(r=>r.lineNum+" "+r.message).join(`
`));let m=[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}],C=[i.positions,k,p];l&&(m.push({binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}),C.push(i.hinge));let S=e.createBindGroupLayout({entries:m}),N=e.createBindGroup({layout:S,entries:m.map(({binding:r},o)=>({binding:r,resource:{buffer:C[o]}}))}),_=e.createPipelineLayout({bindGroupLayouts:[S]}),F=(r,o,g,a)=>e.createRenderPipelineAsync({layout:_,vertex:{module:f,entryPoint:r,buffers:g?[g]:[]},fragment:{module:f,entryPoint:o,targets:[{format:t,blend:a}]},depthStencil:{format:"depth24plus",depthWriteEnabled:!a,depthCompare:"less"}}),A={srcFactor:"one",dstFactor:"one"},[u,z,I,T,Y,$]=await Promise.all([F("surface","shade",{arrayStride:16,attributes:[{format:"float32x4",offset:0,shaderLocation:0}]}),F("bound","march",null),F("splat","density",null,{color:A,alpha:A}),F("tet","colour",null),e.createComputePipelineAsync({layout:"auto",compute:{module:f,entryPoint:"extremes"}}),l?F("fixture","finishPart",null):null]),O=e.createBindGroup({layout:Y.getBindGroupLayout(0),entries:[[0,i.positions],[2,p],[3,x]].map(([r,o])=>({binding:r,resource:{buffer:o}}))}),G=[],R=[];function V(r,o,g){let a=G.length/4;for(let B=0;B<=r;B++)for(let L=0;L<=o;L++){let q=G.length/4;G.push(...g(B/r,L/o)),B&&L&&R.push(q,q-1,q-o-2,q,q-o-2,q-o-1)}return a}V(112,96,(r,o)=>[r,o,1,0]),V(96,96,(r,o)=>[r,o,2,1]);for(let r of[0,1])V(1,96,(o,g)=>[r,g,1+o,2]),V(96,1,(o,g)=>[o,r,1+g,2]),V(112,1,(o,g)=>[o,r,g,0]);let W=R.length;V(48,24,(r,o)=>[r,o,0,3]);function U(r,o){let g=e.createBuffer({size:r.byteLength,usage:o|w.COPY_DST});return e.queue.writeBuffer(g,0,r),g}let D=U(new Float32Array(G),w.VERTEX),H=U(new Uint32Array(R),w.INDEX);function n(r,o){let g=r.beginComputePass();g.setPipeline(Y),g.setBindGroup(0,O),g.dispatchWorkgroups(1),g.end(),r.copyBufferToBuffer(x,0,o,16,8)}function b(r,o,g,a,B,L=0){e.queue.writeBuffer(k,0,new Float32Array([o,g,a,L,...B])),r.setBindGroup(0,N),r.setPipeline(u),r.setVertexBuffer(0,D),r.setIndexBuffer(H,"uint32"),a<2&&r.drawIndexed(W),B[3]&&r.drawIndexed(R.length-W,1,W),$&&(r.setPipeline($),r.draw(720,12+s.sides+1+7)),a===3&&(r.setPipeline(z),r.draw(6,y)),a===2&&(r.setPipeline(I),r.draw(6,s.tets.length)),a===4&&(r.setPipeline(T),r.draw(12,s.tets.length))}return{draw:b,sample:n}}var j=e=>document.getElementById(e),M=j("specimen"),ae=j("note"),ee=j("view"),X=new URLSearchParams(location.search),oe=!1;function te(e){oe=!0,ae.hidden=!1,ae.textContent=e.message,M.dataset.failed="true"}async function Be(){let e=await navigator.gpu?.requestAdapter();if(!e)throw Error("This test requires WebGPU. Enable hardware acceleration in current Chrome or Edge.");let t=await e.requestDevice();t.onuncapturederror=n=>te(n.error),t.lost.then(()=>te(Error("Device lost. Reload to restart.")));let i=M.getContext("webgpu"),s=navigator.gpu.getPreferredCanvasFormat();i.configure({device:t,format:s,alphaMode:"premultiplied"});let l=X.get("solver")==="avbd",d=ge(),y=await me(t,d,{iterations:5,spectralRadius:l?0:.85,avbd:l?{contacts:!0}:null,island:X.get("island")!=="0"}),c=await xe(t,y,d.tip),w=await we(t,s,y,d),k=t.createBuffer({size:24,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),E,P=!1,h=!0,p=!1,x=-.28,f=0,v=0,m=0,C=0,S=0;new ResizeObserver(()=>{let n=Math.min(devicePixelRatio,1.6,1600/Math.max(M.clientWidth,M.clientHeight));M.width=Math.max(1,Math.round(M.clientWidth*n)),M.height=Math.max(1,Math.round(M.clientHeight*n)),E?.destroy(),E=t.createTexture({size:[M.width,M.height],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT}),h=!0}).observe(M);let N=["cutaway","fat","splats","sdf","volume"];ee.selectedIndex=Math.max(0,N.indexOf(X.get("view"))),ee.onchange=()=>{let n=new URL(location.href);n.searchParams.set("view",N[ee.selectedIndex]),j("legend").hidden=ee.selectedIndex!==4,history.replaceState(null,"",n),h=!0},ee.onchange();let _=j("drive"),F=j("press"),A=!1,u=!1,z=0,I=t.createBuffer({size:1920,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC}),T=[6,15,30].includes(+X.get("travel"))?+X.get("travel"):0;T&&t.queue.writeBuffer(I,0,new Float32Array(Array.from({length:120},(n,b)=>ie(b,T).probe).flat())),j("travel").value=T,j("travel").onchange=()=>{let n=new URL(location.href);n.searchParams.set("travel",j("travel").value),location.replace(n)};let Y=j("method");Y.value=l?"avbd":"vbd",Y.onchange=()=>{let n=new URL(location.href);n.searchParams.set("solver",Y.value),n.searchParams.set("drive",_.value),n.searchParams.set("press",F.value),n.searchParams.set("hold",p?"1":"0"),n.searchParams.delete("tick"),A&&P&&f>0&&n.searchParams.set("tick",f),location.replace(n)};function $(){j("setting").value=_.value+(p?" mm":"%"),j("depth").value=+F.value?F.value+" mm":"Off"}function O(n,b){p=n,j("label").textContent=n?"Target length":"Fibre shortening",j("hold").setAttribute("aria-pressed",String(n)),_.min=n?246:0,_.max=n?300:36,_.value=b,$(),h=!0}j("contract").onclick=()=>O(!1,32),j("release").onclick=()=>O(!1,0),j("hold").onclick=()=>O(!p,p?18:260);let G=X.get("hold")==="1";F.value=X.get("press")??0,O(G,X.get("drive")??(G?260:18)),_.oninput=F.oninput=()=>{$(),h=!0};let R;M.onpointerdown=n=>{M.setPointerCapture(n.pointerId),R=n.clientX},M.onpointermove=n=>{M.hasPointerCapture(n.pointerId)&&(x+=.009*(n.clientX-R),R=n.clientX,h=!0)};function V(n){P=n,j("pause").textContent=P?"Resume":"Pause",v=0,h=!0,j("step").hidden=!P,A&&W()}function W(){let n=new URL(location.href);P&&f&&f<=720?n.searchParams.set("tick",f):n.searchParams.delete("tick"),history.replaceState(null,"",n)}j("pause").onclick=()=>{A&&f===720&&U(!0),z=0,V(!P)},j("step").onclick=()=>{A&&f===720&&U(!0),u=!0,h=!0};function U(n){A=n,y.reset(),c.reset(),F.value=0,f=m=v=S=z=0,x=-.28,O(!1,18),u=!1,j("cycle").setAttribute("aria-pressed",String(n)),j("cycle").textContent=n?"End test":"Load test",j("phase").hidden=!n,j("pathLabel").style.display=n?"flex":"none",document.body.classList.toggle("testing",n);let b=new URL(location.href);for(let r of["tick","drive","press","hold","test"])b.searchParams.delete(r);n&&b.searchParams.set("test","cycle"),history.replaceState(null,"",b)}if(j("reset").onclick=()=>U(!1),j("cycle").onclick=()=>{U(!A),V(!1)},X.get("test")==="cycle"){U(!0);let n=Number(X.get("tick"));Number.isInteger(n)&&n>0&&n<=720&&(z=n)}async function D(n){await k.mapAsync(GPUMapMode.READ);let[b,r,,,o,g]=new Float32Array(k.getMappedRange());if(k.unmap(),![r,o,g].every(Number.isFinite))throw Error("Lost finite tissue positions.");j("range").value=(100*o).toFixed(1)+"\u2013"+(100*g).toFixed(1)+"%",j("length").value=(r*1e3).toFixed(1)+" mm",j("effort").value=(b*100).toFixed(1)+"%",j("time").value=(n*y.dt).toFixed(2)+" s",M.dataset.sampled=n,M.dataset.length=r}function H(n){if(oe||(requestAnimationFrame(H),!E||C>=2||document.hidden))return;P||(m=Math.min(4,m+(v?(n-v)/1e3/y.dt:1))),v=n;let b=P?Number(u):Math.floor(m);if(A&&(b=Math.min(b,30-f%30,z?z-f:1/0)),!h&&!b)return;P||(m-=b),u=!1;let r=t.createCommandEncoder(),o=A?ie(Math.max(0,f+b-1),T):{probe:+F.value?[.082-F.value*.001,-.008,0,.035]:[0,0,0,0],penalty:900};if(y.drive(o),A){if(_.value=o.shortening*100,F.value=o.probe[3]?18:0,$(),T)for(let L=0;L<b;L++)y.encodeProbe(r,I,16*((f+L)%120)),y.encode(r);else b&&y.encode(r,b);c.measureDirect(r,o.shortening),j("phase").textContent="Step "+(f+b)+" \xB7 "+(o.shortening?"36% shortening":"Relax")+(o.probe[3]?" \xB7 "+Math.max(0,82-1e3*o.probe[0]).toFixed(1)+" mm":" \xB7 Probe off")}else c.target(p?0:_.value*.01,p?_.value*.001:.26,p),c.encode(r,b);f+=b,A&&(f===z||f===720)&&b?(z=0,V(!0)):A&&P&&b&&W();let g=r.beginRenderPass({colorAttachments:[{view:i.getCurrentTexture().createView(),clearValue:[0,0,0,0],loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:E.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"discard"}});w.draw(g,M.width/M.height,x,ee.selectedIndex,o.probe),g.end();let a=(h||n>S)&&k.mapState==="unmapped";a&&(r.copyBufferToBuffer(c.sensor,0,k,0,16),w.sample(r,k)),t.queue.submit([r.finish()]),a&&(S=n+125,D(f).catch(te)),h=P&&!a,C++;let B=f;t.queue.onSubmittedWorkDone().then(()=>{C--,oe||(ae.hidden=!0,M.dataset.ticks=B)})}requestAnimationFrame(H)}Be().catch(te);
