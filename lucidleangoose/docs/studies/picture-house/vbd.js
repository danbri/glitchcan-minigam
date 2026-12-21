var ae=(e,t)=>e.map((n,l)=>n-t[l]),Ee=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],oe=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],ue=e=>e?.length===3&&e.every(Number.isFinite);function pe(e,t={}){let{points:n,tets:l,materials:c=[],fixed:d=[],addedMass:v=[]}=e,f=n.length,h=s=>Number.isInteger(s)&&s>=0&&s<f;if(!f||!l.length||!n.every(ue)||!d.every(h))throw Error("Invalid VBD nodes");let y=new Set(d),w=n.map(()=>new Set),B=n.map(()=>[]),g=new Float64Array(f),I=new Float32Array(20*l.length),x=new Uint32Array(I.buffer),i=0;l.forEach((s,z)=>{if(s.length!==4||!s.every(h))throw Error("Invalid tet "+z);let[_,R,J,te]=s.map(H=>n[H]),Y=ae(R,_),Q=ae(J,_),V=ae(te,_),G=[oe(Q,V),oe(V,Y),oe(Y,Q)],X=Ee(Y,G[0]),U=Math.abs(X)/6;if(!(U>1e-15))throw Error("Degenerate rest tet "+z);i+=U;let{mu:O,lambda:M,rho:r,kd:k=0,fibre:q=[0,1,0],strength:T=0}={...t,...c[z]};if(![O,M,r,k,T].every(Number.isFinite)||O<=0||M<=0||r<=0||k<0||T<0||!ue(q)||!Math.hypot(...q))throw Error("Invalid material "+z);x.set(s,20*z),G.forEach((H,Z)=>I.set([...H.map(p=>p/X),[U*O,U*M,k][Z]],20*z+4+4*Z)),I.set([...q.map(H=>H/Math.hypot(...q)),T*U],20*z+16),s.forEach((H,Z)=>{g[H]+=r*U/4,B[H].push(4*z+Z);for(let p of s)p!==H&&w[H].add(p)})});let u=new Int32Array(f).fill(-1),m=[],b=n.map((s,z)=>z).filter(s=>!y.has(s));b.sort((s,z)=>w[z].size-w[s].size);for(let s of b){let z=new Set(Array.from(w[s],R=>u[R])),_=0;for(;z.has(_);)_++;u[s]=_,(m[_]??=[]).push(s)}let F=new Float32Array(f*4),E=new Uint32Array(f*4),j=new Uint32Array(4*l.length),S=0,C=m.flat();for(let s=0;s<f;s++){let z=v[s]??0;if(!g[s]||!Number.isFinite(z)||z<0)throw Error("Invalid mass at vertex "+s);g[s]+=z,F.set([...n[s],y.has(s)?0:g[s]],4*s),E.set([S,B[s].length,C[s]??0,0],4*s),j.set(B[s],S),S+=B[s].length}return{vertices:F,index:E,edges:j,elements:I,colors:m,volume:i,mass:g}}var de=`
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
`,ve=(e,t,n)=>`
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
${e?de:Se}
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
`;function me(e,t,n,l,c){let d=0,v=e.map(f=>{let h=d;return d+=f.length,h});return`
const starts=array<u32,${v.length+1}>(${[...v,d].map(f=>f+"u")});
const weights=array<f32,${t.length}>(${t.map(f=>f.toExponential(10))});
@compute @workgroup_size(64)
fn island(@builtin(local_invocation_index) lane:u32){
  for(var k=0u;k<${t.length}u;k++){
    for(var c=0u;c<${v.length}u;c++){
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
    ${c?`if(lane==0u){solveHinge(false);}
    storageBarrier();`:""}
    ${l?`for(var j=lane;j<arrayLength(&tets);j+=64u){updateVolume(j);}
    storageBarrier();`:""}
  }
}
`}function he({mode:e="hard",alpha:t=.95,gamma:n=.99,start:l=1,beta:c=1}={}){if(!["hard","finite"].includes(e)||![t,n,l,c].every(Number.isFinite)||t<0||t>1||n<0||n>=1||l<=0||l>1||c<0)throw Error("Invalid AVBD volume parameters");return{mode:e,alpha:t,gamma:n,start:l,beta:c}}function ge(e){if(!e)return`
fn bulk(j:u32,J:f32,nominal:f32)->vec2f{return vec2f(nominal*(J-1.),nominal);}
`;let{mode:t,alpha:n,gamma:l,start:c,beta:d}=e;return`
const hard=${t==="hard"};
const alpha:f32=${n.toExponential(10)};
const gamma:f32=${l.toExponential(10)};
const initial:f32=${c.toExponential(10)};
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
`}function xe(e){let t=new Float32Array(20);if(e==null)return t;let{position:n,velocity:l,radius:c,mass:d,restitution:v}=e;if(![n,l].every(f=>f?.length===3&&f.every(Number.isFinite))||![c,d,v].every(Number.isFinite)||c<=0||d<=0||v<0||v>1||(t.set([...n,c,...l,d,v]),!t.every(Number.isFinite)||t[3]<=0||t[7]<=0))throw Error("Invalid free ball");return t}var ye=`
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
`;var ne=52;function ke(e,t){let{pivot:n=[-.032,-.206,0],offset:l=.048,angle:c=-1.06,lower:d=-1.57,upper:v=.9,first:f=e.tip,count:h=e.sides+1,stiffness:y=3500,length:w=.24,mass:B=.12,drag:g=.019}=t;if(![l,c,d,v,y,w,B,g].every(Number.isFinite)||n?.length!==3||!n.every(Number.isFinite)||!Number.isInteger(f)||f<0||!Number.isInteger(h)||h<1||f+h>e.points.length||d>=v||c<d||c>v||w<=0||B<=0||y<=0||g<0||l<0||l>w)throw Error("Invalid tendon or hinge");let I=t.extensor,x=new Float32Array(ne+(I?2:1)*h);x.set([c,0,c,c],0),x.set([...n,l,w,B,g,y/h,d,v],8),new Uint32Array(x.buffer).set([f,h],18);for(let i=0;i<h;i++){let[u,m,b]=e.points[f+i];if(x[ne+i]=Math.hypot(u-n[0]-l*Math.cos(c),m-n[1]-l*Math.sin(c),b-n[2]),!(x[ne+i]>1e-6))throw Error("Degenerate tendon")}if(I){let{first:i,radius:u,reference:m,split:b,shaft:F}=I;if(!Number.isInteger(i)||i<f+h||i+h>e.points.length||![u,m,F].every(Number.isFinite)||u<=0||u>w||m<d||m>v||d<=-Math.PI||F<=0||!Number.isInteger(b)||b<1||b>=e.tets.length)throw Error("Invalid extensor");new Uint32Array(x.buffer).set([i,b],20),x.set([u,F],22);for(let E=0;E<h;E++){let[j,S,C]=e.points[i+E],s=Math.hypot(j-n[0]+u,S-n[1],C-n[2]);x[ne+h+E]=s+u*(Math.PI+m)}}return x}var Ae=`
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
`,_e=`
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
`;function we(e,t){return`
${Ae}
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
${t?_e:""}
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
`}async function ze(e,t,n={}){let{dt:l=1/120,iterations:c=5,spectralRadius:d=0,initialVelocity:v=[0,0,0]}=n;if(!Number.isFinite(l)||l<=0||!Number.isInteger(c)||c<1||c>512||!(d>=0&&d<1))throw Error("Invalid VBD integration parameters");let f=n.avbd?he(n.avbd):null;if(f&&d)throw Error("AVBD requires spectralRadius=0 to avoid unstable dual updates");let{vertices:h,index:y,edges:w,elements:B,colors:g,mass:I,volume:x}=pe(t,n),i=h.length/4,u=GPUBufferUsage,m=new Float32Array(24*i);for(let p=0;p<i;p++)h[4*p+3]&&(m.set(v,24*p+8),m.set(v,24*p+12));let b=e.limits.minUniformBufferOffsetAlignment,F=new ArrayBuffer(b*(g.length+c+1)),E=[],j=0,S=1;g.forEach((p,N)=>{if(new Uint32Array(F,b*N,1)[0]=j,j+=p.length,p.length>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches")});for(let p=0;p<c;p++)p>0&&(S=p===1?2/(2-d**2):4/(4-d**2*S)),E.push(S),new Float32Array(F,b*(g.length+p),2)[1]=S;let C=n.island===!0&&i<=1024&&g.length>0,s=Math.ceil(t.tets.length/64);if(f&&s>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches");let z=n.avbd?.contacts===!0,_=n.hinge?ke(t,n.hinge):null,R=7+ +!!f+Number(z),J=!!n.hinge?.extensor,te=ve(z,_,J)+ge(f)+(_?we(R,J):"")+(C?me(g,E,d>0,f,_):""),Y=e.createShaderModule({label:"Vertex block descent",code:te}),Q=(await Y.getCompilationInfo()).messages.filter(p=>p.type==="error");if(Q.length)throw Error(Q.map(p=>p.lineNum+" "+p.message).join(`
`));let V=["storage","storage","read-only-storage","read-only-storage","read-only-storage","uniform","uniform"],G=[h,m,B,y,w,new Float32Array(16),F];f&&(V.push("storage"),G.push(new Float32Array(3*t.tets.length)),z&&(V.push("storage"),G.push(new Float32Array(8*i)))),_&&(V.push("storage"),G.push(_));let X=e.createBindGroupLayout({entries:V.map((p,N)=>({binding:N,visibility:GPUShaderStage.COMPUTE,buffer:{type:p,hasDynamicOffset:N===6}}))}),U=e.createPipelineLayout({bindGroupLayouts:[X]}),O=C?["predict","island","finish"]:["predict","relax","finish","accelerate"];f&&O.push(...C?["warm"]:["warm","dual"]),_&&!C&&O.push("hingeSweep");let M=Object.fromEntries(await Promise.all(O.map(async p=>[p,await e.createComputePipelineAsync({layout:U,compute:{module:Y,entryPoint:p}})]))),r=G.map((p,N)=>{let o=(V[N]==="uniform"?u.UNIFORM:u.STORAGE)|u.COPY_DST|(N<2||N===R?u.COPY_SRC:0),a=e.createBuffer({size:p.byteLength,usage:o});return e.queue.writeBuffer(a,0,p),a}),k=e.createBindGroup({layout:X,entries:r.map((p,N)=>({binding:N,resource:{buffer:p,size:N===6?8:p.size}}))}),q=new Float32Array(16);function T({gravity:p=n.gravity??[0,-9.81,0],floor:N=-1e3,penalty:o=3500,friction:a=.45,epsilon:A=.02,probe:$=[0,0,0,0],shortening:D=0,payload:K=0,antagonist:W=0}={}){if(q.set(p),q[3]=l,q.set([N,o,a,A],4),q.set($,8),q[12]=D,q[13]=K,q[14]=W,!q.every(Number.isFinite)||p.length!==3||$.length!==4||$[3]<0||A<=0||a<0||o<0||D<0||D>=1||K<0||W<0||W>=1)throw Error("Invalid VBD drive");e.queue.writeBuffer(r[5],0,q)}T();function H(p,N,o=0){p.copyBufferToBuffer(N,o,r[5],32,16)}function Z(p,N=1,o=null){o&&p.copyBufferToBuffer(o,0,r[5],48,4),J&&o&&p.copyBufferToBuffer(o,4,r[5],56,4);let a=p.beginComputePass(),A=Math.ceil(i/64);a.setBindGroup(0,k,[0]);for(let $=0;$<N;$++){if(f&&(a.setPipeline(M.warm),a.dispatchWorkgroups(s)),a.setPipeline(M.predict),a.dispatchWorkgroups(A),C)a.setPipeline(M.island),a.dispatchWorkgroups(1);else for(let D=0;D<c;D++){a.setPipeline(M.relax);for(let K=0;K<g.length;K++)a.setBindGroup(0,k,[K*b]),a.dispatchWorkgroups(g[K].length);d&&(a.setPipeline(M.accelerate),a.setBindGroup(0,k,[(g.length+D)*b]),a.dispatchWorkgroups(A)),_&&(a.setPipeline(M.hingeSweep),a.dispatchWorkgroups(1)),f&&(a.setPipeline(M.dual),a.dispatchWorkgroups(s))}a.setPipeline(M.finish),a.dispatchWorkgroups(A)}a.end()}return{positions:r[0],history:r[1],colors:g,mass:I,volume:x,dt:l,iterations:c,fused:C,drive:T,encode:Z,encodeProbe:H,hinge:_?r[R]:null,launchBall(p){if(!J)throw Error("Free ball requires a paired hinge");e.queue.writeBuffer(r[R],128,xe(p))},reset(){e.queue.writeBuffer(r[0],0,h),e.queue.writeBuffer(r[1],0,m),f&&e.queue.writeBuffer(r[7],0,G[7]),z&&e.queue.writeBuffer(r[8],0,G[8]),_&&e.queue.writeBuffer(r[R],0,_)},destroy(){for(let p of r)p.destroy()}}}function qe({layers:e=12,sides:t=12,load:n=.18}={}){if(!Number.isInteger(t)||t<6||t%2||!Number.isInteger(e)||e<6||!Number.isFinite(n)||n<0)throw Error("Invalid VBD specimen");let l=[],c=[],d=[],v=[],f=[],h=[],y=1+2*t,w=.286,B={rho:1060,mu:6500,lambda:45e3,kd:12e-5,strength:54e3},g={rho:1110,mu:48e3,lambda:135e3,kd:12e-5},I={rho:920,mu:1800,lambda:21e3,kd:2e-4},x=(u,m,b)=>u*y+(b-1)*t+(m+t)%t+1;for(let u=0;u<=e;u++){let m=u/e,b=.143-w*m,F=Math.pow(Math.sin(m*Math.PI),1.48)*(1.13-.34*m);l.push([0,b,0]);for(let E of[1,2]){let j=.012+.025*F+(E===2?.005+.005*F:0);for(let S=0;S<t;S++){let C=2*Math.PI*S/t;l.push([j*Math.cos(C),b,.9*j*Math.sin(C)])}}for(let E=0;E<y;E++)u||c.push(E),d.push(u===e?n/y:0)}function i(u,m){let[b,F,E]=u.sort((j,S)=>j-S);v.push([b,F,E,E+y],[b,F,F+y,E+y],[b,b+y,F+y,E+y]);for(let j=0;j<3;j++)f.push([B,I,g][m]),h.push(m)}for(let u=0;u<e;u++)for(let m=0;m<t;m++){let b=x(u,m,1),F=x(u,m+1,1),E=x(u,m,2),j=x(u,m+1,2);i([u*y,b,F],u===0||u===e-1?2:0),i([b,F,j],1),i([b,E,j],1)}return{points:l,tets:v,fixed:c,addedMass:d,materials:f,kinds:h,tip:e*y,row:y,layers:e,sides:t,index:x}}function Be(e,t=e.points.flat()){return e.tets.map(([n,l,c,d])=>{let v=u=>[0,1,2].map(m=>t[3*u+m]-t[3*n+m]),[f,h,y]=v(l),[w,B,g]=v(c),[I,x,i]=v(d);return(f*(B*i-g*x)+h*(g*I-w*i)+y*(w*x-B*I))/6})}function se(e,t=0){let n=e%120,l=n>=30&&n<90;if(t>0&&n>=30&&n<90+t){let c=Math.min(1,(n-(l?29:89))/t),d=c*c*(3-2*c);return{shortening:n<60?.36:0,penalty:900,probe:[l?.1-.036*d:.064+.036*d,-.008,0,.035]}}return{shortening:n<60?.36:0,penalty:900,probe:l?[.064,-.008,0,.035]:[0,0,0,0]}}function Pe(e,t,n){return Te(e,t,n,!1)}var Ne=`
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
`;async function Te(e,t,n,l,c=!1){let d=GPUBufferUsage,v=e.createBuffer({size:16,usage:d.STORAGE|d.COPY_DST|d.COPY_SRC}),f=e.createBuffer({size:16,usage:d.UNIFORM|d.COPY_DST}),h=e.createShaderModule({code:`
@group(0) @binding(0) var<storage,read> x:array<vec4f>;
@group(0) @binding(1) var<storage,read_write> signal:vec4f;
@group(0) @binding(2) var<uniform> drive:vec4f;
@compute @workgroup_size(1)
fn sense(){
  ${c?Ne:l?`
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
  ${c?"":`
  let request=select(drive.x,effort,drive.z>0.);
  let activation=mix(signal.x,request,1.-exp(-drive.w/.047));
  signal=vec4f(activation,d,rate,select(activation,integral,drive.z>0.));`}
}`}),y=(await h.getCompilationInfo()).messages.filter(x=>x.type==="error");if(y.length)throw Error(y.map(x=>x.message).join(`
`));let w=await e.createComputePipelineAsync({layout:"auto",compute:{module:h,entryPoint:"sense"}}),B=e.createBindGroup({layout:w.getBindGroupLayout(0),entries:[l?t.hinge:t.positions,v,f].map((x,i)=>({binding:i,resource:{buffer:x}}))});function g(){e.queue.writeBuffer(v,0,new Float32Array([0,c?0:.286,0,0]))}function I(x){let i=x.beginComputePass();i.setPipeline(w),i.setBindGroup(0,B),i.dispatchWorkgroups(1),i.end()}return g(),{sensor:v,reset:g,measureDirect(x,i){e.queue.writeBuffer(f,0,new Float32Array([i,0,-1,t.dt])),I(x)},target(x,i,u){e.queue.writeBuffer(f,0,new Float32Array([x,i,+u,t.dt]))},encode(x,i){for(let u=0;u<i;u++)I(x),t.encode(x,1,v)},destroy(){v.destroy(),f.destroy()}}}var je=`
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
`;async function Fe(e,t,n,l,c=""){let{sides:d,layers:v,row:f}=l,h=!!l.hinge?.extensor,y=h?2:1,w=GPUBufferUsage,B=e.createBuffer({size:32,usage:w.UNIFORM|w.COPY_DST}),g=new Uint32Array(l.tets.length*8),I=new Float32Array(g.buffer),x=Be(l);l.tets.forEach((o,a)=>{g.set(o,8*a),g[8*a+4]=l.kinds[a],I[8*a+5]=1/(6*x[a])});let i=T(g,w.STORAGE),u=e.createBuffer({size:8,usage:w.STORAGE|w.COPY_SRC}),m=e.createShaderModule({code:`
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
const row=${f};
const layers=${v};
const PI=3.14159265;
fn eye(q:vec3f)->vec3f{
  let s=sin(lens.yaw);let c=cos(lens.yaw);
  return vec3f(c*q.x+s*q.z,q.y,c*q.z-s*q.x);
}
fn project(q:vec3f)->vec4f{
  ${h?`let scale=min(2.65,lens.aspect*4.6);
  return vec4f((q.x-.104*cos(lens.yaw))*scale/lens.aspect,(q.y-.037)*scale,.5-q.z,1.);`:c?`let scale=min(2.68,lens.aspect*4.);
  return vec4f((q.x-.055*cos(lens.yaw))*scale/lens.aspect,(q.y+.151)*scale,.5-q.z,1.);`:`
  let zoom=min(4.91,lens.aspect*9.);
  return vec4f(q.x*zoom/lens.aspect,(q.y+.008)*zoom,.5-q.z,1);`}
}
${c}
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
    let sphere=${h?"select(lens.probe,joint.ball,joint.ball.w>0.)":"lens.probe"};
    q=sphere.xyz+sphere.w*vec3f(s*cos(2.*PI*a),cos(PI*t),s*sin(2.*PI*a));
  }else{
    if(partial&&kind>.5){a=.218+.071*sin(5.*t-.34)+.52*a;}
    let r=i32(v.z);
    q=at(t,a,r);
    if(fract(v.z)>0.){q=mix(q,at(t,a,r+1),fract(v.z));}
  }
  q=eye(q);
  ${h?`if(kind==3.){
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
${h?Ie:""}
@fragment fn shade(v:Vertex)->@location(0) vec4f{
  let uv=v.uv;
  let a=uv.x;let t=uv.y;
  let end=min(t,1.-t);
  var n=normalize(cross(dpdy(v.q),dpdx(v.q)));
  ${h?`if(v.kind>2.5){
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
${je}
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
}`}),b=(await m.getCompilationInfo()).messages.filter(o=>o.type==="error");if(b.length)throw Error(b.map(o=>o.lineNum+" "+o.message).join(`
`));let F=[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}],E=[n.positions,B,i];c&&(F.push({binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}),E.push(n.hinge));let j=e.createBindGroupLayout({entries:F}),S=e.createBindGroup({layout:j,entries:F.map(({binding:o},a)=>({binding:o,resource:{buffer:E[a]}}))}),C=e.createPipelineLayout({bindGroupLayouts:[j]}),s=(o,a,A,$)=>e.createRenderPipelineAsync({layout:C,vertex:{module:m,entryPoint:o,buffers:A?[A]:[]},fragment:{module:m,entryPoint:a,targets:[{format:t,blend:$}]},depthStencil:{format:"depth24plus",depthWriteEnabled:!$,depthCompare:"less"}}),z={srcFactor:"one",dstFactor:"one"},_=h?await s("trailPoint","trailInk",{arrayStride:16,stepMode:"instance",attributes:[{format:"float32x4",offset:0,shaderLocation:0}]}):null,[R,J,te,Y,Q,V]=await Promise.all([s("surface","shade",{arrayStride:16,attributes:[{format:"float32x4",offset:0,shaderLocation:0}]}),s("bound","march",null),s("splat","density",null,{color:z,alpha:z}),s("tet","colour",null),e.createComputePipelineAsync({layout:"auto",compute:{module:m,entryPoint:"extremes"}}),c?s("fixture","finishPart",null):null]),G=e.createBindGroup({layout:Q.getBindGroupLayout(0),entries:[[0,n.positions],[2,i],[3,u]].map(([o,a])=>({binding:o,resource:{buffer:a}}))}),X=[],U=[];function O(o,a,A){let $=X.length/4;for(let D=0;D<=o;D++)for(let K=0;K<=a;K++){let W=X.length/4;X.push(...A(D/o,K/a)),D&&K&&U.push(W,W-1,W-a-2,W,W-a-2,W-a-1)}return $}let M=h?48:112,r=h?48:96,k=h?56:96;O(M,k,(o,a)=>[o,a,1,0]),O(r,k,(o,a)=>[o,a,2,1]);for(let o of[0,1])O(1,k,(a,A)=>[o,A,1+a,2]),O(r,1,(a,A)=>[a,o,1+A,2]),O(M,1,(a,A)=>[a,o,A,0]);let q=U.length;O(48,24,(o,a)=>[o,a,0,3]);function T(o,a){let A=e.createBuffer({size:o.byteLength,usage:a|w.COPY_DST});return e.queue.writeBuffer(A,0,o),A}let H=T(new Float32Array(X),w.VERTEX),Z=T(new Uint32Array(U),w.INDEX);function p(o,a){let A=o.beginComputePass();A.setPipeline(Q),A.setBindGroup(0,G),A.dispatchWorkgroups(1),A.end(),o.copyBufferToBuffer(u,0,a,16,8)}function N(o,a,A,$,D,K=0,W){e.queue.writeBuffer(B,0,new Float32Array([a,A,$,K,...D])),o.setBindGroup(0,S),o.setPipeline(R),o.setVertexBuffer(0,H),o.setIndexBuffer(Z,"uint32"),$<2&&o.drawIndexed(q,y),(D[3]||W)&&o.drawIndexed(U.length-q,1,q),V&&(o.setPipeline(V),o.draw(720,h?12+2*l.hinge.count+24+9:12+l.sides+1+7)),$===3&&(o.setPipeline(J),o.draw(6,v*y)),$===2&&(o.setPipeline(te),o.draw(6,l.tets.length)),$===4&&(o.setPipeline(Y),o.draw(12,l.tets.length)),W?.count&&(o.setPipeline(_),o.setVertexBuffer(0,W.buffer),o.draw(6,W.count))}return{draw:N,sample:p}}var P=e=>document.getElementById(e),L=P("specimen"),ce=P("note"),re=P("view"),ee=new URLSearchParams(location.search),fe=!1;function ie(e){fe=!0,ce.hidden=!1,ce.textContent=e.message,L.dataset.failed="true"}async function He(){let e=await navigator.gpu?.requestAdapter();if(!e)throw Error("This test requires WebGPU. Enable hardware acceleration in current Chrome or Edge.");let t=await e.requestDevice();t.onuncapturederror=r=>ie(r.error),t.lost.then(()=>ie(Error("Device lost. Reload to restart.")));let n=L.getContext("webgpu"),l=navigator.gpu.getPreferredCanvasFormat();n.configure({device:t,format:l,alphaMode:"premultiplied"});let c=ee.get("solver")==="avbd",d=qe(),v=await ze(t,d,{iterations:5,spectralRadius:c?0:.85,avbd:c?{contacts:!0}:null,island:ee.get("island")!=="0"}),f=await Pe(t,v,d.tip),h=await Fe(t,l,v,d),y=t.createBuffer({size:24,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),w,B=!1,g=!0,I=!1,x=-.28,i=0,u=0,m=0,b=0,F=0;new ResizeObserver(()=>{let r=Math.min(devicePixelRatio,1.6,1600/Math.max(L.clientWidth,L.clientHeight));L.width=Math.max(1,Math.round(L.clientWidth*r)),L.height=Math.max(1,Math.round(L.clientHeight*r)),w?.destroy(),w=t.createTexture({size:[L.width,L.height],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT}),g=!0}).observe(L);let E=["cutaway","fat","splats","sdf","volume"];re.selectedIndex=Math.max(0,E.indexOf(ee.get("view"))),re.onchange=()=>{let r=new URL(location.href);r.searchParams.set("view",E[re.selectedIndex]),P("legend").hidden=re.selectedIndex!==4,history.replaceState(null,"",r),g=!0},re.onchange();let j=P("drive"),S=P("press"),C=!1,s=!1,z=0,_=t.createBuffer({size:1920,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC}),R=[6,15,30].includes(+ee.get("travel"))?+ee.get("travel"):0;R&&t.queue.writeBuffer(_,0,new Float32Array(Array.from({length:120},(r,k)=>se(k,R).probe).flat())),P("travel").value=R,P("travel").onchange=()=>{let r=new URL(location.href);r.searchParams.set("travel",P("travel").value),location.replace(r)};let J=P("method");J.value=c?"avbd":"vbd",J.onchange=()=>{let r=new URL(location.href);r.searchParams.set("solver",J.value),r.searchParams.set("drive",j.value),r.searchParams.set("press",S.value),r.searchParams.set("hold",I?"1":"0"),r.searchParams.delete("tick"),C&&B&&i>0&&r.searchParams.set("tick",i),location.replace(r)};function te(){P("setting").value=j.value+(I?" mm":"%"),P("depth").value=+S.value?S.value+" mm":"Off"}function Y(r,k){I=r,P("label").textContent=r?"Target length":"Fibre shortening",P("hold").setAttribute("aria-pressed",String(r)),j.min=r?246:0,j.max=r?300:36,j.value=k,te(),g=!0}P("contract").onclick=()=>Y(!1,32),P("release").onclick=()=>Y(!1,0),P("hold").onclick=()=>Y(!I,I?18:260);let Q=ee.get("hold")==="1";S.value=ee.get("press")??0,Y(Q,ee.get("drive")??(Q?260:18)),j.oninput=S.oninput=()=>{te(),g=!0};let V;L.onpointerdown=r=>{L.setPointerCapture(r.pointerId),V=r.clientX},L.onpointermove=r=>{L.hasPointerCapture(r.pointerId)&&(x+=.009*(r.clientX-V),V=r.clientX,g=!0)};function G(r){B=r,P("pause").textContent=B?"Resume":"Pause",u=0,g=!0,P("step").hidden=!B,C&&X()}function X(){let r=new URL(location.href);B&&i&&i<=720?r.searchParams.set("tick",i):r.searchParams.delete("tick"),history.replaceState(null,"",r)}P("pause").onclick=()=>{C&&i===720&&U(!0),z=0,G(!B)},P("step").onclick=()=>{C&&i===720&&U(!0),s=!0,g=!0};function U(r){C=r,v.reset(),f.reset(),S.value=0,i=m=u=F=z=0,x=-.28,Y(!1,18),s=!1,P("cycle").setAttribute("aria-pressed",String(r)),P("cycle").textContent=r?"End test":"Load test",P("phase").hidden=!r,P("pathLabel").style.display=r?"flex":"none",document.body.classList.toggle("testing",r);let k=new URL(location.href);for(let q of["tick","drive","press","hold","test"])k.searchParams.delete(q);r&&k.searchParams.set("test","cycle"),history.replaceState(null,"",k)}if(P("reset").onclick=()=>U(!1),P("cycle").onclick=()=>{U(!C),G(!1)},ee.get("test")==="cycle"){U(!0);let r=Number(ee.get("tick"));Number.isInteger(r)&&r>0&&r<=720&&(z=r)}async function O(r){await y.mapAsync(GPUMapMode.READ);let[k,q,,,T,H]=new Float32Array(y.getMappedRange());if(y.unmap(),![q,T,H].every(Number.isFinite))throw Error("Lost finite tissue positions.");P("range").value=(100*T).toFixed(1)+"\u2013"+(100*H).toFixed(1)+"%",P("length").value=(q*1e3).toFixed(1)+" mm",P("effort").value=(k*100).toFixed(1)+"%",P("time").value=(r*v.dt).toFixed(2)+" s",L.dataset.sampled=r,L.dataset.length=q}function M(r){if(fe||(requestAnimationFrame(M),!w||b>=2||document.hidden))return;B||(m=Math.min(4,m+(u?(r-u)/1e3/v.dt:1))),u=r;let k=B?Number(s):Math.floor(m);if(C&&(k=Math.min(k,30-i%30,z?z-i:1/0)),!g&&!k)return;B||(m-=k),s=!1;let q=t.createCommandEncoder(),T=C?se(Math.max(0,i+k-1),R):{probe:+S.value?[.082-S.value*.001,-.008,0,.035]:[0,0,0,0],penalty:900};if(v.drive(T),C){if(j.value=T.shortening*100,S.value=T.probe[3]?18:0,te(),R)for(let N=0;N<k;N++)v.encodeProbe(q,_,16*((i+N)%120)),v.encode(q);else k&&v.encode(q,k);f.measureDirect(q,T.shortening),P("phase").textContent="Step "+(i+k)+" \xB7 "+(T.shortening?"36% shortening":"Relax")+(T.probe[3]?" \xB7 "+Math.max(0,82-1e3*T.probe[0]).toFixed(1)+" mm":" \xB7 Probe off")}else f.target(I?0:j.value*.01,I?j.value*.001:.26,I),f.encode(q,k);i+=k,C&&(i===z||i===720)&&k?(z=0,G(!0)):C&&B&&k&&X();let H=q.beginRenderPass({colorAttachments:[{view:n.getCurrentTexture().createView(),clearValue:[0,0,0,0],loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:w.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"discard"}});h.draw(H,L.width/L.height,x,re.selectedIndex,T.probe),H.end();let Z=(g||r>F)&&y.mapState==="unmapped";Z&&(q.copyBufferToBuffer(f.sensor,0,y,0,16),h.sample(q,y)),t.queue.submit([q.finish()]),Z&&(F=r+125,O(i).catch(ie)),g=B&&!Z,b++;let p=i;t.queue.onSubmittedWorkDone().then(()=>{b--,fe||(ce.hidden=!0,L.dataset.ticks=p)})}requestAnimationFrame(M)}He().catch(ie);
