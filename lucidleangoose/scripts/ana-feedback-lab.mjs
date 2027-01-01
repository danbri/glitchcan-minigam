// Compile an offline sensory recipe to a single, reversible holosuite_edit.
// No runtime dependency on the search, and no changes to catalogue weights.
import {readFileSync} from 'node:fs'
import {cells,features,muscleLayout as L,muscleKind,checkedMuscles} from '../src/engine/ana/ctrnn-gpu.js'
import {interventions} from '../src/holosuite/interventions.js'
import {digest} from './ana-hardware-host.mjs'
import {afferents,wire} from './ana-feedback.mjs'
import {armParameters} from './ana-arm-primitive.mjs'

export function compileLab(snapshot,base,arm=false){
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
  if(arm){
    parameters.push(...armParameters(actor))
    lab.edit(sink,input)
  }
  if(parameters.length>256)throw Error('Lab parameter budget exceeded')
  return {input,actor:lab.policy,round:snapshot.round}
}

export function labRecipe(file,root,arm=false){
  const snapshot=JSON.parse(readFileSync(file))
  if(!Number.isSafeInteger(snapshot.round)||snapshot.round<1)throw Error('Expected a catalogue round')
  const bytes=readFileSync(new URL('weights/'+snapshot.round+'.bin',root))
  const weights=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4)
  return compileLab(snapshot,{kind:muscleKind,weights},arm)
}

if(import.meta.main){
  const root=new URL('../../ana-preview/holosuite/',import.meta.url)
  const {input}=labRecipe(process.argv[2],root,process.argv.includes('--arm'))
  console.log(JSON.stringify(['edit',input]))
}
