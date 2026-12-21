// Deterministic binding from a fitted LGH1 surface to subtriangles.
// A key stores the face index, grid width and the cell in row order.
// Large triangles receive more samples. The binding is made only on
// outfit or identity changes and never depends on a view or pose.
export function surfaceKeys(bytes,indices,limit=2**21){
  if(!bytes.length||bytes.length%24||bytes.byteOffset%2||!indices.length||
     indices.length%3||indices.length/3>2**20)throw RangeError('Invalid LGH1 surface')
  const points=new Int16Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/2)
  const widths=new Uint8Array(indices.length/3)
  let count=0
  for(let i=0;i<widths.length;i++){
    const a=12*indices[i*3],b=12*indices[i*3+1],c=12*indices[i*3+2]
    if(Math.max(a,b,c)>=points.length)throw RangeError('Missing surface vertex')
    const x=points[b]-points[a],y=points[b+1]-points[a+1],z=points[b+2]-points[a+2]
    const u=points[c]-points[a],v=points[c+1]-points[a+1],w=points[c+2]-points[a+2]
    const twice=Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)
    const longest=Math.sqrt(Math.max(x*x+y*y+z*z,u*u+v*v+w*w,
      (u-x)**2+(v-y)**2+(w-z)**2))
    // Rest coordinates are in tenths of a millimetre. Resolve the
    // face more finely so small changes at the eyes survive sampling.
    const fine=Math.abs(points[a+3])<18&&points[a+1]+points[b+1]+points[c+1]>43800&&points[a]+points[b]+points[c]>1250
    const head=points[a+1]+points[b+1]+points[c+1]>44100
    const n=Math.min(15,Math.max(1,Math.round(Math.max(
      Math.sqrt(twice)/(fine?28:head?98:155),longest/(fine?65:head?130:275)))))
    widths[i]=n
    count+=n*n
    if(count>limit)throw RangeError('Too many fitted splats for this GPU')
  }
  const keys=new Uint32Array(count)
  let j=0
  for(let i=0;i<widths.length;i++){
    const n=widths[i]
    for(let k=0;k<n*n;k++)keys[j++]=(i<<12)|(n<<8)|k
  }
  return keys
}

// Shared 24-byte LGH1 decode for compute consumers.
export const tailoringCode=/* wgsl */`
fn halves(v:u32)->vec2i{
  return vec2i(bitcast<i32>(v<<16u)>>16u,bitcast<i32>(v)>>16u);
}
fn tailoringAt(i:u32)->Tailoring{
  let b=6u*i;
  let p=vec4i(halves(sourceWords[b]),halves(sourceWords[b+1u]));
  return Tailoring(p,unpack4x8snorm(sourceWords[b+2u]),unpack2x16float(sourceWords[b+3u]),
    unpack4x8unorm(sourceWords[b+4u]),unpack4x8unorm(sourceWords[b+5u]));
}
`

// Input vertices use the same LGH1 packing as the mesh vertex stream.
// Fit once per vertex, then let every cell gather three deformed corners.
// The output uses the engine's 4 x vec4f splat layout, in world metres.
export const sampleCode=/* wgsl */`
@group(2) @binding(0) var<storage,read> sourceWords:array<u32>;
@group(2) @binding(1) var<storage,read> corners:array<u32>;
@group(2) @binding(2) var<storage,read> cells:array<u32>;
@group(2) @binding(3) var<storage,read_write> fitted:array<Dressed>;
@group(2) @binding(4) var<storage,read_write> samples:array<Record>;
${tailoringCode}
@compute @workgroup_size(64)
fn fitVertices(@builtin(global_invocation_id) id:vec3u){
  let i=id.x;
  if(i>=arrayLength(&fitted)){return;}
  fitted[i]=fitPerson(tailoringAt(i));
}
// Extract from the largest diagonal term, including near a half turn.
// Columns are a right-handed orthonormal frame, quaternion order xyzw.
fn ellipseFrame(x:vec3f,y:vec3f,z:vec3f)->vec4f{
  let d=vec4f(1.+x.x-y.y-z.z,1.-x.x+y.y-z.z,1.-x.x-y.y+z.z,1.+x.x+y.y+z.z);
  let biggest=max(max(d.x,d.y),max(d.z,d.w));
  if(biggest==d.w){return normalize(vec4f(y.z-z.y,z.x-x.z,x.y-y.x,d.w));}
  if(biggest==d.x){return normalize(vec4f(d.x,x.y+y.x,x.z+z.x,y.z-z.y));}
  if(biggest==d.y){return normalize(vec4f(x.y+y.x,d.y,y.z+z.y,z.x-x.z));}
  return normalize(vec4f(x.z+z.x,y.z+z.y,d.z,x.y-y.x));
}
@compute @workgroup_size(64)
fn sampleSurface(@builtin(global_invocation_id) id:vec3u){
  let i=id.x;
  if(i>=arrayLength(&cells)){return;}
  let packed=cells[i];
  let k=packed&255u;
  let n=f32((packed>>8u)&15u);
  let face=(packed>>12u)*3u;
  let a=fitted[corners[face]];
  let b=fitted[corners[face+1u]];
  let c=fitted[corners[face+2u]];
  let row=u32(sqrt(f32(k)+.25));
  let offset=k-row*row;
  let col=offset/2u;
  let odd=offset%2u;
  let bc=(vec2f(vec2u(col,row-col-odd))+vec2f((1.+f32(odd))/3.))/n;
  let alpha=1.-bc.x-bc.y;
  let ab=b.world-a.world;
  let ac=c.world-a.world;
  let point=a.world+bc.x*ab+bc.y*ac;
  let norm=alpha*a.normal+bc.x*b.normal+bc.y*c.normal;
  let uv=alpha*a.uv+bc.x*b.uv+bc.y*c.uv;
  let rest=alpha*a.rest+bc.x*b.rest+bc.y*c.rest;
  let area=cross(ab,ac);
  if(dot(area,area)<1.e-20){
    samples[i]=Record(vec4f(point,1.),vec4f(0,0,0,1),vec4f(.0001,.0001,.0001,0),vec4f(0.));
    return;
  }
  // The unit disk mapped by [u v] circumscribes the small triangle.
  // One Jacobi rotation diagonalises the 2x2 Gram matrix. Only the
  // footprint changes with strain. The sample stays on its material point.
  let u=-(ab+ac)/(3.*n);
  let v=(ab-ac)/sqrt(3.)/n;
  let crossTerm=2.*dot(u,v);
  let difference=dot(u,u)-dot(v,v);
  var angle=0.;
  if(abs(crossTerm)+abs(difference)>1.e-16){angle=.5*atan2(crossTerm,difference);}
  let axis=cos(angle)*u+sin(angle)*v;
  let z=normalize(area);
  let y=normalize(cross(z,axis));
  let x=cross(y,z);
  let radius=vec2f(length(axis),abs(dot(y,cos(angle)*v-sin(angle)*u)));
  let width=clamp(.09*radius.y,.00024,.001);
  let sigma=.5*vec3f(max(radius,vec2f(.00025)),width);
  let f=Dressed(vec4f(0.),point,norm,uv,a.layer,rest);
  let texel=textureSampleLevel(fabrics,finish,uv,clamp(a.layer,0,4),0.).rgb;
  let colour=surfaceLight(f,texel,area,1.).rgb;
  samples[i]=Record(vec4f(point,1.),ellipseFrame(x,y,z),vec4f(sigma,0.),vec4f(colour,1.));
}
// Only accumulate within 2 mm of the first visible surface, including
// occlusion by the scene. r2 is the squared distance in two-sigma units.
@fragment fn accumulate(f:Cloud)->Shade{
  let a=dot(f.d,f.d);
  let t=-dot(f.o,f.d)/a;
  let p=f.o+t*f.d;
  let r2=dot(p,p);
  if(r2>1.){discard;}
  let root=t+sqrt((1.-r2)/a);
  let w=exp(-2.*r2);
  return Shade(vec4f(f.colour*w,w),f.pos.z-(root+.002)*.08);
}
`
// Normalize the sum of visible Gaussian contributions. Keep the depth
// pass colour at uncovered pixels. No view-dependent CPU sort.
async function surfaceFilter(device,module,layout,format){
  const add={operation:'add',srcFactor:'one',dstFactor:'one'}
  const average=device.createShaderModule({label:'Resolve splats',code:`
    @group(0) @binding(0) var sums:texture_2d<f32>;
    @vertex fn screen(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
      return vec4f(select(-1.,3.,i==1u),select(-1.,3.,i==2u),0.,1.);
    }
    @fragment fn normalizeColour(@builtin(position) p:vec4f)->@location(0) vec4f{
      let total=textureLoad(sums,vec2i(p.xy),0);
      if(total.a==0.){discard;}
      return vec4f(total.rgb/total.a,1.);
    }`})
  const [gather,screen]=await Promise.all([
    device.createRenderPipelineAsync({layout:device.createPipelineLayout({bindGroupLayouts:[layout]}),
      vertex:{module,entryPoint:'cloud'},fragment:{module,entryPoint:'accumulate',
        targets:[{format:'rgba16float',blend:{color:add,alpha:add}}]},
      depthStencil:{format:'depth24plus',depthWriteEnabled:false,depthCompare:'less-equal'}}),
    device.createRenderPipelineAsync({layout:'auto',vertex:{module:average,entryPoint:'screen'},
      fragment:{module:average,entryPoint:'normalizeColour',targets:[{format}]}})
  ])
  let sums,view,group
  function clear(){
    sums?.destroy()
    sums=view=group=null
  }
  function resolve(encoder,cloud,depth,target){
    const {width,height}=depth
    if(sums?.width!==width||sums.height!==height){
      clear()
      sums=device.createTexture({size:[width,height],format:'rgba16float',
        usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING})
      view=sums.createView()
      group=device.createBindGroup({layout:screen.getBindGroupLayout(0),entries:[{binding:0,resource:view}]})
    }
    const pass=encoder.beginRenderPass({label:'Visible splats',
      colorAttachments:[{view,clearValue:[0,0,0,0],loadOp:'clear',storeOp:'store'}],
      depthStencilAttachment:{view:depth.createView(),depthReadOnly:true}})
    pass.setBindGroup(0,cloud.group)
    pass.setPipeline(gather)
    pass.draw(6,cloud.count)
    pass.end()
    const composite=encoder.beginRenderPass({label:'Resolve splats',
      colorAttachments:[{view:target,loadOp:'load',storeOp:'store'}]})
    composite.setBindGroup(0,group)
    composite.setPipeline(screen)
    composite.draw(3)
    composite.end()
  }
  return {clear,resolve}
}

// Both passes share the existing body's bindings and material atlas.
// No animation buffer is mapped on this path.
export async function makeSurfaceSampler(device,code,layout,surface,format){
  const module=device.createShaderModule({label:'Fitted splats',code:code+sampleCode})
  const errors=(await module.getCompilationInfo()).messages.filter(m=>m.type==='error')
  if(errors.length)throw Error(errors.map(e=>'Fitted splats '+e.lineNum+' '+e.message).join('\n'))
  const data=device.createBindGroupLayout({entries:Array.from({length:5},(_,binding)=>({
    binding,visibility:GPUShaderStage.COMPUTE,buffer:{type:binding<3?'read-only-storage':'storage'}
  }))})
  const pipelineLayout=device.createPipelineLayout({bindGroupLayouts:[layout,surface,data]})
  const [skin,sample]=await Promise.all(['fitVertices','sampleSurface'].map(entryPoint=>
    device.createComputePipelineAsync({layout:pipelineLayout,compute:{module,entryPoint}})))
  const filter=await surfaceFilter(device,module,layout,format)
  let geometry,body,mesh,drawGroup,keys,pose,records
  const U=GPUBufferUsage
  function release(){
    filter.clear()
    keys?.destroy();pose?.destroy();records?.destroy()
    geometry=body=mesh=drawGroup=keys=pose=records=null
  }
  function encode(encoder,person,group,world,lens){
    const g=person.geometry
    if(geometry!==g){
      release()
      const capacity=Math.min(device.limits.maxStorageBufferBindingSize,device.limits.maxBufferSize,
        device.limits.maxComputeWorkgroupsPerDimension*64*64)
      if(g.bytes.length/24*80>capacity)throw RangeError('Fitted mesh too large for this GPU')
      const ids=surfaceKeys(g.bytes,g.indices,Math.floor(capacity/64))
      keys=device.createBuffer({label:'Material cells',size:ids.byteLength,usage:U.STORAGE|U.COPY_DST})
      device.queue.writeBuffer(keys,0,ids)
      pose=device.createBuffer({label:'Fitted vertices',size:g.bytes.length/24*80,usage:U.STORAGE|U.COPY_SRC})
      records=device.createBuffer({label:'Surface records',size:ids.length*64,usage:U.STORAGE|U.COPY_SRC})
      mesh=device.createBindGroup({layout:data,entries:[g.vertex,g.index,keys,pose,records].map(
        (buffer,binding)=>({binding,resource:{buffer}}))})
      geometry=g
    }
    if(world!==body){
      drawGroup=device.createBindGroup({layout,entries:[world.bodies,lens,records,world.commands].map(
        (buffer,binding)=>({binding,resource:{buffer}}))})
      body=world
    }
    const pass=encoder.beginComputePass({label:'Fit and sample'})
    pass.setBindGroup(0,group);pass.setBindGroup(1,person.textures);pass.setBindGroup(2,mesh)
    pass.setPipeline(skin);pass.dispatchWorkgroups(Math.ceil(pose.size/(64*80)))
    pass.setPipeline(sample);pass.dispatchWorkgroups(Math.ceil(records.size/(64*64)))
    pass.end()
    return {group:drawGroup,count:records.size/64}
  }
  return {encode,release,resolve:filter.resolve}
}
