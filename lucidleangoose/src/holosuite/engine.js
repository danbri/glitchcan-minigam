import { Scene } from 'three'
import { anaWorld } from '../worlds/ana.js'
import { site } from './room.js'
import { layers, separatedViews } from './view.js'

export async function openStudio(canvas,room,status,fail) {
  if (!navigator.gpu) throw Error('WebGPU is unavailable. Open this page in a WebGPU browser over HTTPS.')
  const adapter=await navigator.gpu.requestAdapter()
  if(!adapter) throw Error('No WebGPU adapter. Check that hardware acceleration is enabled.')
  const device=await adapter.requestDevice()
  device.addEventListener('uncapturederror',e=>fail(e.error.message))
  device.lost.then(info=>fail('Graphics device lost. '+info.message))
  const format=navigator.gpu.getPreferredCanvasFormat(), context=canvas.getContext('webgpu')
  context.configure({device,format,alphaMode:'opaque',usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC|GPUTextureUsage.TEXTURE_BINDING})
  let destination
  const output={getCurrentTexture:()=>destination ?? context.getCurrentTexture()}
  const route={site:site(room),plain:true, onFault:fail}
  const world={scene:new Scene(),time:0,revision:0,animate:fn=>world.update=fn,cleanup:fn=>window.addEventListener('pagehide',e=>{ if(!e.persisted) fn() })}
  const q=new URLSearchParams({do:'push',view:'whole',drill:'balance'})
  status('Assembling Ana')
  await anaWorld(canvas,{device,format,context:output},q,route,world)
  const ana=route.ana
  status('Binding tissue')
  if(!await ana.layers.softly) throw Error('Tissue could not be loaded')
  await route.layersReady()
  const state=ana.state
  function setting(id,value) {
    const control=state.settings.find(o=>o.id===id)
    if (!control) throw Error('No such control '+id)
    if (control.run) control.run()
    else control.set(value)
  }
  function restart(){state.actions.find(a=>a.id==='again').run()}
  async function motion(name) {
    const next=['dance','hands','face'].includes(name)?name:'push'
    const hill=!!state.terrain
    if (next!==state.name) await ana.change(next)
    if(next==='push') setting('drill',name)
    if(hill && !['sprint','trail'].includes(name)) restart()
  }
  async function setLayers(name,levels) {
    const parts=layers(name,levels)
    world.personLook=parts?{ana:parts}:null
    await route.layersReady()
    if(route.stats.layersError) throw Error(route.stats.layersError)
  }
  const separate = createExploder(device, format)
  async function render(view, spread, capture, layer) {
    if (spread) {
      const tick=state.physicsTick
      room.inspect=true
      try {
        const sets=separatedViews(layer)
        for (let i=0;i<3;i++) {
          await setLayers(sets[i])
          room.isolate=i>0
          destination=separate.target(canvas,i)
          const eye=view.eye.slice()
          eye[2]+=(i-1)*spread
          const depth=route.render({...view,eye})
          separate.depth(depth,i)
        }
        if (state.physicsTick!==tick) throw Error('Motion advanced during layer separation')
        separate.draw(context.getCurrentTexture())
      } finally {
        destination=null
        room.isolate=false
        room.inspect=false
      }
    } else {
      separate.clear()
      route.render(view)
    }
    if(capture) canvas.toBlob(capture,'image/png')
    await device.queue.onSubmittedWorkDone()
  }
  return {ana,state,world,device,route,setting,restart,motion,setLayers,render,
    software:adapter.info?.isFallbackAdapter || adapter.info?.architecture==='swiftshader'}
}

// Separate complete render layers in world Z. The same camera, projection,
// rig and joint state are used for all passes. Reversed depth selects the
// nearest layer on overlap, including when orbiting behind the subject.
function createExploder(device,format) {
  const images=[],depths=[]
  let pipeline
  function clear() {
    for(const t of [...images,...depths]) t.destroy()
    images.length=depths.length=0
  }
  return {
    clear,
    target({width,height},i) {
      if(images[0]?.width!==width || images[0]?.height!==height) {
        clear()
        const T=GPUTextureUsage
        for(let j=0;j<3;j++) {
          images.push(device.createTexture({size:[width,height],format,usage:T.RENDER_ATTACHMENT|T.TEXTURE_BINDING}))
          depths.push(device.createTexture({size:[width,height],format:'depth32float',usage:T.COPY_DST|T.TEXTURE_BINDING}))
        }
      }
      return images[i]
    },
    depth(texture,i) {
      const cmd=device.createCommandEncoder()
      cmd.copyTextureToTexture({texture},{texture:depths[i]},[texture.width,texture.height])
      device.queue.submit([cmd.finish()])
    },
    draw(target) {
      if(!pipeline) {
        const module=device.createShaderModule({code:`
          @group(0) @binding(0) var a:texture_2d<f32>;
          @group(0) @binding(1) var b:texture_2d<f32>;
          @group(0) @binding(2) var c:texture_2d<f32>;
          @group(0) @binding(3) var za:texture_depth_2d;
          @group(0) @binding(4) var zb:texture_depth_2d;
          @group(0) @binding(5) var zc:texture_depth_2d;
          @vertex fn vs(@builtin(vertex_index) i:u32)->@builtin(position) vec4f {
            return vec4f(2.*vec2f(f32((i<<1u)&2u),f32(i&2u))-1.,0.,1.);
          }
          @fragment fn fs(@builtin(position) q:vec4f)->@location(0) vec4f {
            let p=vec2i(q.xy);
            let x=textureLoad(za,p,0);let y=textureLoad(zb,p,0);let z=textureLoad(zc,p,0);
            if (z>max(x,y)) {return textureLoad(c,p,0);}
            if (y>x) {return textureLoad(b,p,0);}
            return textureLoad(a,p,0);
          }`})
        pipeline=device.createRenderPipeline({layout:'auto',vertex:{module,entryPoint:'vs'},fragment:{module,entryPoint:'fs',targets:[{format}]}})
      }
      const cmd=device.createCommandEncoder()
      const pass=cmd.beginRenderPass({colorAttachments:[{view:target.createView(),loadOp:'clear',storeOp:'store'}]})
      pass.setPipeline(pipeline)
      pass.setBindGroup(0,device.createBindGroup({layout:pipeline.getBindGroupLayout(0),
        entries:[...images,...depths].map((t,binding)=>({binding,resource:t.createView()}))}))
      pass.draw(3);pass.end();device.queue.submit([cmd.finish()])
    },
  }
}
