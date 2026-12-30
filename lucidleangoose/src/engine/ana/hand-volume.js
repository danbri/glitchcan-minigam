// Fine SDF hand domains. Solve passive displacements in the material
// frame before articulation. The pressure, tendon and inertial targets
// already come from the motor. No second mass or contact impulse here.
export function handTables({a,armCount}, offset, count) {
  if (offset+2*armCount!==count) throw Error('Arm and hand volume caches differ')
  const n=(a.node0.length+a.node1.length)/3
  const nodes=new Float32Array(4*n), cells=new Uint32Array(a.tet0.length+a.tet1.length)
  const vertices=new Int32Array(n).fill(-1)
  let first=0
  for(const side of [0,1]){
    const x=a['node'+side], tet=a['tet'+side], arm=a['arm'+side], wrist=a['wrist'+side]
    for(let i=0;i<x.length/3;i++){
      nodes.set(x.subarray(3*i,3*i+3),4*(first+i))
      if(i<arm.length)vertices[first+i]=offset+side*armCount+arm[i]
      // Zero relative motion across the shared wrist cut.
      if(i>=arm.length && i<arm.length+wrist.length)nodes[4*(first+i)+3]=-1
    }
    for(let j=0;j<tet.length;j++)cells[(side?a.tet0.length:0)+j]=first+tet[j]
    // Surface traction is proportional to exposed area, not the
    // stiffness of a possibly very thin incident tetrahedron.
    const skin=a['skin'+side]
    for(let j=0;j<skin.length;j+=3){
      const l=3*skin[j], b=3*skin[j+1], c=3*skin[j+2]
      const dx=x[b]-x[l],dy=x[b+1]-x[l+1],dz=x[b+2]-x[l+2]
      const ex=x[c]-x[l],ey=x[c+1]-x[l+1],ez=x[c+2]-x[l+2]
      const area=Math.hypot(dy*ez-dz*ey,dz*ex-dx*ez,dx*ey-dy*ex)/6
      for(let k=j;k<j+3;k++)if(skin[k]<arm.length)nodes[4*(first+skin[k])+3]+=area
    }
    first+=x.length/3
  }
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
    if(c===32)throw Error('Too many hand tissue colours')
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
  return {nodes,cells,vertices,refs,batches}
}

// Lamé parameters in units of the shear modulus, nu = 0.4. For a linear
// tetrahedron, force_i = -V (grad u + grad u^T + 4 tr(grad u) I) grad N_i.
// The block diagonal is bounded by 6 V |grad N_i|². Update one
// independent set at a time, reversing the order on the return sweep.
const code=/* wgsl */ `
struct Fit { rest:vec4f, normal:vec4f }
struct Shape { g:array<vec4f,4> }
struct State { u:vec4f, goal:vec4f }
@group(0) @binding(0) var<storage,read> nodes:array<vec4f>;
@group(0) @binding(1) var<storage,read> cells:array<vec4u>;
@group(0) @binding(2) var<storage,read> refs:array<u32>;
@group(0) @binding(3) var<storage,read> fit:array<Fit>;
@group(0) @binding(4) var<storage,read_write> mesh:array<f32>;
@group(0) @binding(5) var<storage,read_write> shape:array<Shape>;
@group(0) @binding(6) var<storage,read_write> state:array<State>;
@group(0) @binding(7) var<uniform> batch:vec4u;

@compute @workgroup_size(64) fn prepare(@builtin(global_invocation_id) id:vec3u){
 let t=id.x;if(t>=arrayLength(&cells)){return;}
 let c=cells[t];let p=nodes[c.x].xyz;
 let a=nodes[c.y].xyz-p;let b=nodes[c.z].xyz-p;let d=nodes[c.w].xyz-p;
 let det=dot(a,cross(b,d));
 let x=cross(b,d)/det;let y=cross(d,a)/det;let z=cross(a,b)/det;
 let g=array<vec3f,4>(-x-y-z,x,y,z);
 for(var k=0u;k<4u;k++){shape[t].g[k]=vec4f(g[k],det/6.);}
}

@compute @workgroup_size(64) fn loadTargets(@builtin(global_invocation_id) id:vec3u){
 let i=id.x;if(i>=arrayLength(&state)){return;}
 var goal=vec3f(0.);
 if(fit[i].rest.w>0.){
   let j=u32(fit[i].rest.w)-1;
   goal=1000.*(vec3f(mesh[j],mesh[j+1],mesh[j+2])-fit[i].rest.xyz);
 }
 // Restart from rest at every evaluation. Temporal history belongs to
 // the pressure and tendon passes, which advance only on physics ticks.
 state[i]=State(vec4f(0.),vec4f(goal,0.));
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
@compute @workgroup_size(64) fn relax(@builtin(global_invocation_id) id:vec3u){
 if(id.x>=batch.y){return;}
 let i=refs[batch.x+id.x];
 if(nodes[i].w<0. || (nodes[i].w>0. && fit[i].rest.w==0.)){return;}
 var f=vec3f(0.);var diag=0.;
 for(var j=refs[i];j<refs[i+1];j++){
   let link=refs[j];let t=link>>2u;let g=shape[t].g[link&3u];
   let du=gradient(t);
   let pressure=4.*(du[0].x+du[1].y+du[2].z);
   f-=g.w*((du+transpose(du))*g.xyz+pressure*g.xyz);
   diag+=6.*g.w*dot(g.xyz,g.xyz);
 }
 let u=state[i].u.xyz;
 // Distributed attachment to the active boundary. In mm, relative
 // to shear modulus. The coefficient is an estimate, not a measured fit.
 let spring=min(2.*diag,4.*nodes[i].w);
 let delta=(f+spring*(state[i].goal.xyz-u))/(diag+spring);
 // With only one moving corner the determinant is affine in its
 // displacement. Limit compression and dilation before committing.
 var step=1.;
 let eye=mat3x3f(vec3f(1.,0.,0.),vec3f(0.,1.,0.),vec3f(0.,0.,1.));
 for(var j=refs[i];j<refs[i+1];j++){
   let link=refs[j];let t=link>>2u;
   let A=eye+gradient(t);
   let C=cofactor(A);
   let J=dot(C[0],A[0]);
   let dJ=dot(C*shape[t].g[link&3u].xyz,delta);
   if(dJ<0.){step=min(step,.95*max(0.,J-.32)/(-dJ));}
   if(dJ>0.){step=min(step,.95*max(0.,1.7-J)/dJ);}
 }
 state[i].u=vec4f(u+step*delta,0.);
}

@compute @workgroup_size(64) fn publish(@builtin(global_invocation_id) id:vec3u){
 let i=id.x;if(i>=arrayLength(&state) || fit[i].rest.w==0.){return;}
 let j=u32(fit[i].rest.w)-1;
 let x=fit[i].rest.xyz+.001*state[i].u.xyz;
 // Transport the rest normal by the volume-weighted cofactor. This
 // includes shear and spreading from adjacent nodes, even at zero load here.
 let n=fit[i].normal.xyz;
 var normal=vec3f(0.);
 let eye=mat3x3f(vec3f(1.,0.,0.),vec3f(0.,1.,0.),vec3f(0.,0.,1.));
 for(var l=refs[i];l<refs[i+1];l++){
   let t=refs[l]>>2u;
   let A=eye+gradient(t);
   let C=cofactor(A);
   normal+=shape[t].g[0].w*(C*n);
 }
 normal=normalize(normal);
 for(var k=0u;k<3u;k++){mesh[j+k]=x[k];mesh[j+k+3u]=normal[k];}
}
`

export async function handVolume(device,file,body,offset,count,stride) {
  const {nodes,cells,vertices,refs,batches}=handTables(file,offset,count)
  const U=GPUBufferUsage, n=vertices.length, nt=cells.length/4
  const buffers=[]
  const alloc=(label,data)=>{
    const buffer=device.createBuffer({label:'Hand tissue · '+label,size:data.byteLength??data,
      usage:U.STORAGE|U.COPY_DST|U.COPY_SRC})
    if(data.byteLength)device.queue.writeBuffer(buffer,0,data)
    buffers.push(buffer)
    return buffer
  }
  const fit=new Float32Array(8*n), fitBuffer=alloc('rest vertices',fit.byteLength)
  const state=alloc('displacement',32*n)
  const strideBytes=device.limits.minUniformBufferOffsetAlignment
  const work=new Uint32Array(batches.length*strideBytes/4)
  batches.forEach((b,i)=>work.set(b,i*strideBytes/4))
  const order=device.createBuffer({label:'Hand tissue · vertex colours',size:work.byteLength,usage:U.UNIFORM|U.COPY_DST})
  device.queue.writeBuffer(order,0,work)
  buffers.push(order)
  const items=[alloc('rest',nodes),alloc('cells',cells),alloc('incidence',refs),fitBuffer,body,
    alloc('basis',64*nt),state,order]
  const bind=device.createBindGroupLayout({entries:items.map((_,binding)=>({binding,
    visibility:GPUShaderStage.COMPUTE,buffer:{type:binding===7?'uniform':binding<4?'read-only-storage':'storage',hasDynamicOffset:binding===7}}))})
  const group=device.createBindGroup({layout:bind,entries:items.map((buffer,binding)=>({binding,resource:{buffer,size:binding===7?16:buffer.size}}))})
  const layout=device.createPipelineLayout({bindGroupLayouts:[bind]})
  const module=device.createShaderModule({label:'Hand tissue',code})
  const stages=await Promise.all(['prepare','loadTargets','relax','publish'].map(entryPoint=>
    device.createComputePipelineAsync({label:'Hand tissue · '+entryPoint,layout,compute:{module,entryPoint}})))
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
    file,body,offset,state,
    bind({points},base){
      const active=new Set(points.map(p=>p.at))
      fit.fill(0)
      vertices.forEach((i,k)=>{
        const at=i*stride
        if(i<0 || !active.has(at))return
        fit.set(base.subarray(at,at+3),8*k)
        fit.set(base.subarray(at+3,at+6),8*k+4)
        fit[8*k+3]=at+1
      })
      device.queue.writeBuffer(fitBuffer,0,fit)
    },
    solve(pass){
      pass.setBindGroup(0,group,[0])
      dispatch(pass,1,n)
      for(let j=0;j<2*batches.length;j++){
        const k=j<batches.length?j:2*batches.length-1-j
        pass.setBindGroup(0,group,[k*strideBytes])
        dispatch(pass,2,batches[k][1])
      }
      dispatch(pass,3,n)
    },
    close(){for(const b of buffers)b.destroy()},
  }
}
