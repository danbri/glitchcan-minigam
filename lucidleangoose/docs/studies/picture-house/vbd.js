var ae=(e,t)=>e.map((n,l)=>n-t[l]),Ee=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],oe=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],ue=e=>e?.length===3&&e.every(Number.isFinite);function pe(e,t={}){let{points:n,tets:l,materials:p=[],fixed:d=[],addedMass:v=[]}=e,f=n.length,g=u=>Number.isInteger(u)&&u>=0&&u<f;if(!f||!l.length||!n.every(ue)||!d.every(g))throw Error("Invalid VBD nodes");let x=new Set(d),w=n.map(()=>new Set),B=n.map(()=>[]),y=new Float64Array(f),I=new Float32Array(20*l.length),m=new Uint32Array(I.buffer),i=0;l.forEach((u,z)=>{if(u.length!==4||!u.every(g))throw Error("Invalid tet "+z);let[T,R,J,te]=u.map(H=>n[H]),Y=ae(R,T),Q=ae(J,T),G=ae(te,T),V=[oe(Q,G),oe(G,Y),oe(Y,Q)],X=Ee(Y,V[0]),U=Math.abs(X)/6;if(!(U>1e-15))throw Error("Degenerate rest tet "+z);i+=U;let{mu:O,lambda:M,rho:r,kd:k=0,fibre:q=[0,1,0],strength:N=0}={...t,...p[z]};if(![O,M,r,k,N].every(Number.isFinite)||O<=0||M<=0||r<=0||k<0||N<0||!ue(q)||!Math.hypot(...q))throw Error("Invalid material "+z);m.set(u,20*z),V.forEach((H,Z)=>I.set([...H.map(c=>c/X),[U*O,U*M,k][Z]],20*z+4+4*Z)),I.set([...q.map(H=>H/Math.hypot(...q)),N*U],20*z+16),u.forEach((H,Z)=>{y[H]+=r*U/4,B[H].push(4*z+Z);for(let c of u)c!==H&&w[H].add(c)})});let s=new Int32Array(f).fill(-1),h=[],b=n.map((u,z)=>z).filter(u=>!x.has(u));b.sort((u,z)=>w[z].size-w[u].size);for(let u of b){let z=new Set(Array.from(w[u],R=>s[R])),T=0;for(;z.has(T);)T++;s[u]=T,(h[T]??=[]).push(u)}let F=new Float32Array(f*4),E=new Uint32Array(f*4),j=new Uint32Array(4*l.length),S=0,C=h.flat();for(let u=0;u<f;u++){let z=v[u]??0;if(!y[u]||!Number.isFinite(z)||z<0)throw Error("Invalid mass at vertex "+u);y[u]+=z,F.set([...n[u],x.has(u)?0:y[u]],4*u),E.set([S,B[u].length,C[u]??0,0],4*u),j.set(B[u],S),S+=B[u].length}return{vertices:F,index:E,edges:j,elements:I,colors:h,volume:i,mass:y}}var de=`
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
`;function me(e,t,n,l,p){let d=0,v=e.map(f=>{let g=d;return d+=f.length,g});return`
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
    ${p?`if(lane==0u){solveHinge(false);}
    storageBarrier();`:""}
    ${l?`for(var j=lane;j<arrayLength(&tets);j+=64u){updateVolume(j);}
    storageBarrier();`:""}
  }
}
`}function he({mode:e="hard",alpha:t=.95,gamma:n=.99,start:l=1,beta:p=1}={}){if(!["hard","finite"].includes(e)||![t,n,l,p].every(Number.isFinite)||t<0||t>1||n<0||n>=1||l<=0||l>1||p<0)throw Error("Invalid AVBD volume parameters");return{mode:e,alpha:t,gamma:n,start:l,beta:p}}function ge(e){if(!e)return`
fn bulk(j:u32,J:f32,nominal:f32)->vec2f{return vec2f(nominal*(J-1.),nominal);}
`;let{mode:t,alpha:n,gamma:l,start:p,beta:d}=e;return`
const hard=${t==="hard"};
const alpha:f32=${n.toExponential(10)};
const gamma:f32=${l.toExponential(10)};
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
`}function ye(e){let t=new Float32Array(20);if(e==null)return t;let{position:n,velocity:l,radius:p,mass:d,restitution:v}=e;if(![n,l].every(f=>f?.length===3&&f.every(Number.isFinite))||![p,d,v].every(Number.isFinite)||p<=0||d<=0||v<0||v>1||(t.set([...n,p,...l,d,v]),!t.every(Number.isFinite)||t[3]<=0||t[7]<=0))throw Error("Invalid free ball");return t}var xe=`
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
`;var ne=52;function ke(e,t){let{pivot:n=[-.032,-.206,0],offset:l=.048,angle:p=-1.06,lower:d=-1.57,upper:v=.9,first:f=e.tip,count:g=e.sides+1,stiffness:x=3500,length:w=.24,mass:B=.12,drag:y=.019}=t;if(![l,p,d,v,x,w,B,y].every(Number.isFinite)||n?.length!==3||!n.every(Number.isFinite)||!Number.isInteger(f)||f<0||!Number.isInteger(g)||g<1||f+g>e.points.length||d>=v||p<d||p>v||w<=0||B<=0||x<=0||y<0||l<0||l>w)throw Error("Invalid tendon or hinge");let I=t.extensor,m=new Float32Array(ne+(I?2:1)*g);m.set([p,0,p,p],0),m.set([...n,l,w,B,y,x/g,d,v],8),new Uint32Array(m.buffer).set([f,g],18);for(let i=0;i<g;i++){let[s,h,b]=e.points[f+i];if(m[ne+i]=Math.hypot(s-n[0]-l*Math.cos(p),h-n[1]-l*Math.sin(p),b-n[2]),!(m[ne+i]>1e-6))throw Error("Degenerate tendon")}if(I){let{first:i,radius:s,reference:h,split:b,shaft:F}=I;if(!Number.isInteger(i)||i<f+g||i+g>e.points.length||![s,h,F].every(Number.isFinite)||s<=0||s>w||h<d||h>v||d<=-Math.PI||F<=0||!Number.isInteger(b)||b<1||b>=e.tets.length)throw Error("Invalid extensor");new Uint32Array(m.buffer).set([i,b],20),m.set([s,F],22);for(let E=0;E<g;E++){let[j,S,C]=e.points[i+E],u=Math.hypot(j-n[0]+s,S-n[1],C-n[2]);m[ne+g+E]=u+s*(Math.PI+h)}}return m}var Ae=`
struct Hinge {
  motion:vec4f, // angle, angular velocity, start, inertial prediction
  sensed:vec4f, // total tension, tendon torque, gravity torque, signed arm
  pivot:vec4f,  // centre, insertion offset
  rod:vec4f,    // length, mass, angular damping, spring stiffness per strand
  limits:vec2f, first:u32, count:u32,
  rear:u32, split:u32, radius:f32, shaft:f32,
  reaction:vec4f, // rear tension and torque, contact force and torque
  impact:vec4f, // contact point on shaft and penetration
  ${xe}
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
`}async function ze(e,t,n={}){let{dt:l=1/120,iterations:p=5,spectralRadius:d=0,initialVelocity:v=[0,0,0]}=n;if(!Number.isFinite(l)||l<=0||!Number.isInteger(p)||p<1||p>512||!(d>=0&&d<1))throw Error("Invalid VBD integration parameters");let f=n.avbd?he(n.avbd):null;if(f&&d)throw Error("AVBD requires spectralRadius=0 to avoid unstable dual updates");let{vertices:g,index:x,edges:w,elements:B,colors:y,mass:I,volume:m}=pe(t,n),i=g.length/4,s=GPUBufferUsage,h=new Float32Array(24*i);for(let c=0;c<i;c++)g[4*c+3]&&(h.set(v,24*c+8),h.set(v,24*c+12));let b=e.limits.minUniformBufferOffsetAlignment,F=new ArrayBuffer(b*(y.length+p+1)),E=[],j=0,S=1;y.forEach((c,_)=>{if(new Uint32Array(F,b*_,1)[0]=j,j+=c.length,c.length>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches")});for(let c=0;c<p;c++)c>0&&(S=c===1?2/(2-d**2):4/(4-d**2*S)),E.push(S),new Float32Array(F,b*(y.length+c),2)[1]=S;let C=n.island===!0&&i<=1024&&y.length>0,u=Math.ceil(t.tets.length/64);if(f&&u>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches");let z=n.avbd?.contacts===!0,T=n.hinge?ke(t,n.hinge):null,R=7+ +!!f+Number(z),J=!!n.hinge?.extensor,te=ve(z,T,J)+ge(f)+(T?we(R,J):"")+(C?me(y,E,d>0,f,T):""),Y=e.createShaderModule({label:"Vertex block descent",code:te}),Q=(await Y.getCompilationInfo()).messages.filter(c=>c.type==="error");if(Q.length)throw Error(Q.map(c=>c.lineNum+" "+c.message).join(`
`));let G=["storage","storage","read-only-storage","read-only-storage","read-only-storage","uniform","uniform"],V=[g,h,B,x,w,new Float32Array(16),F];f&&(G.push("storage"),V.push(new Float32Array(3*t.tets.length)),z&&(G.push("storage"),V.push(new Float32Array(8*i)))),T&&(G.push("storage"),V.push(T));let X=e.createBindGroupLayout({entries:G.map((c,_)=>({binding:_,visibility:GPUShaderStage.COMPUTE,buffer:{type:c,hasDynamicOffset:_===6}}))}),U=e.createPipelineLayout({bindGroupLayouts:[X]}),O=C?["predict","island","finish"]:["predict","relax","finish","accelerate"];f&&O.push(...C?["warm"]:["warm","dual"]),T&&!C&&O.push("hingeSweep");let M=Object.fromEntries(await Promise.all(O.map(async c=>[c,await e.createComputePipelineAsync({layout:U,compute:{module:Y,entryPoint:c}})]))),r=V.map((c,_)=>{let a=(G[_]==="uniform"?s.UNIFORM:s.STORAGE)|s.COPY_DST|(_<2||_===R?s.COPY_SRC:0),o=e.createBuffer({size:c.byteLength,usage:a});return e.queue.writeBuffer(o,0,c),o}),k=e.createBindGroup({layout:X,entries:r.map((c,_)=>({binding:_,resource:{buffer:c,size:_===6?8:c.size}}))}),q=new Float32Array(16);function N({gravity:c=n.gravity??[0,-9.81,0],floor:_=-1e3,penalty:a=3500,friction:o=.45,epsilon:A=.02,probe:$=[0,0,0,0],shortening:D=0,payload:K=0,antagonist:W=0}={}){if(q.set(c),q[3]=l,q.set([_,a,o,A],4),q.set($,8),q[12]=D,q[13]=K,q[14]=W,!q.every(Number.isFinite)||c.length!==3||$.length!==4||$[3]<0||A<=0||o<0||a<0||D<0||D>=1||K<0||W<0||W>=1)throw Error("Invalid VBD drive");e.queue.writeBuffer(r[5],0,q)}N();function H(c,_,a=0){c.copyBufferToBuffer(_,a,r[5],32,16)}function Z(c,_=1,a=null){a&&c.copyBufferToBuffer(a,0,r[5],48,4),J&&a&&c.copyBufferToBuffer(a,4,r[5],56,4);let o=c.beginComputePass(),A=Math.ceil(i/64);o.setBindGroup(0,k,[0]);for(let $=0;$<_;$++){if(f&&(o.setPipeline(M.warm),o.dispatchWorkgroups(u)),o.setPipeline(M.predict),o.dispatchWorkgroups(A),C)o.setPipeline(M.island),o.dispatchWorkgroups(1);else for(let D=0;D<p;D++){o.setPipeline(M.relax);for(let K=0;K<y.length;K++)o.setBindGroup(0,k,[K*b]),o.dispatchWorkgroups(y[K].length);d&&(o.setPipeline(M.accelerate),o.setBindGroup(0,k,[(y.length+D)*b]),o.dispatchWorkgroups(A)),T&&(o.setPipeline(M.hingeSweep),o.dispatchWorkgroups(1)),f&&(o.setPipeline(M.dual),o.dispatchWorkgroups(u))}o.setPipeline(M.finish),o.dispatchWorkgroups(A)}o.end()}return{positions:r[0],history:r[1],colors:y,mass:I,volume:m,dt:l,iterations:p,fused:C,drive:N,encode:Z,encodeProbe:H,hinge:T?r[R]:null,encodeGravity(c,_,a=0){c.copyBufferToBuffer(_,a,r[5],0,12)},launchBall(c){if(!J)throw Error("Free ball requires a paired hinge");e.queue.writeBuffer(r[R],128,ye(c))},reset(){e.queue.writeBuffer(r[0],0,g),e.queue.writeBuffer(r[1],0,h),f&&e.queue.writeBuffer(r[7],0,V[7]),z&&e.queue.writeBuffer(r[8],0,V[8]),T&&e.queue.writeBuffer(r[R],0,T)},destroy(){for(let c of r)c.destroy()}}}function qe({layers:e=12,sides:t=12,load:n=.18}={}){if(!Number.isInteger(t)||t<6||t%2||!Number.isInteger(e)||e<6||!Number.isFinite(n)||n<0)throw Error("Invalid VBD specimen");let l=[],p=[],d=[],v=[],f=[],g=[],x=1+2*t,w=.286,B={rho:1060,mu:6500,lambda:45e3,kd:12e-5,strength:54e3},y={rho:1110,mu:48e3,lambda:135e3,kd:12e-5},I={rho:920,mu:1800,lambda:21e3,kd:2e-4},m=(s,h,b)=>s*x+(b-1)*t+(h+t)%t+1;for(let s=0;s<=e;s++){let h=s/e,b=.143-w*h,F=Math.pow(Math.sin(h*Math.PI),1.48)*(1.13-.34*h);l.push([0,b,0]);for(let E of[1,2]){let j=.012+.025*F+(E===2?.005+.005*F:0);for(let S=0;S<t;S++){let C=2*Math.PI*S/t;l.push([j*Math.cos(C),b,.9*j*Math.sin(C)])}}for(let E=0;E<x;E++)s||p.push(E),d.push(s===e?n/x:0)}function i(s,h){let[b,F,E]=s.sort((j,S)=>j-S);v.push([b,F,E,E+x],[b,F,F+x,E+x],[b,b+x,F+x,E+x]);for(let j=0;j<3;j++)f.push([B,I,y][h]),g.push(h)}for(let s=0;s<e;s++)for(let h=0;h<t;h++){let b=m(s,h,1),F=m(s,h+1,1),E=m(s,h,2),j=m(s,h+1,2);i([s*x,b,F],s===0||s===e-1?2:0),i([b,F,j],1),i([b,E,j],1)}return{points:l,tets:v,fixed:p,addedMass:d,materials:f,kinds:g,tip:e*x,row:x,layers:e,sides:t,index:m}}function Be(e,t=e.points.flat()){return e.tets.map(([n,l,p,d])=>{let v=s=>[0,1,2].map(h=>t[3*s+h]-t[3*n+h]),[f,g,x]=v(l),[w,B,y]=v(p),[I,m,i]=v(d);return(f*(B*i-y*m)+g*(y*I-w*i)+x*(w*m-B*I))/6})}function se(e,t=0){let n=e%120,l=n>=30&&n<90;if(t>0&&n>=30&&n<90+t){let p=Math.min(1,(n-(l?29:89))/t),d=p*p*(3-2*p);return{shortening:n<60?.36:0,penalty:900,probe:[l?.1-.036*d:.064+.036*d,-.008,0,.035]}}return{shortening:n<60?.36:0,penalty:900,probe:l?[.064,-.008,0,.035]:[0,0,0,0]}}function Pe(e,t,n){return Ne(e,t,n,!1)}var Te=`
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
`;async function Ne(e,t,n,l,p=!1){let d=GPUBufferUsage,v=e.createBuffer({size:16,usage:d.STORAGE|d.COPY_DST|d.COPY_SRC}),f=e.createBuffer({size:16,usage:d.UNIFORM|d.COPY_DST}),g=e.createShaderModule({code:`
@group(0) @binding(0) var<storage,read> x:array<vec4f>;
@group(0) @binding(1) var<storage,read_write> signal:vec4f;
@group(0) @binding(2) var<uniform> drive:vec4f;
@compute @workgroup_size(1)
fn sense(){
  ${p?Te:l?`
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
  ${p?"":`
  let request=select(drive.x,effort,drive.z>0.);
  let activation=mix(signal.x,request,1.-exp(-drive.w/.047));
  signal=vec4f(activation,d,rate,select(activation,integral,drive.z>0.));`}
}`}),x=(await g.getCompilationInfo()).messages.filter(m=>m.type==="error");if(x.length)throw Error(x.map(m=>m.message).join(`
`));let w=await e.createComputePipelineAsync({layout:"auto",compute:{module:g,entryPoint:"sense"}}),B=e.createBindGroup({layout:w.getBindGroupLayout(0),entries:[l?t.hinge:t.positions,v,f].map((m,i)=>({binding:i,resource:{buffer:m}}))});function y(){e.queue.writeBuffer(v,0,new Float32Array([0,p?0:.286,0,0]))}function I(m){let i=m.beginComputePass();i.setPipeline(w),i.setBindGroup(0,B),i.dispatchWorkgroups(1),i.end()}return y(),{sensor:v,reset:y,encodeTarget(m,i,s=0){m.copyBufferToBuffer(i,s,f,4,4)},measureDirect(m,i){e.queue.writeBuffer(f,0,new Float32Array([i,0,-1,t.dt])),I(m)},target(m,i,s){e.queue.writeBuffer(f,0,new Float32Array([m,i,+s,t.dt]))},encode(m,i){for(let s=0;s<i;s++)I(m),t.encode(m,1,v)},destroy(){v.destroy(),f.destroy()}}}var je=`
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
`;async function Fe(e,t,n,l,p=""){let{sides:d,layers:v,row:f}=l,g=!!l.hinge?.extensor,x=g?2:1,w=GPUBufferUsage,B=e.createBuffer({size:32,usage:w.UNIFORM|w.COPY_DST}),y=new Uint32Array(l.tets.length*8),I=new Float32Array(y.buffer),m=Be(l);l.tets.forEach((a,o)=>{y.set(a,8*o),y[8*o+4]=l.kinds[o],I[8*o+5]=1/(6*m[o])});let i=N(y,w.STORAGE),s=e.createBuffer({size:8,usage:w.STORAGE|w.COPY_SRC}),h=e.createShaderModule({code:`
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
  ${g?`let scale=min(2.65,lens.aspect*4.6);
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
    let sphere=${g?"select(lens.probe,joint.ball,joint.ball.w>0.)":"lens.probe"};
    q=sphere.xyz+sphere.w*vec3f(s*cos(2.*PI*a),cos(PI*t),s*sin(2.*PI*a));
  }else{
    if(partial&&kind>.5){a=.218+.071*sin(5.*t-.34)+.52*a;}
    let r=i32(v.z);
    q=at(t,a,r);
    if(fract(v.z)>0.){q=mix(q,at(t,a,r+1),fract(v.z));}
  }
  q=eye(q);
  ${g?`if(kind==3.){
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
${g?Ie:""}
@fragment fn shade(v:Vertex)->@location(0) vec4f{
  let uv=v.uv;
  let a=uv.x;let t=uv.y;
  let end=min(t,1.-t);
  var n=normalize(cross(dpdy(v.q),dpdx(v.q)));
  ${g?`if(v.kind>2.5){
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
}`}),b=(await h.getCompilationInfo()).messages.filter(a=>a.type==="error");if(b.length)throw Error(b.map(a=>a.lineNum+" "+a.message).join(`
`));let F=[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}],E=[n.positions,B,i];p&&(F.push({binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}),E.push(n.hinge));let j=e.createBindGroupLayout({entries:F}),S=e.createBindGroup({layout:j,entries:F.map(({binding:a},o)=>({binding:a,resource:{buffer:E[o]}}))}),C=e.createPipelineLayout({bindGroupLayouts:[j]}),u=(a,o,A,$)=>e.createRenderPipelineAsync({layout:C,vertex:{module:h,entryPoint:a,buffers:A?[A]:[]},fragment:{module:h,entryPoint:o,targets:[{format:t,blend:$}]},depthStencil:{format:"depth24plus",depthWriteEnabled:!$,depthCompare:"less"}}),z={srcFactor:"one",dstFactor:"one"},T=g?await u("trailPoint","trailInk",{arrayStride:16,stepMode:"instance",attributes:[{format:"float32x4",offset:0,shaderLocation:0}]}):null,[R,J,te,Y,Q,G]=await Promise.all([u("surface","shade",{arrayStride:16,attributes:[{format:"float32x4",offset:0,shaderLocation:0}]}),u("bound","march",null),u("splat","density",null,{color:z,alpha:z}),u("tet","colour",null),e.createComputePipelineAsync({layout:"auto",compute:{module:h,entryPoint:"extremes"}}),p?u("fixture","finishPart",null):null]),V=e.createBindGroup({layout:Q.getBindGroupLayout(0),entries:[[0,n.positions],[2,i],[3,s]].map(([a,o])=>({binding:a,resource:{buffer:o}}))}),X=[],U=[];function O(a,o,A){let $=X.length/4;for(let D=0;D<=a;D++)for(let K=0;K<=o;K++){let W=X.length/4;X.push(...A(D/a,K/o)),D&&K&&U.push(W,W-1,W-o-2,W,W-o-2,W-o-1)}return $}let M=g?48:112,r=g?48:96,k=g?56:96;O(M,k,(a,o)=>[a,o,1,0]),O(r,k,(a,o)=>[a,o,2,1]);for(let a of[0,1])O(1,k,(o,A)=>[a,A,1+o,2]),O(r,1,(o,A)=>[o,a,1+A,2]),O(M,1,(o,A)=>[o,a,A,0]);let q=U.length;O(48,24,(a,o)=>[a,o,0,3]);function N(a,o){let A=e.createBuffer({size:a.byteLength,usage:o|w.COPY_DST});return e.queue.writeBuffer(A,0,a),A}let H=N(new Float32Array(X),w.VERTEX),Z=N(new Uint32Array(U),w.INDEX);function c(a,o){let A=a.beginComputePass();A.setPipeline(Q),A.setBindGroup(0,V),A.dispatchWorkgroups(1),A.end(),a.copyBufferToBuffer(s,0,o,16,8)}function _(a,o,A,$,D,K=0,W){e.queue.writeBuffer(B,0,new Float32Array([o,A,$,K,...D])),a.setBindGroup(0,S),a.setPipeline(R),a.setVertexBuffer(0,H),a.setIndexBuffer(Z,"uint32"),$<2&&a.drawIndexed(q,x),(D[3]||W)&&a.drawIndexed(U.length-q,1,q),G&&(a.setPipeline(G),a.draw(720,g?12+2*l.hinge.count+24+9:12+l.sides+1+7)),$===3&&(a.setPipeline(J),a.draw(6,v*x)),$===2&&(a.setPipeline(te),a.draw(6,l.tets.length)),$===4&&(a.setPipeline(Y),a.draw(12,l.tets.length)),W?.count&&(a.setPipeline(T),a.setVertexBuffer(0,W.buffer),a.draw(6,W.count))}return{draw:_,sample:c}}var P=e=>document.getElementById(e),L=P("specimen"),ce=P("note"),re=P("view"),ee=new URLSearchParams(location.search),fe=!1;function ie(e){fe=!0,ce.hidden=!1,ce.textContent=e.message,L.dataset.failed="true"}async function He(){let e=await navigator.gpu?.requestAdapter();if(!e)throw Error("This test requires WebGPU. Enable hardware acceleration in current Chrome or Edge.");let t=await e.requestDevice();t.onuncapturederror=r=>ie(r.error),t.lost.then(()=>ie(Error("Device lost. Reload to restart.")));let n=L.getContext("webgpu"),l=navigator.gpu.getPreferredCanvasFormat();n.configure({device:t,format:l,alphaMode:"premultiplied"});let p=ee.get("solver")==="avbd",d=qe(),v=await ze(t,d,{iterations:5,spectralRadius:p?0:.85,avbd:p?{contacts:!0}:null,island:ee.get("island")!=="0"}),f=await Pe(t,v,d.tip),g=await Fe(t,l,v,d),x=t.createBuffer({size:24,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),w,B=!1,y=!0,I=!1,m=-.28,i=0,s=0,h=0,b=0,F=0;new ResizeObserver(()=>{let r=Math.min(devicePixelRatio,1.6,1600/Math.max(L.clientWidth,L.clientHeight));L.width=Math.max(1,Math.round(L.clientWidth*r)),L.height=Math.max(1,Math.round(L.clientHeight*r)),w?.destroy(),w=t.createTexture({size:[L.width,L.height],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT}),y=!0}).observe(L);let E=["cutaway","fat","splats","sdf","volume"];re.selectedIndex=Math.max(0,E.indexOf(ee.get("view"))),re.onchange=()=>{let r=new URL(location.href);r.searchParams.set("view",E[re.selectedIndex]),P("legend").hidden=re.selectedIndex!==4,history.replaceState(null,"",r),y=!0},re.onchange();let j=P("drive"),S=P("press"),C=!1,u=!1,z=0,T=t.createBuffer({size:1920,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC}),R=[6,15,30].includes(+ee.get("travel"))?+ee.get("travel"):0;R&&t.queue.writeBuffer(T,0,new Float32Array(Array.from({length:120},(r,k)=>se(k,R).probe).flat())),P("travel").value=R,P("travel").onchange=()=>{let r=new URL(location.href);r.searchParams.set("travel",P("travel").value),location.replace(r)};let J=P("method");J.value=p?"avbd":"vbd",J.onchange=()=>{let r=new URL(location.href);r.searchParams.set("solver",J.value),r.searchParams.set("drive",j.value),r.searchParams.set("press",S.value),r.searchParams.set("hold",I?"1":"0"),r.searchParams.delete("tick"),C&&B&&i>0&&r.searchParams.set("tick",i),location.replace(r)};function te(){P("setting").value=j.value+(I?" mm":"%"),P("depth").value=+S.value?S.value+" mm":"Off"}function Y(r,k){I=r,P("label").textContent=r?"Target length":"Fibre shortening",P("hold").setAttribute("aria-pressed",String(r)),j.min=r?246:0,j.max=r?300:36,j.value=k,te(),y=!0}P("contract").onclick=()=>Y(!1,32),P("release").onclick=()=>Y(!1,0),P("hold").onclick=()=>Y(!I,I?18:260);let Q=ee.get("hold")==="1";S.value=ee.get("press")??0,Y(Q,ee.get("drive")??(Q?260:18)),j.oninput=S.oninput=()=>{te(),y=!0};let G;L.onpointerdown=r=>{L.setPointerCapture(r.pointerId),G=r.clientX},L.onpointermove=r=>{L.hasPointerCapture(r.pointerId)&&(m+=.009*(r.clientX-G),G=r.clientX,y=!0)};function V(r){B=r,P("pause").textContent=B?"Resume":"Pause",s=0,y=!0,P("step").hidden=!B,C&&X()}function X(){let r=new URL(location.href);B&&i&&i<=720?r.searchParams.set("tick",i):r.searchParams.delete("tick"),history.replaceState(null,"",r)}P("pause").onclick=()=>{C&&i===720&&U(!0),z=0,V(!B)},P("step").onclick=()=>{C&&i===720&&U(!0),u=!0,y=!0};function U(r){C=r,v.reset(),f.reset(),S.value=0,i=h=s=F=z=0,m=-.28,Y(!1,18),u=!1,P("cycle").setAttribute("aria-pressed",String(r)),P("cycle").textContent=r?"End test":"Load test",P("phase").hidden=!r,P("pathLabel").style.display=r?"flex":"none",document.body.classList.toggle("testing",r);let k=new URL(location.href);for(let q of["tick","drive","press","hold","test"])k.searchParams.delete(q);r&&k.searchParams.set("test","cycle"),history.replaceState(null,"",k)}if(P("reset").onclick=()=>U(!1),P("cycle").onclick=()=>{U(!C),V(!1)},ee.get("test")==="cycle"){U(!0);let r=Number(ee.get("tick"));Number.isInteger(r)&&r>0&&r<=720&&(z=r)}async function O(r){await x.mapAsync(GPUMapMode.READ);let[k,q,,,N,H]=new Float32Array(x.getMappedRange());if(x.unmap(),![q,N,H].every(Number.isFinite))throw Error("Lost finite tissue positions.");P("range").value=(100*N).toFixed(1)+"\u2013"+(100*H).toFixed(1)+"%",P("length").value=(q*1e3).toFixed(1)+" mm",P("effort").value=(k*100).toFixed(1)+"%",P("time").value=(r*v.dt).toFixed(2)+" s",L.dataset.sampled=r,L.dataset.length=q}function M(r){if(fe||(requestAnimationFrame(M),!w||b>=2||document.hidden))return;B||(h=Math.min(4,h+(s?(r-s)/1e3/v.dt:1))),s=r;let k=B?Number(u):Math.floor(h);if(C&&(k=Math.min(k,30-i%30,z?z-i:1/0)),!y&&!k)return;B||(h-=k),u=!1;let q=t.createCommandEncoder(),N=C?se(Math.max(0,i+k-1),R):{probe:+S.value?[.082-S.value*.001,-.008,0,.035]:[0,0,0,0],penalty:900};if(v.drive(N),C){if(j.value=N.shortening*100,S.value=N.probe[3]?18:0,te(),R)for(let _=0;_<k;_++)v.encodeProbe(q,T,16*((i+_)%120)),v.encode(q);else k&&v.encode(q,k);f.measureDirect(q,N.shortening),P("phase").textContent="Step "+(i+k)+" \xB7 "+(N.shortening?"36% shortening":"Relax")+(N.probe[3]?" \xB7 "+Math.max(0,82-1e3*N.probe[0]).toFixed(1)+" mm":" \xB7 Probe off")}else f.target(I?0:j.value*.01,I?j.value*.001:.26,I),f.encode(q,k);i+=k,C&&(i===z||i===720)&&k?(z=0,V(!0)):C&&B&&k&&X();let H=q.beginRenderPass({colorAttachments:[{view:n.getCurrentTexture().createView(),clearValue:[0,0,0,0],loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:w.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"discard"}});g.draw(H,L.width/L.height,m,re.selectedIndex,N.probe),H.end();let Z=(y||r>F)&&x.mapState==="unmapped";Z&&(q.copyBufferToBuffer(f.sensor,0,x,0,16),g.sample(q,x)),t.queue.submit([q.finish()]),Z&&(F=r+125,O(i).catch(ie)),y=B&&!Z,b++;let c=i;t.queue.onSubmittedWorkDone().then(()=>{b--,fe||(ce.hidden=!0,L.dataset.ticks=c)})}requestAnimationFrame(M)}He().catch(ie);
