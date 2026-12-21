var oe=(e,t)=>e.map((a,n)=>a-t[n]),Ce=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],le=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],pe=e=>e?.length===3&&e.every(Number.isFinite);function de(e,t={}){let{points:a,tets:n,materials:m=[],fixed:c=[],addedMass:h=[]}=e,o=a.length,s=l=>Number.isInteger(l)&&l>=0&&l<o;if(!o||!n.length||!a.every(pe)||!c.every(s))throw Error("Invalid VBD nodes");let v=new Set(c),w=a.map(()=>new Set),z=a.map(()=>[]),P=new Float64Array(o),b=new Float32Array(20*n.length),x=new Uint32Array(b.buffer),y=0;n.forEach((l,I)=>{if(l.length!==4||!l.every(s))throw Error("Invalid tet "+I);let[T,k,G,S]=l.map(O=>a[O]),$=oe(k,T),J=oe(G,T),X=oe(S,T),U=[le(J,X),le(X,$),le($,J)],C=Ce($,U[0]),H=Math.abs(C)/6;if(!(H>1e-15))throw Error("Degenerate rest tet "+I);y+=H;let{mu:W,lambda:Y,rho:L,kd:E=0,fibre:K=[0,1,0],strength:R=0}={...t,...m[I]};if(![W,Y,L,E,R].every(Number.isFinite)||W<=0||Y<=0||L<=0||E<0||R<0||!pe(K)||!Math.hypot(...K))throw Error("Invalid material "+I);x.set(l,20*I),U.forEach((O,Q)=>b.set([...O.map(ee=>ee/C),[H*W,H*Y,E][Q]],20*I+4+4*Q)),b.set([...K.map(O=>O/Math.hypot(...K)),R*H],20*I+16),l.forEach((O,Q)=>{P[O]+=L*H/4,z[O].push(4*I+Q);for(let ee of l)ee!==O&&w[O].add(ee)})});let i=new Int32Array(o).fill(-1),f=[],B=a.map((l,I)=>I).filter(l=>!v.has(l));B.sort((l,I)=>w[I].size-w[l].size);for(let l of B){let I=new Set(Array.from(w[l],k=>i[k])),T=0;for(;I.has(T);)T++;i[l]=T,(f[T]??=[]).push(l)}let q=new Float32Array(o*4),j=new Uint32Array(o*4),d=new Uint32Array(4*n.length),F=0,A=f.flat();for(let l=0;l<o;l++){let I=h[l]??0;if(!P[l]||!Number.isFinite(I)||I<0)throw Error("Invalid mass at vertex "+l);P[l]+=I,q.set([...a[l],v.has(l)?0:P[l]],4*l),j.set([F,z[l].length,A[l]??0,0],4*l),d.set(z[l],F),F+=z[l].length}return{vertices:q,index:j,edges:d,elements:b,colors:f,volume:y,mass:P}}var ve=`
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
`;var Re=`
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
`,me=(e,t,a)=>`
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
${e?ve:Re}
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
`;function he(e,t,a,n,m){let c=0,h=e.map(o=>{let s=c;return c+=o.length,s});return`
const starts=array<u32,${h.length+1}>(${[...h,c].map(o=>o+"u")});
const weights=array<f32,${t.length}>(${t.map(o=>o.toExponential(10))});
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
    ${a?`for(var i=lane;i<arrayLength(&x);i+=64u){
      if(x[i].w>0.){extrapolate(i,weights[k]);}
    }
    storageBarrier();`:""}
    ${m?`if(lane==0u){solveHinge(false);}
    storageBarrier();`:""}
    ${n?`for(var j=lane;j<arrayLength(&tets);j+=64u){updateVolume(j);}
    storageBarrier();`:""}
  }
}
`}function ge({mode:e="hard",alpha:t=.95,gamma:a=.99,start:n=1,beta:m=1}={}){if(!["hard","finite"].includes(e)||![t,a,n,m].every(Number.isFinite)||t<0||t>1||a<0||a>=1||n<=0||n>1||m<0)throw Error("Invalid AVBD volume parameters");return{mode:e,alpha:t,gamma:a,start:n,beta:m}}function xe(e){if(!e)return`
fn bulk(j:u32,J:f32,nominal:f32)->vec2f{return vec2f(nominal*(J-1.),nominal);}
`;let{mode:t,alpha:a,gamma:n,start:m,beta:c}=e;return`
const hard=${t==="hard"};
const alpha:f32=${a.toExponential(10)};
const gamma:f32=${n.toExponential(10)};
const initial:f32=${m.toExponential(10)};
const beta:f32=${c.toExponential(10)};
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
`}function ye(e,t=[0,0,0]){let a=new Float32Array(20);if(e==null)return a;let{position:n,velocity:m,radius:c,mass:h,restitution:o}=e;if(![n,m].every(s=>s?.length===3&&s.every(Number.isFinite))||![c,h,o].every(Number.isFinite)||c<=0||h<=0||o<0||o>1||(a.set(Array.from(n,(s,v)=>s-t[v])),a.set([c,...m,h,o],3),!a.every(Number.isFinite)||a[3]<=0||a[7]<=0))throw Error("Invalid free ball");return a}var be=`
  ball:vec4f,     // position and radius, zero when disabled
  flight:vec4f,   // velocity and mass
  material:vec4f, // restitution, integrated normal load, peak impulse, age
  strike:vec4f,   // time fraction (-1 for no event), J, angular impulse, incident vn
  normal:vec4f,   // shaft to ball, distance along shaft
`,we=`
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
`;var re=52;function ke(e,t,a=[0,0,0]){let n=t.pivot===void 0?[-.032,-.206,0]:Array.from(t.pivot??[],(i,f)=>Number.isFinite(i)?i-a[f]:NaN),{offset:m=.048,angle:c=-1.06,lower:h=-1.57,upper:o=.9,first:s=e.tip,count:v=e.sides+1,stiffness:w=3500,length:z=.24,mass:P=.12,drag:b=.019}=t;if(![m,c,h,o,w,z,P,b].every(Number.isFinite)||n.length!==3||!n.every(i=>Number.isFinite(Math.fround(i)))||!Number.isInteger(s)||s<0||!Number.isInteger(v)||v<1||s+v>e.points.length||h>=o||c<h||c>o||z<=0||P<=0||w<=0||b<0||m<0||m>z)throw Error("Invalid tendon or hinge");let x=t.extensor,y=new Float32Array(re+(x?2:1)*v);y.set([c,0,c,c],0),y.set([...n,m,z,P,b,w/v,h,o],8),new Uint32Array(y.buffer).set([s,v],18);for(let i=0;i<v;i++){let[f,B,q]=e.points[s+i];if(y[re+i]=Math.hypot(f-n[0]-m*Math.cos(c),B-n[1]-m*Math.sin(c),q-n[2]),!(y[re+i]>1e-6))throw Error("Degenerate tendon")}if(x){let{first:i,radius:f,reference:B,split:q,shaft:j}=x;if(!Number.isInteger(i)||i<s+v||i+v>e.points.length||![f,B,j].every(Number.isFinite)||f<=0||f>z||B<h||B>o||h<=-Math.PI||j<=0||!Number.isInteger(q)||q<1||q>=e.tets.length)throw Error("Invalid extensor");new Uint32Array(y.buffer).set([i,q],20),y.set([f,j],22);for(let d=0;d<v;d++){let[F,A,l]=e.points[i+d],I=Math.hypot(F-n[0]+f,A-n[1],l-n[2]);y[re+v+d]=I+f*(Math.PI+B)}}return y}var se=`
struct Hinge {
  motion:vec4f, // angle, angular velocity, start, inertial prediction
  sensed:vec4f, // total tension, tendon torque, gravity torque, signed arm
  pivot:vec4f,  // centre, insertion offset
  rod:vec4f,    // length, mass, angular damping, spring stiffness per strand
  limits:vec2f, first:u32, count:u32,
  rear:u32, split:u32, radius:f32, shaft:f32,
  reaction:vec4f, // rear tension and torque, contact force and torque
  impact:vec4f, // contact point on shaft and penetration
  ${be}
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
`,Ve=`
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
`;function ze(e,t){return`
${se}
@group(0) @binding(${e}) var<storage,read_write> link:Hinge;
${t?we:""}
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
${t?Ve:""}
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
`}async function Be(e,t,a={}){let{dt:n=1/120,iterations:m=5,spectralRadius:c=0,initialVelocity:h=[0,0,0]}=a;if(!Number.isFinite(n)||n<=0||!Number.isInteger(m)||m<1||m>512||!(c>=0&&c<1))throw Error("Invalid VBD integration parameters");let o=a.avbd?ge(a.avbd):null;if(o&&c)throw Error("AVBD requires spectralRadius=0 to avoid unstable dual updates");let s=Array.from(a.worldOrigin??[0,0,0]);if(s.length!==3||!s.every(Number.isFinite))throw Error("Invalid VBD world origin");Object.freeze(s),s.some(u=>u!==0)&&(t={...t,points:t.points.map(u=>Array.from(u,(r,p)=>r-s[p]))});let{vertices:v,index:w,edges:z,elements:P,colors:b,mass:x,volume:y}=de(t,a),i=v.length/4,f=GPUBufferUsage,B=new Float32Array(24*i);for(let u=0;u<i;u++)v[4*u+3]&&(B.set(h,24*u+8),B.set(h,24*u+12));let q=e.limits.minUniformBufferOffsetAlignment,j=new ArrayBuffer(q*(b.length+m+1)),d=[],F=0,A=1;b.forEach((u,r)=>{if(new Uint32Array(j,q*r,1)[0]=F,F+=u.length,u.length>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches")});for(let u=0;u<m;u++)u>0&&(A=u===1?2/(2-c**2):4/(4-c**2*A)),d.push(A),new Float32Array(j,q*(b.length+u),2)[1]=A;let l=a.island===!0&&i<=1024&&b.length>0,I=Math.ceil(t.tets.length/64);if(o&&I>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches");let T=a.avbd?.contacts===!0,k=a.hinge?ke(t,a.hinge,s):null,G=7+ +!!o+Number(T),S=!!a.hinge?.extensor,$=me(T,k,S)+xe(o)+(k?ze(G,S):"")+(l?he(b,d,c>0,o,k):""),J=e.createShaderModule({label:"Vertex block descent",code:$}),X=(await J.getCompilationInfo()).messages.filter(u=>u.type==="error");if(X.length)throw Error(X.map(u=>u.lineNum+" "+u.message).join(`
`));let U=["storage","storage","read-only-storage","read-only-storage","read-only-storage","uniform","uniform"],C=[v,B,P,w,z,new Float32Array(16),j];o&&(U.push("storage"),C.push(new Float32Array(3*t.tets.length)),T&&(U.push("storage"),C.push(new Float32Array(8*i)))),k&&(U.push("storage"),C.push(k));let H=e.createBindGroupLayout({entries:U.map((u,r)=>({binding:r,visibility:GPUShaderStage.COMPUTE,buffer:{type:u,hasDynamicOffset:r===6}}))}),W=e.createPipelineLayout({bindGroupLayouts:[H]}),Y=l?["predict","island","finish"]:["predict","relax","finish","accelerate"];o&&Y.push(...l?["warm"]:["warm","dual"]),k&&!l&&Y.push("hingeSweep");let L=Object.fromEntries(await Promise.all(Y.map(async u=>[u,await e.createComputePipelineAsync({layout:W,compute:{module:J,entryPoint:u}})]))),E=C.map((u,r)=>{let p=(U[r]==="uniform"?f.UNIFORM:f.STORAGE)|f.COPY_DST|(r<2||r===G?f.COPY_SRC:0),g=e.createBuffer({size:u.byteLength,usage:p});return e.queue.writeBuffer(g,0,u),g}),K=e.createBindGroup({layout:H,entries:E.map((u,r)=>({binding:r,resource:{buffer:u,size:r===6?8:u.size}}))}),R=new Float32Array(16);function O({gravity:u=a.gravity??[0,-9.81,0],floor:r=s[1]-1e3,penalty:p=3500,friction:g=.45,epsilon:M=.02,probe:V=[...s,0],shortening:D=0,payload:_=0,antagonist:ae=0}={}){if(R.set(u),R[3]=n,R.set([r-s[1],p,g,M],4),R.set([V[0]-s[0],V[1]-s[1],V[2]-s[2],V[3]],8),R[12]=D,R[13]=_,R[14]=ae,!R.every(Number.isFinite)||u.length!==3||V.length!==4||V[3]<0||M<=0||g<0||p<0||D<0||D>=1||_<0||ae<0||ae>=1)throw Error("Invalid VBD drive");e.queue.writeBuffer(E[5],0,R)}O();function Q(u,r,p=0){u.copyBufferToBuffer(r,p,E[5],32,16)}function ee(u,r=1,p=null){p&&u.copyBufferToBuffer(p,0,E[5],48,4),S&&p&&u.copyBufferToBuffer(p,4,E[5],56,4);let g=u.beginComputePass(),M=Math.ceil(i/64);g.setBindGroup(0,K,[0]);for(let V=0;V<r;V++){if(o&&(g.setPipeline(L.warm),g.dispatchWorkgroups(I)),g.setPipeline(L.predict),g.dispatchWorkgroups(M),l)g.setPipeline(L.island),g.dispatchWorkgroups(1);else for(let D=0;D<m;D++){g.setPipeline(L.relax);for(let _=0;_<b.length;_++)g.setBindGroup(0,K,[_*q]),g.dispatchWorkgroups(b[_].length);c&&(g.setPipeline(L.accelerate),g.setBindGroup(0,K,[(b.length+D)*q]),g.dispatchWorkgroups(M)),k&&(g.setPipeline(L.hingeSweep),g.dispatchWorkgroups(1)),o&&(g.setPipeline(L.dual),g.dispatchWorkgroups(I))}g.setPipeline(L.finish),g.dispatchWorkgroups(M)}g.end()}return{origin:s,positions:E[0],history:E[1],colors:b,mass:x,volume:y,dt:n,iterations:m,fused:l,drive:O,encode:ee,encodeProbe:Q,hinge:k?E[G]:null,encodeGravity(u,r,p=0){u.copyBufferToBuffer(r,p,E[5],0,12)},launchBall(u){if(!S)throw Error("Free ball requires a paired hinge");e.queue.writeBuffer(E[G],128,ye(u,s))},reset(){e.queue.writeBuffer(E[0],0,v),e.queue.writeBuffer(E[1],0,B),o&&e.queue.writeBuffer(E[7],0,C[7]),T&&e.queue.writeBuffer(E[8],0,C[8]),k&&e.queue.writeBuffer(E[G],0,k)},destroy(){for(let u of E)u.destroy()}}}function qe({layers:e=12,sides:t=12,load:a=.18}={}){if(!Number.isInteger(t)||t<6||t%2||!Number.isInteger(e)||e<6||!Number.isFinite(a)||a<0)throw Error("Invalid VBD specimen");let n=[],m=[],c=[],h=[],o=[],s=[],v=1+2*t,w=.286,z={rho:1060,mu:6500,lambda:45e3,kd:12e-5,strength:54e3},P={rho:1110,mu:48e3,lambda:135e3,kd:12e-5},b={rho:920,mu:1800,lambda:21e3,kd:2e-4},x=(i,f,B)=>i*v+(B-1)*t+(f+t)%t+1;for(let i=0;i<=e;i++){let f=i/e,B=.143-w*f,q=Math.pow(Math.sin(f*Math.PI),1.48)*(1.13-.34*f);n.push([0,B,0]);for(let j of[1,2]){let d=.012+.025*q+(j===2?.005+.005*q:0);for(let F=0;F<t;F++){let A=2*Math.PI*F/t;n.push([d*Math.cos(A),B,.9*d*Math.sin(A)])}}for(let j=0;j<v;j++)i||m.push(j),c.push(i===e?a/v:0)}function y(i,f){let[B,q,j]=i.sort((d,F)=>d-F);h.push([B,q,j,j+v],[B,q,q+v,j+v],[B,B+v,q+v,j+v]);for(let d=0;d<3;d++)o.push([z,b,P][f]),s.push(f)}for(let i=0;i<e;i++)for(let f=0;f<t;f++){let B=x(i,f,1),q=x(i,f+1,1),j=x(i,f,2),d=x(i,f+1,2);y([i*v,B,q],i===0||i===e-1?2:0),y([B,q,d],1),y([B,j,d],1)}return{points:n,tets:h,fixed:m,addedMass:c,materials:o,kinds:s,tip:e*v,row:v,layers:e,sides:t,index:x}}function je(e,t=e.points.flat()){return e.tets.map(([a,n,m,c])=>{let h=i=>[0,1,2].map(f=>t[3*i+f]-t[3*a+f]),[o,s,v]=h(n),[w,z,P]=h(m),[b,x,y]=h(c);return(o*(z*y-P*x)+s*(P*b-w*y)+v*(w*x-z*b))/6})}function Pe(e,t){return Le(e,t,0,!0)}var $e=`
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
`;async function Le(e,t,a,n,m=!1){let c=GPUBufferUsage,h=e.createBuffer({size:16,usage:c.STORAGE|c.COPY_DST|c.COPY_SRC}),o=e.createBuffer({size:16,usage:c.UNIFORM|c.COPY_DST}),s=e.createShaderModule({code:`
@group(0) @binding(0) var<storage,read> x:array<vec4f>;
@group(0) @binding(1) var<storage,read_write> signal:vec4f;
@group(0) @binding(2) var<uniform> drive:vec4f;
@compute @workgroup_size(1)
fn sense(){
  ${m?$e:n?`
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
  ${m?"":`
  let request=select(drive.x,effort,drive.z>0.);
  let activation=mix(signal.x,request,1.-exp(-drive.w/.047));
  signal=vec4f(activation,d,rate,select(activation,integral,drive.z>0.));`}
}`}),v=(await s.getCompilationInfo()).messages.filter(x=>x.type==="error");if(v.length)throw Error(v.map(x=>x.message).join(`
`));let w=await e.createComputePipelineAsync({layout:"auto",compute:{module:s,entryPoint:"sense"}}),z=e.createBindGroup({layout:w.getBindGroupLayout(0),entries:[n?t.hinge:t.positions,h,o].map((x,y)=>({binding:y,resource:{buffer:x}}))});function P(){e.queue.writeBuffer(h,0,new Float32Array([0,m?0:.286,0,0]))}function b(x){let y=x.beginComputePass();y.setPipeline(w),y.setBindGroup(0,z),y.dispatchWorkgroups(1),y.end()}return P(),{sensor:h,reset:P,encodeTarget(x,y,i=0){x.copyBufferToBuffer(y,i,o,4,4)},measureDirect(x,y){e.queue.writeBuffer(o,0,new Float32Array([y,0,-1,t.dt])),b(x)},target(x,y,i){e.queue.writeBuffer(o,0,new Float32Array([x,y,+i,t.dt]))},encode(x,y){for(let i=0;i<y;i++)b(x),t.encode(x,1,h)},destroy(){h.destroy(),o.destroy()}}}var Ie=`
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
`;var Fe=`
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
`;async function Ee(e,t,a,n,m=""){let{sides:c,layers:h,row:o}=n,s=!!n.hinge?.extensor,v=s?2:1,w=GPUBufferUsage,z=e.createBuffer({size:32,usage:w.UNIFORM|w.COPY_DST}),P=new Uint32Array(n.tets.length*8),b=new Float32Array(P.buffer),x=je(n);n.tets.forEach((r,p)=>{P.set(r,8*p),P[8*p+4]=n.kinds[p],b[8*p+5]=1/(6*x[p])});let y=R(P,w.STORAGE),i=e.createBuffer({size:8,usage:w.STORAGE|w.COPY_SRC}),f=e.createShaderModule({code:`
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
const sides=${c};
const row=${o};
const layers=${h};
const PI=3.14159265;
fn eye(q:vec3f)->vec3f{
  let s=sin(lens.yaw);let c=cos(lens.yaw);
  return vec3f(c*q.x+s*q.z,q.y,c*q.z-s*q.x);
}
fn project(q:vec3f)->vec4f{
  ${s?`let scale=min(2.65,lens.aspect*4.6);
  return vec4f((q.x-.104*cos(lens.yaw))*scale/lens.aspect,(q.y-.037)*scale,.5-q.z,1.);`:m?`let scale=min(2.68,lens.aspect*4.);
  return vec4f((q.x-.055*cos(lens.yaw))*scale/lens.aspect,(q.y+.151)*scale,.5-q.z,1.);`:`
  let zoom=min(4.91,lens.aspect*9.);
  return vec4f(q.x*zoom/lens.aspect,(q.y+.008)*zoom,.5-q.z,1);`}
}
${m}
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
    let sphere=${s?"select(lens.probe,joint.ball,joint.ball.w>0.)":"lens.probe"};
    q=sphere.xyz+sphere.w*vec3f(s*cos(2.*PI*a),cos(PI*t),s*sin(2.*PI*a));
  }else{
    if(partial&&kind>.5){a=.218+.071*sin(5.*t-.34)+.52*a;}
    let r=i32(v.z);
    q=at(t,a,r);
    if(fract(v.z)>0.){q=mix(q,at(t,a,r+1),fract(v.z));}
  }
  q=eye(q);
  ${s?`if(kind==3.){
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
${s?Fe:""}
@fragment fn shade(v:Vertex)->@location(0) vec4f{
  let uv=v.uv;
  let a=uv.x;let t=uv.y;
  let end=min(t,1.-t);
  var n=normalize(cross(dpdy(v.q),dpdx(v.q)));
  ${s?`if(v.kind>2.5){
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
${Ie}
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
}`}),B=(await f.getCompilationInfo()).messages.filter(r=>r.type==="error");if(B.length)throw Error(B.map(r=>r.lineNum+" "+r.message).join(`
`));let q=[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}],j=[a.positions,z,y];m&&(q.push({binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}),j.push(a.hinge));let d=e.createBindGroupLayout({entries:q}),F=e.createBindGroup({layout:d,entries:q.map(({binding:r},p)=>({binding:r,resource:{buffer:j[p]}}))}),A=e.createPipelineLayout({bindGroupLayouts:[d]}),l=(r,p,g,M)=>e.createRenderPipelineAsync({layout:A,vertex:{module:f,entryPoint:r,buffers:g?[g]:[]},fragment:{module:f,entryPoint:p,targets:[{format:t,blend:M}]},depthStencil:{format:"depth24plus",depthWriteEnabled:!M,depthCompare:"less"}}),I={srcFactor:"one",dstFactor:"one"},T=s?await l("trailPoint","trailInk",{arrayStride:16,stepMode:"instance",attributes:[{format:"float32x4",offset:0,shaderLocation:0}]}):null,[k,G,S,$,J,X]=await Promise.all([l("surface","shade",{arrayStride:16,attributes:[{format:"float32x4",offset:0,shaderLocation:0}]}),l("bound","march",null),l("splat","density",null,{color:I,alpha:I}),l("tet","colour",null),e.createComputePipelineAsync({layout:"auto",compute:{module:f,entryPoint:"extremes"}}),m?l("fixture","finishPart",null):null]),U=e.createBindGroup({layout:J.getBindGroupLayout(0),entries:[[0,a.positions],[2,y],[3,i]].map(([r,p])=>({binding:r,resource:{buffer:p}}))}),C=[],H=[];function W(r,p,g){let M=C.length/4;for(let V=0;V<=r;V++)for(let D=0;D<=p;D++){let _=C.length/4;C.push(...g(V/r,D/p)),V&&D&&H.push(_,_-1,_-p-2,_,_-p-2,_-p-1)}return M}let Y=s?48:112,L=s?48:96,E=s?56:96;W(Y,E,(r,p)=>[r,p,1,0]),W(L,E,(r,p)=>[r,p,2,1]);for(let r of[0,1])W(1,E,(p,g)=>[r,g,1+p,2]),W(L,1,(p,g)=>[p,r,1+g,2]),W(Y,1,(p,g)=>[p,r,g,0]);let K=H.length;W(48,24,(r,p)=>[r,p,0,3]);function R(r,p){let g=e.createBuffer({size:r.byteLength,usage:p|w.COPY_DST});return e.queue.writeBuffer(g,0,r),g}let O=R(new Float32Array(C),w.VERTEX),Q=R(new Uint32Array(H),w.INDEX);function ee(r,p){let g=r.beginComputePass();g.setPipeline(J),g.setBindGroup(0,U),g.dispatchWorkgroups(1),g.end(),r.copyBufferToBuffer(i,0,p,16,8)}function u(r,p,g,M,V,D=0,_){e.queue.writeBuffer(z,0,new Float32Array([p,g,M,D,...V])),r.setBindGroup(0,F),r.setPipeline(k),r.setVertexBuffer(0,O),r.setIndexBuffer(Q,"uint32"),M<2&&r.drawIndexed(K,v),(V[3]||_)&&r.drawIndexed(H.length-K,1,K),X&&(r.setPipeline(X),r.draw(720,s?12+2*n.hinge.count+24+9:12+n.sides+1+7)),M===3&&(r.setPipeline(G),r.draw(6,h*v)),M===2&&(r.setPipeline(S),r.draw(6,n.tets.length)),M===4&&(r.setPipeline($),r.draw(12,n.tets.length)),_?.count&&(r.setPipeline(T),r.setVertexBuffer(0,_.buffer),r.draw(6,_.count))}return{draw:u,sample:ee}}var Ae=`
${se}
@group(0) @binding(4) var<storage,read> joint:Hinge;
struct Bar {a:vec3f,b:vec3f,ra:f32,rb:f32,tint:vec3f}
`,Oe=`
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
`,De=`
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
`,Ne=Ae+Oe+Te,mt=Ae+De+Te;var Z=e=>document.getElementById(e),N=Z("stage"),fe=Z("note"),ie=Z("view"),He=new URL(location.href),ce=He.searchParams,_e=["cutaway","fat","splats","sdf","volume"];function ne(e){N.dataset.failed="true",fe.textContent=e.message,fe.hidden=!1}function Se(e){Ge(e).catch(ne)}async function Ge(e){let t=await navigator.gpu?.requestAdapter();if(!t)throw Error("This experiment needs WebGPU. Enable hardware acceleration in Chrome or Edge.");let a=await t.requestDevice();a.onuncapturederror=k=>ne(k.error),a.lost.then(()=>ne(Error("Device lost. Reload to restart.")));let n=N.getContext("webgpu"),m=navigator.gpu.getPreferredCanvasFormat();n.configure({device:a,format:m,alphaMode:"premultiplied"}),ie.selectedIndex=Math.max(0,_e.indexOf(ce.get("view")));let c=0,h=0,o=0,s=0,v=0,w=!1,z=!0,P=0,b,x=-.19,y=0,i=await e({el:Z,device:a,format:m,query:ce,share:F,redraw:()=>{z=!0,P++}}),{solver:f,controller:B,renderer:q,pair:j}=i,d=a.createBuffer({size:j?64:36,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});function F(){ce.set("view",_e[ie.selectedIndex]),i.share(),history.replaceState(null,"",He)}function A(){f.reset(),B.reset(),P++,c=h=o=v=0,z=!0,i.reset()}A(),Z("reset").onclick=()=>{A(),l(!1)};function l(k){w=k,Z("pause").textContent=k?"Resume":"Pause",h=0,z=!0}Z("pause").onclick=()=>l(!w),ie.onchange=()=>{F(),z=!0},new ResizeObserver(()=>{let k=Math.min(devicePixelRatio,1.7,1600/Math.max(1,N.clientWidth,N.clientHeight));N.width=Math.max(1,Math.round(N.clientWidth*k)),N.height=Math.max(1,Math.round(N.clientHeight*k)),b?.destroy(),b=a.createTexture({size:[N.width,N.height],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT}),z=!0}).observe(N),N.onpointerdown=k=>{N.setPointerCapture(k.pointerId),y=k.clientX},N.onpointermove=k=>{N.hasPointerCapture(k.pointerId)&&(x+=.009*(k.clientX-y),y=k.clientX,z=!0)};async function I(k,G){await d.mapAsync(GPUMapMode.READ);let S=new Float32Array(d.getMappedRange()).slice();if(d.unmap(),G===P){if(!S.every(Number.isFinite))throw Error("Non-finite joint state");Z("angle").value=(90+S[0]*180/Math.PI).toFixed(1)+"\xB0",i.measure(S),Z("elapsed").textContent=(k*f.dt).toFixed(2)+" s",N.dataset.sampled=k}}function T(k){if(N.dataset.failed||(requestAnimationFrame(T),!b||s>=2||document.hidden))return;let G=i.rate?.(c)??1;w||(o=Math.min(4,o+(h?(k-h)*G/1e3/f.dt:1))),h=k;let S=w?0:Math.min(Math.floor(o),i.limit?.(c)??4);if(!z&&!S)return;o-=S;let $=a.createCommandEncoder(),{probe:J=[0,0,0,0],payload:X,trail:U}=i.step($,c,S);c+=S;let C=$.beginRenderPass({colorAttachments:[{view:n.getCurrentTexture().createView(),clearValue:[0,0,0,0],loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:b.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"discard"}});q.draw(C,N.width/N.height,x,ie.selectedIndex,J,X,U),C.end();let H=(z||k>v)&&d.mapState==="unmapped";H&&($.copyBufferToBuffer(f.hinge,0,d,0,32),j&&$.copyBufferToBuffer(f.hinge,96,d,32,16),$.copyBufferToBuffer(B.sensor,0,d,j?48:32,j?8:4),j&&$.copyBufferToBuffer(f.hinge,164,d,56,8)),a.queue.submit([$.finish()]),H&&(v=k+90,I(c,P).catch(ne)),z=w&&!H,s++,a.queue.onSubmittedWorkDone().then(()=>{s--,N.dataset.failed||(fe.hidden=!0)})}requestAnimationFrame(T)}var ue=["pull","rest","hold"];Se(async({el:e,device:t,format:a,query:n,share:m,redraw:c})=>{let h=e("pin"),o=e("mass");["0","24","48"].includes(n.get("pin"))&&(h.value=n.get("pin"));let s=+h.value/1e3;o.value=n.get("load")??40;let v=qe({load:0}),w=await Be(t,v,{hinge:{offset:s},island:!0,avbd:{contacts:!0}}),z=await Pe(t,w),P=await Ee(t,a,w,v,Ne),b="rest",x=!0;function y(){n.set("load",o.value),n.set("pin",h.value),n.set("action",x?"pull":b)}function i(d){b=d==="hold"&&s===0?"pull":d,e("lockRow").hidden=b!=="hold",e("lock").checked=!1;for(let F of ue)e(F).setAttribute("aria-pressed",String(b===F));c()}e("hold").disabled=!s;for(let d of ue)e(d).onclick=()=>{x=!1,i(d),m()};function f(){let d=n.get("action");x=!ue.includes(d)||d==="pull",i(x?"rest":d)}h.onchange=()=>{n.set("pin",h.value),n.set("load",o.value),location.replace("?"+n)},e("grams").value=o.value+" g",o.oninput=()=>{e("grams").value=o.value+" g",c()},o.onchange=m;function B([d,,,,F,A,l,I,T]){e("drive").value=(T*100).toFixed(1)+"%",e("force").value=F.toFixed(2)+" N",e("torque").value=A.toFixed(3)+" N\xB7m",e("gravity").value=(Math.abs(l)<5e-4?0:l).toFixed(3)+" N\xB7m",e("arm").value=(I*1e3).toFixed(1)+" mm"}function q(d){return x&&d>=90&&(x=!1,i("pull")),x?90-d:4}function j(d,F,A){let l=o.value*.001;return w.drive({payload:l}),z.target(b==="pull"?.32:0,-Math.PI/6,b==="hold"),b==="hold"&&e("lock").checked?A&&w.encode(d,A,z.sensor):z.encode(d,A),{payload:l}}return{controller:z,renderer:P,solver:w,limit:q,reset:f,step:j,measure:B,share:y}});
