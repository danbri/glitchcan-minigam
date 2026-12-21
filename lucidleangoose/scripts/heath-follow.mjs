// A queued GPU readback belongs to the counter labels only. Track the
// two foreground hips from this draw's pose, even with culling disabled.
// city.eye is restored from the orbit/zoom settings before each submission.
export async function followPair(device,city,hips,[a,b]){
  for(const i of [a,b])if(!Number.isInteger(i)||i<0||i*16>=hips.size)throw RangeError('Invalid walking camera target')
  const module=device.createShaderModule({code:/* wgsl */`
    @group(0) @binding(0) var<storage,read_write> camera:array<vec4f>;
    @group(0) @binding(1) var<storage,read> hips:array<vec4f>;
    @compute @workgroup_size(1)
    fn follow(){
      camera[0].x+=.5*(hips[${a}u].x+hips[${b}u].x);
    }
  `})
  const pipeline=await device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'follow'}})
  const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),
    entries:[city,hips].map((buffer,binding)=>({binding,resource:{buffer}}))})
  return encoder=>{
    const pass=encoder.beginComputePass()
    pass.setPipeline(pipeline)
    pass.setBindGroup(0,group)
    pass.dispatchWorkgroups(1)
    pass.end()
  }
}
