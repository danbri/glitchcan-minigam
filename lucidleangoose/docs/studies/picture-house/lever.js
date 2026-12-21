var ae=(e,t)=>e.map((r,i)=>r-t[i]),Ce=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],oe=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],ue=e=>e?.length===3&&e.every(Number.isFinite);function pe(e,t={}){let{points:r,tets:i,materials:p=[],fixed:d=[],addedMass:h=[]}=e,a=r.length,v=s=>Number.isInteger(s)&&s>=0&&s<a;if(!a||!i.length||!r.every(ue)||!d.every(v))throw Error("Invalid VBD nodes");let w=new Set(d),x=r.map(()=>new Set),k=r.map(()=>[]),y=new Float64Array(a),q=new Float32Array(20*i.length),c=new Uint32Array(q.buffer),u=0;i.forEach((s,j)=>{if(s.length!==4||!s.every(v))throw Error("Invalid tet "+j);let[E,B,J,L]=s.map(G=>r[G]),R=ae(B,E),Y=ae(J,E),D=ae(L,E),W=[oe(Y,D),oe(D,R),oe(R,Y)],K=Ce(R,W[0]),C=Math.abs(K)/6;if(!(C>1e-15))throw Error("Degenerate rest tet "+j);u+=C;let{mu:O,lambda:M,rho:A,kd:X=0,fibre:S=[0,1,0],strength:Z=0}={...t,...p[j]};if(![O,M,A,X,Z].every(Number.isFinite)||O<=0||M<=0||A<=0||X<0||Z<0||!ue(S)||!Math.hypot(...S))throw Error("Invalid material "+j);c.set(s,20*j),W.forEach((G,ee)=>q.set([...G.map(f=>f/K),[C*O,C*M,X][ee]],20*j+4+4*ee)),q.set([...S.map(G=>G/Math.hypot(...S)),Z*C],20*j+16),s.forEach((G,ee)=>{y[G]+=A*C/4,k[G].push(4*j+ee);for(let f of s)f!==G&&x[G].add(f)})});let l=new Int32Array(a).fill(-1),m=[],b=r.map((s,j)=>j).filter(s=>!w.has(s));b.sort((s,j)=>x[j].size-x[s].size);for(let s of b){let j=new Set(Array.from(x[s],B=>l[B])),E=0;for(;j.has(E);)E++;l[s]=E,(m[E]??=[]).push(s)}let P=new Float32Array(a*4),z=new Uint32Array(a*4),g=new Uint32Array(4*i.length),I=0,T=m.flat();for(let s=0;s<a;s++){let j=h[s]??0;if(!y[s]||!Number.isFinite(j)||j<0)throw Error("Invalid mass at vertex "+s);y[s]+=j,P.set([...r[s],w.has(s)?0:y[s]],4*s),z.set([I,k[s].length,T[s]??0,0],4*s),g.set(k[s],I),I+=k[s].length}return{vertices:P,index:z,edges:g,elements:q,colors:m,volume:u,mass:y}}var de=`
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
`;var Ne=`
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
`,ve=(e,t,r)=>`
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
${e?de:Ne}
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
`;function me(e,t,r,i,p){let d=0,h=e.map(a=>{let v=d;return d+=a.length,v});return`
const starts=array<u32,${h.length+1}>(${[...h,d].map(a=>a+"u")});
const weights=array<f32,${t.length}>(${t.map(a=>a.toExponential(10))});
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
    ${r?`for(var i=lane;i<arrayLength(&x);i+=64u){
      if(x[i].w>0.){extrapolate(i,weights[k]);}
    }
    storageBarrier();`:""}
    ${p?`if(lane==0u){solveHinge(false);}
    storageBarrier();`:""}
    ${i?`for(var j=lane;j<arrayLength(&tets);j+=64u){updateVolume(j);}
    storageBarrier();`:""}
  }
}
`}function he({mode:e="hard",alpha:t=.95,gamma:r=.99,start:i=1,beta:p=1}={}){if(!["hard","finite"].includes(e)||![t,r,i,p].every(Number.isFinite)||t<0||t>1||r<0||r>=1||i<=0||i>1||p<0)throw Error("Invalid AVBD volume parameters");return{mode:e,alpha:t,gamma:r,start:i,beta:p}}function ge(e){if(!e)return`
fn bulk(j:u32,J:f32,nominal:f32)->vec2f{return vec2f(nominal*(J-1.),nominal);}
`;let{mode:t,alpha:r,gamma:i,start:p,beta:d}=e;return`
const hard=${t==="hard"};
const alpha:f32=${r.toExponential(10)};
const gamma:f32=${i.toExponential(10)};
const initial:f32=${p.toExponential(10)};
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
`}function xe(e){let t=new Float32Array(20);if(e==null)return t;let{position:r,velocity:i,radius:p,mass:d,restitution:h}=e;if(![r,i].every(a=>a?.length===3&&a.every(Number.isFinite))||![p,d,h].every(Number.isFinite)||p<=0||d<=0||h<0||h>1||(t.set([...r,p,...i,d,h]),!t.every(Number.isFinite)||t[3]<=0||t[7]<=0))throw Error("Invalid free ball");return t}var ye=`
  ball:vec4f,     // position and radius, zero when disabled
  flight:vec4f,   // velocity and mass
  material:vec4f, // restitution, integrated normal load, peak impulse, age
  strike:vec4f,   // time fraction (-1 for no event), J, angular impulse, incident vn
  normal:vec4f,   // shaft to ball, distance along shaft
`,be=`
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
`;var re=52;function we(e,t){let{pivot:r=[-.032,-.206,0],offset:i=.048,angle:p=-1.06,lower:d=-1.57,upper:h=.9,first:a=e.tip,count:v=e.sides+1,stiffness:w=3500,length:x=.24,mass:k=.12,drag:y=.019}=t;if(![i,p,d,h,w,x,k,y].every(Number.isFinite)||r?.length!==3||!r.every(Number.isFinite)||!Number.isInteger(a)||a<0||!Number.isInteger(v)||v<1||a+v>e.points.length||d>=h||p<d||p>h||x<=0||k<=0||w<=0||y<0||i<0||i>x)throw Error("Invalid tendon or hinge");let q=t.extensor,c=new Float32Array(re+(q?2:1)*v);c.set([p,0,p,p],0),c.set([...r,i,x,k,y,w/v,d,h],8),new Uint32Array(c.buffer).set([a,v],18);for(let u=0;u<v;u++){let[l,m,b]=e.points[a+u];if(c[re+u]=Math.hypot(l-r[0]-i*Math.cos(p),m-r[1]-i*Math.sin(p),b-r[2]),!(c[re+u]>1e-6))throw Error("Degenerate tendon")}if(q){let{first:u,radius:l,reference:m,split:b,shaft:P}=q;if(!Number.isInteger(u)||u<a+v||u+v>e.points.length||![l,m,P].every(Number.isFinite)||l<=0||l>x||m<d||m>h||d<=-Math.PI||P<=0||!Number.isInteger(b)||b<1||b>=e.tets.length)throw Error("Invalid extensor");new Uint32Array(c.buffer).set([u,b],20),c.set([l,P],22);for(let z=0;z<v;z++){let[g,I,T]=e.points[u+z],s=Math.hypot(g-r[0]+l,I-r[1],T-r[2]);c[re+v+z]=s+l*(Math.PI+m)}}return c}var le=`
struct Hinge {
  motion:vec4f, // angle, angular velocity, start, inertial prediction
  sensed:vec4f, // total tension, tendon torque, gravity torque, signed arm
  pivot:vec4f,  // centre, insertion offset
  rod:vec4f,    // length, mass, angular damping, spring stiffness per strand
  limits:vec2f, first:u32, count:u32,
  rear:u32, split:u32, radius:f32, shaft:f32,
  reaction:vec4f, // rear tension and torque, contact force and torque
  impact:vec4f, // contact point on shaft and penetration
  ${ye}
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
`,Me=`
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
`;function ke(e,t){return`
${le}
@group(0) @binding(${e}) var<storage,read_write> link:Hinge;
${t?be:""}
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
${t?Me:""}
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
`}async function ze(e,t,r={}){let{dt:i=1/120,iterations:p=5,spectralRadius:d=0,initialVelocity:h=[0,0,0]}=r;if(!Number.isFinite(i)||i<=0||!Number.isInteger(p)||p<1||p>512||!(d>=0&&d<1))throw Error("Invalid VBD integration parameters");let a=r.avbd?he(r.avbd):null;if(a&&d)throw Error("AVBD requires spectralRadius=0 to avoid unstable dual updates");let{vertices:v,index:w,edges:x,elements:k,colors:y,mass:q,volume:c}=pe(t,r),u=v.length/4,l=GPUBufferUsage,m=new Float32Array(24*u);for(let f=0;f<u;f++)v[4*f+3]&&(m.set(h,24*f+8),m.set(h,24*f+12));let b=e.limits.minUniformBufferOffsetAlignment,P=new ArrayBuffer(b*(y.length+p+1)),z=[],g=0,I=1;y.forEach((f,_)=>{if(new Uint32Array(P,b*_,1)[0]=g,g+=f.length,f.length>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches")});for(let f=0;f<p;f++)f>0&&(I=f===1?2/(2-d**2):4/(4-d**2*I)),z.push(I),new Float32Array(P,b*(y.length+f),2)[1]=I;let T=r.island===!0&&u<=1024&&y.length>0,s=Math.ceil(t.tets.length/64);if(a&&s>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches");let j=r.avbd?.contacts===!0,E=r.hinge?we(t,r.hinge):null,B=7+ +!!a+Number(j),J=!!r.hinge?.extensor,L=ve(j,E,J)+ge(a)+(E?ke(B,J):"")+(T?me(y,z,d>0,a,E):""),R=e.createShaderModule({label:"Vertex block descent",code:L}),Y=(await R.getCompilationInfo()).messages.filter(f=>f.type==="error");if(Y.length)throw Error(Y.map(f=>f.lineNum+" "+f.message).join(`
`));let D=["storage","storage","read-only-storage","read-only-storage","read-only-storage","uniform","uniform"],W=[v,m,k,w,x,new Float32Array(16),P];a&&(D.push("storage"),W.push(new Float32Array(3*t.tets.length)),j&&(D.push("storage"),W.push(new Float32Array(8*u)))),E&&(D.push("storage"),W.push(E));let K=e.createBindGroupLayout({entries:D.map((f,_)=>({binding:_,visibility:GPUShaderStage.COMPUTE,buffer:{type:f,hasDynamicOffset:_===6}}))}),C=e.createPipelineLayout({bindGroupLayouts:[K]}),O=T?["predict","island","finish"]:["predict","relax","finish","accelerate"];a&&O.push(...T?["warm"]:["warm","dual"]),E&&!T&&O.push("hingeSweep");let M=Object.fromEntries(await Promise.all(O.map(async f=>[f,await e.createComputePipelineAsync({layout:C,compute:{module:R,entryPoint:f}})]))),A=W.map((f,_)=>{let n=(D[_]==="uniform"?l.UNIFORM:l.STORAGE)|l.COPY_DST|(_<2||_===B?l.COPY_SRC:0),o=e.createBuffer({size:f.byteLength,usage:n});return e.queue.writeBuffer(o,0,f),o}),X=e.createBindGroup({layout:K,entries:A.map((f,_)=>({binding:_,resource:{buffer:f,size:_===6?8:f.size}}))}),S=new Float32Array(16);function Z({gravity:f=r.gravity??[0,-9.81,0],floor:_=-1e3,penalty:n=3500,friction:o=.45,epsilon:F=.02,probe:N=[0,0,0,0],shortening:V=0,payload:U=0,antagonist:$=0}={}){if(S.set(f),S[3]=i,S.set([_,n,o,F],4),S.set(N,8),S[12]=V,S[13]=U,S[14]=$,!S.every(Number.isFinite)||f.length!==3||N.length!==4||N[3]<0||F<=0||o<0||n<0||V<0||V>=1||U<0||$<0||$>=1)throw Error("Invalid VBD drive");e.queue.writeBuffer(A[5],0,S)}Z();function G(f,_,n=0){f.copyBufferToBuffer(_,n,A[5],32,16)}function ee(f,_=1,n=null){n&&f.copyBufferToBuffer(n,0,A[5],48,4),J&&n&&f.copyBufferToBuffer(n,4,A[5],56,4);let o=f.beginComputePass(),F=Math.ceil(u/64);o.setBindGroup(0,X,[0]);for(let N=0;N<_;N++){if(a&&(o.setPipeline(M.warm),o.dispatchWorkgroups(s)),o.setPipeline(M.predict),o.dispatchWorkgroups(F),T)o.setPipeline(M.island),o.dispatchWorkgroups(1);else for(let V=0;V<p;V++){o.setPipeline(M.relax);for(let U=0;U<y.length;U++)o.setBindGroup(0,X,[U*b]),o.dispatchWorkgroups(y[U].length);d&&(o.setPipeline(M.accelerate),o.setBindGroup(0,X,[(y.length+V)*b]),o.dispatchWorkgroups(F)),E&&(o.setPipeline(M.hingeSweep),o.dispatchWorkgroups(1)),a&&(o.setPipeline(M.dual),o.dispatchWorkgroups(s))}o.setPipeline(M.finish),o.dispatchWorkgroups(F)}o.end()}return{positions:A[0],history:A[1],colors:y,mass:q,volume:c,dt:i,iterations:p,fused:T,drive:Z,encode:ee,encodeProbe:G,hinge:E?A[B]:null,encodeGravity(f,_,n=0){f.copyBufferToBuffer(_,n,A[5],0,12)},launchBall(f){if(!J)throw Error("Free ball requires a paired hinge");e.queue.writeBuffer(A[B],128,xe(f))},reset(){e.queue.writeBuffer(A[0],0,v),e.queue.writeBuffer(A[1],0,m),a&&e.queue.writeBuffer(A[7],0,W[7]),j&&e.queue.writeBuffer(A[8],0,W[8]),E&&e.queue.writeBuffer(A[B],0,E)},destroy(){for(let f of A)f.destroy()}}}function Be({layers:e=12,sides:t=12,load:r=.18}={}){if(!Number.isInteger(t)||t<6||t%2||!Number.isInteger(e)||e<6||!Number.isFinite(r)||r<0)throw Error("Invalid VBD specimen");let i=[],p=[],d=[],h=[],a=[],v=[],w=1+2*t,x=.286,k={rho:1060,mu:6500,lambda:45e3,kd:12e-5,strength:54e3},y={rho:1110,mu:48e3,lambda:135e3,kd:12e-5},q={rho:920,mu:1800,lambda:21e3,kd:2e-4},c=(l,m,b)=>l*w+(b-1)*t+(m+t)%t+1;for(let l=0;l<=e;l++){let m=l/e,b=.143-x*m,P=Math.pow(Math.sin(m*Math.PI),1.48)*(1.13-.34*m);i.push([0,b,0]);for(let z of[1,2]){let g=.012+.025*P+(z===2?.005+.005*P:0);for(let I=0;I<t;I++){let T=2*Math.PI*I/t;i.push([g*Math.cos(T),b,.9*g*Math.sin(T)])}}for(let z=0;z<w;z++)l||p.push(z),d.push(l===e?r/w:0)}function u(l,m){let[b,P,z]=l.sort((g,I)=>g-I);h.push([b,P,z,z+w],[b,P,P+w,z+w],[b,b+w,P+w,z+w]);for(let g=0;g<3;g++)a.push([k,q,y][m]),v.push(m)}for(let l=0;l<e;l++)for(let m=0;m<t;m++){let b=c(l,m,1),P=c(l,m+1,1),z=c(l,m,2),g=c(l,m+1,2);u([l*w,b,P],l===0||l===e-1?2:0),u([b,P,g],1),u([b,z,g],1)}return{points:i,tets:h,fixed:p,addedMass:d,materials:a,kinds:v,tip:e*w,row:w,layers:e,sides:t,index:c}}function qe(e,t=e.points.flat()){return e.tets.map(([r,i,p,d])=>{let h=l=>[0,1,2].map(m=>t[3*l+m]-t[3*r+m]),[a,v,w]=h(i),[x,k,y]=h(p),[q,c,u]=h(d);return(a*(k*u-y*c)+v*(y*q-x*u)+w*(x*c-k*q))/6})}function je(e,t){return $e(e,t,0,!0)}var Ve=`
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
`;async function $e(e,t,r,i,p=!1){let d=GPUBufferUsage,h=e.createBuffer({size:16,usage:d.STORAGE|d.COPY_DST|d.COPY_SRC}),a=e.createBuffer({size:16,usage:d.UNIFORM|d.COPY_DST}),v=e.createShaderModule({code:`
@group(0) @binding(0) var<storage,read> x:array<vec4f>;
@group(0) @binding(1) var<storage,read_write> signal:vec4f;
@group(0) @binding(2) var<uniform> drive:vec4f;
@compute @workgroup_size(1)
fn sense(){
  ${p?Ve:i?`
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
  ${p?"":`
  let request=select(drive.x,effort,drive.z>0.);
  let activation=mix(signal.x,request,1.-exp(-drive.w/.047));
  signal=vec4f(activation,d,rate,select(activation,integral,drive.z>0.));`}
}`}),w=(await v.getCompilationInfo()).messages.filter(c=>c.type==="error");if(w.length)throw Error(w.map(c=>c.message).join(`
`));let x=await e.createComputePipelineAsync({layout:"auto",compute:{module:v,entryPoint:"sense"}}),k=e.createBindGroup({layout:x.getBindGroupLayout(0),entries:[i?t.hinge:t.positions,h,a].map((c,u)=>({binding:u,resource:{buffer:c}}))});function y(){e.queue.writeBuffer(h,0,new Float32Array([0,p?0:.286,0,0]))}function q(c){let u=c.beginComputePass();u.setPipeline(x),u.setBindGroup(0,k),u.dispatchWorkgroups(1),u.end()}return y(),{sensor:h,reset:y,encodeTarget(c,u,l=0){c.copyBufferToBuffer(u,l,a,4,4)},measureDirect(c,u){e.queue.writeBuffer(a,0,new Float32Array([u,0,-1,t.dt])),q(c)},target(c,u,l){e.queue.writeBuffer(a,0,new Float32Array([c,u,+l,t.dt]))},encode(c,u){for(let l=0;l<u;l++)q(c),t.encode(c,1,h)},destroy(){h.destroy(),a.destroy()}}}var Pe=`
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
`;var Ie=`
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
`;async function Fe(e,t,r,i,p=""){let{sides:d,layers:h,row:a}=i,v=!!i.hinge?.extensor,w=v?2:1,x=GPUBufferUsage,k=e.createBuffer({size:32,usage:x.UNIFORM|x.COPY_DST}),y=new Uint32Array(i.tets.length*8),q=new Float32Array(y.buffer),c=qe(i);i.tets.forEach((n,o)=>{y.set(n,8*o),y[8*o+4]=i.kinds[o],q[8*o+5]=1/(6*c[o])});let u=Z(y,x.STORAGE),l=e.createBuffer({size:8,usage:x.STORAGE|x.COPY_SRC}),m=e.createShaderModule({code:`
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
const row=${a};
const layers=${h};
const PI=3.14159265;
fn eye(q:vec3f)->vec3f{
  let s=sin(lens.yaw);let c=cos(lens.yaw);
  return vec3f(c*q.x+s*q.z,q.y,c*q.z-s*q.x);
}
fn project(q:vec3f)->vec4f{
  ${v?`let scale=min(2.65,lens.aspect*4.6);
  return vec4f((q.x-.104*cos(lens.yaw))*scale/lens.aspect,(q.y-.037)*scale,.5-q.z,1.);`:p?`let scale=min(2.68,lens.aspect*4.);
  return vec4f((q.x-.055*cos(lens.yaw))*scale/lens.aspect,(q.y+.151)*scale,.5-q.z,1.);`:`
  let zoom=min(4.91,lens.aspect*9.);
  return vec4f(q.x*zoom/lens.aspect,(q.y+.008)*zoom,.5-q.z,1);`}
}
${p}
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
    let sphere=${v?"select(lens.probe,joint.ball,joint.ball.w>0.)":"lens.probe"};
    q=sphere.xyz+sphere.w*vec3f(s*cos(2.*PI*a),cos(PI*t),s*sin(2.*PI*a));
  }else{
    if(partial&&kind>.5){a=.218+.071*sin(5.*t-.34)+.52*a;}
    let r=i32(v.z);
    q=at(t,a,r);
    if(fract(v.z)>0.){q=mix(q,at(t,a,r+1),fract(v.z));}
  }
  q=eye(q);
  ${v?`if(kind==3.){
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
${v?Ie:""}
@fragment fn shade(v:Vertex)->@location(0) vec4f{
  let uv=v.uv;
  let a=uv.x;let t=uv.y;
  let end=min(t,1.-t);
  var n=normalize(cross(dpdy(v.q),dpdx(v.q)));
  ${v?`if(v.kind>2.5){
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
${Pe}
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
}`}),b=(await m.getCompilationInfo()).messages.filter(n=>n.type==="error");if(b.length)throw Error(b.map(n=>n.lineNum+" "+n.message).join(`
`));let P=[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}],z=[r.positions,k,u];p&&(P.push({binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}),z.push(r.hinge));let g=e.createBindGroupLayout({entries:P}),I=e.createBindGroup({layout:g,entries:P.map(({binding:n},o)=>({binding:n,resource:{buffer:z[o]}}))}),T=e.createPipelineLayout({bindGroupLayouts:[g]}),s=(n,o,F,N)=>e.createRenderPipelineAsync({layout:T,vertex:{module:m,entryPoint:n,buffers:F?[F]:[]},fragment:{module:m,entryPoint:o,targets:[{format:t,blend:N}]},depthStencil:{format:"depth24plus",depthWriteEnabled:!N,depthCompare:"less"}}),j={srcFactor:"one",dstFactor:"one"},E=v?await s("trailPoint","trailInk",{arrayStride:16,stepMode:"instance",attributes:[{format:"float32x4",offset:0,shaderLocation:0}]}):null,[B,J,L,R,Y,D]=await Promise.all([s("surface","shade",{arrayStride:16,attributes:[{format:"float32x4",offset:0,shaderLocation:0}]}),s("bound","march",null),s("splat","density",null,{color:j,alpha:j}),s("tet","colour",null),e.createComputePipelineAsync({layout:"auto",compute:{module:m,entryPoint:"extremes"}}),p?s("fixture","finishPart",null):null]),W=e.createBindGroup({layout:Y.getBindGroupLayout(0),entries:[[0,r.positions],[2,u],[3,l]].map(([n,o])=>({binding:n,resource:{buffer:o}}))}),K=[],C=[];function O(n,o,F){let N=K.length/4;for(let V=0;V<=n;V++)for(let U=0;U<=o;U++){let $=K.length/4;K.push(...F(V/n,U/o)),V&&U&&C.push($,$-1,$-o-2,$,$-o-2,$-o-1)}return N}let M=v?48:112,A=v?48:96,X=v?56:96;O(M,X,(n,o)=>[n,o,1,0]),O(A,X,(n,o)=>[n,o,2,1]);for(let n of[0,1])O(1,X,(o,F)=>[n,F,1+o,2]),O(A,1,(o,F)=>[o,n,1+F,2]),O(M,1,(o,F)=>[o,n,F,0]);let S=C.length;O(48,24,(n,o)=>[n,o,0,3]);function Z(n,o){let F=e.createBuffer({size:n.byteLength,usage:o|x.COPY_DST});return e.queue.writeBuffer(F,0,n),F}let G=Z(new Float32Array(K),x.VERTEX),ee=Z(new Uint32Array(C),x.INDEX);function f(n,o){let F=n.beginComputePass();F.setPipeline(Y),F.setBindGroup(0,W),F.dispatchWorkgroups(1),F.end(),n.copyBufferToBuffer(l,0,o,16,8)}function _(n,o,F,N,V,U=0,$){e.queue.writeBuffer(k,0,new Float32Array([o,F,N,U,...V])),n.setBindGroup(0,I),n.setPipeline(B),n.setVertexBuffer(0,G),n.setIndexBuffer(ee,"uint32"),N<2&&n.drawIndexed(S,w),(V[3]||$)&&n.drawIndexed(C.length-S,1,S),D&&(n.setPipeline(D),n.draw(720,v?12+2*i.hinge.count+24+9:12+i.sides+1+7)),N===3&&(n.setPipeline(J),n.draw(6,h*w)),N===2&&(n.setPipeline(L),n.draw(6,i.tets.length)),N===4&&(n.setPipeline(R),n.draw(12,i.tets.length)),$?.count&&(n.setPipeline(E),n.setVertexBuffer(0,$.buffer),n.draw(6,$.count))}return{draw:_,sample:f}}var Ee=`
${le}
@group(0) @binding(4) var<storage,read> joint:Hinge;
struct Bar {a:vec3f,b:vec3f,ra:f32,rb:f32,tint:vec3f}
`,Le=`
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
`,Oe=`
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
`,Te=`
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
`,Ae=Ee+Le+Te,vt=Ee+Oe+Te;var Q=e=>document.getElementById(e),H=Q("stage"),ce=Q("note"),ie=Q("view"),He=new URL(location.href),se=He.searchParams,_e=["cutaway","fat","splats","sdf","volume"];function ne(e){H.dataset.failed="true",ce.textContent=e.message,ce.hidden=!1}function Se(e){Ge(e).catch(ne)}async function Ge(e){let t=await navigator.gpu?.requestAdapter();if(!t)throw Error("This experiment needs WebGPU. Enable hardware acceleration in Chrome or Edge.");let r=await t.requestDevice();r.onuncapturederror=B=>ne(B.error),r.lost.then(()=>ne(Error("Device lost. Reload to restart.")));let i=H.getContext("webgpu"),p=navigator.gpu.getPreferredCanvasFormat();i.configure({device:r,format:p,alphaMode:"premultiplied"}),ie.selectedIndex=Math.max(0,_e.indexOf(se.get("view")));let d=0,h=0,a=0,v=0,w=0,x=!1,k=!0,y=0,q,c=-.19,u=0,l=await e({el:Q,device:r,format:p,query:se,share:I,redraw:()=>{k=!0,y++}}),{solver:m,controller:b,renderer:P,pair:z}=l,g=r.createBuffer({size:z?64:36,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});function I(){se.set("view",_e[ie.selectedIndex]),l.share(),history.replaceState(null,"",He)}function T(){m.reset(),b.reset(),y++,d=h=a=w=0,k=!0,l.reset()}T(),Q("reset").onclick=()=>{T(),s(!1)};function s(B){x=B,Q("pause").textContent=B?"Resume":"Pause",h=0,k=!0}Q("pause").onclick=()=>s(!x),ie.onchange=()=>{I(),k=!0},new ResizeObserver(()=>{let B=Math.min(devicePixelRatio,1.7,1600/Math.max(1,H.clientWidth,H.clientHeight));H.width=Math.max(1,Math.round(H.clientWidth*B)),H.height=Math.max(1,Math.round(H.clientHeight*B)),q?.destroy(),q=r.createTexture({size:[H.width,H.height],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT}),k=!0}).observe(H),H.onpointerdown=B=>{H.setPointerCapture(B.pointerId),u=B.clientX},H.onpointermove=B=>{H.hasPointerCapture(B.pointerId)&&(c+=.009*(B.clientX-u),u=B.clientX,k=!0)};async function j(B,J){await g.mapAsync(GPUMapMode.READ);let L=new Float32Array(g.getMappedRange()).slice();if(g.unmap(),J===y){if(!L.every(Number.isFinite))throw Error("Non-finite joint state");Q("angle").value=(90+L[0]*180/Math.PI).toFixed(1)+"\xB0",l.measure(L),Q("elapsed").textContent=(B*m.dt).toFixed(2)+" s",H.dataset.sampled=B}}function E(B){if(H.dataset.failed||(requestAnimationFrame(E),!q||v>=2||document.hidden))return;let J=l.rate?.(d)??1;x||(a=Math.min(4,a+(h?(B-h)*J/1e3/m.dt:1))),h=B;let L=x?0:Math.min(Math.floor(a),l.limit?.(d)??4);if(!k&&!L)return;a-=L;let R=r.createCommandEncoder(),{probe:Y=[0,0,0,0],payload:D,trail:W}=l.step(R,d,L);d+=L;let K=R.beginRenderPass({colorAttachments:[{view:i.getCurrentTexture().createView(),clearValue:[0,0,0,0],loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:q.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"discard"}});P.draw(K,H.width/H.height,c,ie.selectedIndex,Y,D,W),K.end();let C=(k||B>w)&&g.mapState==="unmapped";C&&(R.copyBufferToBuffer(m.hinge,0,g,0,32),z&&R.copyBufferToBuffer(m.hinge,96,g,32,16),R.copyBufferToBuffer(b.sensor,0,g,z?48:32,z?8:4),z&&R.copyBufferToBuffer(m.hinge,164,g,56,8)),r.queue.submit([R.finish()]),C&&(w=B+90,j(d,y).catch(ne)),k=x&&!C,v++,r.queue.onSubmittedWorkDone().then(()=>{v--,H.dataset.failed||(ce.hidden=!0)})}requestAnimationFrame(E)}var fe=["pull","rest","hold"];Se(async({el:e,device:t,format:r,query:i,share:p,redraw:d})=>{let h=e("pin"),a=e("mass");["0","24","48"].includes(i.get("pin"))&&(h.value=i.get("pin"));let v=+h.value/1e3;a.value=i.get("load")??40;let w=Be({load:0}),x=await ze(t,w,{hinge:{offset:v},island:!0,avbd:{contacts:!0}}),k=await je(t,x),y=await Fe(t,r,x,w,Ae),q="rest",c=!0;function u(){i.set("load",a.value),i.set("pin",h.value),i.set("action",c?"pull":q)}function l(g){q=g==="hold"&&v===0?"pull":g,e("lockRow").hidden=q!=="hold",e("lock").checked=!1;for(let I of fe)e(I).setAttribute("aria-pressed",String(q===I));d()}e("hold").disabled=!v;for(let g of fe)e(g).onclick=()=>{c=!1,l(g),p()};function m(){let g=i.get("action");c=!fe.includes(g)||g==="pull",l(c?"rest":g)}h.onchange=()=>{i.set("pin",h.value),i.set("load",a.value),location.replace("?"+i)},e("grams").value=a.value+" g",a.oninput=()=>{e("grams").value=a.value+" g",d()},a.onchange=p;function b([g,,,,I,T,s,j,E]){e("drive").value=(E*100).toFixed(1)+"%",e("force").value=I.toFixed(2)+" N",e("torque").value=T.toFixed(3)+" N\xB7m",e("gravity").value=(Math.abs(s)<5e-4?0:s).toFixed(3)+" N\xB7m",e("arm").value=(j*1e3).toFixed(1)+" mm"}function P(g){return c&&g>=90&&(c=!1,l("pull")),c?90-g:4}function z(g,I,T){let s=a.value*.001;return x.drive({payload:s}),k.target(q==="pull"?.32:0,-Math.PI/6,q==="hold"),q==="hold"&&e("lock").checked?T&&x.encode(g,T,k.sensor):k.encode(g,T),{payload:s}}return{controller:k,renderer:y,solver:x,limit:P,reset:m,step:z,measure:b,share:u}});
