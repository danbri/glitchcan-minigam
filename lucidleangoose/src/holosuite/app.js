import './suite.css'
import { interventions } from './interventions.js'
import { balanceLab, drawLevels } from './balance.js'
import { secondsPerTick } from '../engine/ana/anatomy-gpu.js'
import { selectPolicy } from './policies.js'
import { network } from './network.js'
import { features, cells, sensors } from '../engine/ana/ctrnn-gpu.js'
import { corePaths } from '../engine/ana/motor-gpu.js'
import { frameActor, initialLayer, initialActivation, gestures, initialGesture, presetLevels, assemblies } from './view.js'
import { openStudio } from './engine.js'
import { roomState, spawn, clearRoom, capacity } from './room.js'
import { shell, panel, icon, allMoves, groupOf, intentSummary } from './ui.js'

const $=q=>document.querySelector(q)
const suite=$('#suite'), canvas=$('#stage'), room=roomState()
const narrow=matchMedia('(max-width:730px)')
const layer=initialLayer(location.search)
$('#poster').hidden=layer!=='Dressed'
const query=new URLSearchParams(location.search)
const preview=query.get('explode')
const motion=query.get('move')
const inertia=query.get('inertia')!=='0'
const layout=query.get('network')
const study=(query.has('inertia') || query.get('stance')==='1') && !preview && (layer==='Dressed'||layer==='Tets')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let travel=0, prior=null
const state={
  goals:{},goal:'walk',gauges:query.get('levels')==='1',
  overlay:query.get('overlay')==='1',
  layout:['physical','spectral'].includes(layout)?layout:'',
  activation:initialActivation(query), room, elastic:inertia, tab:study?'Body':!preview && layer==='Dressed'?'Motion':'Anatomy', group:'Study', move:'balance', impulse:18, direction:'front', hand:initialGesture(location.search),
  tighten:Math.min(5,Math.max(0,Math.round(Number(query.get('tighten'))||0))),
  recovery:true, strength:100, boot:'0', limp:false, wear:'studio',
  floor:'0', wind:0, bearing:0, water:0, grid:true, hilly:false, fixed:'0', mass:6,
  layer, levels:{}, explode:false, mood:'', moods:{}, spread:0, assembly:Object.hasOwn(assemblies,preview)?preview:'Assembly',
}
let inspector,studio, running=false, rate=1, single=0, capture=false, orbit=false, last=0
let dirty=true, ready=false, active=false, changed=false, noteTimer, stopped=false
let yaw=-.57, pitch=.16, zoom=1, pan=0, lift=0, view='body', resume=false
let windTick=0, lastSample=-1
const history=[], actions=[]
const title=s=>$('#loading b').textContent=s
const button=name=>$('[data-action="'+name+'"]')
const mark=(id,on)=>button(id).setAttribute('aria-pressed',String(on))
$('#ui').innerHTML=shell()
const gauges=document.createElement('canvas')
gauges.id='spirit'; gauges.hidden=true
$('#viewer').append(gauges)
const interactive=query.get('lab')==='1'
let pendingTrial,overlay,inspectorEvents
const lab=balanceLab(input=>new Promise((resolve,reject)=>{
  if(!ready||stopped||document.hidden)return reject(Error('Open the live room in the foreground first'))
  if(pendingTrial)return reject(Error('Another trial command is pending'))
  pendingTrial={input,resolve,reject}
  dirty=true
}),undefined,interactive?(input,row)=>overlay.inspect(input,row):undefined)
if(interactive)window.holosuite=lab.consoleAPI

function signalEdits(){
  state.modified=overlay.modified
  $('#ppo').previousElementSibling.textContent=state.weights+(state.modified?' *':'')
  inspectorEvents?.abort()
  inspector=null
  refresh()
}
async function intervene({action,input,tick,direction,newtonSeconds}){
  if(action==='edit')studio.state.edit(input)
  else if(action==='push'){
    studio.ana.push(newtonSeconds,dir[direction])
    windTick=studio.state.physicsTick+24
    return
  }else{
    if(room.objects.length)throw Error('Restart without objects to rewind')
    const restored=await studio.state.rewind(tick)
    playback(false)
    single=0
    resetData()
    Object.assign(state,restored)
    room.time=tick*secondsPerTick(studio.state.supportScale)
    if(overlay.weather){
      const {wind,bearing,next}=overlay.weather
      Object.assign(room,{wind,bearing})
      windTick=tick?next:0
    }
    studio.ana.advance(0)
    updateURL()
  }
  signalEdits()
}
function cancelTrial(){
  pendingTrial?.reject(Error('Trial interrupted'))
  pendingTrial=null
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelTrial()})
window.addEventListener('pagehide',e=>{cancelTrial();if(!e.persisted)lab.close()})
function applySurfaceScale(){
  studio.ana.layers.soft.gpu.setSurfaceScale(1-state.tighten/100)
}
async function applyTrial(input){
  playback(input.action==='play')
  single=0
  if(input.levels!==undefined)state.gauges=input.levels
  if(input.activation!==undefined)state.activation=input.activation
  if(input.layer!==undefined)await click('layer',input.layer)
  if(input.cues!==undefined){
    state.goals={...input.cues}
    studio.state.direct(state.goals)
  }
  if(input.strengthPercent!==undefined){
    state.strength=input.strengthPercent
    studio.setting('strength',state.strength/100)
  }
  if(input.surfaceShorteningPercent!==undefined){
    state.tighten=input.surfaceShorteningPercent
    applySurfaceScale()
  }
  if(input.limp!==undefined){
    state.limp=input.limp
    studio.setting('limp',state.limp)
  }
  if(input.action==='restart')restart()
  const display=input.levels!==undefined||input.activation!==undefined||input.surfaceShorteningPercent!==undefined
  if(display)updateURL()
  if(display||input.strengthPercent!==undefined||input.limp!==undefined||input.cues!==undefined)refresh()
}
const measurements=$('#metrics')
suite.classList.toggle('closed',narrow.matches && !study)
function preset() {
  state.custom=false
  state.levels=presetLevels(state.layer)
}
function levels() {
  if(!state.custom)return {}
  return Object.fromEntries(Object.entries(state.levels).map(([k,v])=>[k,v/100]))
}
function refresh(reset=false) {
  const el=$('#panel'),old=el.scrollTop
  el.innerHTML=panel(state)
  if(state.tab==='Body')el.querySelector('.body').prepend(measurements)
  else $('.telemetry').append(measurements)
  el.scrollTop=reset?0:old
  for(const btn of document.querySelectorAll('nav button')) btn.setAttribute('aria-pressed',String(btn.dataset.val===state.tab && !suite.classList.contains('closed')))
  suite.classList.toggle('network-on',!!state.layout)
  $('#network-bar').hidden=$('#network').hidden=!state.layout
  suite.classList.toggle('network-overlay',!!state.layout&&state.overlay)
  $('#network-layout').value=state.layout+(state.overlay?'-overlay':'')
  for(const b of document.querySelectorAll('header [data-action=network], #panel [data-action=network]'))b.setAttribute('aria-pressed',String(!!state.layout))
  mark('surface',state.layer==='Skin')
  const destination=state.layer==='Skin'?comparison:'Skin'
  const surface=button('surface')
  surface.querySelector('span').textContent=destination
  surface.title='Show '+destination+' (S)'
  surface.setAttribute('aria-label',surface.title)
  mark('explode',state.explode)
  button('explode').querySelector('span').textContent=state.explode?'Join':'Explode'
  button('explode').title=state.explode?'Reassemble':'Explode parts'
  button('explode').setAttribute('aria-label',button('explode').title)
  $('#parts').hidden=!state.explode
  suite.classList.toggle('inspecting',state.explode)
  $('[data-key=assembly]').value=state.assembly
  mark('grid',state.grid);mark('orbit',orbit)
  $('#intent').textContent=state.explode?assemblies[state.assembly]:allMoves[state.move]
  dirty=true
}
function notify(s) {
  clearTimeout(noteTimer);$('#message').textContent=s
  noteTimer=setTimeout(()=>$('#message').textContent='',3200)
}
function fail(e) {
  if(stopped)return
  stopped=true;cancelTrial()
  console.error(e)
  $('#live').textContent='Offline'
  $('#viewer').append($('#loading')) // Allow space for the full diagnostic.
  $('#loading').hidden=false
  $('#loading span').hidden=true;$('#device').classList.remove('connected')
  title((e.message??String(e)).slice(0,185))
}
function queue(fn) {
  if(stopped)return
  if(!ready) {notify('Your selection will run when the room is ready.')}
  actions.push(fn); dirty=true
}
function playback(on) {
  running=on;last=0
  button('play').innerHTML=icon(on?'Pause':'Play')
  button('play').title=on?'Pause (Space)':'Play (Space)'
  $('#live').textContent=!ready?'Starting':on?'Live':'Paused'
  dirty=true
}
function resetData() {
  lab.clear()
  history.length=0;windTick=0;lastSample=-1
  room.time=0
}
function home(part=state.explode && state.assembly==='Face'?'face':'body') {
  view=part
  yaw=state.explode?0:part==='hands'?-.22:-.57
  pitch=state.explode?.05:part==='hands'?.35:part==='face'?0:.16
  if(part==='right' || part==='left'){
    // Keep the opposite forearm clear of the raised palm. The usual
    // floor-level orbit limit would snap back on the first touch.
    yaw=part==='right'?-1.25:1.25
    pitch=-.89
  }
  zoom=1;lift=pan=0
  $('[data-key=view]').value=part
  dirty=true
}
function updateURL() {
  const url=new URL(location.href)
  if(state.layout)url.searchParams.set('network',state.layout)
  else url.searchParams.delete('network')
  if(state.layout&&state.overlay)url.searchParams.set('overlay','1')
  else url.searchParams.delete('overlay')
  if(state.move==='balance')url.searchParams.delete('move')
  else url.searchParams.set('move',state.move)
  if(state.move==='hands' && state.hand!=='0')url.searchParams.set('gesture',gestures[state.hand].toLowerCase())
  else url.searchParams.delete('gesture')
  if(state.tighten)url.searchParams.set('tighten',state.tighten)
  else url.searchParams.delete('tighten')
  if(state.gauges)url.searchParams.set('levels','1')
  else url.searchParams.delete('levels')
  url.searchParams.set('activation',state.activation?'1':'0')
  for(const key of ['controller','brain','policy','release','support'])url.searchParams.delete(key)
  if(!state.elastic)url.searchParams.set('inertia','0')
  else url.searchParams.delete('inertia')
  if(!state.explode){
    if(view==='body')url.searchParams.delete('view')
    else url.searchParams.set('view',view)
  }
  url.searchParams.set('layer',state.layer.toLowerCase())
  if(state.explode)url.searchParams.set('explode',state.assembly)
  else url.searchParams.delete('explode')
  window.history.replaceState(window.history.state,'',url)
}
function showSpread(value) {
  state.spread=value
  const slider=$('[data-key=spread]')
  slider.value=Math.round(value)
  slider.style.setProperty('--fill',slider.value+'%')
  slider.parentElement.querySelector('output').textContent=slider.value+'%'
}
async function inspect(){
  prior={view,yaw,pitch,zoom,pan,lift}
  resume=running
  playback(false)
  title('Preparing anatomical fields')
  $('#loading').hidden=false
  await studio.setLayers(state.assembly)
  state.explode=true
  showSpread(reduced.matches?100:0)
  travel=reduced.matches?0:1
  home()
  if(narrow.matches)suite.classList.add('closed')
  updateURL()
  refresh()
}
async function layersOff() {
  if (!state.explode) return
  state.explode=false
  travel=0
  showSpread(0)
  await studio.setLayers(state.layer,levels())
  view=prior.view
  yaw=prior.yaw
  pitch=prior.pitch
  zoom=prior.zoom
  pan=prior.pan
  lift=prior.lift
  $('[data-key=view]').value=view
  updateURL()
  playback(resume)
}
async function move(id) {
  await layersOff()
  await studio.motion(id)
  state.goals={}
  studio.state.direct()
  state.move=id; state.group=groupOf(id)
  state.hilly=!!studio.state.terrain
  if (id==='hands') studio.setting('pose',state.hand)
  if (id==='face') {
    const ctl=studio.state.settings.find(o=>o.id==='expression')
    state.moods=Object.fromEntries(ctl.choices);state.mood=ctl.get()
  }
  if (state.hilly || studio.state.physicsTick===0) resetData()
  home(id==='hands'?'hands':id==='face'?'face':'body')
  updateURL()
  if(narrow.matches) suite.classList.add('closed')
  playback(true);refresh()
}
function restart() {
  studio.restart();resetData()
  clearRoom(room);refresh()
}
const dir={front:[-1,0],back:[1,0],left:[0,1],right:[0,-1]}
function impulse(amount,way) {
  studio.ana.push(amount,way)
  windTick=studio.state.physicsTick+24
  playback(true)
}
let comparison='Tets'
async function click(action,v) {
  if(action==='surface')return click('layer',state.layer==='Skin'?comparison:'Skin')
  if (['hand','kick','boot','reroll','defaults','wear'].includes(action)) await layersOff()
  switch(action) {
    case 'play':if(state.explode){await layersOff();playback(true)}else playback(!running);break
    case 'step':await layersOff();playback(false);single++;break
    case 'restart':await layersOff();restart();home();break
    case 'move':await move(v);return
    case 'hand':state.hand=v;studio.setting('pose',v);updateURL();playback(true);break
    case 'push':await layersOff();impulse(state.impulse,dir[state.direction]);notify('Push · '+state.impulse+' N·s');break
    case 'trial':{
      await layersOff()
      restart()
      // Deliver the same external impulse as Apply push at the exact
      // benchmark boundary even if a frame spans several physics ticks.
      studio.state.push(state.impulse,dir[state.direction],120)
      windTick=144
      if(narrow.matches)suite.classList.add('closed')
      playback(true)
      break
    }
    case 'gust':await layersOff();impulse(28,[Math.cos(room.bearing),Math.sin(room.bearing)]);notify('Gust · 28 N·s');break
    case 'terrain':await move(state.hilly?'balance':'trail');break
    case 'reroll':studio.setting('course');resetData();playback(true);break
    case 'floor':state.floor=v;room.floor=+v;break
    case 'boot':state.boot=v;studio.setting('boot',v);resetData();break
    case 'wear':
      state.wear=v
      await studio.ana.dress(v==='linen'?{shirt:'linen',trousers:'jeans',shoes:'boots'}:{shirt:'navy',trousers:'brown',shoes:'black'})
      break
    case 'defaults':
      Object.assign(state,{tighten:0,elastic:true,boot:'0',strength:100,recovery:true,limp:false,wear:'studio'})
      applySurfaceScale()
      studio.setting('elastic',true);updateURL()
      studio.setting('strength',1);studio.setting('limp',false);studio.setting('recovery',true);studio.setting('boot','0')
      resetData();await click('wear','studio');break
    case 'layer':case 'restore':
      await layersOff()
      if(v==='Skin' && state.layer!=='Skin')comparison=state.layer
      if(v)state.layer=v
      preset()
      await studio.setLayers(state.layer)
      if(v)updateURL()
      break
    case 'explode':case 'inspect':case 'return':
      if(!state.explode)await inspect()
      else if(reduced.matches || state.spread===0)await layersOff()
      else travel=-1
      break
    case 'capture':capture=true;break
    case 'add':
      if(room.objects.length>=capacity) { notify('Eight spheres in use. Clear objects to start again.'); return }
      await layersOff()
      spawn(room,state.mass,state.fixed==='1',studio.ana.pivot('body'))
      playback(true);break
    case 'clear':clearRoom(room);break
    case 'reset-lab':studio.state.edit({reset:true});signalEdits();return
    case 'release':state.goals={};studio.state.direct();break
    case 'select':room.selected=+v;break
    case 'kick':room.kick=[-5,13,-5,room.selected];playback(true);break
  }
  refresh()
}
function action(id,v) {
  switch(id) {
    case 'layout':case 'network':
      state.overlay=!!v?.endsWith('-overlay')
      state.layout=v?.split('-')[0]??(state.layout?'':'spectral')
      if(state.layout && narrow.matches)suite.classList.add('closed')
      updateURL();refresh();return
    case 'tab':suite.classList.toggle('closed',state.tab===v&&!suite.classList.contains('closed'));state.tab=v;refresh(true);return
    case 'menu':suite.classList.toggle('closed');refresh();return
    case 'help':$('#guide').showModal();return
    case 'close':$('#guide').close();return
    case 'full':{
      const expand=!suite.classList.contains('expanded')
      expandView(expand)
      if(!expand && document.fullscreenElement)document.exitFullscreen()
      else if(expand && document.fullscreenEnabled)suite.requestFullscreen().catch(()=>{})
      return
    }
    case 'group':case 'fixed':case 'direction':state[id]=v;refresh();return
    case 'rate':rate=rate===1?.25:rate===.25?.5:1;$('#rate').textContent=rate+'×';return
    case 'orbit':orbit=!orbit;mark('orbit',orbit);break
    case 'grid':state.grid=!state.grid;room.grid=+state.grid;refresh();break
    case 'home':home();break
    case 'closer':scale(1.18);break
    case 'farther':scale(1/1.18);break
    default:queue(()=>click(id,v))
  }
  dirty=true
}
function update(el) {
  const k=el.dataset.key
  if(!k)return
  const v=el.type==='checkbox'?el.checked:el.type==='range'?+el.value:el.value
  if(el.type==='range') {
    el.style.setProperty('--fill',100*(v-el.min)/(el.max-el.min)+'%')
    el.parentElement.querySelector('output').textContent=v+el.dataset.unit
  }
  if(k==='view'){home(v);updateURL();return}
  if(k==='goal'){state.goal=v;refresh();return}
  if(k==='goalLevel'){
    state.goals[state.goal]=v/100
    studio.state.direct(state.goals)
    $('#goal-summary').textContent=intentSummary(state.goals)
    dirty=true
    return
  }
  if(k==='spread'){travel=0;showSpread(v);dirty=true;return}
  if(k==='assembly'){
    queue(async()=>{
      if(!state.explode)return
      const frameFace=v==='Face'||state.assembly==='Face'
      state.assembly=v
      if(frameFace)home()
      await studio.setLayers(v)
      updateURL()
      refresh()
    })
    return
  }
  if(k.startsWith('layer-')) {
    state.levels[k.slice(6)]=v
    state.custom=true;changed=true
  } else {
    state[k]=v
    if(k==='elastic')queue(()=>{
      studio.setting('elastic',v)
      resetData()
      updateURL()
      refresh()
    })
    if(k==='tighten')queue(()=>{
      applySurfaceScale()
      updateURL()
    })
    if(k==='activation'||k==='gauges'){updateURL();refresh()}
    if(k==='grid') { room.grid=+v;mark('grid',v) }
    if(k==='water')room.water=v/100
    if(k==='wind')room.wind=v
    if(k==='bearing')room.bearing=v*Math.PI/180
    if(['limp','recovery','strength','mood'].includes(k))queue(()=>studio.setting(k==='mood'?'expression':k,k==='strength'?v/100:v))
  }
  dirty=true
}
$('#network-layout').onchange=e=>action('layout',e.target.value)
$('#ui').addEventListener('click',e=>{
  const b=e.target.closest('button[data-action]')
  if(b)action(b.dataset.action,b.dataset.val)
})
$('#ui').addEventListener('input',e=>update(e.target))
function expandView(expanded){
  suite.classList.toggle('expanded',expanded)
  const b=button('full')
  b.innerHTML=icon(expanded?'Minimize':'Maximize')+(expanded?'Show controls':'')
  b.title=expanded?'Show controls':'Expand view'
  b.setAttribute('aria-label',b.title)
  dirty=true
}
document.addEventListener('fullscreenchange',()=>expandView(!!document.fullscreenElement))
window.addEventListener('keydown',e=>{
  if(e.target.matches('input,select,textarea')||document.querySelector('dialog[open]')||e.altKey||e.ctrlKey||e.metaKey)return
  if(e.key==='Escape' && suite.classList.contains('expanded'))expandView(false)
  if(e.key===' '&&e.target.matches('button'))return
  const code={' ':'play','.':'step',f:'home',o:'orbit',r:'restart',g:'grid',p:'push',s:'surface',n:'network'}[e.key.toLowerCase()]
  if(code){e.preventDefault();action(code)}
})
const pointers=new Map()
function scale(f){zoom=Math.max(.25,Math.min(6,zoom*f));dirty=true}
canvas.addEventListener('wheel',e=>{e.preventDefault();scale(Math.exp(-e.deltaY*.001))},{passive:false})
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e)}
canvas.onlostpointercapture=e=>pointers.delete(e.pointerId)
canvas.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return
  const prev=pointers.get(e.pointerId),dx=e.clientX-prev.clientX,dy=e.clientY-prev.clientY
  pointers.set(e.pointerId,e)
  if(e.shiftKey||pointers.size===2) {
    const other=Array.from(pointers.values()).find(p=>p.pointerId!==e.pointerId)
    if(other) {
      const dist=p=>Math.hypot(p.clientX-other.clientX,p.clientY-other.clientY)
      scale(Math.max(1,dist(e))/Math.max(1,dist(prev)))
    }
    const unit=2.2/canvas.clientHeight/zoom/(other?2:1)
    pan-=dx*unit;lift+=dy*unit
  } else {
    const low=view==='right'||view==='left' ? -1.48 : -.15
    yaw+=(e.pointerType==='touch' ? -dx : dx)*.009
    pitch=Math.min(1.48,Math.max(low,pitch+dy*.008))
    orbit=false;mark('orbit',false)
  }
  dirty=true
}
const resize=new ResizeObserver(()=>{dirty=true})
resize.observe($('#viewer'))
resize.observe(canvas)
function save(blob) {
  if(!blob)return notify('Capture unavailable')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob);a.download='holosuite-'+state.move+'-'+studio.state.physicsTick+'.png';a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),5000)
  notify('Image captured')
}
function metrics() {
  const actor=studio.state,t=actor.physicsTick,seconds=t/240
  const pad=x=>String(Math.floor(x)).padStart(2,'0')
  $('#time').textContent=pad(seconds/60)+':'+pad(seconds%60)+'.'+pad(seconds*100%100)
  $('#tick').textContent=t+' ticks'
  if(state.tab==='Body'){
    const status=$('#lab-status')
    if(status)status.textContent=lab.bridge.available?'WebMCP · '+lab.bridge.tools.length+' tools':query.get('lab')==='1'?'DevTools · window.holosuite':'WebMCP unavailable'
    const peak=$('#neural-peak')
    if(peak){
      $('#spine-energy').textContent=actor.spineEnergy.toFixed(3)+' J'
      peak.textContent=actor.neuralPeak.toFixed(3)
      const data=actor.neuralState
      if(!data){
        $('#retina').textContent=$('#sound').textContent='—'
        for(const el of document.querySelectorAll('.neural i')){el.removeAttribute('style');el.title=''}
      }else{
        const read=k=>data[sensors.indexOf(k)].toFixed(2)
        $('#retina').textContent=read('leftPop')+' / '+read('rightPop')
        $('#sound').textContent=read('sound')
        for(let i=0;i<cells;i++){
          const v=data[features+i],bar=$('#cell-'+i)
          bar.style.background=v<0?'#ff8677':'#6af7dc'
          bar.style.opacity=.18+.82*Math.min(1,Math.sqrt(Math.abs(v)))
          bar.title='Central '+(i+1)+' · '+v.toFixed(4)
        }
      }
    }
    const activation=actor.network.activation
    const mean=corePaths.reduce((s,i)=>s+activation[i]**2,0)/corePaths.length
    $('#core-rms').textContent=(100*Math.sqrt(mean)).toFixed(1)+'%'
    for(const i of [0,1]){
      const row=actor.palmMotion?.[i], cell=$('#palm-'+i)
      if(cell)cell.textContent=row ? (row.offset*(i?-1000:1000)).toFixed(2)+' mm' : '—'
    }
  }
  if(state.tab==='Body' && state.elastic){
    for(const [i,row] of (actor.thighMotion??[]).entries()){
      const cell=$('#thigh-'+i)
      if(cell)cell.textContent=(row.offset*1000).toFixed(1)+' mm'
    }
  }
  const m=actor.momentum
  $('#mass').textContent=m.mass.toFixed(1)+' kg'
  $('#velocity').textContent=(Math.hypot(...m.linear)/m.mass).toFixed(2)+' m/s'
  $('#touch').textContent=actor.contacts.length
  $('#live').textContent=actor.fallen?'Fallen':running?'Live':'Paused'
  const a=actor.network.activation, sample=a.reduce((n,v)=>n+v,0)/a.length
  $('#effort').textContent=Math.round(sample*100)+'%'
  if(t!==lastSample){lastSample=t;history.push(sample);if(history.length>180)history.shift()}
  const graph=$('#trace'),g=graph.getContext('2d')
  graph.width=Math.max(1,graph.clientWidth*2);graph.height=88
  g.strokeStyle='#253745';g.lineWidth=1.6
  for(let x=0;x<graph.width;x+=18) {g.beginPath();g.moveTo(x,44);g.lineTo(x,x%90?54:66);g.stroke()}
  g.beginPath();g.strokeStyle='#6ff4d3';g.lineWidth=3
  history.forEach((v,i)=>g.lineTo(graph.width*(1-(history.length-i)/180),80-72*v))
  g.stroke()
}
function fit() {
  const a=canvas.clientWidth/Math.max(1,canvas.clientHeight)
  const k=Math.min(devicePixelRatio,1.6,(studio.software?530:1380)/Math.max(canvas.clientWidth,canvas.clientHeight))
  const w=Math.max(2,Math.round(canvas.clientWidth*k)),h=Math.max(2,Math.round(canvas.clientHeight*k))
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  const opening=state.spread/100
  const distance=view==='right'||view==='left' ? .47/Math.min(1,a) : view==='face' && state.explode ? (.81+1.02*opening)/Math.min(1,a) : view==='body'?Math.max(3.72+opening*1.4,(2.24+opening*2.55)/a):studio.route.far(view,a)
  $('#compass').setAttribute('transform','rotate('+yaw*180/Math.PI+' 36 36)')
  $('#yaw').textContent=Math.round((yaw*180/Math.PI%360+360)%360)+'°'
  return frameActor(studio.ana,view,a,yaw,pitch,distance,zoom,pan,lift)
}
async function frame(now) {
  if(stopped||active)return
  const elapsed=last?Math.max(0,(now-last)/1000):1/60
  const dt=Math.min(.05,elapsed)
  last=now
  if(document.hidden||(!running&&!single&&!dirty&&!orbit&&!travel&&!actions.length)){requestAnimationFrame(frame);return}
  active=true;dirty=false
  let trial=pendingTrial
  try{
    while(ready && actions.length)await actions.shift()()
    if(ready && changed&&!state.explode) {
      changed=false
      await studio.setLayers(state.layer,levels())
    }
    if(travel && canvas.dataset.exploded==='true'){
      const value=state.spread+travel*Math.min(18,elapsed*60)
      showSpread(Math.min(100,Math.max(0,value)))
      if(value>=100)travel=0
      if(value<=0 && travel<0){await layersOff();refresh()}
    }
    if(trial!==pendingTrial)trial=null
    if(trial){
      if(state.explode){
        trial.reject(Error('Reassemble the body before running a trial'))
        trial=pendingTrial=null
      }else if(['edit','rewind','push'].includes(trial.input.action)){
        try{
          trial.at=studio.state.physicsTick
          await intervene(trial.input)
        }catch(error){
          trial.reject(error)
          trial=pendingTrial=null
        }
      }else await applyTrial(trial.input)
    }
    const ticks=trial?.input.action==='step' ? trial.input.ticks??4 : 0
    const t=studio.state.physicsTick
    if(room.wind>0 && (running||ticks) && t>=windTick) {
      // The existing external-force input spreads an impulse over 24 ticks.
      const force=.5*1.225*.68*room.wind**2
      studio.ana.push(.1*force,[Math.cos(room.bearing),Math.sin(room.bearing)])
      windTick=t+24
    }
    // Retain the matching sample when the network is opened while paused.
    studio.state.monitorBrain=true
    const step=ticks?ticks*secondsPerTick(studio.state.supportScale):single?1/60:running?dt*rate:0
    if(single)single--
    if(step>0) {
      if(overlay)overlay.weather={wind:room.wind,bearing:room.bearing,next:windTick}
      await studio.ana.advance(step)
      if(!studio.state.gpu)throw Error('The mechanical simulation stopped.')
      studio.ana.advance(0)
    }
    room.dt=Math.max(0,studio.state.physicsTick-t)/240
    room.time+=room.dt;studio.world.time=room.time
    if(orbit)yaw+=dt*.38
    const spread=state.explode?state.spread/100:null
    const camera=fit()
    if(state.layout){
      if(!inspector){
        inspectorEvents=new AbortController()
        inspector=network($('#network'),$('#node'),canvas,studio,()=>{dirty=true},inspectorEvents.signal)
      }
      inspector(state.layout,camera,state.limp,state.overlay)
    }
    const sampling=state.gauges || lab.bridge.available || query.get('lab')==='1' || trial
    const sample=sampling && lab.record(studio.state,{running,move:state.move,limp:state.limp,
      layer:state.layer,activation:state.activation,activationVisible:state.activation&&!state.explode&&studio.state.physicsTick>0,
      strengthPercent:state.strength,surfaceShorteningPercent:state.tighten,
      cues:{...state.goals},levelsVisible:state.gauges,
      ...(overlay?{modified:overlay.modified,motorInputScale:overlay.snapshot.motorInputScale}:{}),
      wind:room.wind,bootKg:+state.boot,recovery:state.recovery})
    await studio.render(camera,spread,capture?save:null,state.activation,state.layout?$('#network'):null)
    $('#loading').hidden=true
    gauges.hidden=!sample||!sample.levelsVisible||state.explode
    if(!gauges.hidden)drawLevels(gauges,camera,sample)
    if(trial && trial===pendingTrial){
      pendingTrial=null
      if(ticks && sample.tick-t!==ticks)trial.reject(Error('Tick count mismatch at '+sample.tick))
      else if(['push','edit'].includes(trial.input.action))trial.resolve({...sample,effectiveTick:trial.at+1})
      else trial.resolve(sample)
    }
    canvas.dataset.spread=String(Math.round(100*(spread??0)))
    canvas.dataset.assembly=state.explode?state.assembly:''
    canvas.dataset.layer=state.layer
    canvas.dataset.exploded=String(state.explode)
    capture=false
    metrics()
    if(!ready) {
      ready=true
      $('#loading').hidden=true;$('#poster')?.remove()
      $('#device').classList.add('connected')
      playback(!state.explode && !studio.software && !reduced.matches && query.get('paused')!=='1')
    }
  } catch(e){fail(e)}
  finally {active=false}
  if(!stopped)requestAnimationFrame(frame)
}
preset();refresh();playback(false)
selectPolicy($('#ppo'),query).then(async ({current,notice})=>{
  state.round=current.round
  state.weights=current.label
  refresh()
  if(interactive)overlay=interventions(current)
  const result=await openStudio(canvas,room,title,fail,current,overlay)
  if(notice)notify(notice)
  studio=result
  applySurfaceScale()
  studio.setting('elastic',state.elastic)
  if(Object.hasOwn(allMoves,motion)){await move(motion);playback(false)}
  const initialView=query.get('view')
  if(Array.from($('[data-key=view]').options).some(o=>o.value===initialView))home(initialView)
  if(!preview && motion==='hands')updateURL()
  if(preview)await inspect()
  else if(state.layer!=='Dressed') {
    title('Preparing '+state.layer)
    await studio.setLayers(state.layer)
  }
  title('Lighting the room')
  requestAnimationFrame(frame)
}).catch(fail)
