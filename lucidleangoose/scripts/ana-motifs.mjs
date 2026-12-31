// Offline initialization only. The result is an ordinary dense muscle CTRNN.
// The trainer and Holosuite never run a pattern generator outside that network.
import { cells as H, features as F, muscleLayout as L, checkedMuscles, sensors } from '../src/engine/ana/ctrnn-gpu.js'
import { motions } from '../src/engine/ana/motor-gpu.js'
import { random } from './ana-stability.mjs'
import { decodeLearner, encodeLearner, newLearner } from './ana-muscle-learner.mjs'
import { readFileSync, writeFileSync } from 'node:fs'

const rec=(i,j)=>F*H+i*H+j
const bias=i=>L.tau-H+i
const motor=i=>L.rowStart+i*L.rowWidth
const cue=(i,j)=>L.cueStart+i*L.cues+j
const range=n=>Array.from({length:n},(_,i)=>i)
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))

// Seeded 2D gradient noise with Perlin's quintic interpolation. Sample in
// logical cell / coefficient space, before assigning scattered addresses.
function perlin(rng){
  const gradients=range(256).map(()=>{const a=2*Math.PI*rng();return [Math.cos(a),Math.sin(a)]})
  const fade=t=>t*t*t*(t*(t*6-15)+10)
  const mix=(a,b,t)=>a+(b-a)*fade(t)
  return (x,y)=>{
    const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j
    function dot(a,b){
      const [gx,gy]=gradients[((i+a)*73+(j+b)*151)&255]
      return gx*(u-a)+gy*(v-b)
    }
    return mix(mix(dot(0,0),dot(1,0),u),mix(dot(0,1),dot(1,1),u),v)
  }
}

export function scatter(source,seed){
  const old=checkedMuscles(source),w=old.slice()
  const rng=random(seed),noise=perlin(rng)
  const pool=range(H).slice(6)
  for(let i=pool.length-1;i>0;i--){
    const j=Math.floor((i+1)*rng())
    ;[pool[i],pool[j]]=[pool[j],pool[i]]
  }
  const take=n=>pool.splice(0,n)
  const groups=[range(6),take(6),take(6),take(6)]
  const map={groups,reflex:[],rhythm:[],filters:[],memory:[],reserve:[]}
  // Every copy reads from the immutable original, including its internal
  // loop, sensory rows, cue row, bias, time constant and motor projections.
  for(const [g,group] of groups.entries())for(const [j,i] of group.entries()){
    const field=k=>noise(k/5+.23,13*g+j*.61+.42)
    const vary=k=>g?1+.22*field(k):1
    for(let k=0;k<F;k++)w[i*F+k]=old[j*F+k]*vary(k)
    for(let k=0;k<L.cues;k++)w[cue(i,k)]=old[cue(j,k)]*vary(F+k)
    w[bias(i)]=old[bias(j)]*vary(-9)
    w[L.tau+i]=clamp(old[L.tau+j]*vary(-16),.01,2)
    for(let k=0;k<H;k++)w[rec(i,k)]=k<6?0:old[rec(j,k)]*.2*vary(F+L.cues+k)
    for(const [k,target] of group.entries()){
      w[rec(i,target)]=old[rec(j,k)]*(g?vary(k+31):.62+.28*field(k+31))
    }
  }
  // Share each old outgoing connection across the four homologues. The
  // original gets a smaller, smoothly varying share. No quadrupled drive.
  function split(at,j,channel){
    const parts=groups.map((_,g)=>(g?1:.63)+.32*noise(channel/6+.37,g*23+j*.55+.27))
    const total=parts.reduce((a,b)=>a+b)
    groups.forEach((group,g)=>{w[at(group[j])]=old[at(j)]*parts[g]/total})
  }
  for(const j of groups[0]){
    for(let m=0;m<L.motors;m++)split(i=>motor(m)+i,j,m)
    for(const cell of pool)split(i=>rec(cell,i),j,cell+L.motors)
  }

  // Leave a weak dense background on the organized cells. Every coefficient
  // remains independently trainable, including connections between motifs.
  const organized=pool.slice(0,-8)
  for(const i of organized){
    for(let k=0;k<F;k++)w[i*F+k]*=.015
    for(let k=0;k<H;k++)w[rec(i,k)]*=.015
    for(let k=0;k<L.cues;k++)w[cue(i,k)]*=.015
    w[bias(i)]*=.015
    for(let m=0;m<L.motors;m++)w[motor(m)+i]*=.12
  }
  function sense(i,name,gain){
    const k=sensors.indexOf(name)
    if(k<0)throw Error('Unknown input '+name)
    w[i*F+k]=gain
  }
  const send=(i,targets,gain)=>{for(const m of targets)w[motor(m)+i]=gain}
  function opponent([a,b],plus,minus,gain){
    send(a,plus,gain);send(b,plus,-gain)
    send(a,minus,-gain);send(b,minus,gain)
  }
  // A signed pair with slow negative feedback. Large cross inhibition
  // and a slower adaptation loop give the locomotor pairs a rhythmic mode.
  function pair(rhythm){
    const ids=take(4),[a,b,c,d]=ids
    for(const [fast,other,slow] of [[a,b,c],[b,a,d]]){
      w[L.tau+fast]=rhythm ? .045:.025
      w[L.tau+slow]=rhythm ? .24:.14
      w[rec(fast,other)]=rhythm?-1.32:-.32
      w[rec(slow,fast)]=1
      w[rec(fast,slow)]=rhythm?-1.05:-.42
    }
    return ids
  }
  // Each entry names a measured coordinate and two opposing sets of
  // muscle rows in the existing bilateral path and tendon tables.
  for(const side of [0,1]){
    const arm=3+10*side,leg=17+6*side,body=36*side,hand=72+35*side
    const paths=ids=>ids.map(i=>body+i)
    for(const [j,flex,extend,offset] of [
      [arm,[0,6],[2,7],body],[arm+3,[8,9,10],[11,12],body],
      [leg,[13,17],[14,21],body],[leg+3,[21,22,23],[18,19,20],body],
      [leg+4,[27],[24,25,26],body],[8+44*side,[28,29],[30,31],hand],
    ]){
      const ids=pair(false),[a,b]=ids
      map.reflex.push({joint:j,ids})
      for(const [i,sign] of [[a,-1],[b,1]]){
        sense(i,'J'+j+' Rate',sign*.55)
        sense(i,'J'+j+' Angle',sign*.22)
      }
      opponent(ids,flex.map(i=>offset+i),extend.map(i=>offset+i),.0046)
    }
    for(const limb of ['leg','arm']){
      const ids=pair(true),[a,b]=ids
      map.rhythm.push({side,limb,ids})
      // Common bias quiets both halves. Travel cues remove that bias.
      const phase=(side?1:-1)*(limb==='arm'?-1:1)
      for(const [i,sign] of [[a,phase],[b,-phase]]){
        w[bias(i)]=2.8
        for(const mode of ['walk','trail','sprint','run'])
          w[cue(i,motions.indexOf(mode))]=-2.8+.006*sign
      }
      const load=side?'leftLoad':'rightLoad'
      sense(a,load,-.02);sense(b,load,.02)
      if(limb==='leg')opponent(ids,paths([13,22,27]),paths([14,18,26]),.055)
      else opponent(ids,paths([0,8]),paths([2,11]),.038)
    }
  }
  for(const {side,limb,ids} of map.rhythm){
    for(const peer of map.rhythm){
      if(peer.ids===ids)continue
      const samePhase=peer.side!==side&&peer.limb!==limb
      for(const k of [0,1])w[rec(ids[k],peer.ids[k])]=samePhase ? .02:-.045
    }
  }
  // Fast-minus-slow transients and leaky memory. Use actual body signals,
  // never a clock, target angles or the phase of a scripted trajectory.
  for(const [signal,plus,minus] of [
    ['pitchRate',[30,66],[31,67]],['rollRate',[32,33],[68,69]],
    ['forward',[26,62],[27,63]],['side',[15],[51]],
    ['rightLoad',[18,19],[22,23]],['leftLoad',[54,55],[58,59]],
    ['Head angular velocity Z',[34,70],[35,71]],['windSide',[1,15],[37,51]],
  ]){
    const [fast,slow,memory]=take(3)
    map.filters.push({signal,fast,slow})
    map.memory.push(memory)
    w[L.tau+fast]=.024;w[L.tau+slow]=.13;w[L.tau+memory]=.32
    sense(fast,signal,.9)
    w[rec(slow,fast)]=.9
    w[rec(memory,slow)]=.42
    w[rec(memory,memory)]=.65
    opponent([fast,slow],plus,minus,.0042)
    send(memory,plus,.0016);send(memory,minus,-.0016)
  }
  map.reserve=take(8)
  if(pool.length||map.reserve.length!==8)throw Error('Central layout changed')
  const actor={kind:source.kind,weights:Array.from(w)}
  checkedMuscles(actor)
  return {actor,map}
}

// Rebase the value estimate onto the new hidden coordinates. Adam's old
// directions describe the previous parameterization. Restart both moment
// clocks, retaining the experience count, exploration stream and lesson.
export function seedStance(text,revision,seed,parent=text){
  const latest=decodeLearner(text,revision),base=decodeLearner(parent,revision)
  if(latest.seed!==base.seed||latest.lesson!==base.lesson||base.round>latest.round||
    latest.decisions<base.decisions)throw Error('Incompatible motif parent')
  if(base.lesson!=='stance'||base.motifs||latest.motifs)throw Error('Expected an unseeded stance learner')
  if(!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw Error('Invalid motif seed')
  const {actor,map}=scatter(base.actor,seed)
  // A restart from a better complete checkpoint keeps the global round
  // and decision counters monotonic. Never merge independent actors.
  const state=newLearner(actor,latest)
  state.round=latest.round
  state.decisions=latest.decisions
  state.critic=base.critic.slice()
  state.critic.fill(0,F,F+H)
  for(const group of map.groups)group.forEach((i,j)=>{state.critic[F+i]=base.critic[F+j]/4})
  for(const i of map.reserve)state.critic[F+i]=base.critic[F+i]
  state.motifs={seed,parent:JSON.parse(parent).id,parentRound:base.round,parentDecisions:base.decisions,
    previous:JSON.parse(text).id,round:latest.round,decisions:latest.decisions}
  return {checkpoint:encodeLearner(state),map}
}

if(import.meta.main){
  const [file,revision,seed,output,parent]=process.argv.slice(2)
  const {checkpoint}=seedStance(readFileSync(file,'utf8'),revision,Number(seed),parent?readFileSync(parent,'utf8'):undefined)
  writeFileSync(output,checkpoint,{flag:'wx'})
}
