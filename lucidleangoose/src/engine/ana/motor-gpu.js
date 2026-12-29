// One workgroup per actor, one invocation per opposing muscle pair.
// Input layout is d3/motor_frame.rs. Do not interleave CPU ticks or change
// activities while a batch owns a controller.
const joints = 71, words = 64 + joints * 9
export const motorWGSL = `
@group(0) @binding(0) var<storage,read> v:array<f32>;
@group(0) @binding(1) var<storage,read_write> muscles:array<vec2f>;

fn stride(b:u32,j:u32,i:u32)->f32{
 let p=b+16u;
 let t=v[b+1u]; let ramp=min(t/.36,1.);
 let left=j>=23u || (j>=13u && j<17u);
 let side=select(1.,-1.,left);
 let x=v[b+9u]*side; let y=v[b+10u]*side;
 let q=v[i]; let dq=v[i+1u]; let extra=v[i+3u];
 if(j==3u || j==13u){return extra+ramp*24.*(.1-v[p+23u]*x-q);}
 if(j==6u || j==16u){return extra+ramp*14.*(1.4-q);}
 if(j<17u || j>=29u){return extra;}
 let lateral=side*(v[b+4u]*v[p+16u]+v[b+6u]*v[p+17u]);
 let load=v[b+select(7u,8u,left)];
 var servo:vec3f;
 switch ((j-17u)%6u){
  case 0u: { servo=vec3f(v[p+1u]+v[p+2u]*x+v[p+3u]*y+v[p+13u]*(v[b+3u]-v[p+14u])+v[p+15u]*v[b+5u],v[p+11u],v[p+12u]); }
  case 1u: { servo=vec3f(v[p+18u]+lateral,300.,26.); }
  case 2u: { servo=vec3f(0.,70.,6.); }
  case 3u: { servo=vec3f(max(0.,v[p+4u]+v[p+5u]*x+v[p+6u]*y+v[p+7u]*v[b+11u]),v[p+19u],v[p+20u]); }
  case 4u: { servo=vec3f(v[p+8u]+v[p+9u]*x+v[p+10u]*y,v[p+21u],6.); }
  default: { servo=vec3f(lateral,75.,5.); }
 }
 return ramp*(servo.y*(servo.x-q)-servo.z*dq-v[i+8u]*(1.-v[p+22u]*load));
}

fn goal(row:u32, k:u32, f:f32)->f32{ return mix(v[row+k-9u],v[row+k],f); }
fn rise(b:u32,j:u32,i:u32)->f32{
 let guard=v[i+2u];
 if(j>=31u || (j>=7u && j<13u)){return guard;}
 let t=v[b+1u]; var dt=t;
 var row=b+16u; var stage=0u;
 for(;stage<4u;stage++){
  if(dt<v[row]){break;}
  dt-=v[row];row+=9u;
 }
 if(stage==4u && v[b+3u]==0.){dt=0.;}
 let w=select(smoothstep(0.,.65*v[row],dt),1.,stage==0u);
 let asym=goal(row,8u,w)*v[b+2u]*select(1.,-1.,j>=23u);
 let k=select(j,j-10u,j>=13u && j<17u);
 let axis=select(k,k-6u,k>=23u && k<29u);
 var servo:vec3f;
 switch axis{
  case 0u: {servo=vec3f(goal(row,1u,w),340.,28.);}
  case 1u: {servo=vec3f(0.,180.,18.);}
  case 2u: {servo=vec3f(0.,90.,9.);}
  case 3u: {servo=vec3f(goal(row,5u,w),80.,6.);}
  case 4u: {servo=vec3f(goal(row,7u,w),75.,6.);}
  case 5u: {servo=vec3f(0.,20.,1.8);}
  case 6u: {servo=vec3f(goal(row,6u,w),45.,3.);}
  case 17u: {servo=vec3f(goal(row,2u,w)+asym,490.,29.);}
  case 18u: {servo=vec3f(.11,210.,16.);}
  case 19u: {servo=vec3f(0.,90.,6.);}
  case 20u: {servo=vec3f(goal(row,3u,w)-.6*asym,420.,23.);}
  case 21u: {servo=vec3f(goal(row,4u,w),190.,8.);}
  case 22u: {servo=vec3f(0.,100.,4.);}
  case 29u: {servo=vec3f(.33,28.,2.5);}
  default: {servo=vec3f(0.,12.,1.);}
 }
 let effort=servo.y*(clamp(servo.x,v[i+6u],v[i+7u])-v[i])-servo.z*v[i+1u];
 return mix(guard,effort,min(t/.08,1.));
}
@compute @workgroup_size(128)
fn control(@builtin(workgroup_id) group:vec3u,@builtin(local_invocation_index) j:u32){
 if(j>=${joints}u){return;}
 let b=group.x*${words}u; let i=b+64u+9u*j;
 var reflex=v[i+2u]; var extra=v[i+3u];
 if(v[b]==1.){extra=stride(b,j,i);}
 if(v[b]==2.){reflex=rise(b,j,i);}
 let tau=reflex+extra;
 let capacity=vec2f(v[i+4u],v[i+5u]);
 muscles[group.x*${joints}u+j]=min(vec2f(1.),vec2f(.02)+max(vec2f(0.),vec2f(tau,-tau))/max(capacity,vec2f(1e-20)));
}`

export async function motorBatch(device, capacity = 16) {
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > device.limits.maxComputeWorkgroupsPerDimension)
    throw RangeError('Invalid motor batch capacity')
  const module = device.createShaderModule({ code: motorWGSL, label: 'Ana · muscle control' })
  const pipeline = await device.createComputePipelineAsync({ layout: 'auto', compute: { module, entryPoint: 'control' } })
  const U = GPUBufferUsage, bytes = joints * 8
  const buffer = (size, usage) => device.createBuffer({ size: size * capacity, usage })
  const input = buffer(words * 4, U.STORAGE | U.COPY_DST)
  const output = buffer(bytes, U.STORAGE | U.COPY_SRC)
  const read = buffer(bytes, U.MAP_READ | U.COPY_DST)
  const group = device.createBindGroup({ layout: pipeline.getBindGroupLayout(0),
    entries: [input, output].map((buffer, binding) => ({ binding, resource: { buffer } })) })
  const frames = new Float32Array(capacity * words)
  let busy = false, closed = false
  return {
    async step(actors, check = false, errors = null) {
      if (closed || busy) throw Error('GPU motor batch unavailable')
      const n = actors.length
      if (!n || n > capacity || new Set(actors).size !== n || actors.some(w => !w.gpu_supported()))
        throw Error('Expected distinct locomotion controllers with no tick pending')
      busy = true
      try {
        for (const [i, w] of actors.entries()) {
          const ptr = w.gpu_begin(check)
          if (!ptr) throw Error('Motor rejected tick')
          frames.set(new Float32Array(w.memory.buffer, ptr, words), i * words)
        }
        device.queue.writeBuffer(input, 0, frames, 0, n * words)
        const cmd = device.createCommandEncoder()
        const pass = cmd.beginComputePass()
        pass.setPipeline(pipeline)
        pass.setBindGroup(0, group)
        pass.dispatchWorkgroups(n)
        pass.end()
        cmd.copyBufferToBuffer(output, 0, read, 0, n * bytes)
        device.queue.submit([cmd.finish()])
        await read.mapAsync(GPUMapMode.READ, 0, n * bytes)
        const commands = new Float32Array(read.getMappedRange(0, n * bytes))
        if (!commands.every(x => x >= 0 && x <= 1)) throw Error('Invalid muscle excitation')
        for (const [i, w] of actors.entries()) {
          const ptr = w.gpu_output()
          if (!ptr) throw Error('Motor changed during tick')
          new Float32Array(w.memory.buffer, ptr, 2 * joints).set(commands.subarray(i * 2 * joints, (i + 1) * 2 * joints))
        }
        let error = 0
        for (const [i, w] of actors.entries()) {
          const e = w.gpu_commit()
          if (e < 0) throw Error('Motor rejected command')
          error = Math.max(error, e)
          if (errors) errors[i] = Math.max(errors[i] || 0, e)
        }
        return error
      } finally {
        if (read.mapState === 'mapped') read.unmap()
        busy = false
      }
    },
    close() {
      if (busy) throw Error('Motor tick in progress')
      closed = true
      for (const b of [input, output, read]) b.destroy()
    },
  }
}
