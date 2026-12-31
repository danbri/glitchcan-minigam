// Settle the tetrahedra from rest in the frame of the pelvis. All targets
// in a run use the same snapshot, even if the actor moves in the meantime.
// This moves only the internal volume. It never edits an articulated link.
import { affineWGSL } from './layer-rig-gpu.js'

const code = affineWGSL + /* wgsl */ `
@group(0) @binding(0) var<storage,read> frozen:array<Rows>;
@group(0) @binding(1) var<storage,read> chain:array<vec4f>;
@group(0) @binding(2) var<storage,read_write> poses:array<Rows>;
@group(0) @binding(3) var<uniform> interval:vec4u;

@compute @workgroup_size(64)
fn prepare(@builtin(global_invocation_id) id:vec3u) {
  let n=arrayLength(&frozen);
  if(id.x>=n){return;}
  let t=f32(interval.x+id.y+1)/f32(interval.y);
  let delta=vec4f(0.,0.,0.,1.);
  var out=Rows(vec4f(1.,0.,0.,0.),vec4f(0.,1.,0.,0.),vec4f(0.,0.,1.,0.));
  var b=id.x;
  while(b!=0u){
    let link=chain[b];
    let bone=frozen[b];
    b=u32(link.w);
    let parent=frozen[b];
    var local:Rows;
    for(var i=0u;i<3;i++){
      local[i]=parent[0][i]*(bone[0]-delta*parent[0].w)
              +parent[1][i]*(bone[1]-delta*parent[1].w)
              +parent[2][i]*(bone[2]-delta*parent[2].w);
    }
    let p=link.xyz;
    let q=slerp(delta,rotation(local),t);
    out=compose(put(q,p,mix(p,carry(local,p),t)),out);
  }
  poses[id.y*n+id.x]=out;
}`

// A shared pipeline can serve many actors. Each settling volume has its
// own immutable rest chain, pose history and eight-frame scratch space.
const pipelines=new WeakMap()
function preparePipeline(device){
  if(!pipelines.has(device)){
    const label='Tissue · prepare poses'
    const module=device.createShaderModule({label,code})
    pipelines.set(device,device.createComputePipelineAsync({label,layout:'auto',compute:{module,entryPoint:'prepare'}}))
  }
  return pipelines.get(device)
}

export async function createTissueStart(device,unit,links,matrices,encode){
  const U=GPUBufferUsage, width=8, stride=48*matrices
  if(unit.size!==stride || links.byteLength!==16*matrices)throw Error('Mismatched tissue start rig')
  const pipeline=await preparePipeline(device)
  const make=(label,size,usage)=>device.createBuffer({label:'Tissue · '+label,size,usage:usage|U.COPY_DST})
  const frozen=make('initial frame',stride,U.STORAGE|U.COPY_SRC)
  const chain=make('attachment chain',links.byteLength,U.STORAGE)
  const poses=make('settling frames',width*stride,U.STORAGE|U.COPY_SRC)
  const interval=make('settling interval',16,U.UNIFORM)
  device.queue.writeBuffer(chain,0,links)
  const buffers=[frozen,chain,poses,interval]
  const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),
    entries:buffers.map((buffer,binding)=>({binding,resource:{buffer}}))})
  const steps=60
  let done=0
  return {
    reset(){ done=0 },
    advance(){
      if(done===steps)return true
      const count=Math.min(width,steps-done)
      const cmd=device.createCommandEncoder({label:'Tissue · settle'})
      if(!done)cmd.copyBufferToBuffer(unit,0,frozen,0,stride)
      device.queue.writeBuffer(interval,0,new Uint32Array([done,steps,0,0]))
      const pass=cmd.beginComputePass({label:'Tissue · prepare poses'})
      pass.setPipeline(pipeline)
      pass.setBindGroup(0,group)
      pass.dispatchWorkgroups(Math.ceil(matrices/64),count)
      pass.end()
      encode(cmd,poses,count,done===0,done+count===steps?frozen:null)
      device.queue.submit([cmd.finish()])
      done+=count
      return done===steps
    },
    destroy(){for(const b of buffers)b.destroy()},
  }
}
