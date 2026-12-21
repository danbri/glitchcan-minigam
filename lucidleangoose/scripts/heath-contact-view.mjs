import {frontalStride,forefootStride} from '../src/engine/characters/avbd-frontal.js'

// Feet view only. Show the heel and forefoot at the midpoints of their
// two actual solver contacts. A marker's load is the sum at that edge.
// No second solver, interpolation from an earlier frame or CPU readback.
// Evaluate the force-weighted point before projection, on the same GPU
// buffer as the gold dots. Retain the transverse coordinate when a foot
// rolls onto its inner or outer edge. Also used by the crossing test.
export const supportPointCode=/* wgsl */`
fn pressurePoint(slot:u32,side:u32)->vec4f{
  let offset=slot*${forefootStride/16}u;
  var sum=vec4f(0.);
  for(var j=0u;j<6u;j++){
    let edge=select(11u+side*4u+j,19u+side*2u+(j%2u),j>=4u);
    let s=solved[offset+edge];
    sum-=s.dual.y*vec4f(s.measure.xyz,1.);
  }
  return vec4f(sum.xyz/max(sum.w,.0001),sum.w);
}
`
const pointer=/* wgsl */`
  // One dark outline and a smaller white triangle. Keep the apex
  // at the solved point in world space at any zoom or camera angle.
  if(vertex>=66u){
    let point=pressurePoint(u32(lens.selected),leg);
    if(point.w<=10.){return Ink(vec4f(2.,2.,0.,1.),vec2f(0.),vec3f(0.));}
    let inner=vertex>=69u;
    let width=select(.031,.021,inner);
    let t=array<vec2f,3>(vec2f(0.,0.),vec2f(-1.,-1.7),vec2f(1.,-1.7))[vertex%3u];
    let pos=streetPoint(point.xyz)+width*(city.right.xyz*t.x+city.up.xyz*t.y);
    return Ink(proj(pos),vec2f(0.),select(vec3f(.025,.07,.09),vec3f(1.),inner));
  }
`
export const contactCode=(forefoot,loading=false)=>/* wgsl */`
struct SolvedLink { q:vec4f, speed:vec4f, dual:vec4f, measure:vec4f }
@group(1) @binding(4) var<storage,read> solved:array<SolvedLink>;
${loading?supportPointCode:''}
struct Ink { @builtin(position) pos:vec4f, @location(0) uv:vec2f, @location(1) color:vec3f }
fn edgeCentre(i:u32)->vec3f{return .5*(solved[i].measure.xyz+solved[i+1u].measure.xyz);}
fn edgeLoad(i:u32)->f32{return -(solved[i].dual.y+solved[i+1u].dual.y);}
@vertex fn traceLeg(@builtin(vertex_index) vertex:u32,@builtin(instance_index) leg:u32)->Ink{
  ${loading?pointer:''}
  let s=bodies[leg];
  let offset=u32(lens.selected)*${(forefoot?forefootStride:frontalStride)/16}u;
  let first=offset+11u+4u*leg;
  let ball=offset+19u+2u*leg;
  let lines=${forefoot?5:4}u;
  let hip=vec3f(s.posture.x,vec2f(s.posture.y,s.side.roll.x)+rot(-s.side.roll.y,vec2f(0.,s.locomotion.x*WIDTH)));
  let nodes=array<vec3f,${forefoot?6:5}>(hip,vec3f(s.knee.zw,s.side.effort.z),
    vec3f(s.ankle.xy,s.side.effort.x),edgeCentre(first),${forefoot?'edgeCentre(ball),':''}edgeCentre(first+2u));
  let i=vertex/6u;
  let dotMark=i>=lines;
  let a=streetPoint(nodes[select(i,i-lines,dotMark)]);
  let b=streetPoint(nodes[min(i+1u,lines)]);
  let t=array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(1,1),
    vec2f(1,1),vec2f(-1,1),vec2f(-1,-1))[vertex%6u];
  var weight=select(edgeLoad(first),edgeLoad(first+2u),i==2u*lines);
  ${forefoot?'if(i==lines+4u){weight=edgeLoad(ball);}':''}
  let loaded=i>=lines+3u&&weight>10.;
  let color=select(select(vec3f(.55,1.,.93),vec3f(.67,.84,1.),leg==1u),vec3f(1.,.72,.07),loaded);
  let across=city.right.xyz;let up=city.up.xyz;
  if(dotMark){
    let r=select(.018,.021+.008*min(1.,weight/900.),loaded);
    return Ink(proj(a+r*(t.x*across+t.y*up)),t,color);
  }
  let dir=vec2f(dot(b-a,across),dot(b-a,up));
  let normal=vec2f(-dir.y,dir.x)/max(.0001,length(dir));
  let p=mix(a,b,t.x*.5+.5)+.0075*t.y*(normal.x*across+normal.y*up);
  return Ink(proj(p),vec2f(0.,t.y),color);
}
@fragment fn traceInk(i:Ink)->@location(0) vec4f{
  let r=length(i.uv);
  if(r>1.){discard;}
  return vec4f(mix(i.color,vec3f(.025,.07,.09),smoothstep(.52,.85,r)),1.);
}
`

export async function contactView(device,module,layout,format,ensemble){
  const pose=device.createBindGroupLayout({entries:[{binding:4,visibility:GPUShaderStage.VERTEX,
    buffer:{type:'read-only-storage'}}]})
  const links=device.createBindGroup({layout:pose,entries:[{binding:4,resource:{buffer:ensemble.memory}}]})
  const pipeline=await device.createRenderPipelineAsync({
    layout:device.createPipelineLayout({bindGroupLayouts:[layout,pose]}),
    vertex:{module,entryPoint:'traceLeg'},fragment:{module,entryPoint:'traceInk',targets:[{format}]},
    depthStencil:{format:'depth24plus',depthWriteEnabled:false,depthCompare:'always'}})
  return (pass,crowd)=>{
    pass.setPipeline(pipeline)
    pass.setBindGroup(1,links)
    for(const index of ensemble.pair){
      pass.setBindGroup(0,crowd[index].group)
      pass.draw((ensemble.loading?12:ensemble.forefoot?11:9)*6,2)
    }
  }
}
