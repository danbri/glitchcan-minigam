import {createVBD} from '../src/engine/characters/vertex-block-descent.js'
import {elbow,sweep,obstacle} from '../src/engine/characters/vbd-elbow.js'
import {pairControl} from '../src/engine/characters/vbd-feedback.js'
import {spindleView} from './heath-vbd-draw.mjs'
import {pairedHardware} from './heath-hinge-draw.mjs'
import {mountJoint} from './heath-joint.mjs'

mountJoint(async({el,device,format,query,share,redraw})=>{
  const mesh=elbow(),method=el('method'),ball=el('ball'),loop=el('loop')
  const augmented=query.get('solver')!=='vbd'
  method.value=augmented?'avbd':'vbd'
  const solver=await createVBD(device,mesh,{hinge:mesh.hinge,island:true,avbd:augmented?{contacts:true}:null})
  const controller=await pairControl(device,solver)
  const renderer=await spindleView(device,format,solver,mesh,pairedHardware)
  const U=GPUBufferUsage
  const track=device.createBuffer({size:64,usage:U.COPY_DST|U.COPY_SRC})
  const samples=new Float32Array(16)
  const modes=['yield','hold','flex','extend']
  let mode,position,probe
  function choose(name){
    mode=modes.includes(name)?name:'yield'
    for(const key of modes)el(key).setAttribute('aria-pressed',String(key===mode))
    el('behavior').textContent={
      yield:'Aim for 60°. Ease off when the ball pushes back.',
      hold:'Aim for 60° using angle and speed alone. Watch the rebound.',
      flex:'Shorten the front muscle by 30%. The rear one stays passive.',
      extend:'Shorten the rear muscle by 20%. The front one stays passive.'
    }[mode]
    redraw()
  }
  function save(){
    query.set('action',mode);query.set('solver',method.value)
    if(loop.checked)query.delete('ball')
    else query.set('ball',ball.value)
  }
  function reset(){
    position=108;probe=obstacle(position)
    loop.checked=!query.has('ball');ball.value=query.get('ball')??position
    choose(query.get('action'))
  }
  method.onchange=()=>{save();location.replace('?'+query)}
  for(const key of modes)el(key).onclick=()=>{choose(key);share()}
  ball.oninput=()=>{loop.checked=false;redraw()}
  ball.onchange=loop.onchange=share
  function step(enc,ticks,n){
    const payload=.04
    // Reproduce the fixture motion at 120 Hz. Limit manual travel too,
    // including when switching between automatic and manual control.
    for(let i=0;i<n;i++){
      const next=sweep((ticks+i)%828-300)
      const goal=loop.checked?Math.atan2(next[0],-next[1])*180/Math.PI:+ball.value
      position+=Math.max(-1.6,Math.min(1.6,goal-position))
      probe=obstacle(position)
      samples.set(probe,4*i)
    }
    if(loop.checked)ball.value=position
    el('where').value=position.toFixed(0)+'°'
    if(n){
      device.queue.writeBuffer(track,0,samples)
      solver.drive({payload})
      controller.target(mode==='flex'?.30:mode==='extend'?-.20:0,-Math.PI/6,
        mode==='yield'?2:mode==='hold'?1:0)
      for(let i=0;i<n;i++){
        solver.encodeProbe(enc,track,16*i)
        controller.encode(enc,1)
      }
    }
    return {probe,payload}
  }
  function measure(v){
    el('contact').value=v[10].toFixed(2)+' N'
    for(const [name,effort,tension] of [['front',v[12],v[4]],['rear',v[13],v[8]]]){
      el(name).value=(100*effort).toFixed(1)+'%'
      el(name+'bar').value=effort
      el(name+'force').value=tension.toFixed(2)+' N'
    }
  }
  return {solver,controller,renderer,pair:true,step,measure,share:save,reset}
})
