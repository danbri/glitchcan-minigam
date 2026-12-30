// Move SDF lattice corners directly from the solver's TELL lane. The rest
// tetrahedron search is shared with the CPU reference in tissue-bind.js.
// Each instance owns its palette and validation flag, including in a batch.
import { backPipeline, bindBack } from './broad-back-gpu.js'
import { tissueCarrier } from './tissue-bind.js'

const code = /* wgsl */ `
struct Corner { rest:vec3f, bone:u32, share:vec4f, node:vec4u, weight:vec4f, padding:vec3f, sure:f32, way:vec3f, ribs:u32, bend:vec3f, glide:u32 }
struct Control { first:u32, scale:f32, ready:u32, bad:atomic<u32>, firstRow:u32, scaleRow:u32 }
@group(0) @binding(0) var<storage,read> palette:array<vec4f>;
@group(0) @binding(1) var<storage,read> state:array<vec4f>;
@group(0) @binding(2) var<storage,read_write> ctrl:Control;
@group(0) @binding(3) var<storage,read_write> base:array<vec4f>;
@group(0) @binding(5) var<storage,read> tie:array<Corner>;
@group(0) @binding(6) var<storage,read_write> places:array<vec4f>;
@group(0) @binding(7) var<storage,read> changes:array<vec4f>;

@group(0) @binding(9) var<storage,read_write> field:array<vec4f>;
@group(0) @binding(8) var<storage,read_write> solverBones:array<vec4f>;

fn worldScale()->f32 {
  return max(length(vec3f(palette[0].x,palette[1].x,palette[2].x)),1e-8);
}
// One actor per binding. Do not overwrite the previous pose, muscle work,
// bounds or any other actor. The solver uses metres at the reference size.
@compute @workgroup_size(64) fn drive(@builtin(global_invocation_id) g:vec3u){
  if(g.x>=arrayLength(&palette)){return;}
  let size=worldScale();
  solverBones[ctrl.firstRow+g.x]=palette[g.x]/size;
  if(g.x==0u){solverBones[ctrl.scaleRow]=vec4f(size,0.,0.,0.);}
}

fn carry(p:vec4f, ids:u32, share:vec4f)->vec3f {
  let bone=unpack4xU8(ids);
  var q=vec3f(0.);
  for(var k=0u;k<4u;k++){
    if(share[k]==0.){continue;}
    let b=3u*bone[k];
    q+=share[k]*vec3f(dot(palette[b],p),dot(palette[b+1u],p),dot(palette[b+2u],p));
  }
  return q;
}
@compute @workgroup_size(64) fn follow(@builtin(global_invocation_id) g:vec3u){
  let i=g.x;
  if(i>=arrayLength(&base)){return;}
  if(i==0u){ctrl.scale=worldScale();}
  // Reject the whole displacement field after a discontinuity, never individual
  // corners. Comparisons also reject NaNs. The flag is cleared on every update.
  if(ctrl.ready!=0u && !all(abs(state[ctrl.first+i].xyz)<vec3f(.4))){
    atomicStore(&ctrl.bad,1u);
  }
}
// A separate dispatch makes the whole-volume validation visible before
// any consumer can sample a node. During initial settling the elastic
// prediction alone is available to both the lattice and the surface.
@compute @workgroup_size(64) fn resolveField(@builtin(global_invocation_id) g:vec3u){
  let i=g.x;
  if(i>=arrayLength(&base)){return;}
  if(ctrl.ready!=0u){
    field[i]=select(state[ctrl.first+i],vec4f(0.),atomicLoad(&ctrl.bad)!=0u);
  }
  base[i]=vec4f(ctrl.scale*field[i].xyz,0.);
}
@compute @workgroup_size(64) fn place(@builtin(global_invocation_id) g:vec3u){
  let i=g.x;
  if(i>=arrayLength(&tie)){return;}
  let t=tie[i];
  var p=carry(vec4f(t.rest,1.),t.bone,t.share);
  if(t.sure>0.){
    var v=vec3f(0.);
    for(var k=0u;k<4u;k++){
      let j=t.node[k];
      v+=t.weight[k]*base[j].xyz;
    }
    // Keep each material point attached to its own bones. Interpolate
    // only strain-induced motion from adjacent tets. Borrowing their
    // absolute positions transfers torso rotation into the arm at folds.
    p+=t.sure*v;
  }
  // Scapular glide blends toward a target, breathing adds a translation.
  if(t.glide!=0u){
    let post=changes[t.glide];
    p=post.xyz+(1.-post.w)*p;
  }
  let breath=changes[0].x;
  if(breath!=0. && (any(t.way!=vec3f(0.)) || any(t.bend!=vec3f(0.)))){
    let d=(t.way+breath*t.bend)*breath;
    p+=carry(vec4f(d,0.),t.ribs,t.share)/max(dot(t.share,vec4f(1.)),1e-8);
  }
  places[i]=vec4f(p,0.);
}`

const pack = (a,i) => a[i] | a[i+1]<<8 | a[i+2]<<16 | a[i+3]<<24

export async function createTissueLattice(device, file, tables, solver, actor=0, sharedWorld=null, sharedField=null) {
  const { N, matrices } = tables
  if(!Number.isInteger(actor) || actor<0 || actor>=solver.people || solver.shift.size!==16*N*solver.people)
    throw Error('Invalid tissue actor or node layout')
  const first=solver.shift.offset/16+actor*N
  const label='Tissue · lattice'
  const module=device.createShaderModule({label,code})
  const pipeline=entryPoint=>device.createComputePipelineAsync({label,layout:'auto',compute:{module,entryPoint}})
  const [drive,follow,place,resolveField,backPass]=await Promise.all([pipeline('drive'),pipeline('follow'),pipeline('place'),pipeline('resolveField'),backPipeline(device)])
  const owned=[]
  const storage=(size,initial)=>{
    const buffer=device.createBuffer({label,size,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})
    owned.push(buffer)
    if(initial)device.queue.writeBuffer(buffer,0,initial)
    return buffer
  }
  const rows=solver.poseRows(actor)
  const control=new Uint32Array([first,0,0,0,rows.first,rows.scale])
  const palette=sharedWorld??storage(48*matrices), ctrl=storage(control.byteLength), base=storage(16*N)
  if(palette.size!==48*matrices)throw Error("Unexpected tissue palette size")
  const pose=device.createBindGroup({layout:drive.getBindGroupLayout(0),entries:[
    {binding:0,resource:{buffer:palette}},
    {binding:2,resource:{buffer:ctrl}},
    {binding:8,resource:{buffer:solver.bones}},
  ]})
  const group=(pipe,inputs)=>device.createBindGroup({layout:pipe.getBindGroupLayout(0),
    entries:[palette,pipe===place?null:solver.state,pipe===place?null:ctrl,base,...inputs].flatMap((buffer,binding)=>
      buffer?[{binding,resource:{buffer}}]:[])})
  const nodes=group(follow,[])
  const field=sharedField??storage(16*N)
  if(field.size!==16*N)throw Error('Mismatched lattice field')
  const resolve=device.createBindGroup({layout:resolveField.getBindGroupLayout(0),
    entries:[{binding:1,resource:{buffer:solver.state}},{binding:2,resource:{buffer:ctrl}},
      {binding:3,resource:{buffer:base}},{binding:9,resource:{buffer:field}}]})
  const carrier=tissueCarrier(file)
  const dispatch=(pipe,bindings,count,before)=>{
    const cmd=device.createCommandEncoder({label}), pass=cmd.beginComputePass({label})
    before?.(pass)
    pass.setPipeline(pipe)
    pass.setBindGroup(0,bindings)
    pass.dispatchWorkgroups(Math.ceil(count/64))
    pass.end()
    device.queue.submit([cmd.finish()])
  }
  return {
    // The cold-start sequence owns solver.bones until it finishes. Paused
    // views may reproject the fields but never modify the integration state.
    pose(M,ready,advancing=false){
      if(!sharedWorld && M?.length!==12*matrices)throw Error('Unexpected tissue palette')
      if(!ready && !sharedField){
        const cmd=device.createCommandEncoder()
        cmd.clearBuffer(field)
        device.queue.submit([cmd.finish()])
      }
      control[2]=+ready
      device.queue.writeBuffer(ctrl,0,control)
      if(!sharedWorld)device.queue.writeBuffer(palette,0,M)
      if(advancing && ready)dispatch(drive,pose,3*matrices)
    },
    follow(){
      dispatch(resolveField,resolve,N,pass=>{
        pass.setPipeline(follow)
        pass.setBindGroup(0,nodes)
        pass.dispatchWorkgroups(Math.ceil(N/64))
      })
    },
    bind(sides,places){
      const count=sides.reduce((n,s)=>n+s.rest.length/3,0)
      if(places.size<16*count)throw Error('Small tissue corner buffer')
      const f=new Float32Array(28*count), u=new Uint32Array(f.buffer)
      const glides=[]
      let next=1
      let o=0
      for(const {rest,bones,shares,air,back,cavity} of sides){
        if(back){
          glides.push({back,rest,from:next})
          for(const i of back.list)u[o+28*i+27]=next++
        }
        const b=carrier.bind(rest,bones,shares)
        for(let i=0;i<b.sure.length;i++,o+=28){
          f.set(rest.subarray(3*i,3*i+3),o)
          u[o+3]=pack(bones,4*i)
          for(let k=0;k<4;k++)f[o+4+k]=shares[4*i+k]/255
          u.set(b.node.subarray(4*i,4*i+4),o+8)
          f.set(b.share.subarray(4*i,4*i+4),o+12)
          f[o+19]=cavity?.[i] ? 0 : b.sure[i]
          if(air){
            f.set(air.ways.subarray(3*i,3*i+3),o+20)
            u[o+23]=pack(air.bones,4*i)
            if(air.bend)f.set(air.bend.subarray(3*i,3*i+3),o+24)
          }
        }
      }
      const changes=storage(16*next), breath=new Float32Array(1)
      const glide=glides.length ? bindBack(device,backPass,storage,palette,changes,glides) : null
      const corners=group(place,[null,storage(f.byteLength,f),places,changes])
      return (amount=0)=>{
        breath[0]=amount
        device.queue.writeBuffer(changes,0,breath)
        dispatch(place,corners,count,glide)
      }
    },
    destroy(){for(const b of owned)b.destroy()},
  }
}
