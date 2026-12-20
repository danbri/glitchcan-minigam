var ne=(e,t)=>e.map((n,a)=>n-t[a]),je=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],ae=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],fe=e=>e?.length===3&&e.every(Number.isFinite);function ue(e,t={}){let{points:n,tets:a,materials:o=[],fixed:m=[],addedMass:h=[]}=e,s=n.length,g=c=>Number.isInteger(c)&&c>=0&&c<s;if(!s||!a.length||!n.every(fe)||!m.every(g))throw Error("Invalid VBD nodes");let x=new Set(m),q=n.map(()=>new Set),F=n.map(()=>[]),y=new Float64Array(s),u=new Float32Array(20*a.length),d=new Uint32Array(u.buffer),b=0;a.forEach((c,j)=>{if(c.length!==4||!c.every(g))throw Error("Invalid tet "+j);let[A,$,p,N]=c.map(w=>n[w]),D=ne($,A),M=ne(p,A),H=ne(N,A),T=[ae(M,H),ae(H,D),ae(D,M)],W=je(D,T[0]),U=Math.abs(W)/6;if(!(U>1e-15))throw Error("Degenerate rest tet "+j);b+=U;let{mu:L,lambda:V,rho:Y,kd:O=0,fibre:i=[0,1,0],strength:f=0}={...t,...o[j]};if(![L,V,Y,O,f].every(Number.isFinite)||L<=0||V<=0||Y<=0||O<0||f<0||!fe(i)||!Math.hypot(...i))throw Error("Invalid material "+j);d.set(c,20*j),T.forEach((w,r)=>u.set([...w.map(k=>k/W),[U*L,U*V,O][r]],20*j+4+4*r)),u.set([...i.map(w=>w/Math.hypot(...i)),f*U],20*j+16),c.forEach((w,r)=>{y[w]+=Y*U/4,F[w].push(4*j+r);for(let k of c)k!==w&&q[w].add(k)})});let l=new Int32Array(s).fill(-1),v=[],B=n.map((c,j)=>j).filter(c=>!x.has(c));B.sort((c,j)=>q[j].size-q[c].size);for(let c of B){let j=new Set(Array.from(q[c],$=>l[$])),A=0;for(;j.has(A);)A++;l[c]=A,(v[A]??=[]).push(c)}let _=new Float32Array(s*4),P=new Uint32Array(s*4),E=new Uint32Array(4*a.length),I=0,R=v.flat();for(let c=0;c<s;c++){let j=h[c]??0;if(!y[c]||!Number.isFinite(j)||j<0)throw Error("Invalid mass at vertex "+c);y[c]+=j,_.set([...n[c],x.has(c)?0:y[c]],4*c),P.set([I,F[c].length,R[c]??0,0],4*c),E.set(F[c],I),I+=F[c].length}return{vertices:_,index:P,edges:E,elements:u,colors:v,volume:b,mass:y}}var pe=`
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
`;var Fe=`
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
`,de=(e,t)=>`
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
${e?pe:Fe}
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
`;function ve(e,t,n,a,o){let m=0,h=e.map(s=>{let g=m;return m+=s.length,g});return`
const starts=array<u32,${h.length+1}>(${[...h,m].map(s=>s+"u")});
const weights=array<f32,${t.length}>(${t.map(s=>s.toExponential(10))});
@compute @workgroup_size(64)
fn island(@builtin(local_invocation_index) lane:u32){
  for(var k=0u;k<${t.length}u;k++){
    for(var c=0u;c<${h.length}u;c++){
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
    ${n?`for(var i=lane;i<arrayLength(&x);i+=64u){
      if(x[i].w>0.){extrapolate(i,weights[k]);}
    }
    storageBarrier();`:""}
    ${o?`if(lane==0u){solveHinge(false);}
    storageBarrier();`:""}
    ${a?`for(var j=lane;j<arrayLength(&tets);j+=64u){updateVolume(j);}
    storageBarrier();`:""}
  }
}
`}function me({mode:e="hard",alpha:t=.95,gamma:n=.99,start:a=1,beta:o=1}={}){if(!["hard","finite"].includes(e)||![t,n,a,o].every(Number.isFinite)||t<0||t>1||n<0||n>=1||a<=0||a>1||o<0)throw Error("Invalid AVBD volume parameters");return{mode:e,alpha:t,gamma:n,start:a,beta:o}}function he(e){if(!e)return`
fn bulk(j:u32,J:f32,nominal:f32)->vec2f{return vec2f(nominal*(J-1.),nominal);}
`;let{mode:t,alpha:n,gamma:a,start:o,beta:m}=e;return`
const hard=${t==="hard"};
const alpha:f32=${n.toExponential(10)};
const gamma:f32=${a.toExponential(10)};
const initial:f32=${o.toExponential(10)};
const beta:f32=${m.toExponential(10)};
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
`}function ge(e,t){let{pivot:n=[-.032,-.206,0],offset:a=.048,angle:o=-1.06,lower:m=-1.57,upper:h=.9,first:s=e.tip,count:g=e.sides+1,stiffness:x=3500,length:q=.24,mass:F=.12,drag:y=.019}=t;if(![a,o,m,h,x,q,F,y].every(Number.isFinite)||n?.length!==3||!n.every(Number.isFinite)||!Number.isInteger(s)||s<0||!Number.isInteger(g)||g<1||s+g>e.points.length||m>=h||o<m||o>h||q<=0||F<=0||x<=0||y<0||a<0||a>q)throw Error("Invalid tendon or hinge");let u=new Float32Array(20+g);u.set([o,0,o,o],0),u.set([...n,a,q,F,y,x/g,m,h],8),new Uint32Array(u.buffer).set([s,g],18);for(let d=0;d<g;d++){let[b,l,v]=e.points[s+d];if(u[20+d]=Math.hypot(b-n[0]-a*Math.cos(o),l-n[1]-a*Math.sin(o),v-n[2]),!(u[20+d]>1e-6))throw Error("Degenerate tendon")}return u}var oe=`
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
`;function xe(e){return`
${oe}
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
`}async function ye(e,t,n={}){let{dt:a=1/120,iterations:o=5,spectralRadius:m=0,initialVelocity:h=[0,0,0]}=n;if(!Number.isFinite(a)||a<=0||!Number.isInteger(o)||o<1||o>512||!(m>=0&&m<1))throw Error("Invalid VBD integration parameters");let s=n.avbd?me(n.avbd):null;if(s&&m)throw Error("AVBD requires spectralRadius=0 to avoid unstable dual updates");let{vertices:g,index:x,edges:q,elements:F,colors:y,mass:u,volume:d}=ue(t,n),b=g.length/4,l=GPUBufferUsage,v=new Float32Array(24*b);for(let r=0;r<b;r++)g[4*r+3]&&(v.set(h,24*r+8),v.set(h,24*r+12));let B=e.limits.minUniformBufferOffsetAlignment,_=new ArrayBuffer(B*(y.length+o+1)),P=[],E=0,I=1;y.forEach((r,k)=>{if(new Uint32Array(_,B*k,1)[0]=E,E+=r.length,r.length>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches")});for(let r=0;r<o;r++)r>0&&(I=r===1?2/(2-m**2):4/(4-m**2*I)),P.push(I),new Float32Array(_,B*(y.length+r),2)[1]=I;let R=n.island===!0&&b<=1024&&y.length>0,c=Math.ceil(t.tets.length/64);if(s&&c>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches");let j=n.avbd?.contacts===!0,A=n.hinge?ge(t,n.hinge):null,$=7+ +!!s+Number(j),p=de(j,A)+he(s)+(A?xe($):"")+(R?ve(y,P,m>0,s,A):""),N=e.createShaderModule({label:"Vertex block descent",code:p}),D=(await N.getCompilationInfo()).messages.filter(r=>r.type==="error");if(D.length)throw Error(D.map(r=>r.lineNum+" "+r.message).join(`
`));let M=["storage","storage","read-only-storage","read-only-storage","read-only-storage","uniform","uniform"],H=[g,v,F,x,q,new Float32Array(16),_];s&&(M.push("storage"),H.push(new Float32Array(3*t.tets.length)),j&&(M.push("storage"),H.push(new Float32Array(8*b)))),A&&(M.push("storage"),H.push(A));let T=e.createBindGroupLayout({entries:M.map((r,k)=>({binding:k,visibility:GPUShaderStage.COMPUTE,buffer:{type:r,hasDynamicOffset:k===6}}))}),W=e.createPipelineLayout({bindGroupLayouts:[T]}),U=R?["predict","island","finish"]:["predict","relax","finish","accelerate"];s&&U.push(...R?["warm"]:["warm","dual"]),A&&!R&&U.push("hingeSweep");let L=Object.fromEntries(await Promise.all(U.map(async r=>[r,await e.createComputePipelineAsync({layout:W,compute:{module:N,entryPoint:r}})]))),V=H.map((r,k)=>{let G=(M[k]==="uniform"?l.UNIFORM:l.STORAGE)|l.COPY_DST|(k<2||k===$?l.COPY_SRC:0),z=e.createBuffer({size:r.byteLength,usage:G});return e.queue.writeBuffer(z,0,r),z}),Y=e.createBindGroup({layout:T,entries:V.map((r,k)=>({binding:k,resource:{buffer:r,size:k===6?8:r.size}}))}),O=new Float32Array(16);function i({gravity:r=n.gravity??[0,-9.81,0],floor:k=-1e3,penalty:G=3500,friction:z=.45,epsilon:Q=.02,probe:ee=[0,0,0,0],shortening:J=0,payload:Z=0}={}){if(O.set(r),O[3]=a,O.set([k,G,z,Q],4),O.set(ee,8),O[12]=J,O[13]=Z,!O.every(Number.isFinite)||r.length!==3||ee.length!==4||ee[3]<0||Q<=0||z<0||G<0||J<0||J>=1||Z<0)throw Error("Invalid VBD drive");e.queue.writeBuffer(V[5],0,O)}i();function f(r,k,G=0){r.copyBufferToBuffer(k,G,V[5],32,16)}function w(r,k=1,G=null){G&&r.copyBufferToBuffer(G,0,V[5],48,4);let z=r.beginComputePass(),Q=Math.ceil(b/64);z.setBindGroup(0,Y,[0]);for(let ee=0;ee<k;ee++){if(s&&(z.setPipeline(L.warm),z.dispatchWorkgroups(c)),z.setPipeline(L.predict),z.dispatchWorkgroups(Q),R)z.setPipeline(L.island),z.dispatchWorkgroups(1);else for(let J=0;J<o;J++){z.setPipeline(L.relax);for(let Z=0;Z<y.length;Z++)z.setBindGroup(0,Y,[Z*B]),z.dispatchWorkgroups(y[Z].length);m&&(z.setPipeline(L.accelerate),z.setBindGroup(0,Y,[(y.length+J)*B]),z.dispatchWorkgroups(Q)),A&&(z.setPipeline(L.hingeSweep),z.dispatchWorkgroups(1)),s&&(z.setPipeline(L.dual),z.dispatchWorkgroups(c))}z.setPipeline(L.finish),z.dispatchWorkgroups(Q)}z.end()}return{positions:V[0],history:V[1],colors:y,mass:u,volume:d,dt:a,iterations:o,fused:R,drive:i,encode:w,encodeProbe:f,hinge:A?V[$]:null,reset(){e.queue.writeBuffer(V[0],0,g),e.queue.writeBuffer(V[1],0,v),s&&e.queue.writeBuffer(V[7],0,H[7]),j&&e.queue.writeBuffer(V[8],0,H[8]),A&&e.queue.writeBuffer(V[$],0,A)},destroy(){for(let r of V)r.destroy()}}}function be({layers:e=12,sides:t=12,load:n=.18}={}){if(!Number.isInteger(t)||t<6||t%2||!Number.isInteger(e)||e<6||!Number.isFinite(n)||n<0)throw Error("Invalid VBD specimen");let a=[],o=[],m=[],h=[],s=[],g=[],x=1+2*t,q=.286,F={rho:1060,mu:6500,lambda:45e3,kd:12e-5,strength:54e3},y={rho:1110,mu:48e3,lambda:135e3,kd:12e-5},u={rho:920,mu:1800,lambda:21e3,kd:2e-4},d=(l,v,B)=>l*x+(B-1)*t+(v+t)%t+1;for(let l=0;l<=e;l++){let v=l/e,B=.143-q*v,_=Math.pow(Math.sin(v*Math.PI),1.48)*(1.13-.34*v);a.push([0,B,0]);for(let P of[1,2]){let E=.012+.025*_+(P===2?.005+.005*_:0);for(let I=0;I<t;I++){let R=2*Math.PI*I/t;a.push([E*Math.cos(R),B,.9*E*Math.sin(R)])}}for(let P=0;P<x;P++)l||o.push(P),m.push(l===e?n/x:0)}function b(l,v){let[B,_,P]=l.sort((E,I)=>E-I);h.push([B,_,P,P+x],[B,_,_+x,P+x],[B,B+x,_+x,P+x]);for(let E=0;E<3;E++)s.push([F,u,y][v]),g.push(v)}for(let l=0;l<e;l++)for(let v=0;v<t;v++){let B=d(l,v,1),_=d(l,v+1,1),P=d(l,v,2),E=d(l,v+1,2);b([l*x,B,_],l===0||l===e-1?2:0),b([B,_,E],1),b([B,P,E],1)}return{points:a,tets:h,fixed:o,addedMass:m,materials:s,kinds:g,tip:e*x,row:x,layers:e,sides:t,index:d}}function we(e,t=e.points.flat()){return e.tets.map(([n,a,o,m])=>{let h=l=>[0,1,2].map(v=>t[3*l+v]-t[3*n+v]),[s,g,x]=h(a),[q,F,y]=h(o),[u,d,b]=h(m);return(s*(F*b-y*d)+g*(y*u-q*b)+x*(q*d-F*u))/6})}function ze(e,t){return Ee(e,t,0,!0)}async function Ee(e,t,n,a){let o=GPUBufferUsage,m=e.createBuffer({size:16,usage:o.STORAGE|o.COPY_DST|o.COPY_SRC}),h=e.createBuffer({size:16,usage:o.UNIFORM|o.COPY_DST}),s=e.createShaderModule({code:`
@group(0) @binding(0) var<storage,read> x:array<vec4f>;
@group(0) @binding(1) var<storage,read_write> signal:vec4f;
@group(0) @binding(2) var<uniform> drive:vec4f;
@compute @workgroup_size(1)
fn sense(){
  ${a?`
  let d=x[0].x;
  let e=drive.y-d;
  let rate=x[0].y;
  let integral=clamp(signal.w+drive.w*.52*e,0.,.36);
  let effort=clamp(integral+.14*e-.016*rate,0.,.36);`:`
  let d=distance(x[0].xyz,x[${n}].xyz);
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
}`}),g=(await s.getCompilationInfo()).messages.filter(u=>u.type==="error");if(g.length)throw Error(g.map(u=>u.message).join(`
`));let x=await e.createComputePipelineAsync({layout:"auto",compute:{module:s,entryPoint:"sense"}}),q=e.createBindGroup({layout:x.getBindGroupLayout(0),entries:[a?t.hinge:t.positions,m,h].map((u,d)=>({binding:d,resource:{buffer:u}}))});function F(){e.queue.writeBuffer(m,0,new Float32Array([0,.286,0,0]))}function y(u){let d=u.beginComputePass();d.setPipeline(x),d.setBindGroup(0,q),d.dispatchWorkgroups(1),d.end()}return F(),{sensor:m,reset:F,measureDirect(u,d){e.queue.writeBuffer(h,0,new Float32Array([d,0,-1,t.dt])),y(u)},target(u,d,b){e.queue.writeBuffer(h,0,new Float32Array([u,d,+b,t.dt]))},encode(u,d){for(let b=0;b<d;b++)y(u),t.encode(u,1,m)},destroy(){m.destroy(),h.destroy()}}}var ke=`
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
`;async function qe(e,t,n,a,o=""){let{sides:m,layers:h,row:s}=a,g=GPUBufferUsage,x=e.createBuffer({size:32,usage:g.UNIFORM|g.COPY_DST}),q=new Uint32Array(a.tets.length*8),F=new Float32Array(q.buffer),y=we(a);a.tets.forEach((i,f)=>{q.set(i,8*f),q[8*f+4]=a.kinds[f],F[8*f+5]=1/(6*y[f])});let u=U(q,g.STORAGE),d=e.createBuffer({size:8,usage:g.STORAGE|g.COPY_SRC}),b=e.createShaderModule({code:`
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
const sides=${m};
const row=${s};
const layers=${h};
const PI=3.14159265;
fn eye(q:vec3f)->vec3f{
  let s=sin(lens.yaw);let c=cos(lens.yaw);
  return vec3f(c*q.x+s*q.z,q.y,c*q.z-s*q.x);
}
fn project(q:vec3f)->vec4f{
  ${o?`let scale=min(2.68,lens.aspect*4.);
  return vec4f((q.x-.055*cos(lens.yaw))*scale/lens.aspect,(q.y+.151)*scale,.5-q.z,1.);`:`
  let zoom=min(4.91,lens.aspect*9.);
  return vec4f(q.x*zoom/lens.aspect,(q.y+.008)*zoom,.5-q.z,1);`}
}
${o}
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
}`}),l=(await b.getCompilationInfo()).messages.filter(i=>i.type==="error");if(l.length)throw Error(l.map(i=>i.lineNum+" "+i.message).join(`
`));let v=[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}],B=[n.positions,x,u];o&&(v.push({binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}),B.push(n.hinge));let _=e.createBindGroupLayout({entries:v}),P=e.createBindGroup({layout:_,entries:v.map(({binding:i},f)=>({binding:i,resource:{buffer:B[f]}}))}),E=e.createPipelineLayout({bindGroupLayouts:[_]}),I=(i,f,w,r)=>e.createRenderPipelineAsync({layout:E,vertex:{module:b,entryPoint:i,buffers:w?[w]:[]},fragment:{module:b,entryPoint:f,targets:[{format:t,blend:r}]},depthStencil:{format:"depth24plus",depthWriteEnabled:!r,depthCompare:"less"}}),R={srcFactor:"one",dstFactor:"one"},[c,j,A,$,p,N]=await Promise.all([I("surface","shade",{arrayStride:16,attributes:[{format:"float32x4",offset:0,shaderLocation:0}]}),I("bound","march",null),I("splat","density",null,{color:R,alpha:R}),I("tet","colour",null),e.createComputePipelineAsync({layout:"auto",compute:{module:b,entryPoint:"extremes"}}),o?I("fixture","finishPart",null):null]),D=e.createBindGroup({layout:p.getBindGroupLayout(0),entries:[[0,n.positions],[2,u],[3,d]].map(([i,f])=>({binding:i,resource:{buffer:f}}))}),M=[],H=[];function T(i,f,w){let r=M.length/4;for(let k=0;k<=i;k++)for(let G=0;G<=f;G++){let z=M.length/4;M.push(...w(k/i,G/f)),k&&G&&H.push(z,z-1,z-f-2,z,z-f-2,z-f-1)}return r}T(112,96,(i,f)=>[i,f,1,0]),T(96,96,(i,f)=>[i,f,2,1]);for(let i of[0,1])T(1,96,(f,w)=>[i,w,1+f,2]),T(96,1,(f,w)=>[f,i,1+w,2]),T(112,1,(f,w)=>[f,i,w,0]);let W=H.length;T(48,24,(i,f)=>[i,f,0,3]);function U(i,f){let w=e.createBuffer({size:i.byteLength,usage:f|g.COPY_DST});return e.queue.writeBuffer(w,0,i),w}let L=U(new Float32Array(M),g.VERTEX),V=U(new Uint32Array(H),g.INDEX);function Y(i,f){let w=i.beginComputePass();w.setPipeline(p),w.setBindGroup(0,D),w.dispatchWorkgroups(1),w.end(),i.copyBufferToBuffer(d,0,f,16,8)}function O(i,f,w,r,k,G=0){e.queue.writeBuffer(x,0,new Float32Array([f,w,r,G,...k])),i.setBindGroup(0,P),i.setPipeline(c),i.setVertexBuffer(0,L),i.setIndexBuffer(V,"uint32"),r<2&&i.drawIndexed(W),k[3]&&i.drawIndexed(H.length-W,1,W),N&&(i.setPipeline(N),i.draw(720,12+a.sides+1+7)),r===3&&(i.setPipeline(j),i.draw(6,h)),r===2&&(i.setPipeline(A),i.draw(6,a.tets.length)),r===4&&(i.setPipeline($),i.draw(12,a.tets.length))}return{draw:O,sample:Y}}var Be=`
${oe}
@group(0) @binding(4) var<storage,read> joint:Hinge;
struct Bar {a:vec3f,b:vec3f,ra:f32,rb:f32,tint:vec3f}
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
`;var C=e=>document.getElementById(e),S=C("stage"),le=C("note"),te=C("pin"),K=C("mass"),re=C("view"),ce=new URL(location.href),X=ce.searchParams,Pe=["cutaway","fat","splats","sdf","volume"],se=["pull","rest","hold"];function ie(e){S.dataset.failed="true",le.textContent=e.message,le.hidden=!1}async function _e(){let e=await navigator.gpu?.requestAdapter();if(!e)throw Error("This experiment needs WebGPU. Enable hardware acceleration in Chrome or Edge.");let t=await e.requestDevice();t.onuncapturederror=p=>ie(p.error),t.lost.then(()=>ie(Error("Device lost. Reload to restart.")));let n=S.getContext("webgpu"),a=navigator.gpu.getPreferredCanvasFormat();n.configure({device:t,format:a,alphaMode:"premultiplied"}),["0","24","48"].includes(X.get("pin"))&&(te.value=X.get("pin"));let o=+te.value/1e3;K.value=X.get("load")??40,re.selectedIndex=Math.max(0,Pe.indexOf(X.get("view")));let m=be({load:0}),h=await ye(t,m,{hinge:{offset:o},island:!0,avbd:{contacts:!0}}),s=await ze(t,h),g=await qe(t,a,h,m,Be),x=t.createBuffer({size:36,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),q=0,F=0,y=0,u=0,d=0,b=!1,l=!0,v,B=-.19,_=0,P="rest",E=!0;function I(){X.set("view",Pe[re.selectedIndex]),X.set("load",K.value),X.set("pin",te.value),X.set("action",E?"pull":P),history.replaceState(null,"",ce)}function R(p){P=p==="hold"&&o===0?"pull":p,C("lockRow").hidden=P!=="hold",C("lock").checked=!1;for(let N of se)C(N).setAttribute("aria-pressed",String(P===N));l=!0}C("hold").disabled=!o;for(let p of se)C(p).onclick=()=>{E=!1,R(p),I()};function c(){h.reset(),s.reset(),q=F=y=d=0,l=!0;let p=X.get("action");E=!se.includes(p)||p==="pull",R(E?"rest":p)}c(),C("reset").onclick=()=>{c(),j(!1)};function j(p){b=p,C("pause").textContent=p?"Resume":"Pause",F=0,l=!0}C("pause").onclick=()=>j(!b),te.onchange=()=>{X.set("pin",te.value),X.set("load",K.value),location.replace(ce)},C("grams").value=K.value+" g",K.oninput=()=>{C("grams").value=K.value+" g",l=!0},K.onchange=I,re.onchange=()=>{I(),l=!0},new ResizeObserver(()=>{let p=Math.min(devicePixelRatio,1.7,1600/Math.max(1,S.clientWidth,S.clientHeight));S.width=Math.max(1,Math.round(S.clientWidth*p)),S.height=Math.max(1,Math.round(S.clientHeight*p)),v?.destroy(),v=t.createTexture({size:[S.width,S.height],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT}),l=!0}).observe(S),S.onpointerdown=p=>{S.setPointerCapture(p.pointerId),_=p.clientX},S.onpointermove=p=>{S.hasPointerCapture(p.pointerId)&&(B+=.009*(p.clientX-_),_=p.clientX,l=!0)};async function A(p){await x.mapAsync(GPUMapMode.READ);let[N,,,,D,M,H,T,W]=new Float32Array(x.getMappedRange());if(x.unmap(),![N,D,M,H,T,W].every(Number.isFinite))throw Error("Non-finite joint state");C("angle").value=(90+N*180/Math.PI).toFixed(1)+"\xB0",C("drive").value=(W*100).toFixed(1)+"%",C("force").value=D.toFixed(2)+" N",C("torque").value=M.toFixed(3)+" N\xB7m",C("gravity").value=(Math.abs(H)<5e-4?0:H).toFixed(3)+" N\xB7m",C("arm").value=(T*1e3).toFixed(1)+" mm",C("elapsed").textContent=(p*h.dt).toFixed(2)+" s",S.dataset.sampled=p}function $(p){if(S.dataset.failed||(requestAnimationFrame($),!v||u>=2||document.hidden))return;b||(y=Math.min(4,y+(F?(p-F)/1e3/h.dt:1))),F=p,E&&q>=90&&(E=!1,R("pull"));let N=b?0:Math.min(Math.floor(y),E?90-q:4);if(!l&&!N)return;y-=N;let D=t.createCommandEncoder(),M=K.value*.001;h.drive({payload:M}),s.target(P==="pull"?.32:0,-Math.PI/6,P==="hold"),P==="hold"&&C("lock").checked?N&&h.encode(D,N,s.sensor):s.encode(D,N),q+=N;let H=D.beginRenderPass({colorAttachments:[{view:n.getCurrentTexture().createView(),clearValue:[0,0,0,0],loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:v.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"discard"}});g.draw(H,S.width/S.height,B,re.selectedIndex,[0,0,0,0],M),H.end();let T=(l||p>d)&&x.mapState==="unmapped";T&&(D.copyBufferToBuffer(h.hinge,0,x,0,32),D.copyBufferToBuffer(s.sensor,0,x,32,4)),t.queue.submit([D.finish()]),T&&(d=p+90,A(q).catch(ie)),l=b&&!T,u++,t.queue.onSubmittedWorkDone().then(()=>{u--,S.dataset.failed||(le.hidden=!0)})}requestAnimationFrame($)}_e().catch(ie);
