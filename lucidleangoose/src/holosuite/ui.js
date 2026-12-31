import { views, assemblies, gestures } from './view.js'
import { cells } from '../engine/ana/ctrnn-gpu.js'
import { standingDefaults, standingLimits } from '../engine/ana/motor-gpu.js'
import { linkCount, jointCount, muscleCount } from '../engine/ana/anatomy-gpu.js'
import {
  createElement, BrainCircuit, PersonStanding, Layers3, Box, Wind, SlidersHorizontal,
  Camera, Maximize, Minimize, Play, Pause, StepForward, RotateCcw, Focus,
  ChevronDown, Plus, Minus, Orbit, Cuboid, Eye, Grid2X2, Move3d, Zap,
  Activity, ArrowUpRight, Check, X, PanelLeft, BicepsFlexed, CircleHelp,
  Footprints, Waves, Crosshair, MoveHorizontal, Trash2, Snowflake, Home, ChevronRight,
} from 'lucide'

const glyphs={BrainCircuit,PersonStanding,Layers3,Box,Wind,SlidersHorizontal,Camera,Maximize,Minimize,Play,Pause,StepForward,
  RotateCcw,Focus,ChevronDown,Plus,Minus,Orbit,Cuboid,Eye,Grid2X2,Move3d,Zap,Activity,ArrowUpRight,Check,X,
  PanelLeft,BicepsFlexed,CircleHelp,Footprints,Waves,Crosshair,MoveHorizontal,Trash2,Snowflake,Home,ChevronRight}
export const icon=name=>createElement(glyphs[name],{width:18,height:18,'stroke-width':1.7,'aria-hidden':true}).outerHTML
const tabs={Motion:'PersonStanding',Anatomy:'Layers3',Room:'Wind',Objects:'Box',Body:'SlidersHorizontal'}
const library={
  Study:{balance:'Balance',star:'Star stretch',reach:'Reach',chair:'Chair squat',flow:'Stretch flow',hands:'Hands'},
  Travel:{walk:'Walk',trail:'Hill walk',sprint:'Walk to run',run:'Run'},
  Action:{dance:'Dance',box:'Shadowbox',fall:'Fall',rise:'Get up',circuit:'Circuit',face:'Expression'},
}
// A small movement key for each exercise. These illustrations never control the actor.
const sketches={
  balance:[20,6,'M20 12V24M20 13L12 18L9 24M20 13L28 18L31 24M20 24L15 35M20 24L25 35'],
  star:[20,6,'M20 12V23M4 12L20 15L36 12M10 35L20 23L30 35'],
  reach:[20,7,'M20 13L17 23L12 35M17 23L25 35M7 26L11 17L20 14L29 11L34 4'],
  chair:[23,7,'M22 12L15 23L26 24L23 35H29M21 14L35 11M15 23L18 25L13 34H18'],
  flow:[14,9,'M16 14L22 24L19 35M22 24L33 34M5 22L16 14L25 9L26 2M16 14L7 13'],
  hands:[18,18,'M12 33L8 24L6 16Q6 12 9 15L13 19V8Q14 5 16 8L17 17V5Q19 2 20 5L21 16V7Q23 4 24 7V18L27 12Q30 9 30 13L29 25L25 33Z'],
  walk:[21,6,'M20 12L18 23L27 35M18 23L13 29L6 29M9 22L14 15L20 13L26 20L32 16'],
  trail:[23,5,'M21 11L17 22L9 34M17 22L26 20L28 29M10 21L21 12L27 17L33 12M3 37L37 29'],
  sprint:[28,8,'M24 12L16 22L7 28L2 35M16 22L29 20L25 32M10 11L16 9L24 13L29 18L37 12'],
  run:[24,6,'M22 12L17 22L13 28L4 24M17 22L26 21L25 34M8 20L14 13L22 13L28 18L35 12'],
  dance:[17,8,'M18 14L24 24L19 35M24 24L32 22L33 29M5 7L10 16L18 14L26 13L31 4'],
  box:[20,7,'M20 13L17 24L9 35M17 24L26 27L30 35M20 14L34 13M19 14L14 20L11 12H14'],
  fall:[9,17,'M14 20L25 28L29 20L38 24M25 28L33 34M18 23L10 30L6 35M17 22L24 12'],
  rise:[23,11,'M21 16L16 27L25 23L28 35M16 27L14 34H5M21 17L30 19M20 18L9 27L7 35'],
  circuit:[20,8,'M20 14V24M10 32L20 24L30 32M11 16H29M6 22A15 15 0 0 1 35 17L31 12M35 17L38 11'],
  face:[19,17,'M10 34Q10 28 5 20C2 3 27 0 29 13L34 21H29L28 29H22V35M8 15L15 22'],
}
const sketch=id=>{
  const [x,y,d]=sketches[id]
  return `<svg class="sketch" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.6" aria-hidden="true">${id==='hands'?'':`<circle cx="${x}" cy="${y}" r="3.3" fill="currentColor" stroke="none"/>`}<path d="${d}"/></svg>`
}
export const allMoves=Object.assign({},...Object.values(library))
export const groupOf=id=>Object.keys(library).find(g=>id in library[g])
const btn=(id,glyph,label,txt='',cls='')=>`<button type="button" class="${cls}" data-action="${id}" title="${label}" aria-label="${label}">${icon(glyph)}${txt}</button>`
const section=(text,sub='')=>`<h3>${text}${sub}</h3>`
const hint=s=>`<p class="hint">${s}</p>`
const toggle=(id,txt,value)=>`<label class="toggle">${txt}<input type="checkbox" data-key="${id}" ${value?'checked':''}><span></span></label>`
export function range(k,name,value,min,max,step,unit=''){
  return `<label class="range"><span>${name}<output>${value}${unit}</output></span><input type="range" data-key="${k}" data-unit="${unit}" min="${min}" max="${max}" step="${step}" value="${value}" style="--fill:${100*(value-min)/(max-min)}%"></label>`
}
const tensionControl=s=>range('tighten','Surface shortening',s.tighten,0,5,1,'%')+
  hint('Shortens the resting lengths of outer tissue edges. Play or step to let the surface settle. Set to 0% to release.')
function choices(k,values,v,cls='seg'){
  return `<div class="${cls}">${Object.entries(values).map(([id,label])=>`<button data-action="${k}" data-val="${id}" aria-pressed="${String(v)===id}">${label}</button>`).join('')}</div>`
}
const options=(k,values,v,label)=>`<label class="pick">${label}<select data-key="${k}">${Object.entries(values).map(([id,name])=>`<option value="${id}" ${id===v?'selected':''}>${name}</option>`).join('')}</select></label>`
export function shell() {
  const brand=`<svg viewBox="0 0 40 40" width="35" height="35" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M20 3 37 12 20 21 3 12Z" fill="#6effde20"/><path d="M3 12V27L20 37 37 27V12M20 21V37M3 19.5 20 29 37 19.5"/><path d="M11 16.2 28 7.4"/></svg>`
  return `<header><div class="brand" aria-label="Holosuite">${brand}<span>Holosuite</span>
      <div id="loading" role="status"><span></span><b>Preparing room</b></div></div>
    <nav aria-label="Studio">${Object.entries(tabs).map(([key,g])=>`<button data-action="tab" data-val="${key}">${icon(g)}${key}</button>`).join('')}</nav>
    <div class="top-tools">${btn('network','BrainCircuit','CTRNN network (N)','<span>Network</span>')}${btn('help','CircleHelp','Keyboard and controls')}${btn('capture','Camera','Save image','<span>Capture</span>','capture')}${btn('full','Maximize','Expand view')}</div></header>
    <div id="network-bar" hidden>
      <button data-action="layout" data-val="spectral">Spectral</button>
      <button data-action="layout" data-val="physical">Physical</button>
      <select id="node" aria-label="Inspect a network node"><option value="">All nodes</option></select>
      <button id="weights" aria-label="Inspect weights" title="Inspect weights" disabled>${icon('Activity')}</button>
      ${btn('network','X','Close network')}
    </div>
    <aside id="panel"></aside>
    <div class="hud">
      <div class="views">${btn('menu','PanelLeft','Toggle controls')}
        <label class="lens">${icon('Cuboid')}<select aria-label="Camera" data-key="view">
        <option value="body">Full body</option><option value="face">Face</option><option value="hands">Hands</option><option value="right">R hand</option><option value="left">L hand</option><option value="trunk">Torso</option><option value="feet">Feet</option>
        </select>${icon('ChevronDown')}</label>
        ${btn('surface','Eye','Toggle Skin view (S)','Skin','skin-toggle')}
        ${btn('explode','Layers3','Explode parts','<span>Explode</span>','parts-toggle')}</div>
      <div class="telemetry">
      <div id="metrics"><div>Mass <b id="mass">—</b></div><div>Speed <b id="velocity">—</b></div><div>Contacts <b id="touch">—</b></div></div></div>
      <div class="rail">${btn('home','Focus','Frame subject (F)')}${btn('closer','Plus','Zoom in')}${btn('farther','Minus','Zoom out')}${btn('orbit','Orbit','Auto orbit (O)')}${btn('grid','Grid2X2','Floor markings (G)')}</div>
      <div id="message" role="status"></div>
      <div id="parts" hidden>
        <select aria-label="Anatomical parts" data-key="assembly">${Object.entries(assemblies).map(([id,label])=>`<option value="${id}">${label}</option>`).join('')}</select>
        ${range('spread','Separation',0,0,100,1,'%')}
        ${btn('return','RotateCcw','Reassemble','Join')}
      </div>
      <div class="bearing"><svg viewBox="0 0 72 72"><g id="compass"><circle cx="36" cy="36" r="30" stroke="#698699" stroke-dasharray="1.2 5.08" fill="none"/><path d="M36 8L32 17L36 15L40 17Z" fill="var(--mint)"/></g><text id="yaw" text-anchor="middle" x="36" y="40" fill="currentColor">0°</text></svg></div>
    </div>
    <footer>
      <div class="controls">${btn('restart','RotateCcw','Restart trial (R)')}${btn('play','Play','Play or pause (Space)','','main')}${btn('step','StepForward','Advance one frame (.)')}
      <button data-action="rate" id="rate" title="Playback speed">1×</button></div>
      <div class="readout"><span id="time">00:00.00</span><small id="tick">0 ticks</small></div>
      <div class="status"><span id="live">Starting</span><strong id="intent">Balance</strong></div>
      <div class="trace"><div>${icon('Activity')}Muscle activity <b id="effort">—</b></div><canvas id="trace"></canvas></div>
      <div class="chip" id="device"><i></i>WebGPU</div>
    </footer>
    <dialog id="coefficients"><div class="title"><b></b><form method="dialog"><button aria-label="Close weights">${icon('X')}</button></form></div><div id="rows"></div></dialog>
    <dialog id="guide"><div class="title">Room controls${btn('close','X','Close')}</div>
     <p>Drag to orbit. Pinch to zoom and drag two fingers together to pan. Tap the focus icon to frame Ana, or the orbit icon to turn automatically.</p>
     <p>Tap Explode to separate the internal fields. Drag Separation to follow their paths in either direction. Tap Join to return. Use Expand view to hide the panels, then Show controls to restore them.</p>
     <p>Use the bottom controls to restart, play or pause and step one frame. Tap Skin to compare surfaces. Floor markings are in Room and Apply push is in Motion.</p>
     <p>Tap Network or press N. Spectral orders nodes by connection weights within each group. Physical groups them near their moving body regions. Cells sit near the chest for reference. Tap a node to see its value and connections. Use the waveform button to inspect incoming and outgoing weights. Tap empty space to clear. Mint means positive, coral negative, grey zero. Lines encode weights and dots encode the latest state.</p>
     <p>Keyboard shortcuts include R for restart, Space for play or pause, . for step, F for frame, O for orbit, S for Skin, G for markings and P for push.</p>
     <p>Ana uses muscle-driven WebGPU mechanics. The graph shows mean activation of 72 body paths. Speed is measured at the centre of mass. Movements are experimental and she can lose her balance.</p>
     <p>Wind applies a chest impulse and sphere drag. Water affects the spheres. The props collide with each other and the floor. They do not yet collide with Ana.</p></dialog>`
}

const names={
  release:'Muscle release', kneeBend:'Extra knee bend', pressureGain:'Balance response', pressureFeedback:'Pressure correction',
  liftK:'Leg support', liftD:'Vertical damping', pelvisK:'Pelvis righting', pelvisD:'Pelvis damping',
  pitchK:'Trunk pitch', pitchD:'Pitch damping', rollK:'Trunk roll', rollD:'Roll damping',
  ankleK:'Ankle stiffness', ankleD:'Ankle damping', kneeK:'Knee stiffness', kneeD:'Knee damping',
}
function standingPanel(s){
  const k=s.tuning, value=standingDefaults[k]
  const step=k==='kneeBend'?.005:k==='pelvisK'||k==='pelvisD'?.01:value>=300?10:value>=10?1:.05
  return section('Controller','<span>WebGPU · CTRNN</span>')+
      hint(s.direct?'Experimental muscle PPO · round '+s.direct+'. Trained on quiet stance only. Ana still falls. Movements are cues only.':'Default v3 · 22 joint requests feed muscle recruitment.')+
      btn('network','BrainCircuit','CTRNN network',s.layout?'Hide network':'Show network','wide')+
      btn('controller','RotateCcw','Reload with a different controller',s.direct?'Return to default':'Try muscle PPO · reload','wide')+
      '<div class="mass-pair">Spine · stored energy <output id="spine-energy">—</output></div>'+
      '<div class="mass-pair">'+(s.direct?'Peak excitation':'Peak effort adjustment')+' <output id="neural-peak">—</output></div>'+
      '<div class="mass-pair"><span>Vision L / R <output id="retina">—</output></span><span>Impact <output id="sound">—</output></span></div>'+
      '<div class="neural" aria-label="Recurrent cell states">'+Array.from({length:cells},(_,i)=>'<output id="cell-'+i+'">—</output>').join('')+'</div>'+
      hint('Relax all muscles keeps passive joint tension. Spine energy tracks the elastic bend and twist of the lower back.')+
    (s.direct?'':section('Standing balance','<span>Core <output id="core-rms">—</output></span>')+
    options('tuning',names,k,'Reflex')+
    range('gain','Default '+value,s.standing[k],...standingLimits[k],step,k==='kneeBend'?' rad':'')+
    btn('apply-standing','PersonStanding','Apply changes and restart Balance','Apply and stand','primary')+
    btn('reset-standing','RotateCcw','Restore all standing defaults and restart Balance','Restore standing defaults','wide')+
    hint(k==='release'?'In quiet stance, let opposing muscles relax between corrections. Set zero to compare, then tap Apply and stand.':'Adjust one or more reflexes, then apply. Core shows RMS activation of eight trunk muscle paths. Try a push under Motion.'))+'<hr>'
}
export function panel(s) {
  const titles={Motion:'Motion library',Room:'Environment',Objects:'Objects',Anatomy:'Anatomy',Body:'Body settings'}
  let body=''
  if(s.tab==='Motion') {
    const cards=Object.fromEntries(Object.entries(library[s.group]).map(([id,label])=>[id,sketch(id)+label]))
    body=choices('group',{Study:'Study',Travel:'Travel',Action:'Action'},s.group)+choices('move',cards,s.move,'cards')
    if(s.support) body+=section('Foot support')+
      '<div class="mass-pair"><span>Loaded steps <output id="steps">—</output></span><span>Forward transfers <output id="forward">—</output></span></div>'+
      hint('Steps count landings that take weight since restart. Forward transfers count changes of supporting foot with over 8 cm of body advance within 0.75 s in this motion.')+
      section('Estimated sole slip')+
      '<div class="mass-pair soles"><span>Right <output id="sole-0">—</output></span><span>Left <output id="sole-1">—</output></span></div>'+
      hint('Distance sliding along the floor while upright and carrying over 10% of body weight in this motion.')
    if(s.move==='hands') body+=section('Gesture')+choices('hand',gestures,s.hand)
    if(s.move==='face') body+=options('mood',s.moods,s.mood,'Expression')
    body+='<hr>'+section('Balance test',icon('Crosshair'))+range('impulse','Impulse',s.impulse,4,70,1,' N·s')+
      choices('direction',{front:'Front',back:'Back',left:'Left',right:'Right'},s.direction)+btn('push','Zap','Apply push (P)','Apply push','primary')+
      (s.move==='balance'?btn('trial','RotateCcw','Restart with the selected push after 0.5 seconds','Restart · push at 0.5 s','wide'):'')+
      (s.direct?'':toggle('support','Balance map',s.support))+
      (s.support?hint('Mint rings show pressure under each foot. The amber cross estimates where support is needed. The violet diamond marks the planned ankle landing. Use Feet to look down.'):'')+
      toggle('recovery','Try to get up',s.recovery)
  }
  if(s.tab==='Body') body=standingPanel(s)+tensionControl(s)+section('Palm inertia')+
    '<div class="mass-pair palms"><span>Right <output id="palm-0">—</output></span><span>Left <output id="palm-1">—</output></span></div>'+
    hint('Pad movement relative to the hand bones. Positive is towards the back of the hand. Try Shadowbox.')+'<hr>'+
    toggle('elastic','Thigh inertia · experimental',s.elastic)+
    (s.elastic?'<div class="mass-pair thighs"><span>Right <output id="thigh-0">0.0 mm</output></span><span>Left <output id="thigh-1">0.0 mm</output></span></div>'+
      hint('Movement relative to each femur. Positive values point forward. Try a push or a dance.'):'')+
    hint('Changing this setting restarts the trial. Tissue can move and pull back on each femur.')+'<hr>'+
    section('Model')+`<div class="spec"><b>${linkCount}</b> links <b>${jointCount}</b> axes <b>${muscleCount}</b> paths</div>`+
    range('strength','Strength',s.strength,30,130,5,'%')+toggle('limp','Relax all muscles',s.limp)+toggle('recovery','Try to get up',s.recovery)+
    section('Right boot load')+choices('boot',{0:'0 kg',1:'1 kg',2:'2 kg',3:'3 kg'},s.boot)+hint('Changing the boot mass restarts the trial.')+
    '<hr>'+section('Wardrobe')+choices('wear',{studio:'Studio',linen:'Field'},s.wear)+btn('defaults','RotateCcw','Reset body','Reset body','wide')
  if(s.tab==='Room') body=section('Floor')+choices('floor',{0:'Grid',1:'Rings',2:'Triangles'},s.floor)+toggle('grid','Floor markings',s.grid)+
    btn('terrain','Footprints','Change ground',s.hilly?'Return to level floor':'Generate hill walk','wide')+
    (s.hilly?btn('reroll','RotateCcw','Generate another course','New course','wide'):'')+'<hr>'+section('Airflow',icon('Wind'))+
    range('wind','Wind speed',s.wind,0,18,1,' m/s')+range('bearing','Direction',s.bearing,0,345,15,'°')+
    btn('gust','Wind','Send gust','Send gust','primary')+'<hr>'+section('Water',icon('Waves'))+
    range('water','Water level',s.water,0,40,1,' cm')+hint('Wind loads Ana and loose objects. Water adds buoyancy and drag to spheres only.')
  if(s.tab==='Objects') body=section('Add a sphere')+choices('fixed',{0:'Movable',1:'Fixed'},s.fixed)+
    (s.fixed==='0'?range('mass','Mass',s.mass,1,80,1,' kg'):hint('Fixed solids stay anchored to the floor.'))+
    btn('add','Plus','Add sphere','Add sphere','primary')+'<hr>'+section('In the room',`<small>${s.room.objects.length} / 8</small>`)+
    (s.room.objects.length ? choices('select',Object.fromEntries(s.room.objects.map(o=>[o.id,`${icon('Box')}Sphere 0${o.id+1} <small>${o.fixed?'Fixed':o.kg+' kg'}</small>`])),s.room.selected,'object-list')+
    (s.room.objects[s.room.selected]?.fixed?'':btn('kick','ArrowUpRight','Launch selected sphere','Launch selected','wide'))+
    btn('clear','Trash2','Clear objects','Clear objects','wide'):'')+hint('Spheres collide with the ground and one another. Body contact is still in development.')
  if(s.tab==='Anatomy') body=section('Whole-body view')+choices('layer',Object.fromEntries(views.map(name=>[name,name])),s.layer,'presets')+
    toggle('activation','Muscle activation',s.activation)+
    (s.activation?(s.explode?hint('Reassemble to see activation.'):('<div class="heat-scale"><span>0%</span><span>25%</span><span>100%</span></div>'+hint('Blue is quiet, red is highly active. Paths show recruitment, including when holding still. Forearm routes are estimated.'))):'')+
    (s.layer==='Tets'?hint('Outer faces of the tissue tetrahedra. Finer cells cover the hands, neck, face and scalp. The skull is rigid. Head and hand strain is estimated. Blue is near rest, mint is stretch, amber is compression. Colour saturates at 20% edge strain.')+tensionControl(s):'')+
    btn('inspect','Layers3',s.explode?'Reassemble':'Explode parts',s.explode?'Reassemble':'Explode parts','primary')+hint(s.explode && ['Face','Assembly'].includes(s.assembly)?'Face shows the head’s SDF shapes. Amber pieces carve away material. Drag Separation to trace each arc.':s.explode?'Drag Separation to trace the curves. Orbit with one finger.':'See how the bones, muscles and organs fit together in this pose.')+
    (!s.explode?'<hr>'+section('Compositor')+Object.entries(s.levels).map(([k,v])=>range('layer-'+k,k[0].toUpperCase()+k.slice(1),v,0,100,1,'%')).join('')+btn('restore','RotateCcw','Restore preset','Restore preset','wide'):'')
  return `<div class="title">${titles[s.tab]}${btn('menu','X','Hide panel')}</div><div class="body">${body}</div>`
}
