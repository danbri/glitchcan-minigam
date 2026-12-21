var he=(e,t)=>e.map((i,o)=>i-t[o]),Ue=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],me=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],Be=e=>e?.length===3&&e.every(Number.isFinite);function qe(e,t={}){let{points:i,tets:o,materials:r=[],fixed:a=[],addedMass:s=[]}=e,c=i.length,u=f=>Number.isInteger(f)&&f>=0&&f<c;if(!c||!o.length||!i.every(Be)||!a.every(u))throw Error("Invalid VBD nodes");let p=new Set(a),z=i.map(()=>new Set),P=i.map(()=>[]),T=new Float64Array(c),C=new Float32Array(20*o.length),q=new Uint32Array(C.buffer),A=0;o.forEach((f,d)=>{if(f.length!==4||!f.every(u))throw Error("Invalid tet "+d);let[S,U,Z,W]=f.map(H=>i[H]),$=he(U,S),G=he(Z,S),I=he(W,S),M=[me(G,I),me(I,$),me($,G)],D=Ue($,M[0]),O=Math.abs(D)/6;if(!(O>1e-15))throw Error("Degenerate rest tet "+d);A+=O;let{mu:ee,lambda:J,rho:h,kd:_=0,fibre:N=[0,1,0],strength:R=0}={...t,...r[d]};if(![ee,J,h,_,R].every(Number.isFinite)||ee<=0||J<=0||h<=0||_<0||R<0||!Be(N)||!Math.hypot(...N))throw Error("Invalid material "+d);q.set(f,20*d),M.forEach((H,w)=>C.set([...H.map(V=>V/D),[O*ee,O*J,_][w]],20*d+4+4*w)),C.set([...N.map(H=>H/Math.hypot(...N)),R*O],20*d+16),f.forEach((H,w)=>{T[H]+=h*O/4,P[H].push(4*d+w);for(let V of f)V!==H&&z[H].add(V)})});let v=new Int32Array(c).fill(-1),l=[],x=i.map((f,d)=>d).filter(f=>!p.has(f));x.sort((f,d)=>z[d].size-z[f].size);for(let f of x){let d=new Set(Array.from(z[f],U=>v[U])),S=0;for(;d.has(S);)S++;v[f]=S,(l[S]??=[]).push(f)}let y=new Float32Array(c*4),k=new Uint32Array(c*4),g=new Uint32Array(4*o.length),L=0,F=l.flat();for(let f=0;f<c;f++){let d=s[f]??0;if(!T[f]||!Number.isFinite(d)||d<0)throw Error("Invalid mass at vertex "+f);T[f]+=d,y.set([...i[f],p.has(f)?0:T[f]],4*f),k.set([L,P[f].length,F[f]??0,0],4*f),g.set(P[f],L),L+=P[f].length}if(e.dragArea!==void 0){if(e.dragArea.length!==c||!e.dragArea.every(d=>Number.isFinite(Math.fround(d))&&d>=0))throw Error("Invalid VBD drag area");let f=new Float32Array(k.buffer);for(let d=0;d<c;d++)f[4*d+3]=e.dragArea[d]}return{vertices:y,index:k,edges:g,elements:C,colors:l,volume:A,mass:T}}var Ae=`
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
`;var Ge=`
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
`,Ee=(e,t,i,o=1,r=!1)=>`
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
  shortening:f32,payload:f32,antagonist:f32${r?", wind:vec4f":""}
}
struct Phase { start:u32, omega:f32 }
@group(0) @binding(0) var<storage,read_write> x:array<vec4f>;
@group(0) @binding(1) var<storage,read_write> history:array<History>;
@group(0) @binding(2) var<storage,read> tets:array<Tet>;
@group(0) @binding(3) var<storage,read> nodes:array<vec4u>;
@group(0) @binding(4) var<storage,read> incident:array<u32>;
// Each independent island has its own dynamics. Tet connectivity,
// colours and material data remain local and shared by every copy.
const copies=${o}u;
${o>1?`@group(0) @binding(5) var<uniform> inputs:array<Parameters,copies>;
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
  ${r?"let first=history[i].start.w==0.;":""}
  history[i].start=x[i];
  ${r?`// Freeze the speed factor of quadratic drag for this tick, but
  // solve the remaining velocity difference implicitly in applyBlock.
  let drag=.5*step.wind.w*bitcast<f32>(nodes[id.x].w)*length(step.wind.xyz-v);`:""}
  history[i].inertial=vec4f(coast+h*h*g,${r?"drag":"0."});
  ${r?`// Include drag in the starting guess. Otherwise an unconstrained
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
${e?Ae:Ge}
fn applyBlock(i:u32,change:vec3f,block:Block){
  let p=x[i];
  var c=contact(i,p.xyz,change);
  ${t?`let strandLoad=loadOnTissue(i,p.xyz);
  c.force+=strandLoad.force;c.h+=strandLoad.h;`:""}
  ${r?`let drag=history[i].inertial.w;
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
`;function Pe(e,t,i,o,r){let a=0,s=e.map(c=>{let u=a;return a+=c.length,u});return`
const starts=array<u32,${s.length+1}>(${[...s,a].map(c=>c+"u")});
const weights=array<f32,${t.length}>(${t.map(c=>c.toExponential(10))});
@compute @workgroup_size(64)
fn island(@builtin(local_invocation_index) lane:u32,@builtin(workgroup_id) group:vec3u){
  beginCopy(group.y);
  for(var k=0u;k<${t.length}u;k++){
    for(var c=0u;c<${s.length}u;c++){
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
    ${r?`if(lane==0u){solveHinge(false);}
    storageBarrier();`:""}
    ${o?`for(var j=lane;j<arrayLength(&tets);j+=64u){updateVolume(j);}
    storageBarrier();`:""}
  }
}
`}function Fe({mode:e="hard",alpha:t=.95,gamma:i=.99,start:o=1,beta:r=1}={}){if(!["hard","finite"].includes(e)||![t,i,o,r].every(Number.isFinite)||t<0||t>1||i<0||i>=1||o<=0||o>1||r<0)throw Error("Invalid AVBD volume parameters");return{mode:e,alpha:t,gamma:i,start:o,beta:r}}function Ne(e){if(!e)return`
fn bulk(j:u32,J:f32,nominal:f32)->vec2f{return vec2f(nominal*(J-1.),nominal);}
`;let{mode:t,alpha:i,gamma:o,start:r,beta:a}=e;return`
const hard=${t==="hard"};
const alpha:f32=${i.toExponential(10)};
const gamma:f32=${o.toExponential(10)};
const initial:f32=${r.toExponential(10)};
const beta:f32=${a.toExponential(10)};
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
`}function je(e,t=[0,0,0]){let i=new Float32Array(20);if(e==null)return i;let{position:o,velocity:r,radius:a,mass:s,restitution:c}=e;if(![o,r].every(u=>u?.length===3&&u.every(Number.isFinite))||![a,s,c].every(Number.isFinite)||a<=0||s<=0||c<0||c>1||(i.set(Array.from(o,(u,p)=>u-t[p])),i.set([a,...r,s,c],3),!i.every(Number.isFinite)||i[3]<=0||i[7]<=0))throw Error("Invalid free ball");return i}var Te=`
  ball:vec4f,     // position and radius, zero when disabled
  flight:vec4f,   // velocity and mass
  material:vec4f, // restitution, integrated normal load, peak impulse, age
  strike:vec4f,   // time fraction (-1 for no event), J, angular impulse, incident vn
  normal:vec4f,   // shaft to ball, distance along shaft
`,Ce=`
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
`;var se=52;function Se(e,t,i=[0,0,0]){let o=t.pivot===void 0?[-.032,-.206,0]:Array.from(t.pivot??[],(v,l)=>Number.isFinite(v)?v-i[l]:NaN),{offset:r=.048,angle:a=-1.06,lower:s=-1.57,upper:c=.9,first:u=e.tip,count:p=e.sides+1,stiffness:z=3500,length:P=.24,mass:T=.12,drag:C=.019}=t;if(![r,a,s,c,z,P,T,C].every(Number.isFinite)||o.length!==3||!o.every(v=>Number.isFinite(Math.fround(v)))||!Number.isInteger(u)||u<0||!Number.isInteger(p)||p<1||u+p>e.points.length||s>=c||a<s||a>c||P<=0||T<=0||z<=0||C<0||r<0||r>P)throw Error("Invalid tendon or hinge");let q=t.extensor,A=new Float32Array(se+(q?2:1)*p);A.set([a,0,a,a],0),A.set([...o,r,P,T,C,z/p,s,c],8),new Uint32Array(A.buffer).set([u,p],18);for(let v=0;v<p;v++){let[l,x,y]=e.points[u+v];if(A[se+v]=Math.hypot(l-o[0]-r*Math.cos(a),x-o[1]-r*Math.sin(a),y-o[2]),!(A[se+v]>1e-6))throw Error("Degenerate tendon")}if(q){let{first:v,radius:l,reference:x,split:y,shaft:k}=q;if(!Number.isInteger(v)||v<u+p||v+p>e.points.length||![l,x,k].every(Number.isFinite)||l<=0||l>P||x<s||x>c||s<=-Math.PI||k<=0||!Number.isInteger(y)||y<1||y>=e.tets.length)throw Error("Invalid extensor");new Uint32Array(A.buffer).set([v,y],20),A.set([l,k],22);for(let g=0;g<p;g++){let[L,F,f]=e.points[v+g],d=Math.hypot(L-o[0]+l,F-o[1],f-o[2]);A[se+p+g]=d+l*(Math.PI+x)}}return A}var Ke=`
struct Hinge {
  motion:vec4f, // angle, angular velocity, start, inertial prediction
  sensed:vec4f, // total tension, tendon torque, gravity torque, signed arm
  pivot:vec4f,  // centre, insertion offset
  rod:vec4f,    // length, mass, angular damping, spring stiffness per strand
  limits:vec2f, first:u32, count:u32,
  rear:u32, split:u32, radius:f32, shaft:f32,
  reaction:vec4f, // rear tension and torque, contact force and torque
  impact:vec4f, // contact point on shaft and penetration
  ${Te}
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
`,Ye=`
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
`;function Ie(e,t){return`
${Ke}
@group(0) @binding(${e}) var<storage,read_write> link:Hinge;
${t?Ce:""}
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
${t?Ye:""}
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
`}async function _e(e,t,i={}){let{dt:o=1/120,copies:r=1,iterations:a=5,spectralRadius:s=0,initialVelocity:c=[0,0,0]}=i;if(!Number.isFinite(o)||o<=0||!Number.isInteger(a)||a<1||a>512||!(s>=0&&s<1))throw Error("Invalid VBD integration parameters");if(!Number.isSafeInteger(r)||r<1||r>1&&(!i.island||i.hinge))throw Error("VBD copies need independent islands without a hinge");let u=i.avbd?Fe(i.avbd):null;if(u&&s)throw Error("AVBD requires spectralRadius=0 to avoid unstable dual updates");let p=Array.from(i.worldOrigin??[0,0,0]);if(p.length!==3||!p.every(Number.isFinite))throw Error("Invalid VBD world origin");Object.freeze(p),p.some(n=>n!==0)&&(t={...t,points:t.points.map(n=>Array.from(n,(m,B)=>m-p[B]))});let{vertices:z,index:P,edges:T,elements:C,colors:q,mass:A,volume:v}=qe(t,i),l=z.length/4,x=r>1,y=t.dragArea!==void 0,k=i.island===!0&&l<=1024&&q.length>0,g=y?20:16,L=Math.min(e.limits.maxStorageBufferBindingSize,e.limits.maxBufferSize);if(x&&(!k||r>e.limits.maxComputeWorkgroupsPerDimension||r*g*4>e.limits.maxUniformBufferBindingSize||r*Math.max(l*96,u?t.tets.length*12:0)>L))throw Error("VBD copies exceed the island or buffer limits");let F=GPUBufferUsage,f=new Float32Array(4*l*r),d=new Float32Array(24*l*r);for(let n=0;n<l;n++)z[4*n+3]&&(d.set(c,24*n+8),d.set(c,24*n+12));for(let n=0;n<r;n++)f.set(z,n*l*4),n&&d.copyWithin(n*l*24,0,l*24);let S=e.limits.minUniformBufferOffsetAlignment,U=new ArrayBuffer(S*(q.length+a+1)),Z=[],W=0,$=1;q.forEach((n,m)=>{if(new Uint32Array(U,S*m,1)[0]=W,W+=n.length,n.length>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches")});for(let n=0;n<a;n++)n>0&&($=n===1?2/(2-s**2):4/(4-s**2*$)),Z.push($),new Float32Array(U,S*(q.length+n),2)[1]=$;let G=Math.ceil(t.tets.length/64);if(u&&G>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches");let I=i.avbd?.contacts===!0,M=i.hinge?Se(t,i.hinge,p):null,D=7+ +!!u+Number(I),O=!!i.hinge?.extensor,ee=Ee(I,M,O,r,y)+Ne(u)+(M?Ie(D,O):"")+(k?Pe(q,Z,s>0,u,M):""),J=e.createShaderModule({label:"Vertex block descent",code:ee}),h=(await J.getCompilationInfo()).messages.filter(n=>n.type==="error");if(h.length)throw Error(h.map(n=>n.lineNum+" "+n.message).join(`
`));let _=["storage","storage","read-only-storage","read-only-storage","read-only-storage","uniform","uniform"],N=[f,d,C,P,T,new Float32Array(g*r),U];u&&(_.push("storage"),N.push(new Float32Array(3*t.tets.length*r)),I&&(_.push("storage"),N.push(new Float32Array(8*l*r)))),M&&(_.push("storage"),N.push(M));let R=e.createBindGroupLayout({entries:_.map((n,m)=>({binding:m,visibility:GPUShaderStage.COMPUTE,buffer:{type:n,hasDynamicOffset:m===6}}))}),H=e.createPipelineLayout({bindGroupLayouts:[R]}),w=k?["predict","island","finish"]:["predict","relax","finish","accelerate"];u&&w.push(...k?["warm"]:["warm","dual"]),M&&!k&&w.push("hingeSweep");let V=Object.fromEntries(await Promise.all(w.map(async n=>[n,await e.createComputePipelineAsync({layout:H,compute:{module:J,entryPoint:n}})]))),j=N.map((n,m)=>{let B=(_[m]==="uniform"?F.UNIFORM:F.STORAGE)|F.COPY_DST|(m<2||m===D?F.COPY_SRC:0),b=e.createBuffer({size:n.byteLength,usage:B});return e.queue.writeBuffer(b,0,n),b}),ie=e.createBindGroup({layout:R,entries:j.map((n,m)=>({binding:m,resource:{buffer:n,size:m===6?8:n.size}}))}),te=N[5];function be(n,{gravity:m=i.gravity??[0,-9.81,0],floor:B=p[1]-1e3,penalty:b=3500,friction:re=.45,epsilon:ne=.02,probe:K=[...p,0],shortening:Q=0,payload:ze=0,antagonist:ue=0,wind:pe=[0,0,0],density:de=1.225,dragScale:ae=1}={}){if(n.set(m),n[3]=o,n.set([B-p[1],b,re,ne],4),n.set([K[0]-p[0],K[1]-p[1],K[2]-p[2],K[3]],8),n[12]=Q,n[13]=ze,n[14]=ue,pe.length!==3||!Number.isFinite(de)||de<0||!Number.isFinite(ae)||ae<0||!y&&(ae!==1||pe.some(Re=>Re!==0)))throw Error("Invalid VBD wind or missing drag area");if(y&&n.set([...pe,de*ae],16),!n.every(Number.isFinite)||m.length!==3||K.length!==4||K[3]<0||ne<=0||re<0||b<0||Q<0||Q>=1||ze<0||ue<0||ue>=1)throw Error("Invalid VBD drive")}function ke(n){be(te.subarray(0,g),n);for(let m=1;m<r;m++)te.copyWithin(m*g,0,g);e.queue.writeBuffer(j[5],0,te)}function we(n,m=new Float32Array(g*r)){if(!(m instanceof Float32Array)||m.length!==g*r)throw Error("Invalid VBD drive storage");if(n.length!==r)throw Error("Expected one VBD drive per copy");for(let B=0;B<r;B++)be(m.subarray(B*g,(B+1)*g),n[B]);return m}function Le(n){e.queue.writeBuffer(j[5],0,we(n,te))}function $e(n,m,B=0){n.copyBufferToBuffer(m,B,j[5],0,te.byteLength)}ke();function De(n,m,B=0){if(x)throw Error("Use driveAll for independent probes");n.copyBufferToBuffer(m,B,j[5],32,16)}function Oe(n,m=1,B=null){if(x&&B)throw Error("Use driveAll for independent actuators");B&&n.copyBufferToBuffer(B,0,j[5],48,4),O&&B&&n.copyBufferToBuffer(B,4,j[5],56,4);let b=n.beginComputePass(),re=Math.ceil(l/64);b.setBindGroup(0,ie,[0]);for(let ne=0;ne<m;ne++){if(u&&(b.setPipeline(V.warm),b.dispatchWorkgroups(G,r)),b.setPipeline(V.predict),b.dispatchWorkgroups(re,r),k)b.setPipeline(V.island),b.dispatchWorkgroups(1,r);else for(let K=0;K<a;K++){b.setPipeline(V.relax);for(let Q=0;Q<q.length;Q++)b.setBindGroup(0,ie,[Q*S]),b.dispatchWorkgroups(q[Q].length);s&&(b.setPipeline(V.accelerate),b.setBindGroup(0,ie,[(q.length+K)*S]),b.dispatchWorkgroups(re,r)),M&&(b.setPipeline(V.hingeSweep),b.dispatchWorkgroups(1)),u&&(b.setPipeline(V.dual),b.dispatchWorkgroups(G,r))}b.setPipeline(V.finish),b.dispatchWorkgroups(re,r)}b.end()}return{origin:p,copies:r,verticesPerCopy:l,driveAll:Le,packDrives:we,encodeDrives:$e,driveWords:te.length,positions:j[0],history:j[1],colors:q,mass:A,volume:v,dt:o,iterations:a,fused:k,drive:ke,encode:Oe,encodeProbe:De,hinge:M?j[D]:null,encodeGravity(n,m,B=0){if(x)throw Error("Use driveAll for independent gravity");n.copyBufferToBuffer(m,B,j[5],0,12)},launchBall(n){if(!O)throw Error("Free ball requires a paired hinge");e.queue.writeBuffer(j[D],128,je(n,p))},reset(){e.queue.writeBuffer(j[0],0,f),e.queue.writeBuffer(j[1],0,d),u&&e.queue.writeBuffer(j[7],0,N[7]),I&&e.queue.writeBuffer(j[8],0,N[8]),M&&e.queue.writeBuffer(j[D],0,M)},destroy(){for(let n of j)n.destroy()}}}function Me(){let e=[],t=[0,1,2,3],i=[],o=[],r=[],a={rho:120,mu:1e4,lambda:16e3,kd:12e-5};for(let s=0;s<=7;s++){for(let c of[-.022,.022])for(let u of[-.06,.06])e.push([u,-.56*s/7,c]),r.push(.12*.56*.19/28*(s===0||s===7?.5:1));if(s===7)break;for(let[c,u]of[[1,3],[3,2],[2,6],[6,4],[4,5],[5,1]])i.push([0,c,u,7].map(p=>4*s+p)),o.push(a)}return{points:e,fixed:t,tets:i,materials:o,dragArea:r}}function ge(e){let t=(e%8-3.5)*.275;return[t,(e<8?.67:-.08)+.075*t*t,e<8?-.26:.26]}function He(e,t){let i=Math.imul(e+t,2654435761);return i=Math.imul(i^i>>>16,2246822507),(i^i>>>13)<0?-1:1}function le(e,t){let i=Math.floor(e),o=e-i,r=o*o*o*(10+o*(6*o-15));return 2*((1-r)*o*He(i,t)+r*(o-1)*He(i+1,t))}function Je([e,t,i],o,r){let a=.48*e-.877*i-o,s=.24*le(a/4+.31*t+1.1,17)+.12*le(a/1.7-.7*e+4.7,39),c=.14*le(a/2+e+.5,43);return[r*(.48*(1+s)+.877*c),r*.07*le(a/3-t,93),r*(-.877*(1+s)+.48*c)]}var Xe=[.6,1.35,.96,.79,1.18,.68,1.24,.92,1.13,.72,1.32,.87,.64,1.16,.96,1.28];function ye(){let e=0,t=0,i=Array.from({length:16},(o,r)=>ge(r));return function(r,a){return e+=(r-e)*(1-Math.exp(-a/.28)),t+=e*a,i.map((s,c)=>({wind:Je(s,t,e),dragScale:Xe[c]}))}}function Ze(){let e=[];function t(o,r,a,s,c,u,p=!0){let z=p?-1:0,P=p?-1:1;e.push(o,z,c,r,P,c,s,P,u,o,z,c,s,P,u,a,z,u)}for(let o=0;o<7;o++){let r=4*o;for(let[a,s]of[[0,1],[0,2],[1,3],[2,3]])t(r+a,r+s,r+a+4,r+s+4,o/7,(o+1)/7,s-a===2)}let i=28;return t(0,1,2,3,0,0),t(i,i+1,i+2,i+3,1,1),new Float32Array(e)}async function Ve(e,t,i){let o=GPUBufferUsage,r=Ze(),a=e.createBuffer({size:r.byteLength,usage:o.VERTEX|o.COPY_DST});e.queue.writeBuffer(a,0,r);let s=e.createBuffer({size:16,usage:o.UNIFORM|o.COPY_DST}),c=e.createBuffer({size:256,usage:o.STORAGE|o.COPY_DST});e.queue.writeBuffer(c,0,new Float32Array(Array.from({length:16},(l,x)=>[...ge(x),0]).flat()));let u=e.createShaderModule({code:`
@group(0) @binding(0) var<storage,read> points:array<vec4f>;
@group(0) @binding(1) var<storage,read> anchors:array<vec4f>;
@group(0) @binding(2) var<uniform> lens:vec4f;
struct V {@builtin(position) clip:vec4f,@location(0) position:vec3f,@location(1) uv:vec2f,@location(2) code:f32}
fn project(p:vec3f)->vec4f{
  let h=p.x*lens.z+p.z*lens.y;
  let depth=p.z*lens.z-p.x*lens.y;
  let zoom=min(.855,lens.x*.704);
  return vec4f(h*zoom/lens.x,(p.y-.115*depth-.064)*zoom+lens.w,.52-.16*depth,1.);
}
@vertex fn surface(@location(0) input:vec3f,@builtin(instance_index) id:u32)->V{
  let p=points[id*${i.verticesPerCopy}u+u32(input.x)].xyz+anchors[id].xyz;
  return V(project(p),p,input.yz,f32(id));
}
// The cable touches each fixed row at y = 0 in its local frame.
@vertex fn cable(@builtin(vertex_index) j:u32,@builtin(instance_index) i:u32)->V{
  let t=f32(j/2u)/160.;
  let x=8.*t-4.;
  let a=anchors[8u*i];
  let curve=select(1.+.48*(1.-exp(-4.*(abs(x)-1.))),x*x,abs(x)<1.);
  let p=vec3f(x,a.y-.075*a.x*a.x+.075*curve+.009*f32(j%2u),a.z);
  return V(project(p),p,vec2f(t,f32(j%2u)),-1.);
}
fn hash(p:vec2f)->f32{
  var r=fract(vec3f(p.xyx)*vec3f(.1031,.103,.0973));
  r+=dot(r,r.yzx+33.33);
  return fract((r.x+r.y)*r.z);
}
fn noise(p:vec2f)->f32{
  let q=floor(p);let t=smoothstep(vec2f(0),vec2f(1),fract(p));
  return mix(mix(hash(q),hash(q+vec2f(1,0)),t.x),mix(hash(q+vec2f(0,1)),hash(q+1.),t.x),t.y);
}
@fragment fn cloth(v:V)->@location(0) vec4f{
  let n=normalize(cross(dpdx(v.position),dpdy(v.position)));
  let uv=v.uv;
  let ink=vec3f(.98,.855,.594);
  if(v.code<0.){return vec4f(mix(vec3f(.097,.108,.125),ink,.52*uv.y*uv.y),1.);}
  let id=u32(v.code+.5);
  let dye=array<vec3f,6>(vec3f(.82,.212,.13),vec3f(.045,.395,.40),vec3f(.93,.563,.083),
    vec3f(.12,.25,.40),vec3f(.66,.125,.217),vec3f(.09,.497,.51));
  let index=array<u32,16>(3,2,0,1,4,2,5,0,2,4,5,3,0,2,1,4)[id];
  let q=vec2f(uv.x-.5,(uv.y-.45)*4.67);
  let d=select(abs(q.x)+abs(q.y),length(q),id%3u==0u);
  let motif=1.-smoothstep(.015,.035,abs(d-.31));
  let centre=1.-smoothstep(.115,.15,d);
  let border=select(0.,1.,abs(uv.x-.5)>.444||abs(uv.y-.866)<.018||abs(uv.y-.912)<.006);
  let ribbon=mix(dye[index],ink,max(max(motif,centre),border)*.88);
  let stitch=abs(uv.x-.5)>.389&&abs(uv.x-.5)<.409&&fract(uv.y*55.)<.48;
  let colour=select(select(ribbon,ink,stitch),.82*dye[index],uv.x<0.);
  let light=.48+.57*abs(dot(n,normalize(vec3f(-.48,.5,.85))));
  let fibre=.045*(hash(floor(v.clip.xy))-.5)+.035*sin(uv.x*77.);
  let fold=.9+.10*smoothstep(.05,.22,uv.y);
  let tie=vec3f(.21,.157,.132)+vec3f(.39,.29,.19)*smoothstep(0.,.04,uv.y);
  return vec4f(select(colour*light*fold+fibre,tie,uv.y<.048),1.);
}
@vertex fn sky(@builtin(vertex_index) j:u32)->V{
  let p=array<vec2f,3>(vec2f(-1,-1),vec2f(3,-1),vec2f(-1,3))[j];
  return V(vec4f(p,.999,1),vec3f(0),p,0.);
}
@fragment fn horizon(v:V)->@location(0) vec4f{
  let q=vec2f(v.uv.x*lens.x,v.uv.y);
  let x=q.x+.35*lens.y;
  let y=q.y;
  var c=mix(vec3f(1.,.805,.572),vec3f(.115,.384,.516),smoothstep(-.55,.91,y));
  let mist=noise(vec2f(x*1.8,y*11.))+.4*noise(vec2f(x*3.8,y*21.));
  c+=.095*mist*(1.-smoothstep(.35,1.,y));
  let r=length(q-vec2f(.6*lens.x,-.32));
  c+=vec3f(1.,.69,.345)*(.65*exp(-r*5.)+.61*(1.-smoothstep(.059,.064,r)));
  for(var i=0;i<4;i++){
    let k=f32(i);
    let u=x*(2.+.5*k)+k*17.;
    let ridge=-.48-.086*k+.1*noise(vec2f(u*.4,k))+.06*noise(vec2f(1.6*u,k))+.019*noise(vec2f(u*11.,k));
    let tree=noise(vec2f(u*13.,y*32.))*.022+noise(vec2f(u*72.,y*100.))*.022;
    let hill=mix(vec3f(.482,.503,.49),vec3f(.036,.156,.17),k/3.)+.025*mist;
    c=mix(c,hill,1.-smoothstep(ridge+tree-.003,ridge+tree+.004,y));
  }
  return vec4f(c+.017*(hash(v.clip.xy)-.5),1.);
}`}),p=(await u.getCompilationInfo()).messages.filter(l=>l.type==="error");if(p.length)throw Error(p.map(l=>l.lineNum+" "+l.message).join(`
`));let z=e.createBindGroupLayout({entries:[0,1,2].map(l=>({binding:l,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:l===2?"uniform":"read-only-storage"}}))}),P=e.createBindGroup({layout:z,entries:[i.positions,c,s].map((l,x)=>({binding:x,resource:{buffer:l}}))}),T=e.createPipelineLayout({bindGroupLayouts:[z]});function C(l,x,y="triangle-list"){let k=l==="surface"?[{arrayStride:12,attributes:[{shaderLocation:0,offset:0,format:"float32x3"}]}]:[];return e.createRenderPipelineAsync({layout:T,vertex:{module:u,entryPoint:l,buffers:k},fragment:{module:u,entryPoint:x,targets:[{format:t}]},primitive:{topology:y},depthStencil:{format:"depth24plus",depthWriteEnabled:!0,depthCompare:"less"}})}let[q,A,v]=await Promise.all([C("sky","horizon"),C("cable","cloth","triangle-strip"),C("surface","cloth")]);return function(x,y,k,g){let L=y.width/y.height;e.queue.writeBuffer(s,0,new Float32Array([L,Math.sin(g),Math.cos(g),L<1?.065:0]));let F=x.beginRenderPass({colorAttachments:[{view:y.createView(),loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:k.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"discard"}});F.setBindGroup(0,P),F.setPipeline(q),F.draw(3),F.setPipeline(A),F.draw(322,2),F.setPipeline(v),F.setVertexBuffer(0,a),F.draw(r.length/3,16),F.end()}}var Y=e=>document.getElementById(e),E=Y("wind"),xe=Y("note"),oe=Y("method");function fe(e){E.dataset.failed="true",xe.hidden=!1,xe.textContent=e.message}async function Qe(){let e=await navigator.gpu?.requestAdapter();if(!e)throw Error("This study needs WebGPU. Use a browser with GPU acceleration.");let t=await e.requestDevice();t.onuncapturederror=h=>fe(h.error),t.lost.then(()=>fe(Error("Device lost. Reload this study.")));let i=navigator.gpu.getPreferredCanvasFormat(),o=E.getContext("webgpu");o.configure({device:t,format:i,alphaMode:"opaque"});let r=new URL(location.href),a=r.searchParams;oe.value=a.get("solver")==="vbd"?"vbd":"avbd";let s=await _e(t,Me(),{island:!0,copies:16,iterations:5,avbd:oe.value==="avbd"?{contacts:!0}:null}),c=await Ve(t,i,s),u=GPUBufferUsage,p=12,z=new Float32Array(s.driveWords*p),P=t.createBuffer({size:z.byteLength,usage:u.COPY_SRC|u.COPY_DST}),T=t.createBuffer({size:1024,usage:u.MAP_READ|u.COPY_DST}),C=a.get("view")==="side"?-1.09:-.33,q,A=null,v=!0,l=!1,x=0,y=0,k=0,g=0,L=0,F=ye(),f=0,d=0,S=!1,U=0,Z=!1,W=[0,4,24].includes(+a.get("speed"))&&a.has("speed")?+a.get("speed"):4,$=a.get("reverse")==="1",G=Number(a.get("tick")),I=Number.isInteger(G)&&G>0&&G<=1680?G:0,M=[...document.querySelectorAll("[data-speed]")];function D(){a.set("solver",oe.value),a.set("speed",W),$?a.set("reverse","1"):a.delete("reverse"),l&&!Z&&g<=1680?a.set("tick",g):I||a.delete("tick"),history.replaceState(null,"",r);for(let h of M)h.setAttribute("aria-pressed",Number(h.dataset.speed)===W);Y("reverse").setAttribute("aria-pressed",$),Y("pause").textContent=l?"Resume":"Pause"}function O(){Z=!0,I=0,l=!1,y=0,D()}for(let h of M)h.onclick=()=>{W=+h.dataset.speed,O()};Y("reverse").onclick=()=>{$=!$,O()},Y("pause").onclick=()=>{I=0,l=!l,y=0,v=!0,D()},Y("reset").onclick=()=>{L++,s.reset(),F=ye(),g=y=k=I=f=d=U=0,v=!0,l=Z=!1,D()},oe.onchange=()=>{a.set("solver",oe.value),location.replace(r)},E.onpointerdown=h=>{E.setPointerCapture(h.pointerId),A=h.clientX},E.onpointermove=h=>{A===null||!E.hasPointerCapture(h.pointerId)||(C+=.008*(h.clientX-A),A=h.clientX,v=!0)},E.onlostpointercapture=()=>{A=null},E.onkeydown=h=>{["ArrowRight","ArrowLeft"].includes(h.key)&&(h.preventDefault(),C+=h.key==="ArrowRight"?.13:-.13,v=!0)},new ResizeObserver(()=>{let h=Math.min(devicePixelRatio,1.7,1600/Math.max(E.clientWidth,E.clientHeight));E.width=Math.max(1,Math.round(E.clientWidth*h)),E.height=Math.max(1,Math.round(E.clientHeight*h)),q?.destroy(),q=t.createTexture({size:[E.width,E.height],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT}),v=!0}).observe(E),D();async function ee(h,_,N){await T.mapAsync(GPUMapMode.READ);let R=new Float32Array(T.getMappedRange()),H=0;for(let w=0;w<R.length;w+=4)H+=.48*R[w]-.877*R[w+2];if(T.unmap(),S=!1,_===L){if(d=H/64,!Number.isFinite(d))throw Error("Nonfinite displacement. Reset the study.");Y("air").value="Air "+N.toFixed(1)+" m/s",Y("tips").value="Tips "+(100*d).toFixed(1)+" cm",E.dataset.sampled=h,E.dataset.tip=d}}function J(h){if(E.dataset.failed||(requestAnimationFrame(J),!q||document.hidden||x>=2))return;l||(k+=y?Math.min(.1,(h-y)*.001)/s.dt:1),y=h;let _=I?Math.min(I-g,p):l?0:Math.min(p,Math.floor(k));if(!v&&!_)return;I||(k-=_);let N=t.createCommandEncoder();for(let w=0;w<_;w++){let V=F($?-W:W,s.dt);f=V.reduce((j,ie)=>j+Math.hypot(...ie.wind),0)/16,s.packDrives(V,z.subarray(w*s.driveWords,(w+1)*s.driveWords)),s.encodeDrives(N,P,w*s.driveWords*4),s.encode(N)}_&&t.queue.writeBuffer(P,0,z,0,_*s.driveWords),g+=_,I&&g===I&&(l=!0,k=I=0,D());let R=!S&&(l||h>=U);if(R)for(let w=0;w<16;w++)N.copyBufferToBuffer(s.positions,(w+1)*s.verticesPerCopy*16-64,T,w*64,64);c(N,o.getCurrentTexture(),q,C),t.queue.submit([N.finish()]),R&&(S=!0,U=h+140,ee(g,L,f).catch(fe)),v=l&&!R,x++;let H=g;t.queue.onSubmittedWorkDone().then(()=>{x--,E.dataset.failed||(xe.hidden=!0,E.dataset.ticks=H)})}requestAnimationFrame(J)}Qe().catch(fe);
