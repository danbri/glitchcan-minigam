var xe=(e,t)=>e.map((i,r)=>i-t[r]),tt=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],ye=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],Be=e=>e?.length===3&&e.every(Number.isFinite);function je(e,t={}){let{points:i,tets:r,materials:n=[],fixed:u=[],addedMass:v=[]}=e,h=i.length,c=f=>Number.isInteger(f)&&f>=0&&f<h;if(!h||!r.length||!i.every(Be)||!u.every(c))throw Error("Invalid VBD nodes");let s=new Set(u),b=i.map(()=>new Set),k=i.map(()=>[]),P=new Float64Array(h),E=new Float32Array(20*r.length),g=new Uint32Array(E.buffer),m=0;r.forEach((f,x)=>{if(f.length!==4||!f.every(c))throw Error("Invalid tet "+x);let[T,q,J,F]=f.map(Y=>i[Y]),H=xe(q,T),L=xe(J,T),G=xe(F,T),S=[ye(L,G),ye(G,H),ye(H,L)],M=tt(H,S[0]),V=Math.abs(M)/6;if(!(V>1e-15))throw Error("Degenerate rest tet "+x);m+=V;let{mu:K,lambda:Q,rho:te,kd:W=0,fibre:U=[0,1,0],strength:ee=0}={...t,...n[x]};if(![K,Q,te,W,ee].every(Number.isFinite)||K<=0||Q<=0||te<=0||W<0||ee<0||!Be(U)||!Math.hypot(...U))throw Error("Invalid material "+x);g.set(f,20*x),S.forEach((Y,z)=>E.set([...Y.map(I=>I/M),[V*K,V*Q,W][z]],20*x+4+4*z)),E.set([...U.map(Y=>Y/Math.hypot(...U)),ee*V],20*x+16),f.forEach((Y,z)=>{P[Y]+=te*V/4,k[Y].push(4*x+z);for(let I of f)I!==Y&&b[Y].add(I)})});let o=new Int32Array(h).fill(-1),l=[],B=i.map((f,x)=>x).filter(f=>!s.has(f));B.sort((f,x)=>b[x].size-b[f].size);for(let f of B){let x=new Set(Array.from(b[f],q=>o[q])),T=0;for(;x.has(T);)T++;o[f]=T,(l[T]??=[]).push(f)}let j=new Float32Array(h*4),w=new Uint32Array(h*4),y=new Uint32Array(4*r.length),R=0,$=l.flat();for(let f=0;f<h;f++){let x=v[f]??0;if(!P[f]||!Number.isFinite(x)||x<0)throw Error("Invalid mass at vertex "+f);P[f]+=x,j.set([...i[f],s.has(f)?0:P[f]],4*f),w.set([R,k[f].length,$[f]??0,0],4*f),y.set(k[f],R),R+=k[f].length}if(e.dragArea!==void 0){if(e.dragArea.length!==h||!e.dragArea.every(x=>Number.isFinite(Math.fround(x))&&x>=0))throw Error("Invalid VBD drag area");let f=new Float32Array(w.buffer);for(let x=0;x<h;x++)f[4*x+3]=e.dragArea[x]}return{vertices:j,index:w,edges:y,elements:E,colors:l,volume:m,mass:P}}var qe=`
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
`;var rt=`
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
`,Pe=(e,t,i,r=1,n=!1)=>`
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
  shortening:f32,payload:f32,antagonist:f32${n?", wind:vec4f":""}
}
struct Phase { start:u32, omega:f32 }
@group(0) @binding(0) var<storage,read_write> x:array<vec4f>;
@group(0) @binding(1) var<storage,read_write> history:array<History>;
@group(0) @binding(2) var<storage,read> tets:array<Tet>;
@group(0) @binding(3) var<storage,read> nodes:array<vec4u>;
@group(0) @binding(4) var<storage,read> incident:array<u32>;
// Each independent island has its own dynamics. Tet connectivity,
// colours and material data remain local and shared by every copy.
const copies=${r}u;
${r>1?`@group(0) @binding(5) var<uniform> inputs:array<Parameters,copies>;
var<private> step:Parameters;
var<private> nodeBase:u32;
var<private> tetBase:u32;
fn beginCopy(b:u32){
  nodeBase=b*(arrayLength(&x)/copies);
  tetBase=b*arrayLength(&tets);
  step=inputs[b];
}`:`@group(0) @binding(5) var<uniform> step:Parameters;
const nodeBase=0u;
const tetBase=0u;
fn beginCopy(b:u32){}`}
@group(0) @binding(6) var<uniform> phase:Phase;
const I=mat3x3f(vec3f(1,0,0),vec3f(0,1,0),vec3f(0,0,1));
fn outer(v:vec3f)->mat3x3f{return mat3x3f(v*v.x,v*v.y,v*v.z);}
@compute @workgroup_size(64)
fn predict(@builtin(global_invocation_id) id:vec3u){
  beginCopy(id.y);
  let i=nodeBase+id.x;
  ${t?"if(i==0u){predictHinge();}":""}
  if(id.x>=arrayLength(&x)/copies||x[i].w==0.){return;}
  ${e?"warmContacts(i,x[i].xyz);":""}
  let g=step.gravity;let h=step.h;
  let v=history[i].speed.xyz;
  let scale=clamp(dot(v-history[i].prior.xyz,g)/(h*max(dot(g,g),1e-18)),0.,1.);
  let coast=x[i].xyz+h*v;
  ${n?"let first=history[i].start.w==0.;":""}
  history[i].start=x[i];
  ${n?`// Freeze the speed factor of quadratic drag for this tick, but
  // solve the remaining velocity difference implicitly in applyBlock.
  let drag=.5*step.wind.w*bitcast<f32>(nodes[id.x].w)*length(step.wind.xyz-v);`:""}
  history[i].inertial=vec4f(coast+h*h*g,${n?"drag":"0."});
  ${n?`// Include drag in the starting guess. Otherwise an unconstrained
  // translation creates artificial strain in the first colour and
  // AVBD can retain the resulting spurious pressure.
  let mixAir=h*drag/(x[i].w+h*drag);
  let dv=mix(h*g,step.wind.xyz-v,mixAir);
  let factor=clamp(dot(v-history[i].prior.xyz,dv)/max(dot(dv,dv),1e-18),0.,1.);
  let guess=v+select(factor,1.,first)*dv;
  x[i]=vec4f(x[i].xyz+h*guess,x[i].w);`:"x[i]=vec4f(coast+scale*h*h*g,x[i].w);"}
  history[i].previous=x[i];history[i].older=x[i];
}
// For an affine tet dF = dx_i g_i^T. det(F) is affine in this
// particular rank-one direction. Its local second derivative vanishes.
struct Block {force:vec3f,h:mat3x3f}
fn deformation(e:Tet)->mat3x3f{
  let ids=e.id+vec4u(nodeBase);
  let p=x[ids.x].xyz;
  return mat3x3f(x[ids.y].xyz-p,x[ids.z].xyz-p,x[ids.w].xyz-p)*transpose(mat3x3f(e.a.xyz,e.b.xyz,e.c.xyz));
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
${e?qe:rt}
fn applyBlock(i:u32,change:vec3f,block:Block){
  let p=x[i];
  var c=contact(i,p.xyz,change);
  ${t?`let strandLoad=loadOnTissue(i,p.xyz);
  c.force+=strandLoad.force;c.h+=strandLoad.h;`:""}
  ${n?`let drag=history[i].inertial.w;
  c.force+=drag*(step.wind.xyz-change/step.h);
  c.h+=drag/step.h*I;`:""}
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
  beginCopy(id.y);
  let i=nodeBase+id.x;
  if(id.x>=arrayLength(&x)/copies||x[i].w==0.){return;}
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
  beginCopy(id.y);
  let i=nodeBase+id.x;
  ${t?"if(i==0u){solveHinge(true);}":""}
  if(id.x>=arrayLength(&x)/copies||x[i].w==0.){return;}
  history[i].prior=history[i].speed;
  history[i].speed=vec4f((x[i].xyz-history[i].start.xyz)/step.h,0.);
}
`;function Ie(e,t,i,r,n){let u=0,v=e.map(h=>{let c=u;return u+=h.length,c});return`
const starts=array<u32,${v.length+1}>(${[...v,u].map(h=>h+"u")});
const weights=array<f32,${t.length}>(${t.map(h=>h.toExponential(10))});
@compute @workgroup_size(64)
fn island(@builtin(local_invocation_index) lane:u32,@builtin(workgroup_id) group:vec3u){
  beginCopy(group.y);
  for(var k=0u;k<${t.length}u;k++){
    for(var c=0u;c<${v.length}u;c++){
      for(var j=starts[c]+lane;j<starts[c+1u];j+=64u){
        let local=nodes[j].z;
        let i=nodeBase+local;
        let node=nodes[local];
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
    ${i?`for(var i=nodeBase+lane;i<nodeBase+arrayLength(&x)/copies;i+=64u){
      if(x[i].w>0.){extrapolate(i,weights[k]);}
    }
    storageBarrier();`:""}
    ${n?`if(lane==0u){solveHinge(false);}
    storageBarrier();`:""}
    ${r?`for(var j=lane;j<arrayLength(&tets);j+=64u){updateVolume(j);}
    storageBarrier();`:""}
  }
}
`}function Ae({mode:e="hard",alpha:t=.95,gamma:i=.99,start:r=1,beta:n=1}={}){if(!["hard","finite"].includes(e)||![t,i,r,n].every(Number.isFinite)||t<0||t>1||i<0||i>=1||r<=0||r>1||n<0)throw Error("Invalid AVBD volume parameters");return{mode:e,alpha:t,gamma:i,start:r,beta:n}}function Fe(e){if(!e)return`
fn bulk(j:u32,J:f32,nominal:f32)->vec2f{return vec2f(nominal*(J-1.),nominal);}
`;let{mode:t,alpha:i,gamma:r,start:n,beta:u}=e;return`
const hard=${t==="hard"};
const alpha:f32=${i.toExponential(10)};
const gamma:f32=${r.toExponential(10)};
const initial:f32=${n.toExponential(10)};
const beta:f32=${u.toExponential(10)};
struct Volume { multiplier:f32, stiffness:f32, bias:f32 }
@group(0) @binding(7) var<storage,read_write> volumes:array<Volume>;

// Once per time step, before prediction. Read x_t even for pins.
// A finite constraint has zero bias and no Lagrange multiplier.
@compute @workgroup_size(64)
fn warm(@builtin(global_invocation_id) id:vec3u){
  beginCopy(id.y);
  let j=id.x;
  if(j>=arrayLength(&tets)){return;}
  let e=tets[j];let u=volumes[tetBase+j];
  let k=max(initial*e.b.w,gamma*u.stiffness);
  var bias=0.;
  if(hard){bias=alpha*(determinant(deformation(e))-1.);}
  volumes[tetBase+j]=Volume(alpha*gamma*u.multiplier,k,bias);
}

// Return the pressure coefficient and its derivative for one local
// block. The Hessian of the volume constraint itself is zero here.
fn bulk(j:u32,J:f32,nominal:f32)->vec2f{
  let u=volumes[tetBase+j];
  return vec2f(u.multiplier+u.stiffness*(J-1.-u.bias),u.stiffness);
}

// All colours have finished. Each tet has a single writer and sees the
// same final positions. No limit on the bilateral pressure multiplier.
fn updateVolume(j:u32){
  let e=tets[j];let u=volumes[tetBase+j];
  let C=determinant(deformation(e))-1.-u.bias;
  let k=u.stiffness+beta*e.b.w*abs(C);
  if(hard){
    volumes[tetBase+j]=Volume(u.multiplier+u.stiffness*C,k,u.bias);
  }else{
    volumes[tetBase+j]=Volume(0.,min(e.b.w,k),0.);
  }
}
@compute @workgroup_size(64)
fn dual(@builtin(global_invocation_id) id:vec3u){
  if(id.x<arrayLength(&tets)){updateVolume(id.x);}
}
`}function Ee(e,t=[0,0,0]){let i=new Float32Array(20);if(e==null)return i;let{position:r,velocity:n,radius:u,mass:v,restitution:h}=e;if(![r,n].every(c=>c?.length===3&&c.every(Number.isFinite))||![u,v,h].every(Number.isFinite)||u<=0||v<=0||h<0||h>1||(i.set(Array.from(r,(c,s)=>c-t[s])),i.set([u,...n,v,h],3),!i.every(Number.isFinite)||i[3]<=0||i[7]<=0))throw Error("Invalid free ball");return i}var Ce=`
  ball:vec4f,     // position and radius, zero when disabled
  flight:vec4f,   // velocity and mass
  material:vec4f, // restitution, integrated normal load, peak impulse, age
  strike:vec4f,   // time fraction (-1 for no event), J, angular impulse, incident vn
  normal:vec4f,   // shaft to ball, distance along shaft
`,Te=`
fn linkInertia()->f32{
  return (link.rod.y/3.+step.payload)*link.rod.x*link.rod.x;
}
// Advance along the predicted relative trajectory by at most the gap
// divided by a speed bound. The bound includes the speed of the tip.
// At most one impulsive event per step. Slow contacts use the reduced
// compliant block in ballLoad instead.
fn predictBall(q:vec4f)->f32{
  let h=step.h;
  let start=link.ball.xyz;
  let v=link.flight.xyz+h*step.gravity;
  let m=link.flight.w;
  link.ball=vec4f(start+h*v,link.ball.w);
  link.flight=vec4f(v,m);
  link.strike=vec4f(-1.,0.,0.,0.);
  link.material.w+=h;
  let omega=(clamp(q.x+h*q.y,link.limits.x,link.limits.y)-q.x)/h;
  let bound=length(v)+abs(omega)*link.rod.x;
  let radius=link.ball.w+link.shaft;
  var t=0.;
  for(var j=0u;j<32u;j++){
    let u=radial(q.x+omega*t);
    let c=start+v*t;
    let s=clamp(dot(c-link.pivot.xyz,u),0.,link.rod.x);
    let r=s*u;
    let d=c-(link.pivot.xyz+r);
    let dist=length(d);
    let gap=dist-radius;
    if(gap<1e-6){
      if(dist<1e-8){break;}
      let n=d/dist;
      let arm=cross(r,n).z;
      let vn=dot(v,n)-omega*arm;
      if(vn>=-.15){break;}
      let inertia=linkInertia();
      let impulse=-(1.+link.material.x)*vn/(1./m+arm*arm/inertia);
      let delta=n*(impulse/m);
      let moment=-arm*impulse;
      link.normal=vec4f(n,s);
      link.impact=vec4f(link.pivot.xyz+r,max(-gap,0.));
      link.strike=vec4f(t/h,impulse,moment,vn);
      link.flight=vec4f(v+delta,m);
      link.ball=vec4f(link.ball.xyz+(h-t)*delta,link.ball.w);
      // Only the post-impact part of the displacement enters the
      // angular inertial prediction. Restore the full velocity at finish.
      return (h-t)*moment/inertia;
    }
    if(gap>bound*(h-t)||bound<1e-8){break;}
    t+=gap/bound;
  }
  return 0.;
}
fn ballLoad(unit:vec3f,T:f32,report:bool)->vec2f{
  let h=step.h;
  let tau=-link.radius*T;
  if(link.strike.x>=0.){
    if(report){
      link.reaction=vec4f(T,tau,link.strike.y/h,link.strike.z/h);
    }
    return vec2f(0.);
  }
  // Eliminate the free ball displacement along the contact normal
  // from m*d\xB2/(2*h\xB2) + k*(gap-d)\xB2/2 at each angular iterate.
  let s=clamp(dot(link.ball.xyz-link.pivot.xyz,unit),0.,link.rod.x);
  let point=link.pivot.xyz+s*unit;
  let d=link.ball.xyz-point;
  let dist=length(d);
  let n=select(vec3f(-unit.y,unit.x,0.),d/max(dist,1e-9),dist>1e-9);
  let arm=cross(s*unit,n).z;
  let m=link.flight.w;
  let k=step.floor.y;
  let reduced=k*m/(m+k*h*h);
  let overlap=max(0.,link.shaft+link.ball.w-dist);
  let f=reduced*overlap;
  let torque=-arm*f;
  if(report){
    let delta=(h*f/m)*n;
    link.ball=vec4f(link.ball.xyz+h*delta,link.ball.w);
    link.flight=vec4f(link.flight.xyz+delta,m);
    link.normal=vec4f(n,s);
    link.strike=vec4f(-1.,f*h,torque*h,0.);
    link.reaction=vec4f(T,tau,f,torque);
    link.impact=vec4f(point,overlap-h*h*f/m);
  }
  return vec2f(torque,select(0.,reduced*arm*arm,overlap>0.));
}
fn finishBall(){
  let hit=link.strike;
  link.material.y+=hit.y;
  link.material.z=max(link.material.z,hit.y);
  let q=link.motion.x;
  if(hit.x>=0.&&q>link.limits.x&&q<link.limits.y){
    link.motion.y+=hit.x*hit.z/linkInertia();
  }
}
`;var ue=52;function Se(e,t,i=[0,0,0]){let r=t.pivot===void 0?[-.032,-.206,0]:Array.from(t.pivot??[],(o,l)=>Number.isFinite(o)?o-i[l]:NaN),{offset:n=.048,angle:u=-1.06,lower:v=-1.57,upper:h=.9,first:c=e.tip,count:s=e.sides+1,stiffness:b=3500,length:k=.24,mass:P=.12,drag:E=.019}=t;if(![n,u,v,h,b,k,P,E].every(Number.isFinite)||r.length!==3||!r.every(o=>Number.isFinite(Math.fround(o)))||!Number.isInteger(c)||c<0||!Number.isInteger(s)||s<1||c+s>e.points.length||v>=h||u<v||u>h||k<=0||P<=0||b<=0||E<0||n<0||n>k)throw Error("Invalid tendon or hinge");let g=t.extensor,m=new Float32Array(ue+(g?2:1)*s);m.set([u,0,u,u],0),m.set([...r,n,k,P,E,b/s,v,h],8),new Uint32Array(m.buffer).set([c,s],18);for(let o=0;o<s;o++){let[l,B,j]=e.points[c+o];if(m[ue+o]=Math.hypot(l-r[0]-n*Math.cos(u),B-r[1]-n*Math.sin(u),j-r[2]),!(m[ue+o]>1e-6))throw Error("Degenerate tendon")}if(g){let{first:o,radius:l,reference:B,split:j,shaft:w}=g;if(!Number.isInteger(o)||o<c+s||o+s>e.points.length||![l,B,w].every(Number.isFinite)||l<=0||l>k||B<v||B>h||v<=-Math.PI||w<=0||!Number.isInteger(j)||j<1||j>=e.tets.length)throw Error("Invalid extensor");new Uint32Array(m.buffer).set([o,j],20),m.set([l,w],22);for(let y=0;y<s;y++){let[R,$,f]=e.points[o+y],x=Math.hypot(R-r[0]+l,$-r[1],f-r[2]);m[ue+s+y]=x+l*(Math.PI+B)}}return m}var be=`
struct Hinge {
  motion:vec4f, // angle, angular velocity, start, inertial prediction
  sensed:vec4f, // total tension, tendon torque, gravity torque, signed arm
  pivot:vec4f,  // centre, insertion offset
  rod:vec4f,    // length, mass, angular damping, spring stiffness per strand
  limits:vec2f, first:u32, count:u32,
  rear:u32, split:u32, radius:f32, shaft:f32,
  reaction:vec4f, // rear tension and torque, contact force and torque
  impact:vec4f, // contact point on shaft and penetration
  ${Ce}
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
`,nt=`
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
`;function Ne(e,t){return`
${be}
@group(0) @binding(${e}) var<storage,read_write> link:Hinge;
${t?Te:""}
fn predictHinge(){
  let q=link.motion;
  var y=q.x+step.h*q.y;
  ${t?"if(link.ball.w>0.){y+=predictBall(q);}":""}
  link.motion=vec4f(clamp(y,link.limits.x,link.limits.y),q.y,q.x,y);
}
fn strand(i:u32,delta:vec3f)->Block{
  let ell=length(delta);
  if(ell<=link.rest[i]){return Block(vec3f(),mat3x3f());}
  let k=link.rod.w;let n=delta/ell;let s=link.rest[i]/ell;
  // Force on tissue is opposite the tensile force on the insertion.
  return Block(-k*(ell-link.rest[i])*n,k*((1.-s)*I+s*outer(n)));
}
${t?nt:""}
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
    ${t?"if(link.ball.w>0.){finishBall();}":""}
    link.sensed=vec4f(tension,tau,tauG,tau/max(tension,1e-12));
  }else{
    let residual=tau+tauG+otherTorque+inertia*(q.w-q.x)-damping*(q.x-q.z);
    link.motion.x=clamp(q.x+residual/H,link.limits.x,link.limits.y);
  }
}
@compute @workgroup_size(1)
fn hingeSweep(){solveHinge(false);}
`}async function _e(e,t,i={}){let{dt:r=1/120,copies:n=1,iterations:u=5,spectralRadius:v=0,initialVelocity:h=[0,0,0]}=i;if(!Number.isFinite(r)||r<=0||!Number.isInteger(u)||u<1||u>512||!(v>=0&&v<1))throw Error("Invalid VBD integration parameters");if(!Number.isSafeInteger(n)||n<1||n>1&&(!i.island||i.hinge))throw Error("VBD copies need independent islands without a hinge");let c=i.avbd?Ae(i.avbd):null;if(c&&v)throw Error("AVBD requires spectralRadius=0 to avoid unstable dual updates");let s=Array.from(i.worldOrigin??[0,0,0]);if(s.length!==3||!s.every(Number.isFinite))throw Error("Invalid VBD world origin");Object.freeze(s),s.some(a=>a!==0)&&(t={...t,points:t.points.map(a=>Array.from(a,(A,D)=>A-s[D]))});let{vertices:b,index:k,edges:P,elements:E,colors:g,mass:m,volume:o}=je(t,i),l=b.length/4,B=n>1,j=t.dragArea!==void 0,w=i.island===!0&&l<=1024&&g.length>0,y=j?20:16,R=Math.min(e.limits.maxStorageBufferBindingSize,e.limits.maxBufferSize);if(B&&(!w||n>e.limits.maxComputeWorkgroupsPerDimension||n*y*4>e.limits.maxUniformBufferBindingSize||n*Math.max(l*96,c?t.tets.length*12:0)>R))throw Error("VBD copies exceed the island or buffer limits");let $=GPUBufferUsage,f=new Float32Array(4*l*n),x=new Float32Array(24*l*n);for(let a=0;a<l;a++)b[4*a+3]&&(x.set(h,24*a+8),x.set(h,24*a+12));for(let a=0;a<n;a++)f.set(b,a*l*4),a&&x.copyWithin(a*l*24,0,l*24);let T=e.limits.minUniformBufferOffsetAlignment,q=new ArrayBuffer(T*(g.length+u+1)),J=[],F=0,H=1;g.forEach((a,A)=>{if(new Uint32Array(q,T*A,1)[0]=F,F+=a.length,a.length>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches")});for(let a=0;a<u;a++)a>0&&(H=a===1?2/(2-v**2):4/(4-v**2*H)),J.push(H),new Float32Array(q,T*(g.length+a),2)[1]=H;let L=Math.ceil(t.tets.length/64);if(c&&L>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches");let G=i.avbd?.contacts===!0,S=i.hinge?Se(t,i.hinge,s):null,M=7+ +!!c+Number(G),V=!!i.hinge?.extensor,K=Pe(G,S,V,n,j)+Fe(c)+(S?Ne(M,V):"")+(w?Ie(g,J,v>0,c,S):""),Q=e.createShaderModule({label:"Vertex block descent",code:K}),te=(await Q.getCompilationInfo()).messages.filter(a=>a.type==="error");if(te.length)throw Error(te.map(a=>a.lineNum+" "+a.message).join(`
`));let W=["storage","storage","read-only-storage","read-only-storage","read-only-storage","uniform","uniform"],U=[f,x,E,k,P,new Float32Array(y*n),q];c&&(W.push("storage"),U.push(new Float32Array(3*t.tets.length*n)),G&&(W.push("storage"),U.push(new Float32Array(8*l*n)))),S&&(W.push("storage"),U.push(S));let ee=e.createBindGroupLayout({entries:W.map((a,A)=>({binding:A,visibility:GPUShaderStage.COMPUTE,buffer:{type:a,hasDynamicOffset:A===6}}))}),Y=e.createPipelineLayout({bindGroupLayouts:[ee]}),z=w?["predict","island","finish"]:["predict","relax","finish","accelerate"];c&&z.push(...w?["warm"]:["warm","dual"]),S&&!w&&z.push("hingeSweep");let I=Object.fromEntries(await Promise.all(z.map(async a=>[a,await e.createComputePipelineAsync({layout:Y,compute:{module:Q,entryPoint:a}})]))),C=U.map((a,A)=>{let D=(W[A]==="uniform"?$.UNIFORM:$.STORAGE)|$.COPY_DST|(A<2||A===M?$.COPY_SRC:0),_=e.createBuffer({size:a.byteLength,usage:D});return e.queue.writeBuffer(_,0,a),_}),p=e.createBindGroup({layout:ee,entries:C.map((a,A)=>({binding:A,resource:{buffer:a,size:A===6?8:a.size}}))}),d=U[5];function N(a,{gravity:A=i.gravity??[0,-9.81,0],floor:D=s[1]-1e3,penalty:_=3500,friction:le=.45,epsilon:ce=.02,probe:ie=[...s,0],shortening:ae=0,payload:ze=0,antagonist:he=0,wind:me=[0,0,0],density:ge=1.225,dragScale:fe=1}={}){if(a.set(A),a[3]=r,a.set([D-s[1],_,le,ce],4),a.set([ie[0]-s[0],ie[1]-s[1],ie[2]-s[2],ie[3]],8),a[12]=ae,a[13]=ze,a[14]=he,me.length!==3||!Number.isFinite(ge)||ge<0||!Number.isFinite(fe)||fe<0||!j&&(fe!==1||me.some(et=>et!==0)))throw Error("Invalid VBD wind or missing drag area");if(j&&a.set([...me,ge*fe],16),!a.every(Number.isFinite)||A.length!==3||ie.length!==4||ie[3]<0||ce<=0||le<0||_<0||ae<0||ae>=1||ze<0||he<0||he>=1)throw Error("Invalid VBD drive")}function X(a){N(d.subarray(0,y),a);for(let A=1;A<n;A++)d.copyWithin(A*y,0,y);e.queue.writeBuffer(C[5],0,d)}function re(a,A=new Float32Array(y*n)){if(!(A instanceof Float32Array)||A.length!==y*n)throw Error("Invalid VBD drive storage");if(a.length!==n)throw Error("Expected one VBD drive per copy");for(let D=0;D<n;D++)N(A.subarray(D*y,(D+1)*y),a[D]);return A}function oe(a){e.queue.writeBuffer(C[5],0,re(a,d))}function Z(a,A,D=0){a.copyBufferToBuffer(A,D,C[5],0,d.byteLength)}X();function Ze(a,A,D=0){if(B)throw Error("Use driveAll for independent probes");a.copyBufferToBuffer(A,D,C[5],32,16)}function Qe(a,A=1,D=null){if(B&&D)throw Error("Use driveAll for independent actuators");D&&a.copyBufferToBuffer(D,0,C[5],48,4),V&&D&&a.copyBufferToBuffer(D,4,C[5],56,4);let _=a.beginComputePass(),le=Math.ceil(l/64);_.setBindGroup(0,p,[0]);for(let ce=0;ce<A;ce++){if(c&&(_.setPipeline(I.warm),_.dispatchWorkgroups(L,n)),_.setPipeline(I.predict),_.dispatchWorkgroups(le,n),w)_.setPipeline(I.island),_.dispatchWorkgroups(1,n);else for(let ie=0;ie<u;ie++){_.setPipeline(I.relax);for(let ae=0;ae<g.length;ae++)_.setBindGroup(0,p,[ae*T]),_.dispatchWorkgroups(g[ae].length);v&&(_.setPipeline(I.accelerate),_.setBindGroup(0,p,[(g.length+ie)*T]),_.dispatchWorkgroups(le,n)),S&&(_.setPipeline(I.hingeSweep),_.dispatchWorkgroups(1)),c&&(_.setPipeline(I.dual),_.dispatchWorkgroups(L,n))}_.setPipeline(I.finish),_.dispatchWorkgroups(le,n)}_.end()}return{origin:s,copies:n,verticesPerCopy:l,driveAll:oe,packDrives:re,encodeDrives:Z,driveWords:d.length,positions:C[0],history:C[1],colors:g,mass:m,volume:o,dt:r,iterations:u,fused:w,drive:X,encode:Qe,encodeProbe:Ze,hinge:S?C[M]:null,encodeGravity(a,A,D=0){if(B)throw Error("Use driveAll for independent gravity");a.copyBufferToBuffer(A,D,C[5],0,12)},launchBall(a){if(!V)throw Error("Free ball requires a paired hinge");e.queue.writeBuffer(C[M],128,Ee(a,s))},reset(){e.queue.writeBuffer(C[0],0,f),e.queue.writeBuffer(C[1],0,x),c&&e.queue.writeBuffer(C[7],0,U[7]),G&&e.queue.writeBuffer(C[8],0,U[8]),S&&e.queue.writeBuffer(C[M],0,S)},destroy(){for(let a of C)a.destroy()}}}function He({layers:e=12,sides:t=12,load:i=.18}={}){if(!Number.isInteger(t)||t<6||t%2||!Number.isInteger(e)||e<6||!Number.isFinite(i)||i<0)throw Error("Invalid VBD specimen");let r=[],n=[],u=[],v=[],h=[],c=[],s=1+2*t,b=.286,k={rho:1060,mu:6500,lambda:45e3,kd:12e-5,strength:54e3},P={rho:1110,mu:48e3,lambda:135e3,kd:12e-5},E={rho:920,mu:1800,lambda:21e3,kd:2e-4},g=(o,l,B)=>o*s+(B-1)*t+(l+t)%t+1;for(let o=0;o<=e;o++){let l=o/e,B=.143-b*l,j=Math.pow(Math.sin(l*Math.PI),1.48)*(1.13-.34*l);r.push([0,B,0]);for(let w of[1,2]){let y=.012+.025*j+(w===2?.005+.005*j:0);for(let R=0;R<t;R++){let $=2*Math.PI*R/t;r.push([y*Math.cos($),B,.9*y*Math.sin($)])}}for(let w=0;w<s;w++)o||n.push(w),u.push(o===e?i/s:0)}function m(o,l){let[B,j,w]=o.sort((y,R)=>y-R);v.push([B,j,w,w+s],[B,j,j+s,w+s],[B,B+s,j+s,w+s]);for(let y=0;y<3;y++)h.push([k,E,P][l]),c.push(l)}for(let o=0;o<e;o++)for(let l=0;l<t;l++){let B=g(o,l,1),j=g(o,l+1,1),w=g(o,l,2),y=g(o,l+1,2);m([o*s,B,j],o===0||o===e-1?2:0),m([B,j,y],1),m([B,w,y],1)}return{points:r,tets:v,fixed:n,addedMass:u,materials:h,kinds:c,tip:e*s,row:s,layers:e,sides:t,index:g}}function Me(e,t=e.points.flat()){return e.tets.map(([i,r,n,u])=>{let v=o=>[0,1,2].map(l=>t[3*o+l]-t[3*i+l]),[h,c,s]=v(r),[b,k,P]=v(n),[E,g,m]=v(u);return(h*(k*m-P*g)+c*(P*E-b*m)+s*(b*g-k*E))/6})}function Ve({layers:e=10,sides:t=8}={}){let i=He({layers:e,sides:t,load:0}),{row:r,tip:n}=i,u=i.points.length,v=[],h=[],c=[],s=[],b=[];for(let[P,E]of[.044,-.034].entries()){let g=P*u;for(let[m,o,l]of i.points)v.push([E+.71*m,o+.203,.8*l]);for(let m of i.fixed)h.push(g+m);for(let m of i.tets)c.push(m.map(o=>g+o));for(let m of i.materials)s.push(m.strength?{...m,strength:85e3}:m);b.push(...i.kinds)}let k={pivot:[0,0,0],angle:-1,lower:-1.57,upper:.72,length:.248,mass:.12,offset:.048,drag:.024,first:n,count:t+1,extensor:{first:u+n,radius:.026,reference:-.55,split:i.tets.length,shaft:.013}};return{points:v,fixed:h,tets:c,materials:s,kinds:b,tip:n,row:r,layers:e,sides:t,hinge:k}}function de(e){if(e==null)return[0,0,0,0];let t=e*Math.PI/180;return[.2*Math.sin(t),-.2*Math.cos(t),0,.036]}function $e(e,t=54){let i=Math.max(0,Math.min(1,(e+1)/t,(2*t+119-e)/t));return de(108-57*i*i*(3-2*i))}function De(e="tennis",t=0){if(e==="volley")return{position:[.231,.184,0],velocity:[-.16+t,-1.25,0],radius:.105,mass:.27,restitution:.7};if(e==="tennis")return{position:[.244,.195,0],velocity:[-.52+t,-1.32,0],radius:.0335,mass:.057,restitution:.75};throw Error("Unknown ball")}function Re(e,t){return at(e,t,0,!0,!0)}var ot=`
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
`;async function at(e,t,i,r,n=!1){let u=GPUBufferUsage,v=e.createBuffer({size:16,usage:u.STORAGE|u.COPY_DST|u.COPY_SRC}),h=e.createBuffer({size:16,usage:u.UNIFORM|u.COPY_DST}),c=e.createShaderModule({code:`
@group(0) @binding(0) var<storage,read> x:array<vec4f>;
@group(0) @binding(1) var<storage,read_write> signal:vec4f;
@group(0) @binding(2) var<uniform> drive:vec4f;
@compute @workgroup_size(1)
fn sense(){
  ${n?ot:r?`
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
  ${n?"":`
  let request=select(drive.x,effort,drive.z>0.);
  let activation=mix(signal.x,request,1.-exp(-drive.w/.047));
  signal=vec4f(activation,d,rate,select(activation,integral,drive.z>0.));`}
}`}),s=(await c.getCompilationInfo()).messages.filter(g=>g.type==="error");if(s.length)throw Error(s.map(g=>g.message).join(`
`));let b=await e.createComputePipelineAsync({layout:"auto",compute:{module:c,entryPoint:"sense"}}),k=e.createBindGroup({layout:b.getBindGroupLayout(0),entries:[r?t.hinge:t.positions,v,h].map((g,m)=>({binding:m,resource:{buffer:g}}))});function P(){e.queue.writeBuffer(v,0,new Float32Array([0,n?0:.286,0,0]))}function E(g){let m=g.beginComputePass();m.setPipeline(b),m.setBindGroup(0,k),m.dispatchWorkgroups(1),m.end()}return P(),{sensor:v,reset:P,encodeTarget(g,m,o=0){g.copyBufferToBuffer(m,o,h,4,4)},measureDirect(g,m){e.queue.writeBuffer(h,0,new Float32Array([m,0,-1,t.dt])),E(g)},target(g,m,o){e.queue.writeBuffer(h,0,new Float32Array([g,m,+o,t.dt]))},encode(g,m){for(let o=0;o<m;o++)E(g),t.encode(g,1,v)},destroy(){v.destroy(),h.destroy()}}}var Oe=`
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
`;var Ue=`
fn sports(n:vec3f,uv:vec2f,volley:bool)->vec4f{
  let a=2.*PI*uv.x;let b=PI*uv.y;
  let p=vec3f(sin(b)*cos(a),cos(b),sin(b)*sin(a));
  let grain=hash(uv*vec2f(790.,400.));
  let sun=normalize(vec3f(-.6,.76,.82));
  let rim=pow(max(0.,1.-abs(n.z)),3.);
  var tint=vec3f(.80,.91,.22);
  if(volley){
    // Curved, stitched panels around the pole.
    let band=fract((a+.92*p.y+.34)*3./PI);
    let piece=fract((uv.y+.06*sin(2.*a))*3.);
    let groove=min(min(band,1.-band),min(piece,1.-piece));
    tint=select(vec3f(.09,.31,.53),vec3f(.99,.69,.18),band>.45);
    if(piece<.31||band>.86||abs(p.y)>.976){tint=vec3f(.98,.96,.87);}
    tint*=.66+.34*smoothstep(.0,.028,groove);
  }else{
    let seam=abs(p.z-.72*(p.x*p.x-p.y*p.y));
    tint=mix(vec3f(1.,.998,.86),tint,smoothstep(.048,.09,seam));
  }
  let sparkle=pow(max(0.,dot(n,normalize(sun+vec3f(0,0,1)))),32.);
  let colour=tint*(.61+.49*dot(n,sun))+.14*rim+
    select(.04,.24,volley)*sparkle+select(.12,.05,volley)*(grain-.5);
  return vec4f(colour,1.);
}
struct Bead {@builtin(position) clip:vec4f,@location(0) delta:vec2f}
@vertex fn trailPoint(@builtin(vertex_index) j:u32,@location(0) b:vec4f)->Bead{
  let d=array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(1,1),vec2f(-1,-1),vec2f(1,1),vec2f(-1,1))[j];
  return Bead(project(eye(b.xyz)+vec3f(.002*d,0)),d);
}
@fragment fn trailInk(v:Bead)->@location(0) vec4f{
  if(dot(v.delta,v.delta)>1.){discard;}
  return vec4f(.68,.85,.76,1.);
}
`;async function Le(e,t,i,r,n=""){let{sides:u,layers:v,row:h}=r,c=!!r.hinge?.extensor,s=c?2:1,b=GPUBufferUsage,k=e.createBuffer({size:32,usage:b.UNIFORM|b.COPY_DST}),P=new Uint32Array(r.tets.length*8),E=new Float32Array(P.buffer),g=Me(r);r.tets.forEach((p,d)=>{P.set(p,8*d),P[8*d+4]=r.kinds[d],E[8*d+5]=1/(6*g[d])});let m=ee(P,b.STORAGE),o=e.createBuffer({size:8,usage:b.STORAGE|b.COPY_SRC}),l=e.createShaderModule({code:`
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
const sides=${u};
const row=${h};
const layers=${v};
const PI=3.14159265;
fn eye(q:vec3f)->vec3f{
  let s=sin(lens.yaw);let c=cos(lens.yaw);
  return vec3f(c*q.x+s*q.z,q.y,c*q.z-s*q.x);
}
fn project(q:vec3f)->vec4f{
  ${c?`let scale=min(2.65,lens.aspect*4.6);
  return vec4f((q.x-.104*cos(lens.yaw))*scale/lens.aspect,(q.y-.037)*scale,.5-q.z,1.);`:n?`let scale=min(2.68,lens.aspect*4.);
  return vec4f((q.x-.055*cos(lens.yaw))*scale/lens.aspect,(q.y+.151)*scale,.5-q.z,1.);`:`
  let zoom=min(4.91,lens.aspect*9.);
  return vec4f(q.x*zoom/lens.aspect,(q.y+.008)*zoom,.5-q.z,1);`}
}
${n}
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
    let sphere=${c?"select(lens.probe,joint.ball,joint.ball.w>0.)":"lens.probe"};
    q=sphere.xyz+sphere.w*vec3f(s*cos(2.*PI*a),cos(PI*t),s*sin(2.*PI*a));
  }else{
    if(partial&&kind>.5){a=.218+.071*sin(5.*t-.34)+.52*a;}
    let r=i32(v.z);
    q=at(t,a,r);
    if(fract(v.z)>0.){q=mix(q,at(t,a,r+1),fract(v.z));}
  }
  q=eye(q);
  ${c?`if(kind==3.){
    if(joint.ball.w>0.){
      return Vertex(project(q),q-eye(joint.ball.xyz),vec2f(a,t),select(5.,6.,joint.ball.w>.07));
    }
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
${c?Ue:""}
@fragment fn shade(v:Vertex)->@location(0) vec4f{
  let uv=v.uv;
  let a=uv.x;let t=uv.y;
  let end=min(t,1.-t);
  var n=normalize(cross(dpdy(v.q),dpdx(v.q)));
  ${c?`if(v.kind>2.5){
    let normal=normalize(v.q);
    if(v.kind>4.5){return sports(normal,v.uv,v.kind>5.5);}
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
${Oe}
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
}`}),B=(await l.getCompilationInfo()).messages.filter(p=>p.type==="error");if(B.length)throw Error(B.map(p=>p.lineNum+" "+p.message).join(`
`));let j=[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}],w=[i.positions,k,m];n&&(j.push({binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}),w.push(i.hinge));let y=e.createBindGroupLayout({entries:j}),R=e.createBindGroup({layout:y,entries:j.map(({binding:p},d)=>({binding:p,resource:{buffer:w[d]}}))}),$=e.createPipelineLayout({bindGroupLayouts:[y]}),f=(p,d,N,X)=>e.createRenderPipelineAsync({layout:$,vertex:{module:l,entryPoint:p,buffers:N?[N]:[]},fragment:{module:l,entryPoint:d,targets:[{format:t,blend:X}]},depthStencil:{format:"depth24plus",depthWriteEnabled:!X,depthCompare:"less"}}),x={srcFactor:"one",dstFactor:"one"},T=c?await f("trailPoint","trailInk",{arrayStride:16,stepMode:"instance",attributes:[{format:"float32x4",offset:0,shaderLocation:0}]}):null,[q,J,F,H,L,G]=await Promise.all([f("surface","shade",{arrayStride:16,attributes:[{format:"float32x4",offset:0,shaderLocation:0}]}),f("bound","march",null),f("splat","density",null,{color:x,alpha:x}),f("tet","colour",null),e.createComputePipelineAsync({layout:"auto",compute:{module:l,entryPoint:"extremes"}}),n?f("fixture","finishPart",null):null]),S=e.createBindGroup({layout:L.getBindGroupLayout(0),entries:[[0,i.positions],[2,m],[3,o]].map(([p,d])=>({binding:p,resource:{buffer:d}}))}),M=[],V=[];function K(p,d,N){let X=M.length/4;for(let re=0;re<=p;re++)for(let oe=0;oe<=d;oe++){let Z=M.length/4;M.push(...N(re/p,oe/d)),re&&oe&&V.push(Z,Z-1,Z-d-2,Z,Z-d-2,Z-d-1)}return X}let Q=c?48:112,te=c?48:96,W=c?56:96;K(Q,W,(p,d)=>[p,d,1,0]),K(te,W,(p,d)=>[p,d,2,1]);for(let p of[0,1])K(1,W,(d,N)=>[p,N,1+d,2]),K(te,1,(d,N)=>[d,p,1+N,2]),K(Q,1,(d,N)=>[d,p,N,0]);let U=V.length;K(48,24,(p,d)=>[p,d,0,3]);function ee(p,d){let N=e.createBuffer({size:p.byteLength,usage:d|b.COPY_DST});return e.queue.writeBuffer(N,0,p),N}let Y=ee(new Float32Array(M),b.VERTEX),z=ee(new Uint32Array(V),b.INDEX);function I(p,d){let N=p.beginComputePass();N.setPipeline(L),N.setBindGroup(0,S),N.dispatchWorkgroups(1),N.end(),p.copyBufferToBuffer(o,0,d,16,8)}function C(p,d,N,X,re,oe=0,Z){e.queue.writeBuffer(k,0,new Float32Array([d,N,X,oe,...re])),p.setBindGroup(0,R),p.setPipeline(q),p.setVertexBuffer(0,Y),p.setIndexBuffer(z,"uint32"),X<2&&p.drawIndexed(U,s),(re[3]||Z)&&p.drawIndexed(V.length-U,1,U),G&&(p.setPipeline(G),p.draw(720,c?12+2*r.hinge.count+24+9:12+r.sides+1+7)),X===3&&(p.setPipeline(J),p.draw(6,v*s)),X===2&&(p.setPipeline(F),p.draw(6,r.tets.length)),X===4&&(p.setPipeline(H),p.draw(12,r.tets.length)),Z?.count&&(p.setPipeline(T),p.setVertexBuffer(0,Z.buffer),p.draw(6,Z.count))}return{draw:C,sample:I}}var Ge=`
${be}
@group(0) @binding(4) var<storage,read> joint:Hinge;
struct Bar {a:vec3f,b:vec3f,ra:f32,rb:f32,tint:vec3f}
`,st=`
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
`,lt=`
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
    case 0u:{return Bar(rear,vec3f(rear.x,a.y,rear.z),.012,.009,steel);}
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
`,We=`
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
`,Nt=Ge+st+We,Ye=Ge+lt+We;var ne=e=>document.getElementById(e),O=ne("stage"),ke=ne("note"),pe=ne("view"),Xe=new URL(location.href),we=Xe.searchParams,Ke=["cutaway","fat","splats","sdf","volume"];function ve(e){O.dataset.failed="true",ke.textContent=e.message,ke.hidden=!1}function Je(e){ct(e).catch(ve)}async function ct(e){let t=await navigator.gpu?.requestAdapter();if(!t)throw Error("This experiment needs WebGPU. Enable hardware acceleration in Chrome or Edge.");let i=await t.requestDevice();i.onuncapturederror=q=>ve(q.error),i.lost.then(()=>ve(Error("Device lost. Reload to restart.")));let r=O.getContext("webgpu"),n=navigator.gpu.getPreferredCanvasFormat();r.configure({device:i,format:n,alphaMode:"premultiplied"}),pe.selectedIndex=Math.max(0,Ke.indexOf(we.get("view")));let u=0,v=0,h=0,c=0,s=0,b=!1,k=!0,P=0,E,g=-.19,m=0,o=await e({el:ne,device:i,format:n,query:we,share:R,redraw:()=>{k=!0,P++}}),{solver:l,controller:B,renderer:j,pair:w}=o,y=i.createBuffer({size:w?64:36,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});function R(){we.set("view",Ke[pe.selectedIndex]),o.share(),history.replaceState(null,"",Xe)}function $(){l.reset(),B.reset(),P++,u=v=h=s=0,k=!0,o.reset()}$(),ne("reset").onclick=()=>{$(),f(!1)};function f(q){q?O.dataset.pausedAt=u:delete O.dataset.pausedAt,b=q,ne("pause").textContent=q?"Resume":"Pause",v=0,k=!0}ne("pause").onclick=()=>f(!b),pe.onchange=()=>{R(),k=!0},new ResizeObserver(()=>{let q=Math.min(devicePixelRatio,1.7,1600/Math.max(1,O.clientWidth,O.clientHeight));O.width=Math.max(1,Math.round(O.clientWidth*q)),O.height=Math.max(1,Math.round(O.clientHeight*q)),E?.destroy(),E=i.createTexture({size:[O.width,O.height],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT}),k=!0}).observe(O),O.onpointerdown=q=>{O.setPointerCapture(q.pointerId),m=q.clientX},O.onpointermove=q=>{O.hasPointerCapture(q.pointerId)&&(g+=.009*(q.clientX-m),m=q.clientX,k=!0)};async function x(q,J){await y.mapAsync(GPUMapMode.READ);let F=new Float32Array(y.getMappedRange()).slice();if(y.unmap(),J===P){if(!F.every(Number.isFinite))throw Error("Non-finite joint state");ne("angle").value=(90+F[0]*180/Math.PI).toFixed(1)+"\xB0",o.measure(F),ne("elapsed").textContent=(q*l.dt).toFixed(2)+" s",O.dataset.sampled=q}}function T(q){if(O.dataset.failed||(requestAnimationFrame(T),!E||c>=2||document.hidden))return;let J=o.rate?.(u)??1;b||(h=Math.min(4,h+(v?(q-v)*J/1e3/l.dt:1))),v=q;let F=b?0:Math.min(Math.floor(h),o.limit?.(u)??4);if(!k&&!F)return;h-=F;let H=i.createCommandEncoder(),{probe:L=[0,0,0,0],payload:G,trail:S}=o.step(H,u,F);u+=F;let M=H.beginRenderPass({colorAttachments:[{view:r.getCurrentTexture().createView(),clearValue:[0,0,0,0],loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:E.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"discard"}});j.draw(M,O.width/O.height,g,pe.selectedIndex,L,G,S),M.end();let V=(k||q>s)&&y.mapState==="unmapped";V&&(H.copyBufferToBuffer(l.hinge,0,y,0,32),w&&H.copyBufferToBuffer(l.hinge,96,y,32,16),H.copyBufferToBuffer(B.sensor,0,y,w?48:32,w?8:4),w&&H.copyBufferToBuffer(l.hinge,164,y,56,8)),i.queue.submit([H.finish()]),V&&(s=q+90,x(u,P).catch(ve)),k=b&&!V,c++,i.queue.onSubmittedWorkDone().then(()=>{c--,O.dataset.failed||(ke.hidden=!0)})}requestAnimationFrame(T)}Je(async({el:e,device:t,format:i,query:r,share:n,redraw:u})=>{let v=Ve(),h=e("method"),c=e("ball"),s=e("loop"),b=r.get("solver")!=="vbd";h.value=b?"avbd":"vbd";let k=e("site");k.value=r.get("world")==="far"?"far":"local";let P=k.value==="far"?[1e6,-5e5,25e4]:[0,0,0],E=z=>z.map((I,C)=>I+P[C]),g={...v,points:v.points.map(E)},m={...v.hinge,pivot:E(v.hinge.pivot)},o=await _e(t,g,{worldOrigin:P,hinge:m,island:!0,avbd:b?{contacts:!0}:null}),l=await Re(t,o),B=await Le(t,i,o,v,Ye),j=GPUBufferUsage,w=t.createBuffer({size:64,usage:j.COPY_DST|j.COPY_SRC}),y=new Float32Array(16),R=["yield","hold","flex","extend"],$=e("test"),f=e("slow"),x=e("aim");x.oninput=()=>{e("speed").value="+"+(+x.value).toFixed(2)+" m/s"},x.onchange=n;let T={count:0,buffer:t.createBuffer({size:1152,usage:j.COPY_DST|j.VERTEX})},q=e("detail").textContent,J=e("notes").href,F=!1,H=1/0,L=-1/0;function G(z,I){$.value=["tennis","volley"].includes(z)?z:"press",F=$.value!=="press",e("push").hidden=F,e("projectile").hidden=!F,e("throw").textContent=F?"Throw now":"Throw tennis",e("quantity").textContent=F?"Contact impulse":"Ball force",e("contact").value="\u2014",e("detail").textContent=F?"The dots trace the ball centre at 120 Hz. Throws repeat every five simulated seconds. Throw now replaces the current ball.":q,e("notes").href=F?J.replace("elbow.md","ball.md"):J,e("flight").textContent="",T.count=0,L=-1/0,H=I?300:0,o.launchBall(null),u()}let S,M,V;function K(z){S=R.includes(z)?z:"yield";for(let I of R)e(I).setAttribute("aria-pressed",String(I===S));e("behavior").textContent={yield:"Aim for 60\xB0. Ease off when the ball pushes back.",hold:"Aim for 60\xB0 using angle and speed alone. Watch the rebound.",flex:"Shorten the front muscle by 30%. The rear one stays passive.",extend:"Shorten the rear muscle by 20%. The front one stays passive."}[S],u()}function Q(){r.set("action",S),r.set("solver",h.value),k.value==="far"?r.set("world","far"):r.delete("world"),F?r.set("test",$.value):r.delete("test"),F&&!f.checked?r.set("rate","1"):r.delete("rate"),F&&+x.value?r.set("aim",x.value):r.delete("aim"),s.checked||F?r.delete("ball"):r.set("ball",c.value)}function te(){M=108,V=de(M),s.checked=!r.has("ball"),c.value=r.get("ball")??M,K(r.get("action")),f.checked=r.get("rate")!=="1",x.value=r.get("aim")??0,x.oninput(),G(r.get("test"),!0)}$.onchange=()=>{G($.value,!1),n()},e("throw").onclick=()=>{G(F?$.value:"tennis",!1),n()},f.onchange=n;function W(z){return F&&f.checked&&z-L<72?.2:1}function U(z){return F&&z<H?Math.min(4,H-z):4}k.onchange=h.onchange=()=>{Q(),location.replace("?"+r)};for(let z of R)e(z).onclick=()=>{K(z),n()};c.oninput=()=>{s.checked=!1,u()},c.onchange=s.onchange=n;function ee(z,I,C){if(l.target(S==="flex"?.3:S==="extend"?-.2:0,-Math.PI/6,S==="yield"?2:S==="hold"?1:0),F){if(I>=H){let d=De($.value,+x.value);o.launchBall({...d,position:E(d.position)}),T.count=0,L=I,H=I+600}e("flight").textContent=W(I)<1?"0.2\xD7 speed":"Throw in "+((H-I)/120).toFixed(1)+" s",o.drive({payload:.04});for(let d=0;d<C;d++)l.encode(z,1),L>=0&&T.count<72&&z.copyBufferToBuffer(o.hinge,128,T.buffer,16*T.count++,16);return{payload:.04,trail:L>=0?T:null}}for(let d=0;d<C;d++){let N=$e((I+d)%828-300),X=s.checked?Math.atan2(N[0],-N[1])*180/Math.PI:+c.value;M+=Math.max(-1.6,Math.min(1.6,X-M)),V=de(M),y.set(V,4*d)}if(s.checked&&(c.value=M),e("where").value=M.toFixed(0)+"\xB0",C){t.queue.writeBuffer(w,0,y),o.drive({payload:.04});for(let d=0;d<C;d++)o.encodeProbe(z,w,16*d),l.encode(z,1)}return{probe:V,payload:.04}}function Y(z){e("contact").value=F?z[14].toFixed(3)+" N\xB7s":z[10].toFixed(2)+" N";for(let[I,C,p]of[["front",z[12],z[4]],["rear",z[13],z[8]]])e(I).value=(100*C).toFixed(1)+"%",e(I+"bar").value=C,e(I+"force").value=p.toFixed(2)+" N"}return{solver:o,controller:l,renderer:B,pair:!0,step:ee,measure:Y,share:Q,reset:te,rate:W,limit:U}});
