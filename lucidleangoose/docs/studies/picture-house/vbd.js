var oe=(e,t)=>e.map((i,o)=>i-t[o]),Ee=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],le=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],pe=e=>e?.length===3&&e.every(Number.isFinite);function de(e,t={}){let{points:i,tets:o,materials:d=[],fixed:v=[],addedMass:x=[]}=e,f=i.length,u=s=>Number.isInteger(s)&&s>=0&&s<f;if(!f||!o.length||!i.every(pe)||!v.every(u))throw Error("Invalid VBD nodes");let m=new Set(v),I=i.map(()=>new Set),B=i.map(()=>[]),w=new Float64Array(f),k=new Float32Array(20*o.length),b=new Uint32Array(k.buffer),l=0;o.forEach((s,q)=>{if(s.length!==4||!s.every(u))throw Error("Invalid tet "+q);let[U,N,W,X]=s.map(T=>i[T]),Y=oe(N,U),Q=oe(W,U),J=oe(X,U),V=[le(Q,J),le(J,Y),le(Y,Q)],O=Ee(Y,V[0]),H=Math.abs(O)/6;if(!(H>1e-15))throw Error("Degenerate rest tet "+q);l+=H;let{mu:G,lambda:K,rho:r,kd:g=0,fibre:S=[0,1,0],strength:E=0}={...t,...d[q]};if(![G,K,r,g,E].every(Number.isFinite)||G<=0||K<=0||r<=0||g<0||E<0||!pe(S)||!Math.hypot(...S))throw Error("Invalid material "+q);b.set(s,20*q),V.forEach((T,Z)=>k.set([...T.map(ee=>ee/O),[H*G,H*K,g][Z]],20*q+4+4*Z)),k.set([...S.map(T=>T/Math.hypot(...S)),E*H],20*q+16),s.forEach((T,Z)=>{w[T]+=r*H/4,B[T].push(4*q+Z);for(let ee of s)ee!==T&&I[T].add(ee)})});let a=new Int32Array(f).fill(-1),h=[],z=i.map((s,q)=>q).filter(s=>!m.has(s));z.sort((s,q)=>I[q].size-I[s].size);for(let s of z){let q=new Set(Array.from(I[s],N=>a[N])),U=0;for(;q.has(U);)U++;a[s]=U,(h[U]??=[]).push(s)}let P=new Float32Array(f*4),A=new Uint32Array(f*4),j=new Uint32Array(4*o.length),C=0,_=h.flat();for(let s=0;s<f;s++){let q=x[s]??0;if(!w[s]||!Number.isFinite(q)||q<0)throw Error("Invalid mass at vertex "+s);w[s]+=q,P.set([...i[s],m.has(s)?0:w[s]],4*s),A.set([C,B[s].length,_[s]??0,0],4*s),j.set(B[s],C),C+=B[s].length}return{vertices:P,index:A,edges:j,elements:k,colors:h,volume:l,mass:w}}var ve=`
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
`;var Se=`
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
`,me=(e,t,i)=>`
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
${e?ve:Se}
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
`;function he(e,t,i,o,d){let v=0,x=e.map(f=>{let u=v;return v+=f.length,u});return`
const starts=array<u32,${x.length+1}>(${[...x,v].map(f=>f+"u")});
const weights=array<f32,${t.length}>(${t.map(f=>f.toExponential(10))});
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
    ${i?`for(var i=lane;i<arrayLength(&x);i+=64u){
      if(x[i].w>0.){extrapolate(i,weights[k]);}
    }
    storageBarrier();`:""}
    ${d?`if(lane==0u){solveHinge(false);}
    storageBarrier();`:""}
    ${o?`for(var j=lane;j<arrayLength(&tets);j+=64u){updateVolume(j);}
    storageBarrier();`:""}
  }
}
`}function ge({mode:e="hard",alpha:t=.95,gamma:i=.99,start:o=1,beta:d=1}={}){if(!["hard","finite"].includes(e)||![t,i,o,d].every(Number.isFinite)||t<0||t>1||i<0||i>=1||o<=0||o>1||d<0)throw Error("Invalid AVBD volume parameters");return{mode:e,alpha:t,gamma:i,start:o,beta:d}}function ye(e){if(!e)return`
fn bulk(j:u32,J:f32,nominal:f32)->vec2f{return vec2f(nominal*(J-1.),nominal);}
`;let{mode:t,alpha:i,gamma:o,start:d,beta:v}=e;return`
const hard=${t==="hard"};
const alpha:f32=${i.toExponential(10)};
const gamma:f32=${o.toExponential(10)};
const initial:f32=${d.toExponential(10)};
const beta:f32=${v.toExponential(10)};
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
`}function xe(e,t=[0,0,0]){let i=new Float32Array(20);if(e==null)return i;let{position:o,velocity:d,radius:v,mass:x,restitution:f}=e;if(![o,d].every(u=>u?.length===3&&u.every(Number.isFinite))||![v,x,f].every(Number.isFinite)||v<=0||x<=0||f<0||f>1||(i.set(Array.from(o,(u,m)=>u-t[m])),i.set([v,...d,x,f],3),!i.every(Number.isFinite)||i[3]<=0||i[7]<=0))throw Error("Invalid free ball");return i}var be=`
  ball:vec4f,     // position and radius, zero when disabled
  flight:vec4f,   // velocity and mass
  material:vec4f, // restitution, integrated normal load, peak impulse, age
  strike:vec4f,   // time fraction (-1 for no event), J, angular impulse, incident vn
  normal:vec4f,   // shaft to ball, distance along shaft
`,ke=`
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
`;var ne=52;function we(e,t,i=[0,0,0]){let o=t.pivot===void 0?[-.032,-.206,0]:Array.from(t.pivot??[],(a,h)=>Number.isFinite(a)?a-i[h]:NaN),{offset:d=.048,angle:v=-1.06,lower:x=-1.57,upper:f=.9,first:u=e.tip,count:m=e.sides+1,stiffness:I=3500,length:B=.24,mass:w=.12,drag:k=.019}=t;if(![d,v,x,f,I,B,w,k].every(Number.isFinite)||o.length!==3||!o.every(a=>Number.isFinite(Math.fround(a)))||!Number.isInteger(u)||u<0||!Number.isInteger(m)||m<1||u+m>e.points.length||x>=f||v<x||v>f||B<=0||w<=0||I<=0||k<0||d<0||d>B)throw Error("Invalid tendon or hinge");let b=t.extensor,l=new Float32Array(ne+(b?2:1)*m);l.set([v,0,v,v],0),l.set([...o,d,B,w,k,I/m,x,f],8),new Uint32Array(l.buffer).set([u,m],18);for(let a=0;a<m;a++){let[h,z,P]=e.points[u+a];if(l[ne+a]=Math.hypot(h-o[0]-d*Math.cos(v),z-o[1]-d*Math.sin(v),P-o[2]),!(l[ne+a]>1e-6))throw Error("Degenerate tendon")}if(b){let{first:a,radius:h,reference:z,split:P,shaft:A}=b;if(!Number.isInteger(a)||a<u+m||a+m>e.points.length||![h,z,A].every(Number.isFinite)||h<=0||h>B||z<x||z>f||x<=-Math.PI||A<=0||!Number.isInteger(P)||P<1||P>=e.tets.length)throw Error("Invalid extensor");new Uint32Array(l.buffer).set([a,P],20),l.set([h,A],22);for(let j=0;j<m;j++){let[C,_,s]=e.points[a+j],q=Math.hypot(C-o[0]+h,_-o[1],s-o[2]);l[ne+m+j]=q+h*(Math.PI+z)}}return l}var _e=`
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
`,Ne=`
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
${_e}
@group(0) @binding(${e}) var<storage,read_write> link:Hinge;
${t?ke:""}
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
${t?Ne:""}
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
`}async function qe(e,t,i={}){let{dt:o=1/120,iterations:d=5,spectralRadius:v=0,initialVelocity:x=[0,0,0]}=i;if(!Number.isFinite(o)||o<=0||!Number.isInteger(d)||d<1||d>512||!(v>=0&&v<1))throw Error("Invalid VBD integration parameters");let f=i.avbd?ge(i.avbd):null;if(f&&v)throw Error("AVBD requires spectralRadius=0 to avoid unstable dual updates");let u=Array.from(i.worldOrigin??[0,0,0]);if(u.length!==3||!u.every(Number.isFinite))throw Error("Invalid VBD world origin");Object.freeze(u),u.some(c=>c!==0)&&(t={...t,points:t.points.map(c=>Array.from(c,(n,p)=>n-u[p]))});let{vertices:m,index:I,edges:B,elements:w,colors:k,mass:b,volume:l}=de(t,i),a=m.length/4,h=GPUBufferUsage,z=new Float32Array(24*a);for(let c=0;c<a;c++)m[4*c+3]&&(z.set(x,24*c+8),z.set(x,24*c+12));let P=e.limits.minUniformBufferOffsetAlignment,A=new ArrayBuffer(P*(k.length+d+1)),j=[],C=0,_=1;k.forEach((c,n)=>{if(new Uint32Array(A,P*n,1)[0]=C,C+=c.length,c.length>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches")});for(let c=0;c<d;c++)c>0&&(_=c===1?2/(2-v**2):4/(4-v**2*_)),j.push(_),new Float32Array(A,P*(k.length+c),2)[1]=_;let s=i.island===!0&&a<=1024&&k.length>0,q=Math.ceil(t.tets.length/64);if(f&&q>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches");let U=i.avbd?.contacts===!0,N=i.hinge?we(t,i.hinge,u):null,W=7+ +!!f+Number(U),X=!!i.hinge?.extensor,Y=me(U,N,X)+ye(f)+(N?ze(W,X):"")+(s?he(k,j,v>0,f,N):""),Q=e.createShaderModule({label:"Vertex block descent",code:Y}),J=(await Q.getCompilationInfo()).messages.filter(c=>c.type==="error");if(J.length)throw Error(J.map(c=>c.lineNum+" "+c.message).join(`
`));let V=["storage","storage","read-only-storage","read-only-storage","read-only-storage","uniform","uniform"],O=[m,z,w,I,B,new Float32Array(16),A];f&&(V.push("storage"),O.push(new Float32Array(3*t.tets.length)),U&&(V.push("storage"),O.push(new Float32Array(8*a)))),N&&(V.push("storage"),O.push(N));let H=e.createBindGroupLayout({entries:V.map((c,n)=>({binding:n,visibility:GPUShaderStage.COMPUTE,buffer:{type:c,hasDynamicOffset:n===6}}))}),G=e.createPipelineLayout({bindGroupLayouts:[H]}),K=s?["predict","island","finish"]:["predict","relax","finish","accelerate"];f&&K.push(...s?["warm"]:["warm","dual"]),N&&!s&&K.push("hingeSweep");let r=Object.fromEntries(await Promise.all(K.map(async c=>[c,await e.createComputePipelineAsync({layout:G,compute:{module:Q,entryPoint:c}})]))),g=O.map((c,n)=>{let p=(V[n]==="uniform"?h.UNIFORM:h.STORAGE)|h.COPY_DST|(n<2||n===W?h.COPY_SRC:0),y=e.createBuffer({size:c.byteLength,usage:p});return e.queue.writeBuffer(y,0,c),y}),S=e.createBindGroup({layout:H,entries:g.map((c,n)=>({binding:n,resource:{buffer:c,size:n===6?8:c.size}}))}),E=new Float32Array(16);function T({gravity:c=i.gravity??[0,-9.81,0],floor:n=u[1]-1e3,penalty:p=3500,friction:y=.45,epsilon:R=.02,probe:$=[...u,0],shortening:D=0,payload:M=0,antagonist:ae=0}={}){if(E.set(c),E[3]=o,E.set([n-u[1],p,y,R],4),E.set([$[0]-u[0],$[1]-u[1],$[2]-u[2],$[3]],8),E[12]=D,E[13]=M,E[14]=ae,!E.every(Number.isFinite)||c.length!==3||$.length!==4||$[3]<0||R<=0||y<0||p<0||D<0||D>=1||M<0||ae<0||ae>=1)throw Error("Invalid VBD drive");e.queue.writeBuffer(g[5],0,E)}T();function Z(c,n,p=0){c.copyBufferToBuffer(n,p,g[5],32,16)}function ee(c,n=1,p=null){p&&c.copyBufferToBuffer(p,0,g[5],48,4),X&&p&&c.copyBufferToBuffer(p,4,g[5],56,4);let y=c.beginComputePass(),R=Math.ceil(a/64);y.setBindGroup(0,S,[0]);for(let $=0;$<n;$++){if(f&&(y.setPipeline(r.warm),y.dispatchWorkgroups(q)),y.setPipeline(r.predict),y.dispatchWorkgroups(R),s)y.setPipeline(r.island),y.dispatchWorkgroups(1);else for(let D=0;D<d;D++){y.setPipeline(r.relax);for(let M=0;M<k.length;M++)y.setBindGroup(0,S,[M*P]),y.dispatchWorkgroups(k[M].length);v&&(y.setPipeline(r.accelerate),y.setBindGroup(0,S,[(k.length+D)*P]),y.dispatchWorkgroups(R)),N&&(y.setPipeline(r.hingeSweep),y.dispatchWorkgroups(1)),f&&(y.setPipeline(r.dual),y.dispatchWorkgroups(q))}y.setPipeline(r.finish),y.dispatchWorkgroups(R)}y.end()}return{origin:u,positions:g[0],history:g[1],colors:k,mass:b,volume:l,dt:o,iterations:d,fused:s,drive:T,encode:ee,encodeProbe:Z,hinge:N?g[W]:null,encodeGravity(c,n,p=0){c.copyBufferToBuffer(n,p,g[5],0,12)},launchBall(c){if(!X)throw Error("Free ball requires a paired hinge");e.queue.writeBuffer(g[W],128,xe(c,u))},reset(){e.queue.writeBuffer(g[0],0,m),e.queue.writeBuffer(g[1],0,z),f&&e.queue.writeBuffer(g[7],0,O[7]),U&&e.queue.writeBuffer(g[8],0,O[8]),N&&e.queue.writeBuffer(g[W],0,N)},destroy(){for(let c of g)c.destroy()}}}function Be({layers:e=12,sides:t=12,load:i=.18}={}){if(!Number.isInteger(t)||t<6||t%2||!Number.isInteger(e)||e<6||!Number.isFinite(i)||i<0)throw Error("Invalid VBD specimen");let o=[],d=[],v=[],x=[],f=[],u=[],m=1+2*t,I=.286,B={rho:1060,mu:6500,lambda:45e3,kd:12e-5,strength:54e3},w={rho:1110,mu:48e3,lambda:135e3,kd:12e-5},k={rho:920,mu:1800,lambda:21e3,kd:2e-4},b=(a,h,z)=>a*m+(z-1)*t+(h+t)%t+1;for(let a=0;a<=e;a++){let h=a/e,z=.143-I*h,P=Math.pow(Math.sin(h*Math.PI),1.48)*(1.13-.34*h);o.push([0,z,0]);for(let A of[1,2]){let j=.012+.025*P+(A===2?.005+.005*P:0);for(let C=0;C<t;C++){let _=2*Math.PI*C/t;o.push([j*Math.cos(_),z,.9*j*Math.sin(_)])}}for(let A=0;A<m;A++)a||d.push(A),v.push(a===e?i/m:0)}function l(a,h){let[z,P,A]=a.sort((j,C)=>j-C);x.push([z,P,A,A+m],[z,P,P+m,A+m],[z,z+m,P+m,A+m]);for(let j=0;j<3;j++)f.push([B,k,w][h]),u.push(h)}for(let a=0;a<e;a++)for(let h=0;h<t;h++){let z=b(a,h,1),P=b(a,h+1,1),A=b(a,h,2),j=b(a,h+1,2);l([a*m,z,P],a===0||a===e-1?2:0),l([z,P,j],1),l([z,A,j],1)}return{points:o,tets:x,fixed:d,addedMass:v,materials:f,kinds:u,tip:e*m,row:m,layers:e,sides:t,index:b}}function Pe(e,t=e.points.flat()){return e.tets.map(([i,o,d,v])=>{let x=a=>[0,1,2].map(h=>t[3*a+h]-t[3*i+h]),[f,u,m]=x(o),[I,B,w]=x(d),[k,b,l]=x(v);return(f*(B*l-w*b)+u*(w*k-I*l)+m*(I*b-B*k))/6})}function ce(e,t=0){let i=e%120,o=i>=30&&i<90;if(t>0&&i>=30&&i<90+t){let d=Math.min(1,(i-(o?29:89))/t),v=d*d*(3-2*d);return{shortening:i<60?.36:0,penalty:900,probe:[o?.1-.036*v:.064+.036*v,-.008,0,.035]}}return{shortening:i<60?.36:0,penalty:900,probe:o?[.064,-.008,0,.035]:[0,0,0,0]}}function je(e,t,i){return He(e,t,i,!1)}var Te=`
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
`;async function He(e,t,i,o,d=!1){let v=GPUBufferUsage,x=e.createBuffer({size:16,usage:v.STORAGE|v.COPY_DST|v.COPY_SRC}),f=e.createBuffer({size:16,usage:v.UNIFORM|v.COPY_DST}),u=e.createShaderModule({code:`
@group(0) @binding(0) var<storage,read> x:array<vec4f>;
@group(0) @binding(1) var<storage,read_write> signal:vec4f;
@group(0) @binding(2) var<uniform> drive:vec4f;
@compute @workgroup_size(1)
fn sense(){
  ${d?Te:o?`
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
  ${d?"":`
  let request=select(drive.x,effort,drive.z>0.);
  let activation=mix(signal.x,request,1.-exp(-drive.w/.047));
  signal=vec4f(activation,d,rate,select(activation,integral,drive.z>0.));`}
}`}),m=(await u.getCompilationInfo()).messages.filter(b=>b.type==="error");if(m.length)throw Error(m.map(b=>b.message).join(`
`));let I=await e.createComputePipelineAsync({layout:"auto",compute:{module:u,entryPoint:"sense"}}),B=e.createBindGroup({layout:I.getBindGroupLayout(0),entries:[o?t.hinge:t.positions,x,f].map((b,l)=>({binding:l,resource:{buffer:b}}))});function w(){e.queue.writeBuffer(x,0,new Float32Array([0,d?0:.286,0,0]))}function k(b){let l=b.beginComputePass();l.setPipeline(I),l.setBindGroup(0,B),l.dispatchWorkgroups(1),l.end()}return w(),{sensor:x,reset:w,encodeTarget(b,l,a=0){b.copyBufferToBuffer(l,a,f,4,4)},measureDirect(b,l){e.queue.writeBuffer(f,0,new Float32Array([l,0,-1,t.dt])),k(b)},target(b,l,a){e.queue.writeBuffer(f,0,new Float32Array([b,l,+a,t.dt]))},encode(b,l){for(let a=0;a<l;a++)k(b),t.encode(b,1,x)},destroy(){x.destroy(),f.destroy()}}}var Ie=`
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
`;async function Ae(e,t,i,o,d=""){let{sides:v,layers:x,row:f}=o,u=!!o.hinge?.extensor,m=u?2:1,I=GPUBufferUsage,B=e.createBuffer({size:32,usage:I.UNIFORM|I.COPY_DST}),w=new Uint32Array(o.tets.length*8),k=new Float32Array(w.buffer),b=Pe(o);o.tets.forEach((n,p)=>{w.set(n,8*p),w[8*p+4]=o.kinds[p],k[8*p+5]=1/(6*b[p])});let l=E(w,I.STORAGE),a=e.createBuffer({size:8,usage:I.STORAGE|I.COPY_SRC}),h=e.createShaderModule({code:`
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
const layers=${x};
const PI=3.14159265;
fn eye(q:vec3f)->vec3f{
  let s=sin(lens.yaw);let c=cos(lens.yaw);
  return vec3f(c*q.x+s*q.z,q.y,c*q.z-s*q.x);
}
fn project(q:vec3f)->vec4f{
  ${u?`let scale=min(2.65,lens.aspect*4.6);
  return vec4f((q.x-.104*cos(lens.yaw))*scale/lens.aspect,(q.y-.037)*scale,.5-q.z,1.);`:d?`let scale=min(2.68,lens.aspect*4.);
  return vec4f((q.x-.055*cos(lens.yaw))*scale/lens.aspect,(q.y+.151)*scale,.5-q.z,1.);`:`
  let zoom=min(4.91,lens.aspect*9.);
  return vec4f(q.x*zoom/lens.aspect,(q.y+.008)*zoom,.5-q.z,1);`}
}
${d}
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
    let sphere=${u?"select(lens.probe,joint.ball,joint.ball.w>0.)":"lens.probe"};
    q=sphere.xyz+sphere.w*vec3f(s*cos(2.*PI*a),cos(PI*t),s*sin(2.*PI*a));
  }else{
    if(partial&&kind>.5){a=.218+.071*sin(5.*t-.34)+.52*a;}
    let r=i32(v.z);
    q=at(t,a,r);
    if(fract(v.z)>0.){q=mix(q,at(t,a,r+1),fract(v.z));}
  }
  q=eye(q);
  ${u?`if(kind==3.){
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
${u?Fe:""}
@fragment fn shade(v:Vertex)->@location(0) vec4f{
  let uv=v.uv;
  let a=uv.x;let t=uv.y;
  let end=min(t,1.-t);
  var n=normalize(cross(dpdy(v.q),dpdx(v.q)));
  ${u?`if(v.kind>2.5){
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
}`}),z=(await h.getCompilationInfo()).messages.filter(n=>n.type==="error");if(z.length)throw Error(z.map(n=>n.lineNum+" "+n.message).join(`
`));let P=[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}],A=[i.positions,B,l];d&&(P.push({binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}),A.push(i.hinge));let j=e.createBindGroupLayout({entries:P}),C=e.createBindGroup({layout:j,entries:P.map(({binding:n},p)=>({binding:n,resource:{buffer:A[p]}}))}),_=e.createPipelineLayout({bindGroupLayouts:[j]}),s=(n,p,y,R)=>e.createRenderPipelineAsync({layout:_,vertex:{module:h,entryPoint:n,buffers:y?[y]:[]},fragment:{module:h,entryPoint:p,targets:[{format:t,blend:R}]},depthStencil:{format:"depth24plus",depthWriteEnabled:!R,depthCompare:"less"}}),q={srcFactor:"one",dstFactor:"one"},U=u?await s("trailPoint","trailInk",{arrayStride:16,stepMode:"instance",attributes:[{format:"float32x4",offset:0,shaderLocation:0}]}):null,[N,W,X,Y,Q,J]=await Promise.all([s("surface","shade",{arrayStride:16,attributes:[{format:"float32x4",offset:0,shaderLocation:0}]}),s("bound","march",null),s("splat","density",null,{color:q,alpha:q}),s("tet","colour",null),e.createComputePipelineAsync({layout:"auto",compute:{module:h,entryPoint:"extremes"}}),d?s("fixture","finishPart",null):null]),V=e.createBindGroup({layout:Q.getBindGroupLayout(0),entries:[[0,i.positions],[2,l],[3,a]].map(([n,p])=>({binding:n,resource:{buffer:p}}))}),O=[],H=[];function G(n,p,y){let R=O.length/4;for(let $=0;$<=n;$++)for(let D=0;D<=p;D++){let M=O.length/4;O.push(...y($/n,D/p)),$&&D&&H.push(M,M-1,M-p-2,M,M-p-2,M-p-1)}return R}let K=u?48:112,r=u?48:96,g=u?56:96;G(K,g,(n,p)=>[n,p,1,0]),G(r,g,(n,p)=>[n,p,2,1]);for(let n of[0,1])G(1,g,(p,y)=>[n,y,1+p,2]),G(r,1,(p,y)=>[p,n,1+y,2]),G(K,1,(p,y)=>[p,n,y,0]);let S=H.length;G(48,24,(n,p)=>[n,p,0,3]);function E(n,p){let y=e.createBuffer({size:n.byteLength,usage:p|I.COPY_DST});return e.queue.writeBuffer(y,0,n),y}let T=E(new Float32Array(O),I.VERTEX),Z=E(new Uint32Array(H),I.INDEX);function ee(n,p){let y=n.beginComputePass();y.setPipeline(Q),y.setBindGroup(0,V),y.dispatchWorkgroups(1),y.end(),n.copyBufferToBuffer(a,0,p,16,8)}function c(n,p,y,R,$,D=0,M){e.queue.writeBuffer(B,0,new Float32Array([p,y,R,D,...$])),n.setBindGroup(0,C),n.setPipeline(N),n.setVertexBuffer(0,T),n.setIndexBuffer(Z,"uint32"),R<2&&n.drawIndexed(S,m),($[3]||M)&&n.drawIndexed(H.length-S,1,S),J&&(n.setPipeline(J),n.draw(720,u?12+2*o.hinge.count+24+9:12+o.sides+1+7)),R===3&&(n.setPipeline(W),n.draw(6,x*m)),R===2&&(n.setPipeline(X),n.draw(6,o.tets.length)),R===4&&(n.setPipeline(Y),n.draw(12,o.tets.length)),M?.count&&(n.setPipeline(U),n.setVertexBuffer(0,M.buffer),n.draw(6,M.count))}return{draw:c,sample:ee}}var F=e=>document.getElementById(e),L=F("specimen"),fe=F("note"),re=F("view"),te=new URLSearchParams(location.search),ue=!1;function ie(e){ue=!0,fe.hidden=!1,fe.textContent=e.message,L.dataset.failed="true"}async function Le(){let e=await navigator.gpu?.requestAdapter();if(!e)throw Error("This test requires WebGPU. Enable hardware acceleration in current Chrome or Edge.");let t=await e.requestDevice();t.onuncapturederror=r=>ie(r.error),t.lost.then(()=>ie(Error("Device lost. Reload to restart.")));let i=L.getContext("webgpu"),o=navigator.gpu.getPreferredCanvasFormat();i.configure({device:t,format:o,alphaMode:"premultiplied"});let d=te.get("solver")==="avbd",v=Be(),x=await qe(t,v,{iterations:5,spectralRadius:d?0:.85,avbd:d?{contacts:!0}:null,island:te.get("island")!=="0"}),f=await je(t,x,v.tip),u=await Ae(t,o,x,v),m=t.createBuffer({size:24,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),I,B=!1,w=!0,k=!1,b=-.28,l=0,a=0,h=0,z=0,P=0;new ResizeObserver(()=>{let r=Math.min(devicePixelRatio,1.6,1600/Math.max(L.clientWidth,L.clientHeight));L.width=Math.max(1,Math.round(L.clientWidth*r)),L.height=Math.max(1,Math.round(L.clientHeight*r)),I?.destroy(),I=t.createTexture({size:[L.width,L.height],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT}),w=!0}).observe(L);let A=["cutaway","fat","splats","sdf","volume"];re.selectedIndex=Math.max(0,A.indexOf(te.get("view"))),re.onchange=()=>{let r=new URL(location.href);r.searchParams.set("view",A[re.selectedIndex]),F("legend").hidden=re.selectedIndex!==4,history.replaceState(null,"",r),w=!0},re.onchange();let j=F("drive"),C=F("press"),_=!1,s=!1,q=0,U=t.createBuffer({size:1920,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC}),N=[6,15,30].includes(+te.get("travel"))?+te.get("travel"):0;N&&t.queue.writeBuffer(U,0,new Float32Array(Array.from({length:120},(r,g)=>ce(g,N).probe).flat())),F("travel").value=N,F("travel").onchange=()=>{let r=new URL(location.href);r.searchParams.set("travel",F("travel").value),location.replace(r)};let W=F("method");W.value=d?"avbd":"vbd",W.onchange=()=>{let r=new URL(location.href);r.searchParams.set("solver",W.value),r.searchParams.set("drive",j.value),r.searchParams.set("press",C.value),r.searchParams.set("hold",k?"1":"0"),r.searchParams.delete("tick"),_&&B&&l>0&&r.searchParams.set("tick",l),location.replace(r)};function X(){F("setting").value=j.value+(k?" mm":"%"),F("depth").value=+C.value?C.value+" mm":"Off"}function Y(r,g){k=r,F("label").textContent=r?"Target length":"Fibre shortening",F("hold").setAttribute("aria-pressed",String(r)),j.min=r?246:0,j.max=r?300:36,j.value=g,X(),w=!0}F("contract").onclick=()=>Y(!1,32),F("release").onclick=()=>Y(!1,0),F("hold").onclick=()=>Y(!k,k?18:260);let Q=te.get("hold")==="1";C.value=te.get("press")??0,Y(Q,te.get("drive")??(Q?260:18)),j.oninput=C.oninput=()=>{X(),w=!0};let J;L.onpointerdown=r=>{L.setPointerCapture(r.pointerId),J=r.clientX},L.onpointermove=r=>{L.hasPointerCapture(r.pointerId)&&(b+=.009*(r.clientX-J),J=r.clientX,w=!0)};function V(r){B=r,F("pause").textContent=B?"Resume":"Pause",a=0,w=!0,F("step").hidden=!B,_&&O()}function O(){let r=new URL(location.href);B&&l&&l<=720?r.searchParams.set("tick",l):r.searchParams.delete("tick"),history.replaceState(null,"",r)}F("pause").onclick=()=>{_&&l===720&&H(!0),q=0,V(!B)},F("step").onclick=()=>{_&&l===720&&H(!0),s=!0,w=!0};function H(r){_=r,x.reset(),f.reset(),C.value=0,l=h=a=P=q=0,b=-.28,Y(!1,18),s=!1,F("cycle").setAttribute("aria-pressed",String(r)),F("cycle").textContent=r?"End test":"Load test",F("phase").hidden=!r,F("pathLabel").style.display=r?"flex":"none",document.body.classList.toggle("testing",r);let g=new URL(location.href);for(let S of["tick","drive","press","hold","test"])g.searchParams.delete(S);r&&g.searchParams.set("test","cycle"),history.replaceState(null,"",g)}if(F("reset").onclick=()=>H(!1),F("cycle").onclick=()=>{H(!_),V(!1)},te.get("test")==="cycle"){H(!0);let r=Number(te.get("tick"));Number.isInteger(r)&&r>0&&r<=720&&(q=r)}async function G(r){await m.mapAsync(GPUMapMode.READ);let[g,S,,,E,T]=new Float32Array(m.getMappedRange());if(m.unmap(),![S,E,T].every(Number.isFinite))throw Error("Lost finite tissue positions.");F("range").value=(100*E).toFixed(1)+"\u2013"+(100*T).toFixed(1)+"%",F("length").value=(S*1e3).toFixed(1)+" mm",F("effort").value=(g*100).toFixed(1)+"%",F("time").value=(r*x.dt).toFixed(2)+" s",L.dataset.sampled=r,L.dataset.length=S}function K(r){if(ue||(requestAnimationFrame(K),!I||z>=2||document.hidden))return;B||(h=Math.min(4,h+(a?(r-a)/1e3/x.dt:1))),a=r;let g=B?Number(s):Math.floor(h);if(_&&(g=Math.min(g,30-l%30,q?q-l:1/0)),!w&&!g)return;B||(h-=g),s=!1;let S=t.createCommandEncoder(),E=_?ce(Math.max(0,l+g-1),N):{probe:+C.value?[.082-C.value*.001,-.008,0,.035]:[0,0,0,0],penalty:900};if(x.drive(E),_){if(j.value=E.shortening*100,C.value=E.probe[3]?18:0,X(),N)for(let c=0;c<g;c++)x.encodeProbe(S,U,16*((l+c)%120)),x.encode(S);else g&&x.encode(S,g);f.measureDirect(S,E.shortening),F("phase").textContent="Step "+(l+g)+" \xB7 "+(E.shortening?"36% shortening":"Relax")+(E.probe[3]?" \xB7 "+Math.max(0,82-1e3*E.probe[0]).toFixed(1)+" mm":" \xB7 Probe off")}else f.target(k?0:j.value*.01,k?j.value*.001:.26,k),f.encode(S,g);l+=g,_&&(l===q||l===720)&&g?(q=0,V(!0)):_&&B&&g&&O();let T=S.beginRenderPass({colorAttachments:[{view:i.getCurrentTexture().createView(),clearValue:[0,0,0,0],loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:I.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"discard"}});u.draw(T,L.width/L.height,b,re.selectedIndex,E.probe),T.end();let Z=(w||r>P)&&m.mapState==="unmapped";Z&&(S.copyBufferToBuffer(f.sensor,0,m,0,16),u.sample(S,m)),t.queue.submit([S.finish()]),Z&&(P=r+125,G(l).catch(ie)),w=B&&!Z,z++;let ee=l;t.queue.onSubmittedWorkDone().then(()=>{z--,ue||(fe.hidden=!0,L.dataset.ticks=ee)})}requestAnimationFrame(K)}Le().catch(ie);
