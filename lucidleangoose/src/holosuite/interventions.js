// One private overlay per explicitly opened lab. The original checkpoint is
// never mutated. Replay segments can cheaply share an immutable overlay.
import { cells, features, sensors, muscleLayout as L, checkedMuscles } from '../engine/ana/ctrnn-gpu.js'
import { muscleRows } from './circuit.js'

const muscles=muscleRows().map(([name])=>name)
const banks={sensor:[0,features],central:[features,cells],
  excitation:[features+cells,L.motors],activation:[features+cells+L.motors,L.motors]}
const feedback=['bias','tau','self','activation','tension','length','rate']
const fields=['sensor','recurrent','cue','central',...feedback]
const id={type:'integer',minimum:0,maximum:features-1}
const bank={type:'string',enum:Object.keys(banks)}
const value={type:'number',minimum:-8,maximum:8}
const list=(properties,required)=>({type:'array',minItems:1,maxItems:256,
  items:{type:'object',properties,required,additionalProperties:false}})
const address={target:{type:'string',enum:['central','muscle']},id,field:{type:'string',enum:fields},from:id}
const keys=['target','id','field']
const pin={bank,id}
export const inspectSchema={bank,offset:id,limit:{type:'integer',minimum:1,maximum:150},
  match:{type:'string',maxLength:80},parameters:list(address,keys)}
export const editSchema={reset:{type:'boolean'},releaseAll:{type:'boolean'},
  parameters:list({...address,value},[...keys,'value']),
  clamps:list({...pin,value},['bank','id','value']),release:list(pin,['bank','id'])}

function index(i,n){
  if(!Number.isInteger(i)||i<0||i>=n)throw RangeError('Expected index 0–'+(n-1))
  return i
}
function slot({bank,id}){
  const [start,n]=banks[bank]
  return start+index(id,n)
}
function parameter({target,id,field,from}){
  if(target==='central'){
    index(id,cells)
    if(field==='sensor')return id*features+index(from,features)
    if(field==='recurrent')return features*cells+id*cells+index(from,cells)
    if(field==='cue')return L.cueStart+id*L.cues+index(from,L.cues)
    if(from===undefined && (field==='bias'||field==='tau'))return L.tau+id-(field==='bias'?cells:0)
  }else if(target==='muscle'){
    const row=L.rowStart+index(id,L.motors)*L.rowWidth
    if(field==='central')return row+index(from,cells)
    if(from===undefined && feedback.includes(field))return row+cells+feedback.indexOf(field)
  }
  throw Error('Invalid parameter or unexpected source index')
}

export function interventions(base){
  const empty={weights:new Map(),pins:new Map()}
  let current=empty,policy=base
  function restore(batch,next){
    if(next===current)return
    // Validate the whole transaction before publishing either buffer.
    if(next.weights!==current.weights){
      const weights=base.weights.slice()
      for(const [i,p] of next.weights)weights[i]=p.value
      const data={kind:base.kind,weights}
      checkedMuscles(data)
      batch.setWeights(data)
      policy=data
    }
    if(next.pins!==current.pins){
      const pins=new Float32Array(features+cells+2*L.motors).fill(-2)
      for(const [i,p] of next.pins)pins[i]=p.value
      batch.setClamps(pins)
    }
    current=next
  }
  return {
    get policy(){return policy},
    get snapshot(){return current},
    get modified(){return !!(current.weights.size+current.pins.size)},
    restore,
    edit(batch,{reset,releaseAll,parameters,clamps,release}){
      if(!reset&&!releaseAll&&!parameters&&!clamps&&!release)throw Error('Specify an edit or reset')
      const next={...(reset?empty:current)}
      if(parameters){
        next.weights=new Map(next.weights)
        for(const p of parameters){
          const i=parameter(p)
          if(p.field==='tau'&&(p.value<.01||p.value>2))throw Error('Tau must be 0.01–2 seconds')
          if(Math.fround(p.value)===base.weights[i])next.weights.delete(i)
          else next.weights.set(i,{...p,value:Math.fround(p.value)})
        }
        if(next.weights.size>256)throw Error('Limit of 256 simultaneous weight changes')
      }
      if(releaseAll)next.pins=empty.pins
      if(release||clamps){
        next.pins=new Map(next.pins)
        for(const p of release??[])next.pins.delete(slot(p))
        for(const p of clamps??[]){
          const min=['central','sensor'].includes(p.bank)?-1:0
          if(!(p.value>=min&&p.value<=1))throw Error(p.bank+' range '+min+' to 1')
          next.pins.set(slot(p),{...p})
        }
      }
      restore(batch,next)
    },
    inspect({bank,offset=0,limit=20,match='',parameters=[]},{summary,brain,activations,recruitment}){
      const data={tick:summary.tick,ppo:summary.ppo,modified:this.modified,
        changes:Array.from(current.weights,([i,p])=>({...p,original:base.weights[i]})),
        clamps:[...current.pins.values()],
        parameters:parameters.map(p=>{
          const i=parameter(p)
          return {...p,value:policy.weights[i],original:base.weights[i]}
        })}
      if(bank){
        const [start,n]=banks[bank]
        const found=Array.from({length:n},(_,id)=>({
          id,name:bank==='sensor'?sensors[id]:bank==='central'?'Central '+id:muscles[id],
          value:(bank==='activation'?activations?.[id]:brain?.[start+id])??null,
          clamp:current.pins.get(start+id)?.value??null,
          // Values from the original GPU solve, even after a paused weight edit.
          ...(bank==='excitation'&&recruitment?{drive:Object.fromEntries(
            ['bias','self','central','feedback','sum','target','previous','unclamped']
              .map((key,k)=>[key,recruitment[8*id+k]]))}:{}),
        })).filter(row=>row.name.toLowerCase().includes(match.toLowerCase()))
        Object.assign(data,{bank,total:found.length,nodes:found.slice(offset,offset+limit)})
      }
      return data
    },
  }
}
