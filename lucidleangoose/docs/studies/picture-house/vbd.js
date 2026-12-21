var ge=(e,t)=>e.map((n,o)=>n-t[o]),Ge=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],ye=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],Be=e=>e?.length===3&&e.every(Number.isFinite);function qe(e,t={}){let{points:n,tets:o,materials:r=[],fixed:h=[],addedMass:v=[]}=e,m=n.length,p=u=>Number.isInteger(u)&&u>=0&&u<m;if(!m||!o.length||!n.every(Be)||!h.every(p))throw Error("Invalid VBD nodes");let s=new Set(h),B=n.map(()=>new Set),q=n.map(()=>[]),k=new Float64Array(m),E=new Float32Array(20*o.length),g=new Uint32Array(E.buffer),c=0;o.forEach((u,y)=>{if(u.length!==4||!u.every(p))throw Error("Invalid tet "+y);let[V,W,te,re]=u.map($=>n[$]),R=ge(W,V),Q=ge(te,V),Y=ge(re,V),D=[ye(Q,Y),ye(Y,R),ye(R,Q)],G=Ge(R,D[0]),H=Math.abs(G)/6;if(!(H>1e-15))throw Error("Degenerate rest tet "+y);c+=H;let{mu:K,lambda:ee,rho:a,kd:w=0,fibre:I=[0,1,0],strength:U=0}={...t,...r[y]};if(![K,ee,a,w,U].every(Number.isFinite)||K<=0||ee<=0||a<=0||w<0||U<0||!Be(I)||!Math.hypot(...I))throw Error("Invalid material "+y);g.set(u,20*y),D.forEach(($,X)=>E.set([...$.map(O=>O/G),[H*K,H*ee,w][X]],20*y+4+4*X)),E.set([...I.map($=>$/Math.hypot(...I)),U*H],20*y+16),u.forEach(($,X)=>{k[$]+=a*H/4,q[$].push(4*y+X);for(let O of u)O!==$&&B[$].add(O)})});let l=new Int32Array(m).fill(-1),f=[],z=n.map((u,y)=>y).filter(u=>!s.has(u));z.sort((u,y)=>B[y].size-B[u].size);for(let u of z){let y=new Set(Array.from(B[u],W=>l[W])),V=0;for(;y.has(V);)V++;l[u]=V,(f[V]??=[]).push(u)}let j=new Float32Array(m*4),P=new Uint32Array(m*4),b=new Uint32Array(4*o.length),S=0,N=f.flat();for(let u=0;u<m;u++){let y=v[u]??0;if(!k[u]||!Number.isFinite(y)||y<0)throw Error("Invalid mass at vertex "+u);k[u]+=y,j.set([...n[u],s.has(u)?0:k[u]],4*u),P.set([S,q[u].length,N[u]??0,0],4*u),b.set(q[u],S),S+=q[u].length}if(e.dragArea!==void 0){if(e.dragArea.length!==m||!e.dragArea.every(y=>Number.isFinite(Math.fround(y))&&y>=0))throw Error("Invalid VBD drag area");let u=new Float32Array(P.buffer);for(let y=0;y<m;y++)u[4*y+3]=e.dragArea[y]}return{vertices:j,index:P,edges:b,elements:E,colors:f,volume:c,mass:k}}var Pe=`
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
`;var We=`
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
`,je=(e,t,n,o=1,r=!1)=>`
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
    let goal=1.-${n?"select(step.shortening,step.antagonist,(entry>>2u)>=link.split)":"step.shortening"};
    if(r>goal){
      let normal=u/r;let lever=dot(g,e.fibre.xyz);
      grad+=e.fibre.w*lever*(r-goal)*normal;
      H+=e.fibre.w*lever*lever*((1.-goal/r)*I+(goal/r)*outer(normal));
    }
  }
  let loss=e.c.w/step.h;
  return Block(-grad-loss*(H*change),(1.+loss)*H);
}
${e?Pe:We}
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
`;function Ae(e,t,n,o,r){let h=0,v=e.map(m=>{let p=h;return h+=m.length,p});return`
const starts=array<u32,${v.length+1}>(${[...v,h].map(m=>m+"u")});
const weights=array<f32,${t.length}>(${t.map(m=>m.toExponential(10))});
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
    ${n?`for(var i=nodeBase+lane;i<nodeBase+arrayLength(&x)/copies;i+=64u){
      if(x[i].w>0.){extrapolate(i,weights[k]);}
    }
    storageBarrier();`:""}
    ${r?`if(lane==0u){solveHinge(false);}
    storageBarrier();`:""}
    ${o?`for(var j=lane;j<arrayLength(&tets);j+=64u){updateVolume(j);}
    storageBarrier();`:""}
  }
}
`}function Ie({mode:e="hard",alpha:t=.95,gamma:n=.99,start:o=1,beta:r=1}={}){if(!["hard","finite"].includes(e)||![t,n,o,r].every(Number.isFinite)||t<0||t>1||n<0||n>=1||o<=0||o>1||r<0)throw Error("Invalid AVBD volume parameters");return{mode:e,alpha:t,gamma:n,start:o,beta:r}}function Fe(e){if(!e)return`
fn bulk(j:u32,J:f32,nominal:f32)->vec2f{return vec2f(nominal*(J-1.),nominal);}
`;let{mode:t,alpha:n,gamma:o,start:r,beta:h}=e;return`
const hard=${t==="hard"};
const alpha:f32=${n.toExponential(10)};
const gamma:f32=${o.toExponential(10)};
const initial:f32=${r.toExponential(10)};
const beta:f32=${h.toExponential(10)};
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
`}function Ee(e,t=[0,0,0]){let n=new Float32Array(20);if(e==null)return n;let{position:o,velocity:r,radius:h,mass:v,restitution:m}=e;if(![o,r].every(p=>p?.length===3&&p.every(Number.isFinite))||![h,v,m].every(Number.isFinite)||h<=0||v<=0||m<0||m>1||(n.set(Array.from(o,(p,s)=>p-t[s])),n.set([h,...r,v,m],3),!n.every(Number.isFinite)||n[3]<=0||n[7]<=0))throw Error("Invalid free ball");return n}var Ce=`
  ball:vec4f,     // position and radius, zero when disabled
  flight:vec4f,   // velocity and mass
  material:vec4f, // restitution, integrated normal load, peak impulse, age
  strike:vec4f,   // time fraction (-1 for no event), J, angular impulse, incident vn
  normal:vec4f,   // shaft to ball, distance along shaft
`,Se=`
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
`;var de=52;function Ne(e,t,n=[0,0,0]){let o=t.pivot===void 0?[-.032,-.206,0]:Array.from(t.pivot??[],(l,f)=>Number.isFinite(l)?l-n[f]:NaN),{offset:r=.048,angle:h=-1.06,lower:v=-1.57,upper:m=.9,first:p=e.tip,count:s=e.sides+1,stiffness:B=3500,length:q=.24,mass:k=.12,drag:E=.019}=t;if(![r,h,v,m,B,q,k,E].every(Number.isFinite)||o.length!==3||!o.every(l=>Number.isFinite(Math.fround(l)))||!Number.isInteger(p)||p<0||!Number.isInteger(s)||s<1||p+s>e.points.length||v>=m||h<v||h>m||q<=0||k<=0||B<=0||E<0||r<0||r>q)throw Error("Invalid tendon or hinge");let g=t.extensor,c=new Float32Array(de+(g?2:1)*s);c.set([h,0,h,h],0),c.set([...o,r,q,k,E,B/s,v,m],8),new Uint32Array(c.buffer).set([p,s],18);for(let l=0;l<s;l++){let[f,z,j]=e.points[p+l];if(c[de+l]=Math.hypot(f-o[0]-r*Math.cos(h),z-o[1]-r*Math.sin(h),j-o[2]),!(c[de+l]>1e-6))throw Error("Degenerate tendon")}if(g){let{first:l,radius:f,reference:z,split:j,shaft:P}=g;if(!Number.isInteger(l)||l<p+s||l+s>e.points.length||![f,z,P].every(Number.isFinite)||f<=0||f>q||z<v||z>m||v<=-Math.PI||P<=0||!Number.isInteger(j)||j<1||j>=e.tets.length)throw Error("Invalid extensor");new Uint32Array(c.buffer).set([l,j],20),c.set([f,P],22);for(let b=0;b<s;b++){let[S,N,u]=e.points[l+b],y=Math.hypot(S-o[0]+f,N-o[1],u-o[2]);c[de+s+b]=y+f*(Math.PI+z)}}return c}var Ke=`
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
`,Xe=`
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
`;function _e(e,t){return`
${Ke}
@group(0) @binding(${e}) var<storage,read_write> link:Hinge;
${t?Se:""}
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
${t?Xe:""}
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
`}async function Te(e,t,n={}){let{dt:o=1/120,copies:r=1,iterations:h=5,spectralRadius:v=0,initialVelocity:m=[0,0,0]}=n;if(!Number.isFinite(o)||o<=0||!Number.isInteger(h)||h<1||h>512||!(v>=0&&v<1))throw Error("Invalid VBD integration parameters");if(!Number.isSafeInteger(r)||r<1||r>1&&(!n.island||n.hinge))throw Error("VBD copies need independent islands without a hinge");let p=n.avbd?Ie(n.avbd):null;if(p&&v)throw Error("AVBD requires spectralRadius=0 to avoid unstable dual updates");let s=Array.from(n.worldOrigin??[0,0,0]);if(s.length!==3||!s.every(Number.isFinite))throw Error("Invalid VBD world origin");Object.freeze(s),s.some(i=>i!==0)&&(t={...t,points:t.points.map(i=>Array.from(i,(A,L)=>A-s[L]))});let{vertices:B,index:q,edges:k,elements:E,colors:g,mass:c,volume:l}=qe(t,n),f=B.length/4,z=r>1,j=t.dragArea!==void 0,P=n.island===!0&&f<=1024&&g.length>0,b=j?20:16,S=Math.min(e.limits.maxStorageBufferBindingSize,e.limits.maxBufferSize);if(z&&(!P||r>e.limits.maxComputeWorkgroupsPerDimension||r*b*4>e.limits.maxUniformBufferBindingSize||r*Math.max(f*96,p?t.tets.length*12:0)>S))throw Error("VBD copies exceed the island or buffer limits");let N=GPUBufferUsage,u=new Float32Array(4*f*r),y=new Float32Array(24*f*r);for(let i=0;i<f;i++)B[4*i+3]&&(y.set(m,24*i+8),y.set(m,24*i+12));for(let i=0;i<r;i++)u.set(B,i*f*4),i&&y.copyWithin(i*f*24,0,f*24);let V=e.limits.minUniformBufferOffsetAlignment,W=new ArrayBuffer(V*(g.length+h+1)),te=[],re=0,R=1;g.forEach((i,A)=>{if(new Uint32Array(W,V*A,1)[0]=re,re+=i.length,i.length>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches")});for(let i=0;i<h;i++)i>0&&(R=i===1?2/(2-v**2):4/(4-v**2*R)),te.push(R),new Float32Array(W,V*(g.length+i),2)[1]=R;let Q=Math.ceil(t.tets.length/64);if(p&&Q>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches");let Y=n.avbd?.contacts===!0,D=n.hinge?Ne(t,n.hinge,s):null,G=7+ +!!p+Number(Y),H=!!n.hinge?.extensor,K=je(Y,D,H,r,j)+Fe(p)+(D?_e(G,H):"")+(P?Ae(g,te,v>0,p,D):""),ee=e.createShaderModule({label:"Vertex block descent",code:K}),a=(await ee.getCompilationInfo()).messages.filter(i=>i.type==="error");if(a.length)throw Error(a.map(i=>i.lineNum+" "+i.message).join(`
`));let w=["storage","storage","read-only-storage","read-only-storage","read-only-storage","uniform","uniform"],I=[u,y,E,q,k,new Float32Array(b*r),W];p&&(w.push("storage"),I.push(new Float32Array(3*t.tets.length*r)),Y&&(w.push("storage"),I.push(new Float32Array(8*f*r)))),D&&(w.push("storage"),I.push(D));let U=e.createBindGroupLayout({entries:w.map((i,A)=>({binding:A,visibility:GPUShaderStage.COMPUTE,buffer:{type:i,hasDynamicOffset:A===6}}))}),$=e.createPipelineLayout({bindGroupLayouts:[U]}),X=P?["predict","island","finish"]:["predict","relax","finish","accelerate"];p&&X.push(...P?["warm"]:["warm","dual"]),D&&!P&&X.push("hingeSweep");let O=Object.fromEntries(await Promise.all(X.map(async i=>[i,await e.createComputePipelineAsync({layout:$,compute:{module:ee,entryPoint:i}})]))),_=I.map((i,A)=>{let L=(w[A]==="uniform"?N.UNIFORM:N.STORAGE)|N.COPY_DST|(A<2||A===G?N.COPY_SRC:0),C=e.createBuffer({size:i.byteLength,usage:L});return e.queue.writeBuffer(C,0,i),C}),d=e.createBindGroup({layout:U,entries:_.map((i,A)=>({binding:A,resource:{buffer:i,size:A===6?8:i.size}}))}),x=I[5];function T(i,{gravity:A=n.gravity??[0,-9.81,0],floor:L=s[1]-1e3,penalty:C=3500,friction:le=.45,epsilon:fe=.02,probe:ne=[...s,0],shortening:se=0,payload:ze=0,antagonist:ve=0,wind:he=[0,0,0],density:me=1.225,dragScale:ue=1}={}){if(i.set(A),i[3]=o,i.set([L-s[1],C,le,fe],4),i.set([ne[0]-s[0],ne[1]-s[1],ne[2]-s[2],ne[3]],8),i[12]=se,i[13]=ze,i[14]=ve,he.length!==3||!Number.isFinite(me)||me<0||!Number.isFinite(ue)||ue<0||!j&&(ue!==1||he.some(Re=>Re!==0)))throw Error("Invalid VBD wind or missing drag area");if(j&&i.set([...he,me*ue],16),!i.every(Number.isFinite)||A.length!==3||ne.length!==4||ne[3]<0||fe<=0||le<0||C<0||se<0||se>=1||ze<0||ve<0||ve>=1)throw Error("Invalid VBD drive")}function J(i){T(x.subarray(0,b),i);for(let A=1;A<r;A++)x.copyWithin(A*b,0,b);e.queue.writeBuffer(_[5],0,x)}function ie(i,A=new Float32Array(b*r)){if(!(A instanceof Float32Array)||A.length!==b*r)throw Error("Invalid VBD drive storage");if(i.length!==r)throw Error("Expected one VBD drive per copy");for(let L=0;L<r;L++)T(A.subarray(L*b,(L+1)*b),i[L]);return A}function oe(i){e.queue.writeBuffer(_[5],0,ie(i,x))}function Z(i,A,L=0){i.copyBufferToBuffer(A,L,_[5],0,x.byteLength)}J();function De(i,A,L=0){if(z)throw Error("Use driveAll for independent probes");i.copyBufferToBuffer(A,L,_[5],32,16)}function Oe(i,A=1,L=null){if(z&&L)throw Error("Use driveAll for independent actuators");L&&i.copyBufferToBuffer(L,0,_[5],48,4),H&&L&&i.copyBufferToBuffer(L,4,_[5],56,4);let C=i.beginComputePass(),le=Math.ceil(f/64);C.setBindGroup(0,d,[0]);for(let fe=0;fe<A;fe++){if(p&&(C.setPipeline(O.warm),C.dispatchWorkgroups(Q,r)),C.setPipeline(O.predict),C.dispatchWorkgroups(le,r),P)C.setPipeline(O.island),C.dispatchWorkgroups(1,r);else for(let ne=0;ne<h;ne++){C.setPipeline(O.relax);for(let se=0;se<g.length;se++)C.setBindGroup(0,d,[se*V]),C.dispatchWorkgroups(g[se].length);v&&(C.setPipeline(O.accelerate),C.setBindGroup(0,d,[(g.length+ne)*V]),C.dispatchWorkgroups(le,r)),D&&(C.setPipeline(O.hingeSweep),C.dispatchWorkgroups(1)),p&&(C.setPipeline(O.dual),C.dispatchWorkgroups(Q,r))}C.setPipeline(O.finish),C.dispatchWorkgroups(le,r)}C.end()}return{origin:s,copies:r,verticesPerCopy:f,driveAll:oe,packDrives:ie,encodeDrives:Z,driveWords:x.length,positions:_[0],history:_[1],colors:g,mass:c,volume:l,dt:o,iterations:h,fused:P,drive:J,encode:Oe,encodeProbe:De,hinge:D?_[G]:null,encodeGravity(i,A,L=0){if(z)throw Error("Use driveAll for independent gravity");i.copyBufferToBuffer(A,L,_[5],0,12)},launchBall(i){if(!H)throw Error("Free ball requires a paired hinge");e.queue.writeBuffer(_[G],128,Ee(i,s))},reset(){e.queue.writeBuffer(_[0],0,u),e.queue.writeBuffer(_[1],0,y),p&&e.queue.writeBuffer(_[7],0,I[7]),Y&&e.queue.writeBuffer(_[8],0,I[8]),D&&e.queue.writeBuffer(_[G],0,D)},destroy(){for(let i of _)i.destroy()}}}function Le({layers:e=12,sides:t=12,load:n=.18}={}){if(!Number.isInteger(t)||t<6||t%2||!Number.isInteger(e)||e<6||!Number.isFinite(n)||n<0)throw Error("Invalid VBD specimen");let o=[],r=[],h=[],v=[],m=[],p=[],s=1+2*t,B=.286,q={rho:1060,mu:6500,lambda:45e3,kd:12e-5,strength:54e3},k={rho:1110,mu:48e3,lambda:135e3,kd:12e-5},E={rho:920,mu:1800,lambda:21e3,kd:2e-4},g=(l,f,z)=>l*s+(z-1)*t+(f+t)%t+1;for(let l=0;l<=e;l++){let f=l/e,z=.143-B*f,j=Math.pow(Math.sin(f*Math.PI),1.48)*(1.13-.34*f);o.push([0,z,0]);for(let P of[1,2]){let b=.012+.025*j+(P===2?.005+.005*j:0);for(let S=0;S<t;S++){let N=2*Math.PI*S/t;o.push([b*Math.cos(N),z,.9*b*Math.sin(N)])}}for(let P=0;P<s;P++)l||r.push(P),h.push(l===e?n/s:0)}function c(l,f){let[z,j,P]=l.sort((b,S)=>b-S);v.push([z,j,P,P+s],[z,j,j+s,P+s],[z,z+s,j+s,P+s]);for(let b=0;b<3;b++)m.push([q,E,k][f]),p.push(f)}for(let l=0;l<e;l++)for(let f=0;f<t;f++){let z=g(l,f,1),j=g(l,f+1,1),P=g(l,f,2),b=g(l,f+1,2);c([l*s,z,j],l===0||l===e-1?2:0),c([z,j,b],1),c([z,P,b],1)}return{points:o,tets:v,fixed:r,addedMass:h,materials:m,kinds:p,tip:e*s,row:s,layers:e,sides:t,index:g}}function He(e,t=e.points.flat()){return e.tets.map(([n,o,r,h])=>{let v=l=>[0,1,2].map(f=>t[3*l+f]-t[3*n+f]),[m,p,s]=v(o),[B,q,k]=v(r),[E,g,c]=v(h);return(m*(q*c-k*g)+p*(k*E-B*c)+s*(B*g-q*E))/6})}function be(e,t=0){let n=e%120,o=n>=30&&n<90;if(t>0&&n>=30&&n<90+t){let r=Math.min(1,(n-(o?29:89))/t),h=r*r*(3-2*r);return{shortening:n<60?.36:0,penalty:900,probe:[o?.1-.036*h:.064+.036*h,-.008,0,.035]}}return{shortening:n<60?.36:0,penalty:900,probe:o?[.064,-.008,0,.035]:[0,0,0,0]}}function Ue(e,t,n){return Ze(e,t,n,!1)}var Je=`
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
`;async function Ze(e,t,n,o,r=!1){let h=GPUBufferUsage,v=e.createBuffer({size:16,usage:h.STORAGE|h.COPY_DST|h.COPY_SRC}),m=e.createBuffer({size:16,usage:h.UNIFORM|h.COPY_DST}),p=e.createShaderModule({code:`
@group(0) @binding(0) var<storage,read> x:array<vec4f>;
@group(0) @binding(1) var<storage,read_write> signal:vec4f;
@group(0) @binding(2) var<uniform> drive:vec4f;
@compute @workgroup_size(1)
fn sense(){
  ${r?Je:o?`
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
  ${r?"":`
  let request=select(drive.x,effort,drive.z>0.);
  let activation=mix(signal.x,request,1.-exp(-drive.w/.047));
  signal=vec4f(activation,d,rate,select(activation,integral,drive.z>0.));`}
}`}),s=(await p.getCompilationInfo()).messages.filter(g=>g.type==="error");if(s.length)throw Error(s.map(g=>g.message).join(`
`));let B=await e.createComputePipelineAsync({layout:"auto",compute:{module:p,entryPoint:"sense"}}),q=e.createBindGroup({layout:B.getBindGroupLayout(0),entries:[o?t.hinge:t.positions,v,m].map((g,c)=>({binding:c,resource:{buffer:g}}))});function k(){e.queue.writeBuffer(v,0,new Float32Array([0,r?0:.286,0,0]))}function E(g){let c=g.beginComputePass();c.setPipeline(B),c.setBindGroup(0,q),c.dispatchWorkgroups(1),c.end()}return k(),{sensor:v,reset:k,encodeTarget(g,c,l=0){g.copyBufferToBuffer(c,l,m,4,4)},measureDirect(g,c){e.queue.writeBuffer(m,0,new Float32Array([c,0,-1,t.dt])),E(g)},target(g,c,l){e.queue.writeBuffer(m,0,new Float32Array([g,c,+l,t.dt]))},encode(g,c){for(let l=0;l<c;l++)E(g),t.encode(g,1,v)},destroy(){v.destroy(),m.destroy()}}}var $e=`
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
`;var Me=`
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
`;async function Ve(e,t,n,o,r=""){let{sides:h,layers:v,row:m}=o,p=!!o.hinge?.extensor,s=p?2:1,B=GPUBufferUsage,q=e.createBuffer({size:32,usage:B.UNIFORM|B.COPY_DST}),k=new Uint32Array(o.tets.length*8),E=new Float32Array(k.buffer),g=He(o);o.tets.forEach((d,x)=>{k.set(d,8*x),k[8*x+4]=o.kinds[x],E[8*x+5]=1/(6*g[x])});let c=U(k,B.STORAGE),l=e.createBuffer({size:8,usage:B.STORAGE|B.COPY_SRC}),f=e.createShaderModule({code:`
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
const row=${m};
const layers=${v};
const PI=3.14159265;
fn eye(q:vec3f)->vec3f{
  let s=sin(lens.yaw);let c=cos(lens.yaw);
  return vec3f(c*q.x+s*q.z,q.y,c*q.z-s*q.x);
}
fn project(q:vec3f)->vec4f{
  ${p?`let scale=min(2.65,lens.aspect*4.6);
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
    let sphere=${p?"select(lens.probe,joint.ball,joint.ball.w>0.)":"lens.probe"};
    q=sphere.xyz+sphere.w*vec3f(s*cos(2.*PI*a),cos(PI*t),s*sin(2.*PI*a));
  }else{
    if(partial&&kind>.5){a=.218+.071*sin(5.*t-.34)+.52*a;}
    let r=i32(v.z);
    q=at(t,a,r);
    if(fract(v.z)>0.){q=mix(q,at(t,a,r+1),fract(v.z));}
  }
  q=eye(q);
  ${p?`if(kind==3.){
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
${p?Me:""}
@fragment fn shade(v:Vertex)->@location(0) vec4f{
  let uv=v.uv;
  let a=uv.x;let t=uv.y;
  let end=min(t,1.-t);
  var n=normalize(cross(dpdy(v.q),dpdx(v.q)));
  ${p?`if(v.kind>2.5){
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
${$e}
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
}`}),z=(await f.getCompilationInfo()).messages.filter(d=>d.type==="error");if(z.length)throw Error(z.map(d=>d.lineNum+" "+d.message).join(`
`));let j=[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}],P=[n.positions,q,c];r&&(j.push({binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}),P.push(n.hinge));let b=e.createBindGroupLayout({entries:j}),S=e.createBindGroup({layout:b,entries:j.map(({binding:d},x)=>({binding:d,resource:{buffer:P[x]}}))}),N=e.createPipelineLayout({bindGroupLayouts:[b]}),u=(d,x,T,J)=>e.createRenderPipelineAsync({layout:N,vertex:{module:f,entryPoint:d,buffers:T?[T]:[]},fragment:{module:f,entryPoint:x,targets:[{format:t,blend:J}]},depthStencil:{format:"depth24plus",depthWriteEnabled:!J,depthCompare:"less"}}),y={srcFactor:"one",dstFactor:"one"},V=p?await u("trailPoint","trailInk",{arrayStride:16,stepMode:"instance",attributes:[{format:"float32x4",offset:0,shaderLocation:0}]}):null,[W,te,re,R,Q,Y]=await Promise.all([u("surface","shade",{arrayStride:16,attributes:[{format:"float32x4",offset:0,shaderLocation:0}]}),u("bound","march",null),u("splat","density",null,{color:y,alpha:y}),u("tet","colour",null),e.createComputePipelineAsync({layout:"auto",compute:{module:f,entryPoint:"extremes"}}),r?u("fixture","finishPart",null):null]),D=e.createBindGroup({layout:Q.getBindGroupLayout(0),entries:[[0,n.positions],[2,c],[3,l]].map(([d,x])=>({binding:d,resource:{buffer:x}}))}),G=[],H=[];function K(d,x,T){let J=G.length/4;for(let ie=0;ie<=d;ie++)for(let oe=0;oe<=x;oe++){let Z=G.length/4;G.push(...T(ie/d,oe/x)),ie&&oe&&H.push(Z,Z-1,Z-x-2,Z,Z-x-2,Z-x-1)}return J}let ee=p?48:112,a=p?48:96,w=p?56:96;K(ee,w,(d,x)=>[d,x,1,0]),K(a,w,(d,x)=>[d,x,2,1]);for(let d of[0,1])K(1,w,(x,T)=>[d,T,1+x,2]),K(a,1,(x,T)=>[x,d,1+T,2]),K(ee,1,(x,T)=>[x,d,T,0]);let I=H.length;K(48,24,(d,x)=>[d,x,0,3]);function U(d,x){let T=e.createBuffer({size:d.byteLength,usage:x|B.COPY_DST});return e.queue.writeBuffer(T,0,d),T}let $=U(new Float32Array(G),B.VERTEX),X=U(new Uint32Array(H),B.INDEX);function O(d,x){let T=d.beginComputePass();T.setPipeline(Q),T.setBindGroup(0,D),T.dispatchWorkgroups(1),T.end(),d.copyBufferToBuffer(l,0,x,16,8)}function _(d,x,T,J,ie,oe=0,Z){e.queue.writeBuffer(q,0,new Float32Array([x,T,J,oe,...ie])),d.setBindGroup(0,S),d.setPipeline(W),d.setVertexBuffer(0,$),d.setIndexBuffer(X,"uint32"),J<2&&d.drawIndexed(I,s),(ie[3]||Z)&&d.drawIndexed(H.length-I,1,I),Y&&(d.setPipeline(Y),d.draw(720,p?12+2*o.hinge.count+24+9:12+o.sides+1+7)),J===3&&(d.setPipeline(te),d.draw(6,v*s)),J===2&&(d.setPipeline(re),d.draw(6,o.tets.length)),J===4&&(d.setPipeline(R),d.draw(12,o.tets.length)),Z?.count&&(d.setPipeline(V),d.setVertexBuffer(0,Z.buffer),d.draw(6,Z.count))}return{draw:_,sample:O}}var F=e=>document.getElementById(e),M=F("specimen"),we=F("note"),ce=F("view"),ae=new URLSearchParams(location.search),ke=!1;function pe(e){ke=!0,we.hidden=!1,we.textContent=e.message,M.dataset.failed="true"}async function Qe(){let e=await navigator.gpu?.requestAdapter();if(!e)throw Error("This test requires WebGPU. Enable hardware acceleration in current Chrome or Edge.");let t=await e.requestDevice();t.onuncapturederror=a=>pe(a.error),t.lost.then(()=>pe(Error("Device lost. Reload to restart.")));let n=M.getContext("webgpu"),o=navigator.gpu.getPreferredCanvasFormat();n.configure({device:t,format:o,alphaMode:"premultiplied"});let r=ae.get("solver")==="avbd",h=Le(),v=await Te(t,h,{iterations:5,spectralRadius:r?0:.85,avbd:r?{contacts:!0}:null,island:ae.get("island")!=="0"}),m=await Ue(t,v,h.tip),p=await Ve(t,o,v,h),s=t.createBuffer({size:24,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),B,q=!1,k=!0,E=!1,g=-.28,c=0,l=0,f=0,z=0,j=0;new ResizeObserver(()=>{let a=Math.min(devicePixelRatio,1.6,1600/Math.max(M.clientWidth,M.clientHeight));M.width=Math.max(1,Math.round(M.clientWidth*a)),M.height=Math.max(1,Math.round(M.clientHeight*a)),B?.destroy(),B=t.createTexture({size:[M.width,M.height],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT}),k=!0}).observe(M);let P=["cutaway","fat","splats","sdf","volume"];ce.selectedIndex=Math.max(0,P.indexOf(ae.get("view"))),ce.onchange=()=>{let a=new URL(location.href);a.searchParams.set("view",P[ce.selectedIndex]),F("legend").hidden=ce.selectedIndex!==4,history.replaceState(null,"",a),k=!0},ce.onchange();let b=F("drive"),S=F("press"),N=!1,u=!1,y=0,V=t.createBuffer({size:1920,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC}),W=[6,15,30].includes(+ae.get("travel"))?+ae.get("travel"):0;W&&t.queue.writeBuffer(V,0,new Float32Array(Array.from({length:120},(a,w)=>be(w,W).probe).flat())),F("travel").value=W,F("travel").onchange=()=>{let a=new URL(location.href);a.searchParams.set("travel",F("travel").value),location.replace(a)};let te=F("method");te.value=r?"avbd":"vbd",te.onchange=()=>{let a=new URL(location.href);a.searchParams.set("solver",te.value),a.searchParams.set("drive",b.value),a.searchParams.set("press",S.value),a.searchParams.set("hold",E?"1":"0"),a.searchParams.delete("tick"),N&&q&&c>0&&a.searchParams.set("tick",c),location.replace(a)};function re(){F("setting").value=b.value+(E?" mm":"%"),F("depth").value=+S.value?S.value+" mm":"Off"}function R(a,w){E=a,F("label").textContent=a?"Target length":"Fibre shortening",F("hold").setAttribute("aria-pressed",String(a)),b.min=a?246:0,b.max=a?300:36,b.value=w,re(),k=!0}F("contract").onclick=()=>R(!1,32),F("release").onclick=()=>R(!1,0),F("hold").onclick=()=>R(!E,E?18:260);let Q=ae.get("hold")==="1";S.value=ae.get("press")??0,R(Q,ae.get("drive")??(Q?260:18)),b.oninput=S.oninput=()=>{re(),k=!0};let Y;M.onpointerdown=a=>{M.setPointerCapture(a.pointerId),Y=a.clientX},M.onpointermove=a=>{M.hasPointerCapture(a.pointerId)&&(g+=.009*(a.clientX-Y),Y=a.clientX,k=!0)};function D(a){q=a,F("pause").textContent=q?"Resume":"Pause",l=0,k=!0,F("step").hidden=!q,N&&G()}function G(){let a=new URL(location.href);q&&c&&c<=720?a.searchParams.set("tick",c):a.searchParams.delete("tick"),history.replaceState(null,"",a)}F("pause").onclick=()=>{N&&c===720&&H(!0),y=0,D(!q)},F("step").onclick=()=>{N&&c===720&&H(!0),u=!0,k=!0};function H(a){N=a,v.reset(),m.reset(),S.value=0,c=f=l=j=y=0,g=-.28,R(!1,18),u=!1,F("cycle").setAttribute("aria-pressed",String(a)),F("cycle").textContent=a?"End test":"Load test",F("phase").hidden=!a,F("pathLabel").style.display=a?"flex":"none",document.body.classList.toggle("testing",a);let w=new URL(location.href);for(let I of["tick","drive","press","hold","test"])w.searchParams.delete(I);a&&w.searchParams.set("test","cycle"),history.replaceState(null,"",w)}if(F("reset").onclick=()=>H(!1),F("cycle").onclick=()=>{H(!N),D(!1)},ae.get("test")==="cycle"){H(!0);let a=Number(ae.get("tick"));Number.isInteger(a)&&a>0&&a<=720&&(y=a)}async function K(a){await s.mapAsync(GPUMapMode.READ);let[w,I,,,U,$]=new Float32Array(s.getMappedRange());if(s.unmap(),![I,U,$].every(Number.isFinite))throw Error("Lost finite tissue positions.");F("range").value=(100*U).toFixed(1)+"\u2013"+(100*$).toFixed(1)+"%",F("length").value=(I*1e3).toFixed(1)+" mm",F("effort").value=(w*100).toFixed(1)+"%",F("time").value=(a*v.dt).toFixed(2)+" s",M.dataset.sampled=a,M.dataset.length=I}function ee(a){if(ke||(requestAnimationFrame(ee),!B||z>=2||document.hidden))return;q||(f=Math.min(4,f+(l?(a-l)/1e3/v.dt:1))),l=a;let w=q?Number(u):Math.floor(f);if(N&&(w=Math.min(w,30-c%30,y?y-c:1/0)),!k&&!w)return;q||(f-=w),u=!1;let I=t.createCommandEncoder(),U=N?be(Math.max(0,c+w-1),W):{probe:+S.value?[.082-S.value*.001,-.008,0,.035]:[0,0,0,0],penalty:900};if(v.drive(U),N){if(b.value=U.shortening*100,S.value=U.probe[3]?18:0,re(),W)for(let _=0;_<w;_++)v.encodeProbe(I,V,16*((c+_)%120)),v.encode(I);else w&&v.encode(I,w);m.measureDirect(I,U.shortening),F("phase").textContent="Step "+(c+w)+" \xB7 "+(U.shortening?"36% shortening":"Relax")+(U.probe[3]?" \xB7 "+Math.max(0,82-1e3*U.probe[0]).toFixed(1)+" mm":" \xB7 Probe off")}else m.target(E?0:b.value*.01,E?b.value*.001:.26,E),m.encode(I,w);c+=w,N&&(c===y||c===720)&&w?(y=0,D(!0)):N&&q&&w&&G();let $=I.beginRenderPass({colorAttachments:[{view:n.getCurrentTexture().createView(),clearValue:[0,0,0,0],loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:B.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"discard"}});p.draw($,M.width/M.height,g,ce.selectedIndex,U.probe),$.end();let X=(k||a>j)&&s.mapState==="unmapped";X&&(I.copyBufferToBuffer(m.sensor,0,s,0,16),p.sample(I,s)),t.queue.submit([I.finish()]),X&&(j=a+125,K(c).catch(pe)),k=q&&!X,z++;let O=c;t.queue.onSubmittedWorkDone().then(()=>{z--,ke||(we.hidden=!0,M.dataset.ticks=O)})}requestAnimationFrame(ee)}Qe().catch(pe);
