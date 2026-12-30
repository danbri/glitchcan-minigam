// Extract rings of the moving zero set directly in the vertex shader.
// Only triangle connectivity is static. Use the normal compositor, depth,
// cuts, MSAA and (when provided) the same field for the light pass.
import { seenWGSL } from '../characters/skin-shell.js'
import { projectionWGSL } from '../planet-light.js'

export async function sweepSurface({device,light,asset},{wgsl,layout,targets},
  {label,rings,sides,count,code,buffers,uniform=-1,shadow}) {
  const index=[]
  for(let y=0;y<rings;y++)for(let x=0;x<sides;x++){
    const a=y*(sides+1)+x,b=a+sides+1
    index.push(a,b,a+1,a+1,b,b+1)
  }
  const mesh=asset(label+' · triangles',new Uint16Array(index),GPUBufferUsage.INDEX)
  const links=device.createBindGroupLayout({entries:buffers.map((_,binding)=>({
    binding,visibility:GPUShaderStage.VERTEX,buffer:{type:binding===uniform?'uniform':'read-only-storage'}}))})
  const group=device.createBindGroup({layout:links,entries:buffers.map((buffer,binding)=>({binding,resource:{buffer}}))})
  const empty=device.createBindGroupLayout({entries:[]}), blank=device.createBindGroup({layout:empty,entries:[]})
  const view=light.wgsl+(/fn project\(/.test(light.wgsl)?'':projectionWGSL)+wgsl+seenWGSL(true)
  async function build(source,cast){
    const module=device.createShaderModule({label,code:source})
    const error=(await module.getCompilationInfo()).messages.find(m=>m.type==='error')
    if(error)throw Error(label+' '+error.lineNum+': '+error.message)
    const bindGroupLayouts=cast?[light.shadowLayout,links]:[light.layout,links,empty,layout]
    return device.createRenderPipelineAsync({label:label+(cast?' · shadow':''),
      layout:device.createPipelineLayout({bindGroupLayouts}),
      vertex:{module,entryPoint:'fibreVertex'},
      fragment:cast?undefined:{module,entryPoint:'fibreFragment',targets},
      multisample:{count:cast?1:4},
      depthStencil:{format:'depth32float',depthWriteEnabled:true,depthCompare:cast?'less':'greater'}})
  }
  const [pipe,cast]=await Promise.all([build(view+code,false),shadow&&build(light.shadowWgsl+shadow,true)])
  function paint(pass,table,shadow){
    pass.setPipeline(shadow?cast:pipe)
    pass.setBindGroup(0,shadow?light.shadowBindGroup:light.bindGroup)
    pass.setBindGroup(1,group)
    if(!shadow){pass.setBindGroup(2,blank);pass.setBindGroup(3,table)}
    pass.setIndexBuffer(mesh,'uint16')
    pass.drawIndexed(index.length,count)
  }
  return {
    draw(pass,table){paint(pass,table,false)},
    shadow(pass){if(cast)paint(pass,null,true)},
    close(){mesh.destroy()}
  }
}
