import { Scene } from 'three'
import { anaWorld } from '../worlds/ana.js'
import { site } from './room.js'
import { layers } from './view.js'

export async function openStudio(canvas,room,status,fail,policy,lab) {
  if (!navigator.gpu) throw Error('WebGPU is unavailable. Open this page in a WebGPU browser over HTTPS.')
  const adapter=await navigator.gpu.requestAdapter()
  if(!adapter) throw Error('No WebGPU adapter. Check that hardware acceleration is enabled.')
  const device=await adapter.requestDevice()
  device.addEventListener('uncapturederror',e=>fail(e.error.message))
  device.lost.then(info=>fail('Graphics device lost. '+info.message))
  const format=navigator.gpu.getPreferredCanvasFormat(), context=canvas.getContext('webgpu')
  context.configure({device,format,alphaMode:'opaque',usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC|GPUTextureUsage.TEXTURE_BINDING})
  const route={policy,lab,site:site(room),plain:true, onFault:fail}
  const world={scene:new Scene(),time:0,revision:0,animate:fn=>world.update=fn,cleanup:fn=>window.addEventListener('pagehide',e=>{ if(!e.persisted) fn() })}
  const q=new URLSearchParams({do:'push',view:'whole',drill:'balance'})
  status('Assembling Ana')
  await anaWorld(canvas,{device,format,context},q,route,world)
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
    await ana.layers.inspect(name)
    const parts=layers(name,levels)
    world.personLook=parts?{ana:parts}:null
    await route.layersReady()
    if(route.stats.layersError) throw Error(route.stats.layersError)
  }
  let activation
  world.cleanup(()=>activation?.close())
  async function render(view, spread, capture, showActivation, overlay) {
    if(showActivation && spread==null && !activation){
      const {activationMap}=await import('./activation.js')
      activation=await activationMap(device,format,state,ana.light.frame)
    }
    route.drawActivation=showActivation && spread==null ? activation.draw : null
    const tick=state.physicsTick
    room.inspect=spread!=null
    ana.layers.explode(spread??0)
    route.render(view)
    if (room.inspect && state.physicsTick!==tick) throw Error('Motion advanced during inspection')
    if(capture && overlay){
      const shot=document.createElement('canvas')
      // Match docked and overlaid panes even when WebGPU renders at a lower resolution.
      const area=canvas.parentElement.getBoundingClientRect()
      const scale=canvas.width/canvas.getBoundingClientRect().width
      shot.width=Math.round(area.width*scale)
      shot.height=Math.round(area.height*scale)
      const ctx=shot.getContext('2d')
      for(const pane of [canvas,overlay]){
        const rect=pane.getBoundingClientRect()
        const x=Math.round((rect.left-area.left)*scale),y=Math.round((rect.top-area.top)*scale)
        ctx.globalAlpha=Number(getComputedStyle(pane).opacity)
        ctx.drawImage(pane,x,y,Math.round((rect.right-area.left)*scale)-x,Math.round((rect.bottom-area.top)*scale)-y)
      }
      shot.toBlob(capture,'image/png')
    }else if(capture) canvas.toBlob(capture,'image/png')
    await device.queue.onSubmittedWorkDone()
  }
  return {ana,state,world,device,route,setting,restart,motion,setLayers,render,
    software:adapter.info?.isFallbackAdapter || adapter.info?.architecture==='swiftshader'}
}
