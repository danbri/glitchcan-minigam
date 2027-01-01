// Compile an offline sensory recipe to a single, reversible holosuite_edit.
// No runtime dependency on the search, and no changes to catalogue weights.
import {readFileSync} from 'node:fs'
import {cells,features,sensors,muscleLayout as L,muscleKind,checkedMuscles} from '../src/engine/ana/ctrnn-gpu.js'
import {interventions} from '../src/holosuite/interventions.js'
import {digest} from './ana-hardware-host.mjs'
import {afferents,wire} from './ana-feedback.mjs'
import {armParameters} from './ana-arm-primitive.mjs'

export function neckBalance(actor){
  const parameters=[
    {target:'central',field:'sensor',id:50,from:sensors.indexOf('Head gravity Z'),value:1.8},
    {target:'central',field:'sensor',id:50,from:sensors.indexOf('J31 Rate'),value:1.4},
    {target:'central',field:'tau',id:50,value:.018},
  ]
  for(const id of [34,35,70,71]){
    const sign=id<70?-1:1
    const bias=actor.weights[L.rowStart+id*L.rowWidth+cells]
    parameters.push({target:'muscle',id,field:'bias',value:bias+sign*(id%2?.009:.018)},
      {target:'muscle',id,field:'central',from:50,value:sign*(id%2?.16:.32)})
  }
  return {isolate:[{id:50}],parameters}
}

export function compileLab(snapshot,base,arm=false,neck=false){
  const source={kind:base.kind,weights:Array.from(checkedMuscles(base))}
  if(digest(JSON.stringify(source))!==snapshot.source)throw Error('Wrong lab base')
  const actor=wire(source,snapshot.gains)
  if(digest(JSON.stringify(actor))!==snapshot.actor)throw Error('Unverified feedback recipe')
  const isolate=afferents.map(([id])=>({id}))
  const lab=interventions(source)
  const sink={setWeights(){},setClamps(){}}
  lab.edit(sink,{isolate})
  const parameters=[]
  function add(i,target,id,field,from){
    const value=actor.weights[i]
    if(value!==lab.policy.weights[i])parameters.push({target,id,field,...(from==null?{}:{from}),value})
  }
  for(const {id} of isolate){
    for(let j=0;j<features;j++)add(id*features+j,'central',id,'sensor',j)
    add(features*cells+id*cells+id,'central',id,'recurrent',id)
    add(L.tau-cells+id,'central',id,'bias')
    add(L.tau+id,'central',id,'tau')
  }
  for(let id=0;id<L.motors;id++){
    const row=L.rowStart+id*L.rowWidth
    for(const cell of isolate)add(row+cell.id,'muscle',id,'central',cell.id)
    add(row+cells,'muscle',id,'bias')
  }
  const input={reset:true,isolate,parameters}
  lab.edit(sink,input)
  if(lab.policy.weights.some((v,i)=>v!==actor.weights[i]))throw Error('Incomplete lab patch')
  if(neck){
    const extra=neckBalance(actor)
    isolate.push(...extra.isolate)
    for(const p of extra.parameters){
      const old=parameters.findIndex(q=>q.target===p.target&&q.id===p.id&&q.field===p.field&&q.from===p.from)
      if(old===-1)parameters.push(p)
      else parameters[old]=p
    }
    lab.edit(sink,input)
  }
  if(arm){
    parameters.push(...armParameters(actor))
    lab.edit(sink,input)
  }
  if(parameters.length>256)throw Error('Lab parameter budget exceeded')
  return {input,actor:lab.policy,round:snapshot.round}
}

export function labRecipe(file,root,arm=false,neck=false){
  const snapshot=JSON.parse(readFileSync(file))
  if(!Number.isSafeInteger(snapshot.round)||snapshot.round<1)throw Error('Expected a catalogue round')
  const bytes=readFileSync(new URL('weights/'+snapshot.round+'.bin',root))
  const weights=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4)
  return compileLab(snapshot,{kind:muscleKind,weights},arm,neck)
}

if(import.meta.main){
  const root=new URL('../../ana-preview/holosuite/',import.meta.url)
  const {input}=labRecipe(process.argv[2],root,process.argv.includes('--arm'),process.argv.includes('--neck'))
  console.log(JSON.stringify(['edit',input]))
}
