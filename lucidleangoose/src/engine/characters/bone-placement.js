// Display-only SDF piece transforms. Mirroring and inspection paths never
// modify the source palette used by tissue or other mechanics.
import { boneIndex } from './layer-rig.js'
import { fieldCentre, flight } from './field-explode.js'

const transforms=/* wgsl */ `
alias Rows = mat3x4f;
fn turn(input:Rows,centre:vec3f,path:Rows)->Rows{
    var m=input;
    let pivot=vec4f(centre,1.)*m;
    let a=m[0]; let b=m[1]; let c=m[2];
    for(var r=0u;r<3u;r++){
      let v=path[r];
      m[r]=v.x*a+v.y*b+v.z*c;
      m[r].w+=pivot[r]+v.w-dot(v.xyz,pivot);
    }
    return m;
}`

const code=transforms+/* wgsl */ `
struct Binding { centre:vec3f, row:u32, field:u32, cartilage:u32, left:u32, kind:u32 }
struct Piece { m:Rows, who:vec4u, air:vec4f }
struct Control { breath:f32, shoes:u32, closed:u32, separate:u32 }
@group(0) @binding(0) var<storage,read> bones:array<Rows>;
@group(0) @binding(1) var<storage,read> links:array<Binding>;
@group(0) @binding(2) var<storage,read> paths:array<Rows>;
@group(0) @binding(3) var<storage,read> ctrl:Control;
@group(0) @binding(4) var<storage,read_write> pieces:array<Piece>;
@compute @workgroup_size(64) fn place(@builtin(global_invocation_id) g:vec3u){
  let i=g.x;
  if(i>=arrayLength(&links)){return;}
  let link=links[i];
  var m=bones[link.row];
  if(link.left!=0u){
    m[0].z=-m[0].z;m[1].z=-m[1].z;m[2].z=-m[2].z;
  }
  if(ctrl.separate!=0u){
    m=turn(m,link.centre,paths[i]);
  }
  let hide=(link.kind==1u && ctrl.closed!=0u) || (link.kind==2u && ctrl.shoes!=0u)
    || (link.kind==3u && ctrl.shoes==0u);
  let who=vec4u(link.field,link.cartilage,link.left,select(0u,1u,hide));
  pieces[i]=Piece(m,who,vec4f(select(0.,ctrl.breath,link.kind==4u),0.,0.,0.));
}`

export async function bonePlacement(device,world,bodies,pieces,output) {
  const label='Anatomy · SDF bones'
  const module=device.createShaderModule({label,code})
  const pipeline=await device.createComputePipelineAsync({label,layout:'auto',compute:{module,entryPoint:'place'}})
  const control=new Uint32Array(4), air=new Float32Array(control.buffer)
  const map=new Uint32Array(8*pieces.length), centres=new Float32Array(map.buffer)
  const turns=new Float32Array(12*pieces.length)
  pieces.forEach(({i,left,gristle,matrix},k)=>{
    const b=bodies[i], name=b.name
    const kind=name==='palm'||name.startsWith('finger:')?1:name==='foot'?2:name==='shod'?3:name==='chest'?4:0
    centres.set(fieldCentre(b),8*k)
    map.set([matrix,i,+gristle,left,kind],8*k+3)
  })
  const storage=data=>device.createBuffer({label,size:data.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})
  const links=storage(map),paths=storage(turns),ctrl=storage(control)
  device.queue.writeBuffer(links,0,map)
  const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),
    entries:[world,links,paths,ctrl,output].map((buffer,binding)=>({binding,resource:{buffer}}))})
  let last=0
  return {
    update(breath,shoes,closed,amount){
      if(amount && amount!==last){
        pieces.forEach(({i,left},k)=>{
          const b=bodies[i]
          turns.set(flight('bone',b.name,b.pair?(left?-1:1):0,k,fieldCentre(b),amount),12*k)
        })
        device.queue.writeBuffer(paths,0,turns)
        last=amount
      }
      air[0]=breath;control.set([+shoes,+closed,+(amount>0)],1)
      device.queue.writeBuffer(ctrl,0,control)
      const cmd=device.createCommandEncoder({label}),pass=cmd.beginComputePass({label})
      pass.setPipeline(pipeline);pass.setBindGroup(0,group);pass.dispatchWorkgroups(Math.ceil(pieces.length/64))
      pass.end();device.queue.submit([cmd.finish()])
    },
    destroy(){for(const b of [links,paths,ctrl])b.destroy()},
  }
}

// The head uses just three rows per field. Read the jaw from the same
// face uniform as the teeth. Its transform is local to the resting head.
export async function headPlacement(device,world,bodies,{uniform,jawRow},output) {
  const label='Anatomy · SDF head'
  const code=transforms+/* wgsl */ `
struct Field { centre:vec3f, row:u32, path:Rows, separate:u32, jaw:u32 }
@group(0) @binding(0) var<storage,read> bones:array<Rows>;
@group(0) @binding(1) var<storage,read> fields:array<Field>;
@group(0) @binding(2) var<uniform> face:array<vec4f,${jawRow+3}>;
@group(0) @binding(3) var<storage,read_write> pieces:array<Rows>;
@compute @workgroup_size(16) fn place(@builtin(global_invocation_id) g:vec3u){
  let i=g.x;
  if(i>=arrayLength(&fields)){return;}
  let f=fields[i];
  var m=bones[f.row];
  if(f.jaw!=0u){
    let j=${jawRow}u;
    for(var r=0u;r<3u;r++){
      let v=m[r];
      m[r]=v.x*face[j]+v.y*face[j+1u]+v.z*face[j+2u]+vec4f(0.,0.,0.,v.w);
    }
  }
  if(f.separate!=0u){m=turn(m,f.centre,f.path);}
  pieces[i]=m;
}`
  const data=new Float32Array(20*bodies.length), ids=new Uint32Array(data.buffer)
  const fields=bodies.map((b,i)=>{
    const p=fieldCentre(b), o=20*i
    data.set(p,o)
    ids[o+3]=b.name.startsWith('neck ')?boneIndex(b.name):b.matrix
    ids[o+17]=+(b.name==='mandible')
    return {p,o,name:b.name}
  })
  const module=device.createShaderModule({label,code})
  const pipeline=await device.createComputePipelineAsync({label,layout:'auto',compute:{module,entryPoint:'place'}})
  const links=device.createBuffer({label,size:data.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})
  const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),
    entries:[world,links,uniform,output].map((buffer,binding)=>({binding,resource:{buffer}}))})
  let last
  return {
    encode(cmd,amount){
      if(amount!==last){
        fields.forEach(({p,o,name},i)=>{
          // The seams are sampled in cranium rest space and never drawn separately.
          if(name==='skin'||name==='seams')return
          ids[o+16]=+(amount>0)
          if(amount>0)data.set(flight('bone',name,0,100+i,p,amount),o+4)
        })
        device.queue.writeBuffer(links,0,data)
        last=amount
      }
      const pass=cmd.beginComputePass({label})
      pass.setPipeline(pipeline);pass.setBindGroup(0,group);pass.dispatchWorkgroups(Math.ceil(fields.length/16))
      pass.end()
    },
    destroy(){links.destroy()},
  }
}
