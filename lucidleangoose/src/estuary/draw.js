import { Matrix4,OrthographicCamera,WebGPUCoordinateSystem } from 'three'
import { vertexFormat } from '../engine/characters/resident-cast.js'
import { light } from './light.js'
import { actors } from './hall.js'

export async function drawHall(device,format,sim,assets,picture){
  const module=device.createShaderModule({label:'Estuary · window light',code:light})
  for(const m of (await module.getCompilationInfo()).messages)if(m.type==='error')throw Error('Lighting WGSL '+m.lineNum+' · '+m.message)
  const vp=new Matrix4(),sun=new OrthographicCamera(-7,7,7,-7,.1,33)
  sun.coordinateSystem=WebGPUCoordinateSystem
  sun.position.set(-6,9,-5);sun.lookAt(0,0,0);sun.updateMatrixWorld();sun.updateProjectionMatrix()
  const extent=innerWidth<650?1024:1536, data=new Float32Array(44)
  new Matrix4().multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse).toArray(data,16)
  sun.position.clone().normalize().toArray(data,36)
  const U=GPUBufferUsage,T=GPUTextureUsage
  const frame=device.createBuffer({size:data.byteLength,usage:U.UNIFORM|U.COPY_DST})
  const skin=device.createTexture({size:[picture.width,picture.height],format:'rgba8unorm-srgb',usage:T.TEXTURE_BINDING|T.COPY_DST|T.RENDER_ATTACHMENT})
  device.queue.copyExternalImageToTexture({source:picture},{texture:skin},[picture.width,picture.height]);picture.close()
  // Upload once. The GPU chooses the caption from actual grip/step state.
  const captions=['Waiting','Reaching','Gripping','Releasing','Too low to grasp','Adjusting stance']
  const canvas=document.createElement('canvas')
  canvas.width=360;canvas.height=64*captions.length
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#0a2225';ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.font='600 27px system-ui';ctx.textAlign='center';ctx.fillStyle='#ffda97'
  captions.forEach((text,i)=>ctx.fillText(text,180,42+i*64))
  const labels=device.createTexture({size:[360,canvas.height],format:'rgba8unorm',usage:T.TEXTURE_BINDING|T.COPY_DST|T.RENDER_ATTACHMENT})
  device.queue.copyExternalImageToTexture({source:canvas},{texture:labels},[360,canvas.height])
  const tex=(w,h,format,sampleCount=1)=>device.createTexture({size:[w,h],format,sampleCount,usage:T.RENDER_ATTACHMENT|T.TEXTURE_BINDING})
  const map=tex(extent,extent,'depth24plus')
  const sampler=device.createSampler({minFilter:'linear',magFilter:'linear'})
  const compare=device.createSampler({minFilter:'linear',magFilter:'linear',compare:'less-equal'})
  const pipes=await Promise.all([['shadow'],['surface','paint',format]].map(([entryPoint,pixel,out])=>
    device.createRenderPipelineAsync({layout:'auto',vertex:{module,entryPoint,buffers:[vertexFormat]},
      fragment:pixel?{module,entryPoint:pixel,targets:[{format:out}]}:undefined,
      multisample:{count:pixel==='paint'?4:1},
      depthStencil:{format:'depth24plus',depthCompare:'less',depthWriteEnabled:true,depthBias:pixel?0:2,depthBiasSlopeScale:pixel?0:1.5}
    })))
  const caption=await device.createRenderPipelineAsync({
    layout:'auto',vertex:{module,entryPoint:'labelQuad'},
    fragment:{module,entryPoint:'captionText',targets:[{format}]},
    primitive:{topology:'triangle-strip'},multisample:{count:4},
    depthStencil:{format:'depth24plus',depthCompare:'always',depthWriteEnabled:false}
  })
  const captionGroup=device.createBindGroup({layout:caption.getBindGroupLayout(0),entries:[
    {binding:0,resource:{buffer:frame}},{binding:2,resource:{buffer:sim.cast}},
    {binding:4,resource:sampler},{binding:8,resource:labels.createView()}
  ]})
  function bind(i){
    const entries=[{buffer:frame},{buffer:sim.pose},{buffer:sim.cast},skin.createView(),sampler,map.createView(),compare,{buffer:sim.feet}]
      .slice(0,[3,8][i]).map((resource,binding)=>({binding,resource}))
    return device.createBindGroup({layout:pipes[i].getBindGroupLayout(0),entries})
  }
  const batches=assets.map(({vertices,indices},kind)=>{
    const upload=(a,usage)=>{
      const buffer=device.createBuffer({size:a.byteLength,usage:usage|U.COPY_DST})
      device.queue.writeBuffer(buffer,0,a);return buffer
    }
    const prop=kind===5
    const first=prop?1+actors.length:kind?1+actors.findIndex(a=>a[0]===kind):0
    const count=kind&&!prop?actors.filter(a=>a[0]===kind).length:1
    return {first,count,n:indices.length,v:upload(vertices,U.VERTEX),idx:upload(indices,U.INDEX)}
  })
  let size='',depth,colour
  const sets=[bind(0),bind(1)]
  return (cmd,view,camera,w,h)=>{
    if(size!==w+'x'+h){
      size=w+'x'+h
      for(const a of [depth,colour])a?.destroy()
      depth=tex(w,h,'depth24plus',4);colour=tex(w,h,format,4)
    }
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).toArray(data)
    camera.position.toArray(data,32)
    data.set([w,h,extent,.55/h],40)
    device.queue.writeBuffer(frame,0,data)
    for(let i=0;i<2;i++){
      const pass=cmd.beginRenderPass({label:['Sun','Hall'][i],colorAttachments:i===0?[]:[{
        view:colour.createView(),resolveTarget:view,
        clearValue:[.96,.897,.743,1],loadOp:'clear',storeOp:'discard'
      }],depthStencilAttachment:{view:[map,depth][i].createView(),depthClearValue:1,depthLoadOp:'clear',depthStoreOp:i===0?'store':'discard'}})
      pass.setPipeline(pipes[i]);pass.setBindGroup(0,sets[i])
      for(const {first,count,n,v,idx} of batches){
        pass.setVertexBuffer(0,v);pass.setIndexBuffer(idx,'uint32')
        pass.drawIndexed(n,count,0,0,first)
      }
      if(i===1){
        pass.setPipeline(caption);pass.setBindGroup(0,captionGroup);pass.draw(4)
      }
      pass.end()
    }
  }
}

export async function cachedSpecies(){
  const r=await fetch('wildlife.bin')
  if(!r.ok)throw Error('Missing wildlife surfaces')
  const b=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  let offset=0
  return [0,1,2].map(()=>{
    const [nv,ni]=new Uint32Array(b,offset,2)
    offset+=8
    const vertices=new Uint8Array(b,offset,nv)
    offset+=nv
    const indices=new Uint32Array(b,offset,ni)
    offset+=4*ni
    return {vertices,indices}
  })
}
