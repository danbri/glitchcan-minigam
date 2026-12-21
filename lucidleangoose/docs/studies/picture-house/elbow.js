var oe=(e,t)=>e.map((r,n)=>r-t[n]),Re=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],le=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],ue=e=>e?.length===3&&e.every(Number.isFinite);function pe(e,t={}){let{points:r,tets:n,materials:f=[],fixed:p=[],addedMass:h=[]}=e,c=r.length,u=i=>Number.isInteger(i)&&i>=0&&i<c;if(!c||!n.length||!r.every(ue)||!p.every(u))throw Error("Invalid VBD nodes");let y=new Set(p),k=r.map(()=>new Set),w=r.map(()=>[]),x=new Float64Array(c),F=new Float32Array(20*n.length),m=new Uint32Array(F.buffer),s=0;n.forEach((i,q)=>{if(i.length!==4||!i.every(u))throw Error("Invalid tet "+q);let[I,B,N,_]=i.map(A=>r[A]),M=oe(B,I),J=oe(N,I),U=oe(_,I),W=[le(J,U),le(U,M),le(M,J)],D=Re(M,W[0]),V=Math.abs(D)/6;if(!(V>1e-15))throw Error("Degenerate rest tet "+q);s+=V;let{mu:G,lambda:O,rho:g,kd:T=0,fibre:E=[0,1,0],strength:Z=0}={...t,...f[q]};if(![G,O,g,T,Z].every(Number.isFinite)||G<=0||O<=0||g<=0||T<0||Z<0||!ue(E)||!Math.hypot(...E))throw Error("Invalid material "+q);m.set(i,20*q),W.forEach((A,Q)=>F.set([...A.map(v=>v/D),[V*G,V*O,T][Q]],20*q+4+4*Q)),F.set([...E.map(A=>A/Math.hypot(...E)),Z*V],20*q+16),i.forEach((A,Q)=>{x[A]+=g*V/4,w[A].push(4*q+Q);for(let v of i)v!==A&&k[A].add(v)})});let o=new Int32Array(c).fill(-1),d=[],b=r.map((i,q)=>q).filter(i=>!y.has(i));b.sort((i,q)=>k[q].size-k[i].size);for(let i of b){let q=new Set(Array.from(k[i],B=>o[B])),I=0;for(;q.has(I);)I++;o[i]=I,(d[I]??=[]).push(i)}let P=new Float32Array(c*4),z=new Uint32Array(c*4),j=new Uint32Array(4*n.length),S=0,H=d.flat();for(let i=0;i<c;i++){let q=h[i]??0;if(!x[i]||!Number.isFinite(q)||q<0)throw Error("Invalid mass at vertex "+i);x[i]+=q,P.set([...r[i],y.has(i)?0:x[i]],4*i),z.set([S,w[i].length,H[i]??0,0],4*i),j.set(w[i],S),S+=w[i].length}return{vertices:P,index:z,edges:j,elements:F,colors:d,volume:s,mass:x}}var de=`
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
`;var Ve=`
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
${e?de:Ve}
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
`;function me(e,t,r,n,f){let p=0,h=e.map(c=>{let u=p;return p+=c.length,u});return`
const starts=array<u32,${h.length+1}>(${[...h,p].map(c=>c+"u")});
const weights=array<f32,${t.length}>(${t.map(c=>c.toExponential(10))});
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
    ${f?`if(lane==0u){solveHinge(false);}
    storageBarrier();`:""}
    ${n?`for(var j=lane;j<arrayLength(&tets);j+=64u){updateVolume(j);}
    storageBarrier();`:""}
  }
}
`}function he({mode:e="hard",alpha:t=.95,gamma:r=.99,start:n=1,beta:f=1}={}){if(!["hard","finite"].includes(e)||![t,r,n,f].every(Number.isFinite)||t<0||t>1||r<0||r>=1||n<=0||n>1||f<0)throw Error("Invalid AVBD volume parameters");return{mode:e,alpha:t,gamma:r,start:n,beta:f}}function ge(e){if(!e)return`
fn bulk(j:u32,J:f32,nominal:f32)->vec2f{return vec2f(nominal*(J-1.),nominal);}
`;let{mode:t,alpha:r,gamma:n,start:f,beta:p}=e;return`
const hard=${t==="hard"};
const alpha:f32=${r.toExponential(10)};
const gamma:f32=${n.toExponential(10)};
const initial:f32=${f.toExponential(10)};
const beta:f32=${p.toExponential(10)};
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
`}function xe(e){let t=new Float32Array(20);if(e==null)return t;let{position:r,velocity:n,radius:f,mass:p,restitution:h}=e;if(![r,n].every(c=>c?.length===3&&c.every(Number.isFinite))||![f,p,h].every(Number.isFinite)||f<=0||p<=0||h<0||h>1||(t.set([...r,f,...n,p,h]),!t.every(Number.isFinite)||t[3]<=0||t[7]<=0))throw Error("Invalid free ball");return t}var ye=`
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
`;var re=52;function we(e,t){let{pivot:r=[-.032,-.206,0],offset:n=.048,angle:f=-1.06,lower:p=-1.57,upper:h=.9,first:c=e.tip,count:u=e.sides+1,stiffness:y=3500,length:k=.24,mass:w=.12,drag:x=.019}=t;if(![n,f,p,h,y,k,w,x].every(Number.isFinite)||r?.length!==3||!r.every(Number.isFinite)||!Number.isInteger(c)||c<0||!Number.isInteger(u)||u<1||c+u>e.points.length||p>=h||f<p||f>h||k<=0||w<=0||y<=0||x<0||n<0||n>k)throw Error("Invalid tendon or hinge");let F=t.extensor,m=new Float32Array(re+(F?2:1)*u);m.set([f,0,f,f],0),m.set([...r,n,k,w,x,y/u,p,h],8),new Uint32Array(m.buffer).set([c,u],18);for(let s=0;s<u;s++){let[o,d,b]=e.points[c+s];if(m[re+s]=Math.hypot(o-r[0]-n*Math.cos(f),d-r[1]-n*Math.sin(f),b-r[2]),!(m[re+s]>1e-6))throw Error("Degenerate tendon")}if(F){let{first:s,radius:o,reference:d,split:b,shaft:P}=F;if(!Number.isInteger(s)||s<c+u||s+u>e.points.length||![o,d,P].every(Number.isFinite)||o<=0||o>k||d<p||d>h||p<=-Math.PI||P<=0||!Number.isInteger(b)||b<1||b>=e.tets.length)throw Error("Invalid extensor");new Uint32Array(m.buffer).set([s,b],20),m.set([o,P],22);for(let z=0;z<u;z++){let[j,S,H]=e.points[s+z],i=Math.hypot(j-r[0]+o,S-r[1],H-r[2]);m[re+u+z]=i+o*(Math.PI+d)}}return m}var se=`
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
`,Oe=`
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
${se}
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
${t?Oe:""}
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
`}async function ze(e,t,r={}){let{dt:n=1/120,iterations:f=5,spectralRadius:p=0,initialVelocity:h=[0,0,0]}=r;if(!Number.isFinite(n)||n<=0||!Number.isInteger(f)||f<1||f>512||!(p>=0&&p<1))throw Error("Invalid VBD integration parameters");let c=r.avbd?he(r.avbd):null;if(c&&p)throw Error("AVBD requires spectralRadius=0 to avoid unstable dual updates");let{vertices:u,index:y,edges:k,elements:w,colors:x,mass:F,volume:m}=pe(t,r),s=u.length/4,o=GPUBufferUsage,d=new Float32Array(24*s);for(let v=0;v<s;v++)u[4*v+3]&&(d.set(h,24*v+8),d.set(h,24*v+12));let b=e.limits.minUniformBufferOffsetAlignment,P=new ArrayBuffer(b*(x.length+f+1)),z=[],j=0,S=1;x.forEach((v,$)=>{if(new Uint32Array(P,b*$,1)[0]=j,j+=v.length,v.length>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches")});for(let v=0;v<f;v++)v>0&&(S=v===1?2/(2-p**2):4/(4-p**2*S)),z.push(S),new Float32Array(P,b*(x.length+v),2)[1]=S;let H=r.island===!0&&s<=1024&&x.length>0,i=Math.ceil(t.tets.length/64);if(c&&i>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches");let q=r.avbd?.contacts===!0,I=r.hinge?we(t,r.hinge):null,B=7+ +!!c+Number(q),N=!!r.hinge?.extensor,_=ve(q,I,N)+ge(c)+(I?ke(B,N):"")+(H?me(x,z,p>0,c,I):""),M=e.createShaderModule({label:"Vertex block descent",code:_}),J=(await M.getCompilationInfo()).messages.filter(v=>v.type==="error");if(J.length)throw Error(J.map(v=>v.lineNum+" "+v.message).join(`
`));let U=["storage","storage","read-only-storage","read-only-storage","read-only-storage","uniform","uniform"],W=[u,d,w,y,k,new Float32Array(16),P];c&&(U.push("storage"),W.push(new Float32Array(3*t.tets.length)),q&&(U.push("storage"),W.push(new Float32Array(8*s)))),I&&(U.push("storage"),W.push(I));let D=e.createBindGroupLayout({entries:U.map((v,$)=>({binding:$,visibility:GPUShaderStage.COMPUTE,buffer:{type:v,hasDynamicOffset:$===6}}))}),V=e.createPipelineLayout({bindGroupLayouts:[D]}),G=H?["predict","island","finish"]:["predict","relax","finish","accelerate"];c&&G.push(...H?["warm"]:["warm","dual"]),I&&!H&&G.push("hingeSweep");let O=Object.fromEntries(await Promise.all(G.map(async v=>[v,await e.createComputePipelineAsync({layout:V,compute:{module:M,entryPoint:v}})]))),g=W.map((v,$)=>{let l=(U[$]==="uniform"?o.UNIFORM:o.STORAGE)|o.COPY_DST|($<2||$===B?o.COPY_SRC:0),a=e.createBuffer({size:v.byteLength,usage:l});return e.queue.writeBuffer(a,0,v),a}),T=e.createBindGroup({layout:D,entries:g.map((v,$)=>({binding:$,resource:{buffer:v,size:$===6?8:v.size}}))}),E=new Float32Array(16);function Z({gravity:v=r.gravity??[0,-9.81,0],floor:$=-1e3,penalty:l=3500,friction:a=.45,epsilon:C=.02,probe:L=[0,0,0,0],shortening:Y=0,payload:X=0,antagonist:K=0}={}){if(E.set(v),E[3]=n,E.set([$,l,a,C],4),E.set(L,8),E[12]=Y,E[13]=X,E[14]=K,!E.every(Number.isFinite)||v.length!==3||L.length!==4||L[3]<0||C<=0||a<0||l<0||Y<0||Y>=1||X<0||K<0||K>=1)throw Error("Invalid VBD drive");e.queue.writeBuffer(g[5],0,E)}Z();function A(v,$,l=0){v.copyBufferToBuffer($,l,g[5],32,16)}function Q(v,$=1,l=null){l&&v.copyBufferToBuffer(l,0,g[5],48,4),N&&l&&v.copyBufferToBuffer(l,4,g[5],56,4);let a=v.beginComputePass(),C=Math.ceil(s/64);a.setBindGroup(0,T,[0]);for(let L=0;L<$;L++){if(c&&(a.setPipeline(O.warm),a.dispatchWorkgroups(i)),a.setPipeline(O.predict),a.dispatchWorkgroups(C),H)a.setPipeline(O.island),a.dispatchWorkgroups(1);else for(let Y=0;Y<f;Y++){a.setPipeline(O.relax);for(let X=0;X<x.length;X++)a.setBindGroup(0,T,[X*b]),a.dispatchWorkgroups(x[X].length);p&&(a.setPipeline(O.accelerate),a.setBindGroup(0,T,[(x.length+Y)*b]),a.dispatchWorkgroups(C)),I&&(a.setPipeline(O.hingeSweep),a.dispatchWorkgroups(1)),c&&(a.setPipeline(O.dual),a.dispatchWorkgroups(i))}a.setPipeline(O.finish),a.dispatchWorkgroups(C)}a.end()}return{positions:g[0],history:g[1],colors:x,mass:F,volume:m,dt:n,iterations:f,fused:H,drive:Z,encode:Q,encodeProbe:A,hinge:I?g[B]:null,launchBall(v){if(!N)throw Error("Free ball requires a paired hinge");e.queue.writeBuffer(g[B],128,xe(v))},reset(){e.queue.writeBuffer(g[0],0,u),e.queue.writeBuffer(g[1],0,d),c&&e.queue.writeBuffer(g[7],0,W[7]),q&&e.queue.writeBuffer(g[8],0,W[8]),I&&e.queue.writeBuffer(g[B],0,I)},destroy(){for(let v of g)v.destroy()}}}function Be({layers:e=12,sides:t=12,load:r=.18}={}){if(!Number.isInteger(t)||t<6||t%2||!Number.isInteger(e)||e<6||!Number.isFinite(r)||r<0)throw Error("Invalid VBD specimen");let n=[],f=[],p=[],h=[],c=[],u=[],y=1+2*t,k=.286,w={rho:1060,mu:6500,lambda:45e3,kd:12e-5,strength:54e3},x={rho:1110,mu:48e3,lambda:135e3,kd:12e-5},F={rho:920,mu:1800,lambda:21e3,kd:2e-4},m=(o,d,b)=>o*y+(b-1)*t+(d+t)%t+1;for(let o=0;o<=e;o++){let d=o/e,b=.143-k*d,P=Math.pow(Math.sin(d*Math.PI),1.48)*(1.13-.34*d);n.push([0,b,0]);for(let z of[1,2]){let j=.012+.025*P+(z===2?.005+.005*P:0);for(let S=0;S<t;S++){let H=2*Math.PI*S/t;n.push([j*Math.cos(H),b,.9*j*Math.sin(H)])}}for(let z=0;z<y;z++)o||f.push(z),p.push(o===e?r/y:0)}function s(o,d){let[b,P,z]=o.sort((j,S)=>j-S);h.push([b,P,z,z+y],[b,P,P+y,z+y],[b,b+y,P+y,z+y]);for(let j=0;j<3;j++)c.push([w,F,x][d]),u.push(d)}for(let o=0;o<e;o++)for(let d=0;d<t;d++){let b=m(o,d,1),P=m(o,d+1,1),z=m(o,d,2),j=m(o,d+1,2);s([o*y,b,P],o===0||o===e-1?2:0),s([b,P,j],1),s([b,z,j],1)}return{points:n,tets:h,fixed:f,addedMass:p,materials:c,kinds:u,tip:e*y,row:y,layers:e,sides:t,index:m}}function je(e,t=e.points.flat()){return e.tets.map(([r,n,f,p])=>{let h=o=>[0,1,2].map(d=>t[3*o+d]-t[3*r+d]),[c,u,y]=h(n),[k,w,x]=h(f),[F,m,s]=h(p);return(c*(w*s-x*m)+u*(x*F-k*s)+y*(k*m-w*F))/6})}function qe({layers:e=10,sides:t=8}={}){let r=Be({layers:e,sides:t,load:0}),{row:n,tip:f}=r,p=r.points.length,h=[],c=[],u=[],y=[],k=[];for(let[x,F]of[.044,-.034].entries()){let m=x*p;for(let[s,o,d]of r.points)h.push([F+.71*s,o+.203,.8*d]);for(let s of r.fixed)c.push(m+s);for(let s of r.tets)u.push(s.map(o=>m+o));for(let s of r.materials)y.push(s.strength?{...s,strength:85e3}:s);k.push(...r.kinds)}let w={pivot:[0,0,0],angle:-1,lower:-1.57,upper:.72,length:.248,mass:.12,offset:.048,drag:.024,first:f,count:t+1,extensor:{first:p+f,radius:.026,reference:-.55,split:r.tets.length,shaft:.013}};return{points:h,fixed:c,tets:u,materials:y,kinds:k,tip:f,row:n,layers:e,sides:t,hinge:w}}function ne(e){if(e==null)return[0,0,0,0];let t=e*Math.PI/180;return[.2*Math.sin(t),-.2*Math.cos(t),0,.036]}function Pe(e,t=54){let r=Math.max(0,Math.min(1,(e+1)/t,(2*t+119-e)/t));return ne(108-57*r*r*(3-2*r))}function Ie(e="tennis",t=0){if(e==="volley")return{position:[.231,.184,0],velocity:[-.16+t,-1.25,0],radius:.105,mass:.27,restitution:.7};if(e==="tennis")return{position:[.244,.195,0],velocity:[-.52+t,-1.32,0],radius:.0335,mass:.057,restitution:.75};throw Error("Unknown ball")}function Fe(e,t){return Ue(e,t,0,!0,!0)}var Le=`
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
`;async function Ue(e,t,r,n,f=!1){let p=GPUBufferUsage,h=e.createBuffer({size:16,usage:p.STORAGE|p.COPY_DST|p.COPY_SRC}),c=e.createBuffer({size:16,usage:p.UNIFORM|p.COPY_DST}),u=e.createShaderModule({code:`
@group(0) @binding(0) var<storage,read> x:array<vec4f>;
@group(0) @binding(1) var<storage,read_write> signal:vec4f;
@group(0) @binding(2) var<uniform> drive:vec4f;
@compute @workgroup_size(1)
fn sense(){
  ${f?Le:n?`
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
  ${f?"":`
  let request=select(drive.x,effort,drive.z>0.);
  let activation=mix(signal.x,request,1.-exp(-drive.w/.047));
  signal=vec4f(activation,d,rate,select(activation,integral,drive.z>0.));`}
}`}),y=(await u.getCompilationInfo()).messages.filter(m=>m.type==="error");if(y.length)throw Error(y.map(m=>m.message).join(`
`));let k=await e.createComputePipelineAsync({layout:"auto",compute:{module:u,entryPoint:"sense"}}),w=e.createBindGroup({layout:k.getBindGroupLayout(0),entries:[n?t.hinge:t.positions,h,c].map((m,s)=>({binding:s,resource:{buffer:m}}))});function x(){e.queue.writeBuffer(h,0,new Float32Array([0,f?0:.286,0,0]))}function F(m){let s=m.beginComputePass();s.setPipeline(k),s.setBindGroup(0,w),s.dispatchWorkgroups(1),s.end()}return x(),{sensor:h,reset:x,measureDirect(m,s){e.queue.writeBuffer(c,0,new Float32Array([s,0,-1,t.dt])),F(m)},target(m,s,o){e.queue.writeBuffer(c,0,new Float32Array([m,s,+o,t.dt]))},encode(m,s){for(let o=0;o<s;o++)F(m),t.encode(m,1,h)},destroy(){h.destroy(),c.destroy()}}}var Te=`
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
`;var Ce=`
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
`;async function Ee(e,t,r,n,f=""){let{sides:p,layers:h,row:c}=n,u=!!n.hinge?.extensor,y=u?2:1,k=GPUBufferUsage,w=e.createBuffer({size:32,usage:k.UNIFORM|k.COPY_DST}),x=new Uint32Array(n.tets.length*8),F=new Float32Array(x.buffer),m=je(n);n.tets.forEach((l,a)=>{x.set(l,8*a),x[8*a+4]=n.kinds[a],F[8*a+5]=1/(6*m[a])});let s=Z(x,k.STORAGE),o=e.createBuffer({size:8,usage:k.STORAGE|k.COPY_SRC}),d=e.createShaderModule({code:`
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
const sides=${p};
const row=${c};
const layers=${h};
const PI=3.14159265;
fn eye(q:vec3f)->vec3f{
  let s=sin(lens.yaw);let c=cos(lens.yaw);
  return vec3f(c*q.x+s*q.z,q.y,c*q.z-s*q.x);
}
fn project(q:vec3f)->vec4f{
  ${u?`let scale=min(2.65,lens.aspect*4.6);
  return vec4f((q.x-.104*cos(lens.yaw))*scale/lens.aspect,(q.y-.037)*scale,.5-q.z,1.);`:f?`let scale=min(2.68,lens.aspect*4.);
  return vec4f((q.x-.055*cos(lens.yaw))*scale/lens.aspect,(q.y+.151)*scale,.5-q.z,1.);`:`
  let zoom=min(4.91,lens.aspect*9.);
  return vec4f(q.x*zoom/lens.aspect,(q.y+.008)*zoom,.5-q.z,1);`}
}
${f}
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
${u?Ce:""}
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
${Te}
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
}`}),b=(await d.getCompilationInfo()).messages.filter(l=>l.type==="error");if(b.length)throw Error(b.map(l=>l.lineNum+" "+l.message).join(`
`));let P=[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}],z=[r.positions,w,s];f&&(P.push({binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}),z.push(r.hinge));let j=e.createBindGroupLayout({entries:P}),S=e.createBindGroup({layout:j,entries:P.map(({binding:l},a)=>({binding:l,resource:{buffer:z[a]}}))}),H=e.createPipelineLayout({bindGroupLayouts:[j]}),i=(l,a,C,L)=>e.createRenderPipelineAsync({layout:H,vertex:{module:d,entryPoint:l,buffers:C?[C]:[]},fragment:{module:d,entryPoint:a,targets:[{format:t,blend:L}]},depthStencil:{format:"depth24plus",depthWriteEnabled:!L,depthCompare:"less"}}),q={srcFactor:"one",dstFactor:"one"},I=u?await i("trailPoint","trailInk",{arrayStride:16,stepMode:"instance",attributes:[{format:"float32x4",offset:0,shaderLocation:0}]}):null,[B,N,_,M,J,U]=await Promise.all([i("surface","shade",{arrayStride:16,attributes:[{format:"float32x4",offset:0,shaderLocation:0}]}),i("bound","march",null),i("splat","density",null,{color:q,alpha:q}),i("tet","colour",null),e.createComputePipelineAsync({layout:"auto",compute:{module:d,entryPoint:"extremes"}}),f?i("fixture","finishPart",null):null]),W=e.createBindGroup({layout:J.getBindGroupLayout(0),entries:[[0,r.positions],[2,s],[3,o]].map(([l,a])=>({binding:l,resource:{buffer:a}}))}),D=[],V=[];function G(l,a,C){let L=D.length/4;for(let Y=0;Y<=l;Y++)for(let X=0;X<=a;X++){let K=D.length/4;D.push(...C(Y/l,X/a)),Y&&X&&V.push(K,K-1,K-a-2,K,K-a-2,K-a-1)}return L}let O=u?48:112,g=u?48:96,T=u?56:96;G(O,T,(l,a)=>[l,a,1,0]),G(g,T,(l,a)=>[l,a,2,1]);for(let l of[0,1])G(1,T,(a,C)=>[l,C,1+a,2]),G(g,1,(a,C)=>[a,l,1+C,2]),G(O,1,(a,C)=>[a,l,C,0]);let E=V.length;G(48,24,(l,a)=>[l,a,0,3]);function Z(l,a){let C=e.createBuffer({size:l.byteLength,usage:a|k.COPY_DST});return e.queue.writeBuffer(C,0,l),C}let A=Z(new Float32Array(D),k.VERTEX),Q=Z(new Uint32Array(V),k.INDEX);function v(l,a){let C=l.beginComputePass();C.setPipeline(J),C.setBindGroup(0,W),C.dispatchWorkgroups(1),C.end(),l.copyBufferToBuffer(o,0,a,16,8)}function $(l,a,C,L,Y,X=0,K){e.queue.writeBuffer(w,0,new Float32Array([a,C,L,X,...Y])),l.setBindGroup(0,S),l.setPipeline(B),l.setVertexBuffer(0,A),l.setIndexBuffer(Q,"uint32"),L<2&&l.drawIndexed(E,y),(Y[3]||K)&&l.drawIndexed(V.length-E,1,E),U&&(l.setPipeline(U),l.draw(720,u?12+2*n.hinge.count+24+9:12+n.sides+1+7)),L===3&&(l.setPipeline(N),l.draw(6,h*y)),L===2&&(l.setPipeline(_),l.draw(6,n.tets.length)),L===4&&(l.setPipeline(M),l.draw(12,n.tets.length)),K?.count&&(l.setPipeline(I),l.setVertexBuffer(0,K.buffer),l.draw(6,K.count))}return{draw:$,sample:v}}var Ae=`
${se}
@group(0) @binding(4) var<storage,read> joint:Hinge;
struct Bar {a:vec3f,b:vec3f,ra:f32,rb:f32,tint:vec3f}
`,De=`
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
`,Ge=`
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
`,Se=`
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
`,yt=Ae+De+Se,_e=Ae+Ge+Se;var ee=e=>document.getElementById(e),R=ee("stage"),fe=ee("note"),ie=ee("view"),Ne=new URL(location.href),ce=Ne.searchParams,He=["cutaway","fat","splats","sdf","volume"];function ae(e){R.dataset.failed="true",fe.textContent=e.message,fe.hidden=!1}function Me(e){We(e).catch(ae)}async function We(e){let t=await navigator.gpu?.requestAdapter();if(!t)throw Error("This experiment needs WebGPU. Enable hardware acceleration in Chrome or Edge.");let r=await t.requestDevice();r.onuncapturederror=B=>ae(B.error),r.lost.then(()=>ae(Error("Device lost. Reload to restart.")));let n=R.getContext("webgpu"),f=navigator.gpu.getPreferredCanvasFormat();n.configure({device:r,format:f,alphaMode:"premultiplied"}),ie.selectedIndex=Math.max(0,He.indexOf(ce.get("view")));let p=0,h=0,c=0,u=0,y=0,k=!1,w=!0,x=0,F,m=-.19,s=0,o=await e({el:ee,device:r,format:f,query:ce,share:S,redraw:()=>{w=!0,x++}}),{solver:d,controller:b,renderer:P,pair:z}=o,j=r.createBuffer({size:z?64:36,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});function S(){ce.set("view",He[ie.selectedIndex]),o.share(),history.replaceState(null,"",Ne)}function H(){d.reset(),b.reset(),x++,p=h=c=y=0,w=!0,o.reset()}H(),ee("reset").onclick=()=>{H(),i(!1)};function i(B){k=B,ee("pause").textContent=B?"Resume":"Pause",h=0,w=!0}ee("pause").onclick=()=>i(!k),ie.onchange=()=>{S(),w=!0},new ResizeObserver(()=>{let B=Math.min(devicePixelRatio,1.7,1600/Math.max(1,R.clientWidth,R.clientHeight));R.width=Math.max(1,Math.round(R.clientWidth*B)),R.height=Math.max(1,Math.round(R.clientHeight*B)),F?.destroy(),F=r.createTexture({size:[R.width,R.height],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT}),w=!0}).observe(R),R.onpointerdown=B=>{R.setPointerCapture(B.pointerId),s=B.clientX},R.onpointermove=B=>{R.hasPointerCapture(B.pointerId)&&(m+=.009*(B.clientX-s),s=B.clientX,w=!0)};async function q(B,N){await j.mapAsync(GPUMapMode.READ);let _=new Float32Array(j.getMappedRange()).slice();if(j.unmap(),N===x){if(!_.every(Number.isFinite))throw Error("Non-finite joint state");ee("angle").value=(90+_[0]*180/Math.PI).toFixed(1)+"\xB0",o.measure(_),ee("elapsed").textContent=(B*d.dt).toFixed(2)+" s",R.dataset.sampled=B}}function I(B){if(R.dataset.failed||(requestAnimationFrame(I),!F||u>=2||document.hidden))return;let N=o.rate?.(p)??1;k||(c=Math.min(4,c+(h?(B-h)*N/1e3/d.dt:1))),h=B;let _=k?0:Math.min(Math.floor(c),o.limit?.(p)??4);if(!w&&!_)return;c-=_;let M=r.createCommandEncoder(),{probe:J=[0,0,0,0],payload:U,trail:W}=o.step(M,p,_);p+=_;let D=M.beginRenderPass({colorAttachments:[{view:n.getCurrentTexture().createView(),clearValue:[0,0,0,0],loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:F.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"discard"}});P.draw(D,R.width/R.height,m,ie.selectedIndex,J,U,W),D.end();let V=(w||B>y)&&j.mapState==="unmapped";V&&(M.copyBufferToBuffer(d.hinge,0,j,0,32),z&&M.copyBufferToBuffer(d.hinge,96,j,32,16),M.copyBufferToBuffer(b.sensor,0,j,z?48:32,z?8:4),z&&M.copyBufferToBuffer(d.hinge,164,j,56,8)),r.queue.submit([M.finish()]),V&&(y=B+90,q(p,x).catch(ae)),w=k&&!V,u++,r.queue.onSubmittedWorkDone().then(()=>{u--,R.dataset.failed||(fe.hidden=!0)})}requestAnimationFrame(I)}Me(async({el:e,device:t,format:r,query:n,share:f,redraw:p})=>{let h=qe(),c=e("method"),u=e("ball"),y=e("loop"),k=n.get("solver")!=="vbd";c.value=k?"avbd":"vbd";let w=await ze(t,h,{hinge:h.hinge,island:!0,avbd:k?{contacts:!0}:null}),x=await Fe(t,w),F=await Ee(t,r,w,h,_e),m=GPUBufferUsage,s=t.createBuffer({size:64,usage:m.COPY_DST|m.COPY_SRC}),o=new Float32Array(16),d=["yield","hold","flex","extend"],b=e("test"),P=e("slow"),z=e("aim");z.oninput=()=>{e("speed").value="+"+(+z.value).toFixed(2)+" m/s"},z.onchange=f;let j={count:0,buffer:t.createBuffer({size:1152,usage:m.COPY_DST|m.VERTEX})},S=e("detail").textContent,H=e("notes").href,i=!1,q=1/0,I=-1/0;function B(g,T){b.value=["tennis","volley"].includes(g)?g:"press",i=b.value!=="press",e("push").hidden=i,e("projectile").hidden=!i,e("throw").textContent=i?"Throw now":"Throw tennis",e("quantity").textContent=i?"Contact impulse":"Ball force",e("contact").value="\u2014",e("detail").textContent=i?"The dots trace the ball centre at 120 Hz. Throws repeat every five simulated seconds. Throw now replaces the current ball.":S,e("notes").href=i?H.replace("elbow.md","ball.md"):H,e("flight").textContent="",j.count=0,I=-1/0,q=T?300:0,w.launchBall(null),p()}let N,_,M;function J(g){N=d.includes(g)?g:"yield";for(let T of d)e(T).setAttribute("aria-pressed",String(T===N));e("behavior").textContent={yield:"Aim for 60\xB0. Ease off when the ball pushes back.",hold:"Aim for 60\xB0 using angle and speed alone. Watch the rebound.",flex:"Shorten the front muscle by 30%. The rear one stays passive.",extend:"Shorten the rear muscle by 20%. The front one stays passive."}[N],p()}function U(){n.set("action",N),n.set("solver",c.value),i?n.set("test",b.value):n.delete("test"),i&&!P.checked?n.set("rate","1"):n.delete("rate"),i&&+z.value?n.set("aim",z.value):n.delete("aim"),y.checked||i?n.delete("ball"):n.set("ball",u.value)}function W(){_=108,M=ne(_),y.checked=!n.has("ball"),u.value=n.get("ball")??_,J(n.get("action")),P.checked=n.get("rate")!=="1",z.value=n.get("aim")??0,z.oninput(),B(n.get("test"),!0)}b.onchange=()=>{B(b.value,!1),f()},e("throw").onclick=()=>{B(i?b.value:"tennis",!1),f()},P.onchange=f;function D(g){return i&&P.checked&&g-I<72?.2:1}function V(g){return i&&g<q?Math.min(4,q-g):4}c.onchange=()=>{U(),location.replace("?"+n)};for(let g of d)e(g).onclick=()=>{J(g),f()};u.oninput=()=>{y.checked=!1,p()},u.onchange=y.onchange=f;function G(g,T,E){if(x.target(N==="flex"?.3:N==="extend"?-.2:0,-Math.PI/6,N==="yield"?2:N==="hold"?1:0),i){T>=q&&(w.launchBall(Ie(b.value,+z.value)),j.count=0,I=T,q=T+600),e("flight").textContent=D(T)<1?"0.2\xD7 speed":"Throw in "+((q-T)/120).toFixed(1)+" s",w.drive({payload:.04});for(let A=0;A<E;A++)x.encode(g,1),I>=0&&j.count<72&&g.copyBufferToBuffer(w.hinge,128,j.buffer,16*j.count++,16);return{payload:.04,trail:I>=0?j:null}}for(let A=0;A<E;A++){let Q=Pe((T+A)%828-300),v=y.checked?Math.atan2(Q[0],-Q[1])*180/Math.PI:+u.value;_+=Math.max(-1.6,Math.min(1.6,v-_)),M=ne(_),o.set(M,4*A)}if(y.checked&&(u.value=_),e("where").value=_.toFixed(0)+"\xB0",E){t.queue.writeBuffer(s,0,o),w.drive({payload:.04});for(let A=0;A<E;A++)w.encodeProbe(g,s,16*A),x.encode(g,1)}return{probe:M,payload:.04}}function O(g){e("contact").value=i?g[14].toFixed(3)+" N\xB7s":g[10].toFixed(2)+" N";for(let[T,E,Z]of[["front",g[12],g[4]],["rear",g[13],g[8]]])e(T).value=(100*E).toFixed(1)+"%",e(T+"bar").value=E,e(T+"force").value=Z.toFixed(2)+" N"}return{solver:w,controller:x,renderer:F,pair:!0,step:G,measure:O,share:U,reset:W,rate:D,limit:V}});
