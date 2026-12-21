import {contactKernel} from './avbd-contact.js'

const penaltyKernel=/* wgsl */`
// One-sided quadratic contact. Tangential IPC smoothing (14–17)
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
`

// Chen, Liu, Yang & Yuksel, Vertex Block Descent, arXiv:2403.06321v4.
// One 16-lane workgroup owns one free vertex. Colour dispatches are
// ordered. Only a vertex's own workgroup reads and writes its block.
export const vbdKernel=(contacts,hinge,pair,copies=1,drag=false)=>/* wgsl */`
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
  shortening:f32,payload:f32,antagonist:f32${drag?', wind:vec4f':''}
}
struct Phase { start:u32, omega:f32 }
@group(0) @binding(0) var<storage,read_write> x:array<vec4f>;
@group(0) @binding(1) var<storage,read_write> history:array<History>;
@group(0) @binding(2) var<storage,read> tets:array<Tet>;
@group(0) @binding(3) var<storage,read> nodes:array<vec4u>;
@group(0) @binding(4) var<storage,read> incident:array<u32>;
// Each independent island has its own dynamics. Tet connectivity,
// colours and material data remain local and shared by every copy.
const copies=${copies}u;
${copies>1?`@group(0) @binding(5) var<uniform> inputs:array<Parameters,copies>;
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
  ${hinge?'if(i==0u){predictHinge();}':''}
  if(id.x>=arrayLength(&x)/copies||x[i].w==0.){return;}
  ${contacts?'warmContacts(i,x[i].xyz);':''}
  let g=step.gravity;let h=step.h;
  let v=history[i].speed.xyz;
  let scale=clamp(dot(v-history[i].prior.xyz,g)/(h*max(dot(g,g),1e-18)),0.,1.);
  let coast=x[i].xyz+h*v;
  ${drag?'let first=history[i].start.w==0.;':''}
  history[i].start=x[i];
  ${drag?`// Freeze the speed factor of quadratic drag for this tick, but
  // solve the remaining velocity difference implicitly in applyBlock.
  let drag=.5*step.wind.w*bitcast<f32>(nodes[id.x].w)*length(step.wind.xyz-v);`:''}
  history[i].inertial=vec4f(coast+h*h*g,${drag?'drag':'0.'});
  ${drag?`// Include drag in the starting guess. Otherwise an unconstrained
  // translation creates artificial strain in the first colour and
  // AVBD can retain the resulting spurious pressure.
  let mixAir=h*drag/(x[i].w+h*drag);
  let dv=mix(h*g,step.wind.xyz-v,mixAir);
  let factor=clamp(dot(v-history[i].prior.xyz,dv)/max(dot(dv,dv),1e-18),0.,1.);
  let guess=v+select(factor,1.,first)*dv;
  x[i]=vec4f(x[i].xyz+h*guess,x[i].w);`:
  'x[i]=vec4f(coast+scale*h*h*g,x[i].w);'}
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
    let goal=1.-${pair?'select(step.shortening,step.antagonist,(entry>>2u)>=link.split)':'step.shortening'};
    if(r>goal){
      let normal=u/r;let lever=dot(g,e.fibre.xyz);
      grad+=e.fibre.w*lever*(r-goal)*normal;
      H+=e.fibre.w*lever*lever*((1.-goal/r)*I+(goal/r)*outer(normal));
    }
  }
  let loss=e.c.w/step.h;
  return Block(-grad-loss*(H*change),(1.+loss)*H);
}
${contacts?contactKernel:penaltyKernel}
fn applyBlock(i:u32,change:vec3f,block:Block){
  let p=x[i];
  var c=contact(i,p.xyz,change);
  ${hinge?`let strandLoad=loadOnTissue(i,p.xyz);
  c.force+=strandLoad.force;c.h+=strandLoad.h;`:''}
  ${drag?`let drag=history[i].inertial.w;
  c.force+=drag*(step.wind.xyz-change/step.h);
  c.h+=drag/step.h*I;`:''}
  let inertia=p.w/(step.h*step.h);
  let f=block.force+c.force+inertia*(history[i].inertial.xyz-p.xyz);
  let H=block.h+c.h+inertia*I;
  let a=cross(H[1],H[2]);let d=dot(H[0],a);
  if(abs(d)>1e-12){
    let dx=vec3f(dot(a,f),dot(cross(H[2],H[0]),f),dot(cross(H[0],H[1]),f))/d;
    x[i]=vec4f(p.xyz+dx,p.w);
  }
  ${contacts?'advanceContacts(i,x[i].xyz);':''}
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
  ${hinge?'if(i==0u){solveHinge(true);}':''}
  if(id.x>=arrayLength(&x)/copies||x[i].w==0.){return;}
  history[i].prior=history[i].speed;
  history[i].speed=vec4f((x[i].xyz-history[i].start.xyz)/step.h,0.);
}
`

// For a small island, a single workgroup can order every colour with
// storage barriers. Each lane gathers its own incident tets. Positions
// stay in the same storage buffer as the wide dispatch implementation.
export function islandKernel(colors,weights,accelerated,augmented,hinge){
  let count=0
  const starts=colors.map(group=>{const k=count;count+=group.length;return k})
  return /* wgsl */`
const starts=array<u32,${starts.length+1}>(${[...starts,count].map(v=>v+'u')});
const weights=array<f32,${weights.length}>(${weights.map(v=>v.toExponential(10))});
@compute @workgroup_size(64)
fn island(@builtin(local_invocation_index) lane:u32,@builtin(workgroup_id) group:vec3u){
  beginCopy(group.y);
  for(var k=0u;k<${weights.length}u;k++){
    for(var c=0u;c<${starts.length}u;c++){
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
    ${accelerated?`for(var i=nodeBase+lane;i<nodeBase+arrayLength(&x)/copies;i+=64u){
      if(x[i].w>0.){extrapolate(i,weights[k]);}
    }
    storageBarrier();`:''}
    ${hinge?`if(lane==0u){solveHinge(false);}
    storageBarrier();`:''}
    ${augmented?`for(var j=lane;j<arrayLength(&tets);j+=64u){updateVolume(j);}
    storageBarrier();`:''}
  }
}
`
}
