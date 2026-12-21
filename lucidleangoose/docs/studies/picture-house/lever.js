var ge=(e,t)=>e.map((a,n)=>a-t[n]),Ze=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],xe=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],Be=e=>e?.length===3&&e.every(Number.isFinite);function qe(e,t={}){let{points:a,tets:n,materials:r=[],fixed:v=[],addedMass:h=[]}=e,f=a.length,d=c=>Number.isInteger(c)&&c>=0&&c<f;if(!f||!n.length||!a.every(Be)||!v.every(d))throw Error("Invalid VBD nodes");let l=new Set(v),y=a.map(()=>new Set),k=a.map(()=>[]),I=new Float64Array(f),B=new Float32Array(20*n.length),p=new Uint32Array(B.buffer),g=0;n.forEach((c,b)=>{if(c.length!==4||!c.every(d))throw Error("Invalid tet "+b);let[S,j,Y,D]=c.map(O=>a[O]),V=ge(j,S),X=ge(Y,S),K=ge(D,S),$=[xe(X,K),xe(K,V),xe(V,X)],M=Ze(V,$[0]),_=Math.abs(M)/6;if(!(_>1e-15))throw Error("Degenerate rest tet "+b);g+=_;let{mu:J,lambda:re,rho:ie,kd:U=0,fibre:R=[0,1,0],strength:Z=0}={...t,...r[b]};if(![J,re,ie,U,Z].every(Number.isFinite)||J<=0||re<=0||ie<=0||U<0||Z<0||!Be(R)||!Math.hypot(...R))throw Error("Invalid material "+b);p.set(c,20*b),$.forEach((O,Q)=>B.set([...O.map(L=>L/M),[_*J,_*re,U][Q]],20*b+4+4*Q)),B.set([...R.map(O=>O/Math.hypot(...R)),Z*_],20*b+16),c.forEach((O,Q)=>{I[O]+=ie*_/4,k[O].push(4*b+Q);for(let L of c)L!==O&&y[O].add(L)})});let o=new Int32Array(f).fill(-1),s=[],z=a.map((c,b)=>b).filter(c=>!l.has(c));z.sort((c,b)=>y[b].size-y[c].size);for(let c of z){let b=new Set(Array.from(y[c],j=>o[j])),S=0;for(;b.has(S);)S++;o[c]=S,(s[S]??=[]).push(c)}let q=new Float32Array(f*4),w=new Uint32Array(f*4),u=new Uint32Array(4*n.length),F=0,N=s.flat();for(let c=0;c<f;c++){let b=h[c]??0;if(!I[c]||!Number.isFinite(b)||b<0)throw Error("Invalid mass at vertex "+c);I[c]+=b,q.set([...a[c],l.has(c)?0:I[c]],4*c),w.set([F,k[c].length,N[c]??0,0],4*c),u.set(k[c],F),F+=k[c].length}if(e.dragArea!==void 0){if(e.dragArea.length!==f||!e.dragArea.every(b=>Number.isFinite(Math.fround(b))&&b>=0))throw Error("Invalid VBD drag area");let c=new Float32Array(w.buffer);for(let b=0;b<f;b++)c[4*b+3]=e.dragArea[b]}return{vertices:q,index:w,edges:u,elements:B,colors:s,volume:g,mass:I}}var je=`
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
`;var Qe=`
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
`,Pe=(e,t,a,n=1,r=!1)=>`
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
const copies=${n}u;
${n>1?`@group(0) @binding(5) var<uniform> inputs:array<Parameters,copies>;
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
    let goal=1.-${a?"select(step.shortening,step.antagonist,(entry>>2u)>=link.split)":"step.shortening"};
    if(r>goal){
      let normal=u/r;let lever=dot(g,e.fibre.xyz);
      grad+=e.fibre.w*lever*(r-goal)*normal;
      H+=e.fibre.w*lever*lever*((1.-goal/r)*I+(goal/r)*outer(normal));
    }
  }
  let loss=e.c.w/step.h;
  return Block(-grad-loss*(H*change),(1.+loss)*H);
}
${e?je:Qe}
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
`;function Ie(e,t,a,n,r){let v=0,h=e.map(f=>{let d=v;return v+=f.length,d});return`
const starts=array<u32,${h.length+1}>(${[...h,v].map(f=>f+"u")});
const weights=array<f32,${t.length}>(${t.map(f=>f.toExponential(10))});
@compute @workgroup_size(64)
fn island(@builtin(local_invocation_index) lane:u32,@builtin(workgroup_id) group:vec3u){
  beginCopy(group.y);
  for(var k=0u;k<${t.length}u;k++){
    for(var c=0u;c<${h.length}u;c++){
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
    ${a?`for(var i=nodeBase+lane;i<nodeBase+arrayLength(&x)/copies;i+=64u){
      if(x[i].w>0.){extrapolate(i,weights[k]);}
    }
    storageBarrier();`:""}
    ${r?`if(lane==0u){solveHinge(false);}
    storageBarrier();`:""}
    ${n?`for(var j=lane;j<arrayLength(&tets);j+=64u){updateVolume(j);}
    storageBarrier();`:""}
  }
}
`}function Ae({mode:e="hard",alpha:t=.95,gamma:a=.99,start:n=1,beta:r=1}={}){if(!["hard","finite"].includes(e)||![t,a,n,r].every(Number.isFinite)||t<0||t>1||a<0||a>=1||n<=0||n>1||r<0)throw Error("Invalid AVBD volume parameters");return{mode:e,alpha:t,gamma:a,start:n,beta:r}}function Fe(e){if(!e)return`
fn bulk(j:u32,J:f32,nominal:f32)->vec2f{return vec2f(nominal*(J-1.),nominal);}
`;let{mode:t,alpha:a,gamma:n,start:r,beta:v}=e;return`
const hard=${t==="hard"};
const alpha:f32=${a.toExponential(10)};
const gamma:f32=${n.toExponential(10)};
const initial:f32=${r.toExponential(10)};
const beta:f32=${v.toExponential(10)};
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
`}function Ee(e,t=[0,0,0]){let a=new Float32Array(20);if(e==null)return a;let{position:n,velocity:r,radius:v,mass:h,restitution:f}=e;if(![n,r].every(d=>d?.length===3&&d.every(Number.isFinite))||![v,h,f].every(Number.isFinite)||v<=0||h<=0||f<0||f>1||(a.set(Array.from(n,(d,l)=>d-t[l])),a.set([v,...r,h,f],3),!a.every(Number.isFinite)||a[3]<=0||a[7]<=0))throw Error("Invalid free ball");return a}var Ce=`
  ball:vec4f,     // position and radius, zero when disabled
  flight:vec4f,   // velocity and mass
  material:vec4f, // restitution, integrated normal load, peak impulse, age
  strike:vec4f,   // time fraction (-1 for no event), J, angular impulse, incident vn
  normal:vec4f,   // shaft to ball, distance along shaft
`,Ne=`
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
`;var ue=52;function Te(e,t,a=[0,0,0]){let n=t.pivot===void 0?[-.032,-.206,0]:Array.from(t.pivot??[],(o,s)=>Number.isFinite(o)?o-a[s]:NaN),{offset:r=.048,angle:v=-1.06,lower:h=-1.57,upper:f=.9,first:d=e.tip,count:l=e.sides+1,stiffness:y=3500,length:k=.24,mass:I=.12,drag:B=.019}=t;if(![r,v,h,f,y,k,I,B].every(Number.isFinite)||n.length!==3||!n.every(o=>Number.isFinite(Math.fround(o)))||!Number.isInteger(d)||d<0||!Number.isInteger(l)||l<1||d+l>e.points.length||h>=f||v<h||v>f||k<=0||I<=0||y<=0||B<0||r<0||r>k)throw Error("Invalid tendon or hinge");let p=t.extensor,g=new Float32Array(ue+(p?2:1)*l);g.set([v,0,v,v],0),g.set([...n,r,k,I,B,y/l,h,f],8),new Uint32Array(g.buffer).set([d,l],18);for(let o=0;o<l;o++){let[s,z,q]=e.points[d+o];if(g[ue+o]=Math.hypot(s-n[0]-r*Math.cos(v),z-n[1]-r*Math.sin(v),q-n[2]),!(g[ue+o]>1e-6))throw Error("Degenerate tendon")}if(p){let{first:o,radius:s,reference:z,split:q,shaft:w}=p;if(!Number.isInteger(o)||o<d+l||o+l>e.points.length||![s,z,w].every(Number.isFinite)||s<=0||s>k||z<h||z>f||h<=-Math.PI||w<=0||!Number.isInteger(q)||q<1||q>=e.tets.length)throw Error("Invalid extensor");new Uint32Array(g.buffer).set([o,q],20),g.set([s,w],22);for(let u=0;u<l;u++){let[F,N,c]=e.points[o+u],b=Math.hypot(F-n[0]+s,N-n[1],c-n[2]);g[ue+l+u]=b+s*(Math.PI+z)}}return g}var ye=`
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
`,tt=`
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
`;function Se(e,t){return`
${ye}
@group(0) @binding(${e}) var<storage,read_write> link:Hinge;
${t?Ne:""}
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
${t?tt:""}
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
`}async function _e(e,t,a={}){let{dt:n=1/120,copies:r=1,iterations:v=5,spectralRadius:h=0,initialVelocity:f=[0,0,0]}=a;if(!Number.isFinite(n)||n<=0||!Number.isInteger(v)||v<1||v>512||!(h>=0&&h<1))throw Error("Invalid VBD integration parameters");if(!Number.isSafeInteger(r)||r<1||r>1&&(!a.island||a.hinge))throw Error("VBD copies need independent islands without a hinge");let d=a.avbd?Ae(a.avbd):null;if(d&&h)throw Error("AVBD requires spectralRadius=0 to avoid unstable dual updates");let l=Array.from(a.worldOrigin??[0,0,0]);if(l.length!==3||!l.every(Number.isFinite))throw Error("Invalid VBD world origin");Object.freeze(l),l.some(i=>i!==0)&&(t={...t,points:t.points.map(i=>Array.from(i,(P,C)=>P-l[C]))});let{vertices:y,index:k,edges:I,elements:B,colors:p,mass:g,volume:o}=qe(t,a),s=y.length/4,z=r>1,q=t.dragArea!==void 0,w=a.island===!0&&s<=1024&&p.length>0,u=q?20:16,F=Math.min(e.limits.maxStorageBufferBindingSize,e.limits.maxBufferSize);if(z&&(!w||r>e.limits.maxComputeWorkgroupsPerDimension||r*u*4>e.limits.maxUniformBufferBindingSize||r*Math.max(s*96,d?t.tets.length*12:0)>F))throw Error("VBD copies exceed the island or buffer limits");let N=GPUBufferUsage,c=new Float32Array(4*s*r),b=new Float32Array(24*s*r);for(let i=0;i<s;i++)y[4*i+3]&&(b.set(f,24*i+8),b.set(f,24*i+12));for(let i=0;i<r;i++)c.set(y,i*s*4),i&&b.copyWithin(i*s*24,0,s*24);let S=e.limits.minUniformBufferOffsetAlignment,j=new ArrayBuffer(S*(p.length+v+1)),Y=[],D=0,V=1;p.forEach((i,P)=>{if(new Uint32Array(j,S*P,1)[0]=D,D+=i.length,i.length>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches")});for(let i=0;i<v;i++)i>0&&(V=i===1?2/(2-h**2):4/(4-h**2*V)),Y.push(V),new Float32Array(j,S*(p.length+i),2)[1]=V;let X=Math.ceil(t.tets.length/64);if(d&&X>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches");let K=a.avbd?.contacts===!0,$=a.hinge?Te(t,a.hinge,l):null,M=7+ +!!d+Number(K),_=!!a.hinge?.extensor,J=Pe(K,$,_,r,q)+Fe(d)+($?Se(M,_):"")+(w?Ie(p,Y,h>0,d,$):""),re=e.createShaderModule({label:"Vertex block descent",code:J}),ie=(await re.getCompilationInfo()).messages.filter(i=>i.type==="error");if(ie.length)throw Error(ie.map(i=>i.lineNum+" "+i.message).join(`
`));let U=["storage","storage","read-only-storage","read-only-storage","read-only-storage","uniform","uniform"],R=[c,b,B,k,I,new Float32Array(u*r),j];d&&(U.push("storage"),R.push(new Float32Array(3*t.tets.length*r)),K&&(U.push("storage"),R.push(new Float32Array(8*s*r)))),$&&(U.push("storage"),R.push($));let Z=e.createBindGroupLayout({entries:U.map((i,P)=>({binding:P,visibility:GPUShaderStage.COMPUTE,buffer:{type:i,hasDynamicOffset:P===6}}))}),O=e.createPipelineLayout({bindGroupLayouts:[Z]}),Q=w?["predict","island","finish"]:["predict","relax","finish","accelerate"];d&&Q.push(...w?["warm"]:["warm","dual"]),$&&!w&&Q.push("hingeSweep");let L=Object.fromEntries(await Promise.all(Q.map(async i=>[i,await e.createComputePipelineAsync({layout:O,compute:{module:re,entryPoint:i}})]))),H=R.map((i,P)=>{let C=(U[P]==="uniform"?N.UNIFORM:N.STORAGE)|N.COPY_DST|(P<2||P===M?N.COPY_SRC:0),A=e.createBuffer({size:i.byteLength,usage:C});return e.queue.writeBuffer(A,0,i),A}),m=e.createBindGroup({layout:Z,entries:H.map((i,P)=>({binding:P,resource:{buffer:i,size:P===6?8:i.size}}))}),x=R[5];function E(i,{gravity:P=a.gravity??[0,-9.81,0],floor:C=l[1]-1e3,penalty:A=3500,friction:le=.45,epsilon:se=.02,probe:te=[...l,0],shortening:oe=0,payload:ze=0,antagonist:ve=0,wind:me=[0,0,0],density:he=1.225,dragScale:fe=1}={}){if(i.set(P),i[3]=n,i.set([C-l[1],A,le,se],4),i.set([te[0]-l[0],te[1]-l[1],te[2]-l[2],te[3]],8),i[12]=oe,i[13]=ze,i[14]=ve,me.length!==3||!Number.isFinite(he)||he<0||!Number.isFinite(fe)||fe<0||!q&&(fe!==1||me.some(Ye=>Ye!==0)))throw Error("Invalid VBD wind or missing drag area");if(q&&i.set([...me,he*fe],16),!i.every(Number.isFinite)||P.length!==3||te.length!==4||te[3]<0||se<=0||le<0||A<0||oe<0||oe>=1||ze<0||ve<0||ve>=1)throw Error("Invalid VBD drive")}function G(i){E(x.subarray(0,u),i);for(let P=1;P<r;P++)x.copyWithin(P*u,0,u);e.queue.writeBuffer(H[5],0,x)}function ee(i,P=new Float32Array(u*r)){if(!(P instanceof Float32Array)||P.length!==u*r)throw Error("Invalid VBD drive storage");if(i.length!==r)throw Error("Expected one VBD drive per copy");for(let C=0;C<r;C++)E(P.subarray(C*u,(C+1)*u),i[C]);return P}function ae(i){e.queue.writeBuffer(H[5],0,ee(i,x))}function W(i,P,C=0){i.copyBufferToBuffer(P,C,H[5],0,x.byteLength)}G();function Je(i,P,C=0){if(z)throw Error("Use driveAll for independent probes");i.copyBufferToBuffer(P,C,H[5],32,16)}function Xe(i,P=1,C=null){if(z&&C)throw Error("Use driveAll for independent actuators");C&&i.copyBufferToBuffer(C,0,H[5],48,4),_&&C&&i.copyBufferToBuffer(C,4,H[5],56,4);let A=i.beginComputePass(),le=Math.ceil(s/64);A.setBindGroup(0,m,[0]);for(let se=0;se<P;se++){if(d&&(A.setPipeline(L.warm),A.dispatchWorkgroups(X,r)),A.setPipeline(L.predict),A.dispatchWorkgroups(le,r),w)A.setPipeline(L.island),A.dispatchWorkgroups(1,r);else for(let te=0;te<v;te++){A.setPipeline(L.relax);for(let oe=0;oe<p.length;oe++)A.setBindGroup(0,m,[oe*S]),A.dispatchWorkgroups(p[oe].length);h&&(A.setPipeline(L.accelerate),A.setBindGroup(0,m,[(p.length+te)*S]),A.dispatchWorkgroups(le,r)),$&&(A.setPipeline(L.hingeSweep),A.dispatchWorkgroups(1)),d&&(A.setPipeline(L.dual),A.dispatchWorkgroups(X,r))}A.setPipeline(L.finish),A.dispatchWorkgroups(le,r)}A.end()}return{origin:l,copies:r,verticesPerCopy:s,driveAll:ae,packDrives:ee,encodeDrives:W,driveWords:x.length,positions:H[0],history:H[1],colors:p,mass:g,volume:o,dt:n,iterations:v,fused:w,drive:G,encode:Xe,encodeProbe:Je,hinge:$?H[M]:null,encodeGravity(i,P,C=0){if(z)throw Error("Use driveAll for independent gravity");i.copyBufferToBuffer(P,C,H[5],0,12)},launchBall(i){if(!_)throw Error("Free ball requires a paired hinge");e.queue.writeBuffer(H[M],128,Ee(i,l))},reset(){e.queue.writeBuffer(H[0],0,c),e.queue.writeBuffer(H[1],0,b),d&&e.queue.writeBuffer(H[7],0,R[7]),K&&e.queue.writeBuffer(H[8],0,R[8]),$&&e.queue.writeBuffer(H[M],0,$)},destroy(){for(let i of H)i.destroy()}}}function He({layers:e=12,sides:t=12,load:a=.18}={}){if(!Number.isInteger(t)||t<6||t%2||!Number.isInteger(e)||e<6||!Number.isFinite(a)||a<0)throw Error("Invalid VBD specimen");let n=[],r=[],v=[],h=[],f=[],d=[],l=1+2*t,y=.286,k={rho:1060,mu:6500,lambda:45e3,kd:12e-5,strength:54e3},I={rho:1110,mu:48e3,lambda:135e3,kd:12e-5},B={rho:920,mu:1800,lambda:21e3,kd:2e-4},p=(o,s,z)=>o*l+(z-1)*t+(s+t)%t+1;for(let o=0;o<=e;o++){let s=o/e,z=.143-y*s,q=Math.pow(Math.sin(s*Math.PI),1.48)*(1.13-.34*s);n.push([0,z,0]);for(let w of[1,2]){let u=.012+.025*q+(w===2?.005+.005*q:0);for(let F=0;F<t;F++){let N=2*Math.PI*F/t;n.push([u*Math.cos(N),z,.9*u*Math.sin(N)])}}for(let w=0;w<l;w++)o||r.push(w),v.push(o===e?a/l:0)}function g(o,s){let[z,q,w]=o.sort((u,F)=>u-F);h.push([z,q,w,w+l],[z,q,q+l,w+l],[z,z+l,q+l,w+l]);for(let u=0;u<3;u++)f.push([k,B,I][s]),d.push(s)}for(let o=0;o<e;o++)for(let s=0;s<t;s++){let z=p(o,s,1),q=p(o,s+1,1),w=p(o,s,2),u=p(o,s+1,2);g([o*l,z,q],o===0||o===e-1?2:0),g([z,q,u],1),g([z,w,u],1)}return{points:n,tets:h,fixed:r,addedMass:v,materials:f,kinds:d,tip:e*l,row:l,layers:e,sides:t,index:p}}function Ve(e,t=e.points.flat()){return e.tets.map(([a,n,r,v])=>{let h=o=>[0,1,2].map(s=>t[3*o+s]-t[3*a+s]),[f,d,l]=h(n),[y,k,I]=h(r),[B,p,g]=h(v);return(f*(k*g-I*p)+d*(I*B-y*g)+l*(y*p-k*B))/6})}function $e(e,t){return it(e,t,0,!0)}var rt=`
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
`;async function it(e,t,a,n,r=!1){let v=GPUBufferUsage,h=e.createBuffer({size:16,usage:v.STORAGE|v.COPY_DST|v.COPY_SRC}),f=e.createBuffer({size:16,usage:v.UNIFORM|v.COPY_DST}),d=e.createShaderModule({code:`
@group(0) @binding(0) var<storage,read> x:array<vec4f>;
@group(0) @binding(1) var<storage,read_write> signal:vec4f;
@group(0) @binding(2) var<uniform> drive:vec4f;
@compute @workgroup_size(1)
fn sense(){
  ${r?rt:n?`
  let d=x[0].x;
  let e=drive.y-d;
  let rate=x[0].y;
  let integral=clamp(signal.w+drive.w*.52*e,0.,.36);
  let effort=clamp(integral+.14*e-.016*rate,0.,.36);`:`
  let d=distance(x[0].xyz,x[${a}].xyz);
  // Direct mode observes the stress test after its final solve.
  if(drive.z<0.){signal=vec4f(drive.x,d,0.,drive.x);return;}
  let v=(d-signal.y)/drive.w;
  let e=d-drive.y;
  // Bounded proportional and integral effort with a leaky velocity estimate.
  let rate=mix(signal.z,v,.16);
  let integral=clamp(signal.w+drive.w*17.*e,0.,.36);
  let effort=clamp(integral+2.4*e+.054*rate,0.,.36);`}
  ${r?"":`
  let request=select(drive.x,effort,drive.z>0.);
  let activation=mix(signal.x,request,1.-exp(-drive.w/.047));
  signal=vec4f(activation,d,rate,select(activation,integral,drive.z>0.));`}
}`}),l=(await d.getCompilationInfo()).messages.filter(p=>p.type==="error");if(l.length)throw Error(l.map(p=>p.message).join(`
`));let y=await e.createComputePipelineAsync({layout:"auto",compute:{module:d,entryPoint:"sense"}}),k=e.createBindGroup({layout:y.getBindGroupLayout(0),entries:[n?t.hinge:t.positions,h,f].map((p,g)=>({binding:g,resource:{buffer:p}}))});function I(){e.queue.writeBuffer(h,0,new Float32Array([0,r?0:.286,0,0]))}function B(p){let g=p.beginComputePass();g.setPipeline(y),g.setBindGroup(0,k),g.dispatchWorkgroups(1),g.end()}return I(),{sensor:h,reset:I,encodeTarget(p,g,o=0){p.copyBufferToBuffer(g,o,f,4,4)},measureDirect(p,g){e.queue.writeBuffer(f,0,new Float32Array([g,0,-1,t.dt])),B(p)},target(p,g,o){e.queue.writeBuffer(f,0,new Float32Array([p,g,+o,t.dt]))},encode(p,g){for(let o=0;o<g;o++)B(p),t.encode(p,1,h)},destroy(){h.destroy(),f.destroy()}}}var Me=`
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
`;var Re=`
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
`;async function De(e,t,a,n,r=""){let{sides:v,layers:h,row:f}=n,d=!!n.hinge?.extensor,l=d?2:1,y=GPUBufferUsage,k=e.createBuffer({size:32,usage:y.UNIFORM|y.COPY_DST}),I=new Uint32Array(n.tets.length*8),B=new Float32Array(I.buffer),p=Ve(n);n.tets.forEach((m,x)=>{I.set(m,8*x),I[8*x+4]=n.kinds[x],B[8*x+5]=1/(6*p[x])});let g=Z(I,y.STORAGE),o=e.createBuffer({size:8,usage:y.STORAGE|y.COPY_SRC}),s=e.createShaderModule({code:`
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
const sides=${v};
const row=${f};
const layers=${h};
const PI=3.14159265;
fn eye(q:vec3f)->vec3f{
  let s=sin(lens.yaw);let c=cos(lens.yaw);
  return vec3f(c*q.x+s*q.z,q.y,c*q.z-s*q.x);
}
fn project(q:vec3f)->vec4f{
  ${d?`let scale=min(2.65,lens.aspect*4.6);
  return vec4f((q.x-.104*cos(lens.yaw))*scale/lens.aspect,(q.y-.037)*scale,.5-q.z,1.);`:r?`let scale=min(2.68,lens.aspect*4.);
  return vec4f((q.x-.055*cos(lens.yaw))*scale/lens.aspect,(q.y+.151)*scale,.5-q.z,1.);`:`
  let zoom=min(4.91,lens.aspect*9.);
  return vec4f(q.x*zoom/lens.aspect,(q.y+.008)*zoom,.5-q.z,1);`}
}
${r}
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
    let sphere=${d?"select(lens.probe,joint.ball,joint.ball.w>0.)":"lens.probe"};
    q=sphere.xyz+sphere.w*vec3f(s*cos(2.*PI*a),cos(PI*t),s*sin(2.*PI*a));
  }else{
    if(partial&&kind>.5){a=.218+.071*sin(5.*t-.34)+.52*a;}
    let r=i32(v.z);
    q=at(t,a,r);
    if(fract(v.z)>0.){q=mix(q,at(t,a,r+1),fract(v.z));}
  }
  q=eye(q);
  ${d?`if(kind==3.){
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
${d?Re:""}
@fragment fn shade(v:Vertex)->@location(0) vec4f{
  let uv=v.uv;
  let a=uv.x;let t=uv.y;
  let end=min(t,1.-t);
  var n=normalize(cross(dpdy(v.q),dpdx(v.q)));
  ${d?`if(v.kind>2.5){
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
${Me}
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
}`}),z=(await s.getCompilationInfo()).messages.filter(m=>m.type==="error");if(z.length)throw Error(z.map(m=>m.lineNum+" "+m.message).join(`
`));let q=[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}],w=[a.positions,k,g];r&&(q.push({binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}),w.push(a.hinge));let u=e.createBindGroupLayout({entries:q}),F=e.createBindGroup({layout:u,entries:q.map(({binding:m},x)=>({binding:m,resource:{buffer:w[x]}}))}),N=e.createPipelineLayout({bindGroupLayouts:[u]}),c=(m,x,E,G)=>e.createRenderPipelineAsync({layout:N,vertex:{module:s,entryPoint:m,buffers:E?[E]:[]},fragment:{module:s,entryPoint:x,targets:[{format:t,blend:G}]},depthStencil:{format:"depth24plus",depthWriteEnabled:!G,depthCompare:"less"}}),b={srcFactor:"one",dstFactor:"one"},S=d?await c("trailPoint","trailInk",{arrayStride:16,stepMode:"instance",attributes:[{format:"float32x4",offset:0,shaderLocation:0}]}):null,[j,Y,D,V,X,K]=await Promise.all([c("surface","shade",{arrayStride:16,attributes:[{format:"float32x4",offset:0,shaderLocation:0}]}),c("bound","march",null),c("splat","density",null,{color:b,alpha:b}),c("tet","colour",null),e.createComputePipelineAsync({layout:"auto",compute:{module:s,entryPoint:"extremes"}}),r?c("fixture","finishPart",null):null]),$=e.createBindGroup({layout:X.getBindGroupLayout(0),entries:[[0,a.positions],[2,g],[3,o]].map(([m,x])=>({binding:m,resource:{buffer:x}}))}),M=[],_=[];function J(m,x,E){let G=M.length/4;for(let ee=0;ee<=m;ee++)for(let ae=0;ae<=x;ae++){let W=M.length/4;M.push(...E(ee/m,ae/x)),ee&&ae&&_.push(W,W-1,W-x-2,W,W-x-2,W-x-1)}return G}let re=d?48:112,ie=d?48:96,U=d?56:96;J(re,U,(m,x)=>[m,x,1,0]),J(ie,U,(m,x)=>[m,x,2,1]);for(let m of[0,1])J(1,U,(x,E)=>[m,E,1+x,2]),J(ie,1,(x,E)=>[x,m,1+E,2]),J(re,1,(x,E)=>[x,m,E,0]);let R=_.length;J(48,24,(m,x)=>[m,x,0,3]);function Z(m,x){let E=e.createBuffer({size:m.byteLength,usage:x|y.COPY_DST});return e.queue.writeBuffer(E,0,m),E}let O=Z(new Float32Array(M),y.VERTEX),Q=Z(new Uint32Array(_),y.INDEX);function L(m,x){let E=m.beginComputePass();E.setPipeline(X),E.setBindGroup(0,$),E.dispatchWorkgroups(1),E.end(),m.copyBufferToBuffer(o,0,x,16,8)}function H(m,x,E,G,ee,ae=0,W){e.queue.writeBuffer(k,0,new Float32Array([x,E,G,ae,...ee])),m.setBindGroup(0,F),m.setPipeline(j),m.setVertexBuffer(0,O),m.setIndexBuffer(Q,"uint32"),G<2&&m.drawIndexed(R,l),(ee[3]||W)&&m.drawIndexed(_.length-R,1,R),K&&(m.setPipeline(K),m.draw(720,d?12+2*n.hinge.count+24+9:12+n.sides+1+7)),G===3&&(m.setPipeline(Y),m.draw(6,h*l)),G===2&&(m.setPipeline(D),m.draw(6,n.tets.length)),G===4&&(m.setPipeline(V),m.draw(12,n.tets.length)),W?.count&&(m.setPipeline(S),m.setVertexBuffer(0,W.buffer),m.draw(6,W.count))}return{draw:H,sample:L}}var Le=`
${ye}
@group(0) @binding(4) var<storage,read> joint:Hinge;
struct Bar {a:vec3f,b:vec3f,ra:f32,rb:f32,tint:vec3f}
`,nt=`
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
`,at=`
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
`,Oe=`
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
`,Ue=Le+nt+Oe,Ft=Le+at+Oe;var ne=e=>document.getElementById(e),T=ne("stage"),we=ne("note"),de=ne("view"),We=new URL(location.href),be=We.searchParams,Ge=["cutaway","fat","splats","sdf","volume"];function pe(e){T.dataset.failed="true",we.textContent=e.message,we.hidden=!1}function Ke(e){ot(e).catch(pe)}async function ot(e){let t=await navigator.gpu?.requestAdapter();if(!t)throw Error("This experiment needs WebGPU. Enable hardware acceleration in Chrome or Edge.");let a=await t.requestDevice();a.onuncapturederror=j=>pe(j.error),a.lost.then(()=>pe(Error("Device lost. Reload to restart.")));let n=T.getContext("webgpu"),r=navigator.gpu.getPreferredCanvasFormat();n.configure({device:a,format:r,alphaMode:"premultiplied"}),de.selectedIndex=Math.max(0,Ge.indexOf(be.get("view")));let v=0,h=0,f=0,d=0,l=0,y=!1,k=!0,I=0,B,p=-.19,g=0,o=await e({el:ne,device:a,format:r,query:be,share:F,redraw:()=>{k=!0,I++}}),{solver:s,controller:z,renderer:q,pair:w}=o,u=a.createBuffer({size:w?64:36,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});function F(){be.set("view",Ge[de.selectedIndex]),o.share(),history.replaceState(null,"",We)}function N(){s.reset(),z.reset(),I++,v=h=f=l=0,k=!0,o.reset()}N(),ne("reset").onclick=()=>{N(),c(!1)};function c(j){j?T.dataset.pausedAt=v:delete T.dataset.pausedAt,y=j,ne("pause").textContent=j?"Resume":"Pause",h=0,k=!0}ne("pause").onclick=()=>c(!y),de.onchange=()=>{F(),k=!0},new ResizeObserver(()=>{let j=Math.min(devicePixelRatio,1.7,1600/Math.max(1,T.clientWidth,T.clientHeight));T.width=Math.max(1,Math.round(T.clientWidth*j)),T.height=Math.max(1,Math.round(T.clientHeight*j)),B?.destroy(),B=a.createTexture({size:[T.width,T.height],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT}),k=!0}).observe(T),T.onpointerdown=j=>{T.setPointerCapture(j.pointerId),g=j.clientX},T.onpointermove=j=>{T.hasPointerCapture(j.pointerId)&&(p+=.009*(j.clientX-g),g=j.clientX,k=!0)};async function b(j,Y){await u.mapAsync(GPUMapMode.READ);let D=new Float32Array(u.getMappedRange()).slice();if(u.unmap(),Y===I){if(!D.every(Number.isFinite))throw Error("Non-finite joint state");ne("angle").value=(90+D[0]*180/Math.PI).toFixed(1)+"\xB0",o.measure(D),ne("elapsed").textContent=(j*s.dt).toFixed(2)+" s",T.dataset.sampled=j}}function S(j){if(T.dataset.failed||(requestAnimationFrame(S),!B||d>=2||document.hidden))return;let Y=o.rate?.(v)??1;y||(f=Math.min(4,f+(h?(j-h)*Y/1e3/s.dt:1))),h=j;let D=y?0:Math.min(Math.floor(f),o.limit?.(v)??4);if(!k&&!D)return;f-=D;let V=a.createCommandEncoder(),{probe:X=[0,0,0,0],payload:K,trail:$}=o.step(V,v,D);v+=D;let M=V.beginRenderPass({colorAttachments:[{view:n.getCurrentTexture().createView(),clearValue:[0,0,0,0],loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:B.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"discard"}});q.draw(M,T.width/T.height,p,de.selectedIndex,X,K,$),M.end();let _=(k||j>l)&&u.mapState==="unmapped";_&&(V.copyBufferToBuffer(s.hinge,0,u,0,32),w&&V.copyBufferToBuffer(s.hinge,96,u,32,16),V.copyBufferToBuffer(z.sensor,0,u,w?48:32,w?8:4),w&&V.copyBufferToBuffer(s.hinge,164,u,56,8)),a.queue.submit([V.finish()]),_&&(l=j+90,b(v,I).catch(pe)),k=y&&!_,d++,a.queue.onSubmittedWorkDone().then(()=>{d--,T.dataset.failed||(we.hidden=!0)})}requestAnimationFrame(S)}var ke=["pull","rest","hold"];Ke(async({el:e,device:t,format:a,query:n,share:r,redraw:v})=>{let h=e("pin"),f=e("mass");["0","24","48"].includes(n.get("pin"))&&(h.value=n.get("pin"));let d=+h.value/1e3;f.value=n.get("load")??40;let l=He({load:0}),y=await _e(t,l,{hinge:{offset:d},island:!0,avbd:{contacts:!0}}),k=await $e(t,y),I=await De(t,a,y,l,Ue),B="rest",p=!0;function g(){n.set("load",f.value),n.set("pin",h.value),n.set("action",p?"pull":B)}function o(u){B=u==="hold"&&d===0?"pull":u,e("lockRow").hidden=B!=="hold",e("lock").checked=!1;for(let F of ke)e(F).setAttribute("aria-pressed",String(B===F));v()}e("hold").disabled=!d;for(let u of ke)e(u).onclick=()=>{p=!1,o(u),r()};function s(){let u=n.get("action");p=!ke.includes(u)||u==="pull",o(p?"rest":u)}h.onchange=()=>{n.set("pin",h.value),n.set("load",f.value),location.replace("?"+n)},e("grams").value=f.value+" g",f.oninput=()=>{e("grams").value=f.value+" g",v()},f.onchange=r;function z([u,,,,F,N,c,b,S]){e("drive").value=(S*100).toFixed(1)+"%",e("force").value=F.toFixed(2)+" N",e("torque").value=N.toFixed(3)+" N\xB7m",e("gravity").value=(Math.abs(c)<5e-4?0:c).toFixed(3)+" N\xB7m",e("arm").value=(b*1e3).toFixed(1)+" mm"}function q(u){return p&&u>=90&&(p=!1,o("pull")),p?90-u:4}function w(u,F,N){let c=f.value*.001;return y.drive({payload:c}),k.target(B==="pull"?.32:0,-Math.PI/6,B==="hold"),B==="hold"&&e("lock").checked?N&&y.encode(u,N,k.sensor):k.encode(u,N),{payload:c}}return{controller:k,renderer:I,solver:y,limit:q,reset:s,step:w,measure:z,share:g}});
