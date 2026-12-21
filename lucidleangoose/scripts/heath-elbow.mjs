import {createVBD} from '../src/engine/characters/vertex-block-descent.js'
import {elbow,sweep,obstacle,toss} from '../src/engine/characters/vbd-elbow.js'
import {ballOffset} from '../src/engine/characters/vbd-ball.js'
import {pairControl} from '../src/engine/characters/vbd-feedback.js'
import {spindleView} from './heath-vbd-draw.mjs'
import {pairedHardware} from './heath-hinge-draw.mjs'
import {mountJoint} from './heath-joint.mjs'

mountJoint(async({el,device,format,query,share,redraw})=>{
  const mesh=elbow(),method=el('method'),ball=el('ball'),loop=el('loop')
  const augmented=query.get('solver')!=='vbd'
  method.value=augmented?'avbd':'vbd'
  const site=el('site')
  site.value=query.get('world')==='far'?'far':'local'
  const worldOrigin=site.value==='far'?[1e6,-5e5,2.5e5]:[0,0,0]
  const place=p=>p.map((x,i)=>x+worldOrigin[i])
  // Render from the local buffers. World points enter only via the CPU API.
  const world={...mesh,points:mesh.points.map(place)}
  const hinge={...mesh.hinge,pivot:place(mesh.hinge.pivot)}
  const solver=await createVBD(device,world,{worldOrigin,hinge,island:true,avbd:augmented?{contacts:true}:null})
  const controller=await pairControl(device,solver)
  const renderer=await spindleView(device,format,solver,mesh,pairedHardware)
  const U=GPUBufferUsage
  const track=device.createBuffer({size:64,usage:U.COPY_DST|U.COPY_SRC})
  const samples=new Float32Array(16)
  const modes=['yield','hold','flex','extend']
  const experiment=el('test'),slow=el('slow'),aim=el('aim')
  aim.oninput=()=>{el('speed').value='+'+(+aim.value).toFixed(2)+' m/s'}
  aim.onchange=share
  const trace={count:0,buffer:device.createBuffer({size:72*16,usage:U.COPY_DST|U.VERTEX})}
  const description=el('detail').textContent,notes=el('notes').href
  let free=false,due=Infinity,launched=-Infinity
  function select(test,first){
    experiment.value=['tennis','volley'].includes(test)?test:'press'
    free=experiment.value!=='press'
    el('push').hidden=free;el('projectile').hidden=!free
    el('throw').textContent=free?'Throw now':'Throw tennis'
    el('quantity').textContent=free?'Contact impulse':'Ball force'
    el('contact').value='—'
    el('detail').textContent=free?'The dots trace the ball centre at 120 Hz. Throws repeat every five simulated seconds. Throw now replaces the current ball.':description
    el('notes').href=free?notes.replace('elbow.md','ball.md'):notes
    el('flight').textContent=''
    trace.count=0;launched=-Infinity
    due=first?300:0
    solver.launchBall(null)
    redraw()
  }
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
    if(site.value==='far')query.set('world','far')
    else query.delete('world')
    if(free)query.set('test',experiment.value)
    else query.delete('test')
    if(free&&!slow.checked)query.set('rate','1')
    else query.delete('rate')
    if(free&&+aim.value)query.set('aim',aim.value)
    else query.delete('aim')
    if(loop.checked||free)query.delete('ball')
    else query.set('ball',ball.value)
  }
  function reset(){
    position=108;probe=obstacle(position)
    loop.checked=!query.has('ball');ball.value=query.get('ball')??position
    choose(query.get('action'))
    slow.checked=query.get('rate')!=='1'
    aim.value=query.get('aim')??0
    aim.oninput()
    select(query.get('test'),true)
  }
  experiment.onchange=()=>{select(experiment.value,false);share()}
  el('throw').onclick=()=>{select(free?experiment.value:'tennis',false);share()}
  slow.onchange=share
  function rate(ticks){
    return free&&slow.checked&&ticks-launched<72?.2:1
  }
  function limit(ticks){
    return free&&ticks<due?Math.min(4,due-ticks):4
  }
  site.onchange=method.onchange=()=>{save();location.replace('?'+query)}
  for(const key of modes)el(key).onclick=()=>{choose(key);share()}
  ball.oninput=()=>{loop.checked=false;redraw()}
  ball.onchange=loop.onchange=share
  function step(enc,ticks,n){
    const payload=.04
    controller.target(mode==='flex'?.30:mode==='extend'?-.20:0,-Math.PI/6,
      mode==='yield'?2:mode==='hold'?1:0)
    if(free){
      if(ticks>=due){
        const shot=toss(experiment.value,+aim.value)
        solver.launchBall({...shot,position:place(shot.position)})
        trace.count=0;launched=ticks;due=ticks+600
      }
      el('flight').textContent=rate(ticks)<1?'0.2× speed':'Throw in '+((due-ticks)/120).toFixed(1)+' s'
      solver.drive({payload})
      for(let i=0;i<n;i++){
        controller.encode(enc,1)
        if(launched>=0&&trace.count<72){
          enc.copyBufferToBuffer(solver.hinge,4*ballOffset,trace.buffer,16*trace.count++,16)
        }
      }
      return {payload,trail:launched>=0?trace:null}
    }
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
      for(let i=0;i<n;i++){
        solver.encodeProbe(enc,track,16*i)
        controller.encode(enc,1)
      }
    }
    return {probe,payload}
  }
  function measure(v){
    el('contact').value=free?v[14].toFixed(3)+' N·s':v[10].toFixed(2)+' N'
    for(const [name,effort,tension] of [['front',v[12],v[4]],['rear',v[13],v[8]]]){
      el(name).value=(100*effort).toFixed(1)+'%'
      el(name+'bar').value=effort
      el(name+'force').value=tension.toFixed(2)+' N'
    }
  }
  return {solver,controller,renderer,pair:true,step,measure,share:save,reset,rate,limit}
})
