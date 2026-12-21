import {tailoringCode} from '../src/engine/characters/heath-samples.js'
import {drawStride} from './heath-visibility.mjs'

// One pose fits both lights and lenses. Leave UVs, labels and rest points
// on the immutable source. Six floats per vertex, no half-precision joints.
const width=64
export const streetFitCode=/* wgsl */`
@group(1) @binding(5) var<storage,read> sourceWords:array<u32>;
@group(1) @binding(6) var<storage,read> drawWords:array<u32>;
struct SurfaceVertex {x:f32,y:f32,z:f32,nx:f32,ny:f32,nz:f32}
@group(1) @binding(7) var<storage,read_write> surfaceVertices:array<SurfaceVertex>;
${tailoringCode}
@compute @workgroup_size(${width})
fn prepareSurface(@builtin(global_invocation_id) id:vec3u){
  // The shadow test includes all camera-visible people, even at cutaways.
  if(drawWords[u32(lens.selected)*${drawStride/4}u+6u]==0u||id.x>=arrayLength(&surfaceVertices)){return;}
  let f=place(fitPerson(tailoringAt(id.x)));
  let p=f.world;let n=f.normal;
  surfaceVertices[id.x]=SurfaceVertex(p.x,p.y,p.z,n.x,n.y,n.z);
}
@vertex fn sharedShadow(@location(0) world:vec3f)->@builtin(position) vec4f{
  return lightClip(world);
}
@vertex fn sharedSurface(@location(0) world:vec3f,@location(1) normal:vec3f,
    @location(2) point:vec4i,@location(3) uv:vec2f)->Dressed{
  return Dressed(proj(world),world,normal,uv,abs(point.w)-2,vec3f(point.xyz)*.0001);
}
`

export async function streetFit(device,module,layout,draws){
  const work=device.createBindGroupLayout({entries:['read-only-storage','read-only-storage','storage']
    .map((type,i)=>({binding:5+i,visibility:GPUShaderStage.COMPUTE,buffer:{type}}))})
  const pipeline=await device.createComputePipelineAsync({
    layout:device.createPipelineLayout({bindGroupLayouts:[layout,work]}),
    compute:{module,entryPoint:'prepareSurface'}})
  const point={format:'float32x3',shaderLocation:0,offset:0}
  return {
    shadow:[{arrayStride:24,attributes:[point]}],
    camera:[{arrayStride:24,attributes:[point,{format:'float32x3',shaderLocation:1,offset:12}]},
      {arrayStride:24,attributes:[{format:'sint16x4',shaderLocation:2,offset:0},
        {format:'float16x2',shaderLocation:3,offset:12}]}],
    bind(source){
      const vertex=device.createBuffer({size:source.size,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.VERTEX})
      const group=device.createBindGroup({layout:work,entries:[source,draws,vertex]
        .map((buffer,i)=>({binding:5+i,resource:{buffer}}))})
      return {vertex,group,groups:Math.ceil(source.size/(24*width))}
    },
    encode(enc,crowd){
      const pass=enc.beginComputePass()
      pass.setPipeline(pipeline)
      for(const {body,group} of crowd){
        pass.setBindGroup(0,group)
        pass.setBindGroup(1,body.pose.group)
        pass.dispatchWorkgroups(body.pose.groups)
      }
      pass.end()
    }
  }
}
