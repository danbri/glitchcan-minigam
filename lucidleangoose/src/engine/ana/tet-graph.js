// Common topology and linear shape functions for the refined SDF volumes.
export function vertexBatches(n,cells) {
  // Compressed row list of incident (tet,corner) pairs.
  const refs=new Uint32Array(1+n+cells.length+n)
  for(const i of cells)refs[i+1]++
  refs[0]=n+1
  for(let i=1;i<=n;i++)refs[i]+=refs[i-1]
  const cursor=refs.slice(0,n)
  for(let i=0;i<cells.length;i++)refs[cursor[cells[i]]++]=i
  // Colour the incidence graph once. Within a dispatch no two writers
  // share a cell, so each vertex sees a consistent deformation gradient.
  const colour=new Uint8Array(n), groups=[]
  for(let i=0;i<n;i++){
    let used=0
    for(let j=refs[i];j<refs[i+1];j++){
      const t=refs[j]&~3
      for(let k=t;k<t+4;k++)if(cells[k]<i)used|=1<<colour[cells[k]]
    }
    let c=0
    while(c<32 && (used & (1<<c)))c++
    if(c===32)throw Error('Too many tissue colours')
    colour[i]=c
    groups[c]??=[]
    groups[c].push(i)
  }
  let index=refs[n]
  const batches=groups.map(group=>{
    const start=index
    refs.set(group,index)
    index+=group.length
    return [start,group.length]
  })
  return {refs,batches}
}

export const basisCode = (material='') => /* wgsl */ `
@compute @workgroup_size(64) fn prepare(@builtin(global_invocation_id) id:vec3u){
 let t=id.x;if(t>=arrayLength(&cells)){return;}
 let c=cells[t];let p=restPoint(c.x);
 let a=restPoint(c.y)-p;let b=restPoint(c.z)-p;let d=restPoint(c.w)-p;
 let det=dot(a,cross(b,d));
 let x=cross(b,d)/det;let y=cross(d,a)/det;let z=cross(a,b)/det;
 let g=array<vec3f,4>(-x-y-z,x,y,z);
 for(var k=0u;k<4u;k++){shape[t].g[k]=vec4f(g[k],det/6.);}
 ${material}
}

fn gradient(t:u32)->mat3x3f{
 let c=cells[t];var du=mat3x3f();
 for(var k=0u;k<4u;k++){
   let u=state[c[k]].u.xyz;let g=shape[t].g[k].xyz;
   du+=mat3x3f(g.x*u,g.y*u,g.z*u);
 }
 return du;
}
fn cofactor(A:mat3x3f)->mat3x3f{
 return mat3x3f(cross(A[1],A[2]),cross(A[2],A[0]),cross(A[0],A[1]));
}
`

export const tetBasis = basisCode()

// One solver instance owns one actor's state. Slots 3 and 4 hold the
// attachment inputs. The cranial volume also reads facial points and jaw.
export async function tetPass(device,graph,{name,n,code,stateBytes,inputs,targets,writeMesh=false,sweeps=2,basisBytes=64}) {
  const {nodes,cells,refs,batches}=graph
  const U=GPUBufferUsage, nt=cells.length/4
  const buffers=[]
  const alloc=(label,data)=>{
    const buffer=device.createBuffer({label:name+' · '+label,size:data.byteLength??data,
      usage:U.STORAGE|U.COPY_DST|U.COPY_SRC})
    if(data.byteLength)device.queue.writeBuffer(buffer,0,data)
    buffers.push(buffer)
    return buffer
  }
  const state=alloc('displacement',stateBytes*n)
  const strideBytes=device.limits.minUniformBufferOffsetAlignment
  const work=new Uint32Array(batches.length*strideBytes/4)
  batches.forEach((b,i)=>work.set(b,i*strideBytes/4))
  const order=device.createBuffer({label:name+' · vertex colours',size:work.byteLength,usage:U.UNIFORM|U.COPY_DST})
  device.queue.writeBuffer(order,0,work)
  buffers.push(order)
  const items=[alloc('rest',nodes),alloc('cells',cells),alloc('incidence',refs),inputs[0],inputs[1],
    alloc('basis',basisBytes*nt),state,order,...inputs.slice(2)]
  const bind=device.createBindGroupLayout({entries:items.map((_,binding)=>({binding,
    visibility:GPUShaderStage.COMPUTE,buffer:{type:binding===7 || binding===9?'uniform':
      binding===5 || binding===6 || (binding===4 && writeMesh)?'storage':'read-only-storage',hasDynamicOffset:binding===7}}))})
  const group=device.createBindGroup({layout:bind,entries:items.map((buffer,binding)=>({binding,resource:{buffer,size:binding===7?16:buffer.size}}))})
  const layout=device.createPipelineLayout({bindGroupLayouts:[bind]})
  const module=device.createShaderModule({label:name,code})
  const stages=await Promise.all(['prepare',targets,'relax','publish'].map(entryPoint=>
    device.createComputePipelineAsync({label:name+' · '+entryPoint,layout,compute:{module,entryPoint}})))
  function dispatch(pass,stage,count){
    pass.setPipeline(stages[stage])
    pass.dispatchWorkgroups(Math.ceil(count/64))
  }
  const cmd=device.createCommandEncoder()
  const pass=cmd.beginComputePass()
  pass.setBindGroup(0,group,[0])
  dispatch(pass,0,nt)
  pass.end()
  device.queue.submit([cmd.finish()])
  return {
    state,
    solve(pass){
      pass.setBindGroup(0,group,[0])
      dispatch(pass,1,n)
      for(let j=0;j<sweeps*batches.length;j++){
        const slot=j%batches.length
        const k=Math.floor(j/batches.length)%2?batches.length-1-slot:slot
        pass.setBindGroup(0,group,[k*strideBytes])
        dispatch(pass,2,batches[k][1])
      }
      dispatch(pass,3,n)
    },
    close(){for(const b of buffers)b.destroy()},
  }
}
