import {planetGPU} from '../../../src/engine/planet-gpu.js'
import {driftLots} from '../../../src/worlds/drift-splat-sites.js'
import {bind} from './controls.js'
import {locate,sites,Pilot,landingAt} from './pilot.js'
const canvas=document.querySelector('canvas')
const query=new URLSearchParams(location.search)
const site=locate(query)
const names=['Terrain','Stone','Ice','Tower','Drum','Dome','Spire','Turret','','','Lantern','Trunk']
let gpu,pilot,reading,lastFrame,dirty=true,jumped=true,failed=false,serial=0
const act=fn=>(...args)=>{
  if(!pilot)return
  fn(...args);dirty=true;serial++
}
const ui=bind({title:site.name,sites,
  pick:(x,y)=>{
    if(!lastFrame||!pilot||pilot.view!=='orbit')return
    const box=canvas.getBoundingClientRect()
    const point=landingAt(site,lastFrame,(x-box.left)*canvas.width/box.width,
      (y-box.top)*canvas.height/box.height,canvas.width,canvas.height)
    if(!point)return
    location.search=new URLSearchParams({lat:point.lat.toFixed(8),lon:point.lon.toFixed(8),tour:'1'})
  },
  jump:act(view=>{pilot.jump(view);jumped=true}),
  tour:act(()=>{if(pilot.run)pilot.run.pause(!pilot.run.paused);else {pilot.tour();jumped=true}}),
  takeover:act(()=>pilot.stop()),
  turn:act((x,y)=>pilot.turn(x,y)),
  move:act((...args)=>pilot.move(...args,reading))
})
function fail(e){
  failed=true
  console.error(e);ui.fail(e)
}
let clock=0,scale=1
function resize(){
  const ratio=Math.min(devicePixelRatio,Math.sqrt(1600000/(innerWidth*innerHeight)))*scale
  const w=Math.floor(innerWidth*ratio),h=Math.floor(innerHeight*ratio)
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
}
async function draw(){
  const token=serial
  const pose=pilot.frame()
  const from=jumped?pose.eye:lastFrame.eye
  const probe=await gpu.sense(pose,from)
  if(token!==serial)return
  if(!jumped&&probe.blocked){
    pilot.stop()
    pilot.eye.fromArray(from)
    pilot.target.copy(pilot.eye).add(pilot.eye.clone().fromArray(pose.fw))
  }else{
    reading=probe;lastFrame=pose
  }
  jumped=false
  gpu.render(lastFrame,reading.altitude)
  const sense=reading.object===15?'Clear ahead':(names[reading.object]||'Surface')+' · '+reading.range.toFixed(2)+' m'
  ui.update({mode:!pilot.run?'free':pilot.run.paused?'paused':'tour',view:pilot.view,altitude:reading.altitude,sense})
}
async function tick(now){
  if(failed)return
  const dt=Math.min(.12,Math.max(0,(now-clock)/1000))
  clock=now
  ui.poll(dt)
  if(pilot.run&&!pilot.run.paused){pilot.update(dt);dirty=true}
  if(dirty){
    if(gpu.stats.frames>2&&dt>.049)scale=Math.max(.62,scale-.03)
    if(dt<.019)scale=Math.min(1,scale+.01)
    dirty=false;resize()
    await draw()
  }
  requestAnimationFrame(t=>tick(t).catch(fail))
}
async function main(){
  gpu=await planetGPU(canvas,site,site.mode===3?driftLots():[],fail)
  const first={eye:[0,2,0],fw:[0,0,-1],rt:[1,0,0],up:[0,1,0]}
  await gpu.sense(first,first.eye,true)
  reading=await gpu.sense(first)
  pilot=new Pilot(site,reading)
  pilot.jump(query.get('view')||'land')
  if(query.get('tour')==='1')pilot.tour()
  window.onresize=()=>dirty=true
  window.atlas={site,pilot,gpu,get reading(){return reading},jump:act(name=>{pilot.jump(name);jumped=true}),redraw(){dirty=true}}
  await tick(performance.now())
}
main().catch(fail)
