import {createVBD} from '../src/engine/characters/vertex-block-descent.js'
import {spindle} from '../src/engine/characters/vbd-spindle.js'
import {angleControl} from '../src/engine/characters/vbd-feedback.js'
import {spindleView} from './heath-vbd-draw.mjs'
import {hardware} from './heath-hinge-draw.mjs'

import {mountJoint} from './heath-joint.mjs'
const actions=['pull','rest','hold']
mountJoint(async({el,device,format,query,share,redraw})=>{
  const pin=el('pin'),mass=el('mass')
  if(['0','24','48'].includes(query.get('pin')))pin.value=query.get('pin')
  const offset=+pin.value/1000
  mass.value=query.get('load')??40
  const mesh=spindle({load:0})
  const solver=await createVBD(device,mesh,{hinge:{offset},island:true,avbd:{contacts:true}})
  const controller=await angleControl(device,solver)
  const renderer=await spindleView(device,format,solver,mesh,hardware)
  let mode='rest',initial=true
  function save(){
    query.set('load',mass.value)
    query.set('pin',pin.value);query.set('action',initial?'pull':mode)
  }
  function choose(value){
    mode=value==='hold'&&offset===0?'pull':value
    el('lockRow').hidden=mode!=='hold'
    el('lock').checked=false
    for(const id of actions)el(id).setAttribute('aria-pressed',String(mode===id))
    redraw()
  }
  el('hold').disabled=!offset
  for(const id of actions)el(id).onclick=()=>{initial=false;choose(id);share()}
  function reset(){
    const request=query.get('action')
    initial=!actions.includes(request)||request==='pull'
    choose(initial?'rest':request)
  }
  pin.onchange=()=>{
    query.set('pin',pin.value)
    query.set('load',mass.value)
    location.replace("?"+query)
  }
  el('grams').value=mass.value+' g'
  mass.oninput=()=>{el('grams').value=mass.value+' g';redraw()}
  mass.onchange=share
  function measure([q,,,,force,torque,gravity,arm,activation]){
    el('drive').value=(activation*100).toFixed(1)+'%'
    el('force').value=force.toFixed(2)+' N'
    el('torque').value=torque.toFixed(3)+' N·m'
    el('gravity').value=(Math.abs(gravity)<.0005?0:gravity).toFixed(3)+' N·m'
    el('arm').value=(arm*1000).toFixed(1)+' mm'
  }
  function limit(ticks){
    if(initial&&ticks>=90){initial=false;choose('pull')}
    return initial?90-ticks:4
  }
  function step(enc,ticks,n){
    const payload=mass.value*.001
    solver.drive({payload})
    controller.target(mode==='pull'?.32:0,-Math.PI/6,mode==='hold')
    if(mode==='hold'&&el('lock').checked){
      // Keep using the last GPU strain signal as the load changes.
      // The mechanics continue to run with no angle controller.
      if(n)solver.encode(enc,n,controller.sensor)
    }else controller.encode(enc,n)
    return {payload}
  }
  return {controller,renderer,solver,limit,reset,step,measure,share:save}
})
