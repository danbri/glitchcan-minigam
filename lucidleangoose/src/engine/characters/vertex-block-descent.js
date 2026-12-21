import {prepareVolume} from './vbd-mesh.js'
import {vbdKernel,islandKernel} from './vbd-kernel.js'
import {volumeConfig,volumeKernel} from './avbd-volume.js'
import {prepareHinge,hingeKernel} from './vbd-hinge.js'
import {ballOffset,launchState} from './vbd-ball.js'

// One static topology, shared GPU positions for simulation and consumers.
// A batch can contain disconnected volumes. Pinned nodes have w=0.
export async function createVBD(device,mesh,options={}){
  const {dt=1/120,iterations=5,spectralRadius=0,initialVelocity=[0,0,0]}=options
  if(!Number.isFinite(dt)||dt<=0||!Number.isInteger(iterations)||iterations<1||
     iterations>512||!(spectralRadius>=0&&spectralRadius<1))throw Error('Invalid VBD integration parameters')
  const avbd=options.avbd?volumeConfig(options.avbd):null
  if(avbd&&spectralRadius)throw Error('AVBD requires spectralRadius=0 to avoid unstable dual updates')
  // Subtract in JS double precision before packing any GPU coordinates.
  // Storage buffers and encodeProbe stay local. CPU drive takes world inputs.
  const origin=Array.from(options.worldOrigin??[0,0,0])
  if(origin.length!==3||!origin.every(Number.isFinite))throw Error('Invalid VBD world origin')
  Object.freeze(origin)
  if(origin.some(v=>v!==0)){
    if(options.hinge)throw Error('Nonzero world origin unsupported for hinge rigs')
    mesh={...mesh,points:mesh.points.map(p=>Array.from(p,(x,i)=>x-origin[i]))}
  }
  const {vertices,index,edges,elements,colors,mass,volume}=prepareVolume(mesh,options)
  const n=vertices.length/4,U=GPUBufferUsage
  const history=new Float32Array(24*n)
  for(let i=0;i<n;i++)if(vertices[4*i+3]){
    history.set(initialVelocity,24*i+8)
    history.set(initialVelocity,24*i+12)
  }
  const align=device.limits.minUniformBufferOffsetAlignment
  const phases=new ArrayBuffer(align*(colors.length+iterations+1))
  const weights=[]
  let offset=0,omega=1
  colors.forEach((group,i)=>{
    new Uint32Array(phases,align*i,1)[0]=offset
    offset+=group.length
    if(group.length>device.limits.maxComputeWorkgroupsPerDimension)throw Error('Split the volume into smaller batches')
  })
  for(let i=0;i<iterations;i++){
    if(i>0)omega=i===1?2/(2-spectralRadius**2):4/(4-spectralRadius**2*omega)
    weights.push(omega)
    new Float32Array(phases,align*(colors.length+i),2)[1]=omega
  }
  const fused=options.island===true&&n<=1024&&colors.length>0
  const groups=Math.ceil(mesh.tets.length/64)
  if(avbd&&groups>device.limits.maxComputeWorkgroupsPerDimension)throw Error('Split the volume into smaller batches')
  const contacts=options.avbd?.contacts===true
  const hinge=options.hinge?prepareHinge(mesh,options.hinge):null
  const hingeSlot=7+Number(!!avbd)+Number(contacts)
  const pair=!!options.hinge?.extensor
  const code=vbdKernel(contacts,hinge,pair)+volumeKernel(avbd)+(hinge?hingeKernel(hingeSlot,pair):'')+
    (fused?islandKernel(colors,weights,spectralRadius>0,avbd,hinge):'')
  const module=device.createShaderModule({label:'Vertex block descent',code})
  const errors=(await module.getCompilationInfo()).messages.filter(m=>m.type==='error')
  if(errors.length)throw Error(errors.map(m=>m.lineNum+' '+m.message).join('\n'))
  const types=['storage','storage','read-only-storage','read-only-storage','read-only-storage','uniform','uniform']
  const data=[vertices,history,elements,index,edges,new Float32Array(16),phases]
  if(avbd){
    types.push('storage')
    data.push(new Float32Array(3*mesh.tets.length))
    if(contacts){
      types.push('storage')
      data.push(new Float32Array(8*n))
    }
  }
  if(hinge){types.push('storage');data.push(hinge)}
  const layout=device.createBindGroupLayout({entries:types.map((type,binding)=>({
    binding,visibility:GPUShaderStage.COMPUTE,buffer:{type,hasDynamicOffset:binding===6}}))})
  const pipelines=device.createPipelineLayout({bindGroupLayouts:[layout]})
  const names=fused?['predict','island','finish']:['predict','relax','finish','accelerate']
  if(avbd)names.push(...(fused?['warm']:['warm','dual']))
  if(hinge&&!fused)names.push('hingeSweep')
  const pipeline=Object.fromEntries(await Promise.all(names.map(async entryPoint=>[entryPoint,
    await device.createComputePipelineAsync({layout:pipelines,compute:{module,entryPoint}})])))
  const buffers=data.map((data,i)=>{
    const usage=(types[i]==='uniform'?U.UNIFORM:U.STORAGE)|U.COPY_DST|(i<2||i===hingeSlot?U.COPY_SRC:0)
    const b=device.createBuffer({size:data.byteLength,usage})
    device.queue.writeBuffer(b,0,data)
    return b
  })
  const group=device.createBindGroup({layout,entries:buffers.map((buffer,binding)=>({
    binding,resource:{buffer,size:binding===6?8:buffer.size}}))})
  const params=new Float32Array(16)
  // Queue before submitting the associated command buffer. All substeps
  // in one submission use this single external input sample.
  function drive({gravity=options.gravity??[0,-9.81,0],floor=origin[1]-1000,penalty=3500,
    friction=.45,epsilon=.02,probe=[...origin,0],shortening=0,payload=0,antagonist=0}={}){
    params.set(gravity);params[3]=dt
    params.set([floor-origin[1],penalty,friction,epsilon],4)
    params.set([probe[0]-origin[0],probe[1]-origin[1],probe[2]-origin[2],probe[3]],8);params[12]=shortening;params[13]=payload;params[14]=antagonist
    if(!params.every(Number.isFinite)||gravity.length!==3||probe.length!==4||probe[3]<0||
      epsilon<=0||friction<0||penalty<0||shortening<0||shortening>=1||payload<0||
      antagonist<0||antagonist>=1)throw Error('Invalid VBD drive')
    device.queue.writeBuffer(buffers[5],0,params)
  }
  drive()
  // Stage a different probe centre and radius per substep, even when
  // several steps share a command buffer. Source is four packed floats.
  function encodeProbe(encoder,source,byteOffset=0){
    encoder.copyBufferToBuffer(source,byteOffset,buffers[5],32,16)
  }
  function encode(encoder,steps=1,driveBuffer=null){
    // A sensor kernel can override shortening, leaving all positions and
    // mechanical history in place. A pair consumes two adjacent f32s.
    if(driveBuffer)encoder.copyBufferToBuffer(driveBuffer,0,buffers[5],48,4)
    if(pair&&driveBuffer)encoder.copyBufferToBuffer(driveBuffer,4,buffers[5],56,4)
    const pass=encoder.beginComputePass()
    const count=Math.ceil(n/64)
    pass.setBindGroup(0,group,[0])
    for(let t=0;t<steps;t++){
      if(avbd){pass.setPipeline(pipeline.warm);pass.dispatchWorkgroups(groups)}
      pass.setPipeline(pipeline.predict);pass.dispatchWorkgroups(count)
      if(fused){
        pass.setPipeline(pipeline.island);pass.dispatchWorkgroups(1)
      }else for(let k=0;k<iterations;k++){
        pass.setPipeline(pipeline.relax)
        for(let c=0;c<colors.length;c++){
          pass.setBindGroup(0,group,[c*align])
          pass.dispatchWorkgroups(colors[c].length)
        }
        if(spectralRadius){
          pass.setPipeline(pipeline.accelerate)
          pass.setBindGroup(0,group,[(colors.length+k)*align])
          pass.dispatchWorkgroups(count)
        }
        if(hinge){pass.setPipeline(pipeline.hingeSweep);pass.dispatchWorkgroups(1)}
        if(avbd){pass.setPipeline(pipeline.dual);pass.dispatchWorkgroups(groups)}
      }
      pass.setPipeline(pipeline.finish);pass.dispatchWorkgroups(count)
    }
    pass.end()
  }
  return {origin,positions:buffers[0],history:buffers[1],colors,mass,volume,dt,iterations,fused,drive,encode,encodeProbe,
    hinge:hinge?buffers[hingeSlot]:null,
    // Rotate world gravity into the local frame of a moving support.
    encodeGravity(encoder,source,offset=0){
      encoder.copyBufferToBuffer(source,offset,buffers[5],0,12)
    },
    launchBall(ball){
      if(!pair)throw Error('Free ball requires a paired hinge')
      device.queue.writeBuffer(buffers[hingeSlot],4*ballOffset,launchState(ball))
    },
    reset(){
      device.queue.writeBuffer(buffers[0],0,vertices)
      device.queue.writeBuffer(buffers[1],0,history)
      if(avbd)device.queue.writeBuffer(buffers[7],0,data[7])
      if(contacts)device.queue.writeBuffer(buffers[8],0,data[8])
      if(hinge)device.queue.writeBuffer(buffers[hingeSlot],0,hinge)
    },
    destroy(){for(const b of buffers)b.destroy()}}
}
