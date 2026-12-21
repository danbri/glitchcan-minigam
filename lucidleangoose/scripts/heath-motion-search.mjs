// Small, seeded cross-entropy search over the existing feedback controller.
// No fitted poses or speed multipliers in the observation path.
import {ana,mira2,chestSupport} from './heath-presets.mjs'
import {tempoProfile,tempoCommand} from './heath-tempo.mjs'
import {stanceProfile,parts,bodyHz} from '../src/engine/characters/avbd-body.js'
import {withRecoveryPage} from './heath-recovery-fixture.mjs'
import {readFileSync} from 'node:fs'
import {observe,safe,reward,identify,poseEnvelope,fitJudge} from './heath-motion-judge.mjs'
import assert from 'node:assert/strict'
const seed=4729,seconds=6,rounds=3
let state=seed
function random(){state=(Math.imul(1664525,state)+1013904223)>>>0;return state/2**32}
const limits={stepLength:[.24,.32],paceScale:[.86,1.7],forwardBias:[.14,.22],
  pushOff:[.06,.21],heelLead:[.04,.22],toeOff:[.12,.36],flexion:[.12,.31],armSwing:[.48,1.34]}
function candidate(elites,round){
  const p={}
  for(const [key,[lo,hi]] of Object.entries(limits)){
    if(!round){p[key]=+(lo+random()*(hi-lo)).toFixed(4);continue}
    const mean=elites.reduce((s,e)=>s+e[key],0)/elites.length
    const spread=elites.reduce((s,e)=>s+(e[key]-mean)**2,0)/elites.length
    const sigma=Math.max(Math.sqrt(spread),.1*(hi-lo))
    const x=mean+sigma*Math.sqrt(-2*Math.log(1-random()))*Math.cos(2*Math.PI*random())
    p[key]=+Math.max(lo,Math.min(hi,x)).toFixed(4)
  }
  return p
}
const intent=['quiet','hurry']
const settings={captureStep:true,adaptReach:true,paceScale:1}
const base=(p,name)=>tempoCommand(p,name,false,settings)
const row=(p,action,kick=0)=>({...stanceProfile(p),...tempoProfile(p),kick,
  command:{...base(p,'quick'),...action,support:chestSupport(p.form,'walk'),depth:p.depth}})
const report=await withRecoveryPage(async page=>{
  await page.addScriptTag({content:'window.observe='+observe.toString()+';window.poseEnvelope='+poseEnvelope.toString()})
  async function episode(rows){
    return page.evaluate(async({rows,hz,weights,seconds})=>{
      const dev=window.dev??=await(await navigator.gpu.requestAdapter()).requestDevice()
      dev.pushErrorScope('validation')
      const opts={spatial:true,walking:true,forefoot:true,loading:true,longStride:true,smoothTransfer:true,
        heelResponse:true,tendons:true,sweeps:'adaptive'}
      const sim=await fixture.makeBodyAVBD(dev,rows,1,opts)
      const n=seconds*hz,size=sim.memory.size
      const read=dev.createBuffer({size:size*(n+1),usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
      function run(lo,hi,shove=false){
        const enc=dev.createCommandEncoder()
        sim.advanceBatch(2,lo===0,rows.map(({command,kick})=>({...command,
          stepLength:lo===0?0:command.stepLength,kick:shove?kick:0})),240)
        sim.upload()
        for(let i=lo;i<=hi;i++){
          sim.encode(enc)
          enc.copyBufferToBuffer(sim.memory,0,read,i*size,size)
        }
        dev.queue.submit([enc.finish()])
      }
      run(0,0);run(1,3*hz);run(3*hz+1,3*hz+1,true);run(3*hz+2,n)
      await read.mapAsync(GPUMapMode.READ)
      const data=new Float32Array(read.getMappedRange())
      const err=await dev.popErrorScope()
      if(err||!data.every(Number.isFinite))throw Error(err?.message??'Nonfinite data')
      const observations=rows.map((r,j)=>{
        const at=(t,i,c)=>data[(t*rows.length+j)*sim.strideFloats+i*16+c]
        return r.pose?poseEnvelope(at,n,hz):observe(at,n,hz,weights,r.massKg*9.81)
      })
      read.unmap();read.destroy();sim.destroy()
      return observations
    },{rows,hz:bodyHz,weights:parts.map(p=>p[1]),seconds})
  }
  if(process.argv.includes('--classify')){
    // Freeze the search before training the angle observer. Neither
    // winner may appear among the labelled examples, even on Ana.
    const {pool,chosen,validation}=JSON.parse(readFileSync('docs/people-body/motion-search.json','utf8'))
    const train=[]
    const unused=new Set(pool.map((_,i)=>i).filter(i=>!chosen.includes(i)&&safe(pool[i].trace)))
    for(let k=0;k<4;k++)for(const label of intent){
      const rank=i=>reward(pool[i].trace,label)
      const index=[...unused].sort((a,b)=>rank(b)-rank(a))[0]
      assert.ok(unused.delete(index))
      train.push({index,label})
    }
    const test=validation.flatMap(({person,kick,actual})=>actual.map(label=>
      ({index:chosen[intent.indexOf(label)],label,person,kick})))
    const poses=await episode([...train,...test].map(({index,person,kick})=>({
      ...row(person==='mira2'?mira2:ana,pool[index].action,kick),pose:true
    })))
    train.forEach((r,i)=>r.pose=poses[i])
    const guess=fitJudge(train)
    test.forEach((r,i)=>{
      r.pose=poses[train.length+i]
      r.prediction=guess(r.pose)
    })
    return {train,test}
  }
  const baseline=[base(ana,'walk'),base(ana,'quick')]
  const pool=[]
  function best(label){return pool.filter(p=>safe(p.trace)).sort((a,b)=>reward(b.trace,label)-reward(a.trace,label))}
  for(let round=0;round<rounds;round++){
    const actions=round===0?[...baseline]:[]
    for(const label of intent){
      const elite=best(label).slice(0,3).map(e=>e.action)
      if(round)assert.ok(elite.length)
      for(let i=0;i<5;i++)actions.push(candidate(elite,round))
    }
    const traces=await episode(actions.map(p=>row(ana,p)))
    actions.forEach((action,i)=>pool.push({round,action,trace:traces[i]}))
    console.error('round',round,'feasible',pool.filter(r=>safe(r.trace)).length,'of',pool.length,
      ...intent.map(label=>[label,best(label)[0]?.trace]))
  }
  const chosen=intent.map(label=>pool.indexOf(best(label)[0]))
  const validation=[]
  const held=[[mira2,0],[ana,5],[mira2,5],[mira2,-5]]
  const pairs=held.map(()=>random()<.5?[0,1]:[1,0])
  const traces=await episode(held.flatMap(([person,kick],i)=>[
    row(person,base(person,'walk'),kick),row(person,base(person,'quick'),kick),
    ...pairs[i].map(j=>row(person,pool[chosen[j]].action,kick))
  ]))
  for(const [i,[person,kick]] of held.entries()){
    const [walk,brisk,a,b]=traces.slice(4*i,4*i+4)
    const guess=identify(a,b)
    validation.push({person:person.id,kick,walk,brisk,a,b,guess,actual:pairs[i].map(j=>intent[j])})
  }
  return {seed,seconds,rounds,chosen,pool,validation}
})
console.log(JSON.stringify(report,(_,v)=>typeof v==='number'?+v.toFixed(6):v,2))
