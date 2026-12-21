// Two drawIndexedIndirect records per person. Culling never stops the body
// or its decisions. The second, larger volume includes long cast shadows.
import {capacity} from '../src/engine/characters/heath-plaza.js'
import {sceneData} from './heath-promenade.mjs'

export const drawStride=40
const visibilityShader=walking=>sceneData+/* wgsl */`
struct Draw {count:u32, instances:u32, first:u32, base:i32, start:u32}
@group(0) @binding(0) var<storage,read> city:Plaza;
@group(0) @binding(1) var<storage,read_write> draws:array<Draw>;
${walking?'@group(0) @binding(2) var<storage,read> hips:array<vec4f>;':''}
fn inView(center:vec3f,r:f32)->bool{
  let v=center-city.eye.xyz;
  let z=dot(v,city.forward.xyz);
  let k=vec2f(city.right.w,city.up.w);
  let edge=abs(vec2f(dot(v,city.right.xyz),dot(v,city.up.xyz)))*k;
  return z+r>.10&&all(edge<=vec2f(z)+r*sqrt(1.+k*k));
}
@compute @workgroup_size(16)
fn cull(@builtin(global_invocation_id) thread:vec3u){
  let i=thread.x;
  if(i>=${capacity}u){return;}
  let site=city.people[i].xy${walking?'+hips[i].x*city.people[i].zw':''};
  let ground=city.activity[i].w;
  let p=vec3f(site.x,ground+.91,site.y);
  let visible=ground> -5.&&inView(p,1.29);
  // Project an upright body along -KEY down to the paving. Include
  // neighbouring surfaces that might receive a shadow before it lands.
  let casts=visible||(ground> -5.&&inView(p+vec3f(.45,-.45,-.96),2.28));
  // Cut away a bystander between the portrait lens and its subject.
  // Keep the person in the simulation, attention pass and shadow map.
  var blocks=false;
  ${walking?`if(city.access.y==1.&&city.access.z>0.&&city.access.z!=f32(i+1u)){
    let j=u32(city.access.z)-1u;
    let lane=city.people[j];
    let ray=lane.xy+(hips[j].z+.045)*lane.zw-city.eye.xz;
    let offset=site-city.eye.xz;
    let t=dot(offset,ray)/max(.001,dot(ray,ray));
    blocks=t> -.12&&t<1.&&length(offset-t*ray)<.43;
  }`:''}
  draws[2u*i].instances=select(0u,1u,visible&&!blocks);
  draws[2u*i+1u].instances=select(0u,1u,casts);
}
`
export const visibilityCode=visibilityShader(false)
export async function visibilityPass(device,city,compile,enabled,hips){
  const U=GPUBufferUsage
  const args=device.createBuffer({size:capacity*drawStride,usage:U.INDIRECT|U.STORAGE|U.COPY_DST|U.COPY_SRC})
  const pipeline=await device.createComputePipelineAsync({layout:'auto',compute:{module:await compile(visibilityShader(!!hips)),entryPoint:'cull'}})
  const bindings=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),
    entries:(hips?[city,args,hips]:[city,args]).map((buffer,binding)=>({binding,resource:{buffer}}))})
  return {
    args,
    prepare(crowd){
      const data=new Uint32Array(10*capacity)
      for(const [i,{body}] of crowd.entries()){
        data[10*i]=data[10*i+5]=body.triangles*3
        data[10*i+1]=data[10*i+6]=1
      }
      device.queue.writeBuffer(args,0,data)
    },
    encode(enc){
      if(!enabled)return
      const pass=enc.beginComputePass()
      pass.setPipeline(pipeline);pass.setBindGroup(0,bindings)
      pass.dispatchWorkgroups(Math.ceil(capacity/16));pass.end()
    }
  }
}
