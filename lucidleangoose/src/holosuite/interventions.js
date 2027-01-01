// One private overlay per explicitly opened lab. The original checkpoint is
// never mutated. Replay segments can cheaply share an immutable overlay.
import { cells, features, sensors, goalCell, muscleLayout as L, checkedMuscles } from '../engine/ana/ctrnn-gpu.js'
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
  motorInputScale:{type:'number',minimum:.5,maximum:1,
    description:'Absolute multiplier on all muscles’ central, bias, length and rate weights after sparse edits. Preserves time constants and feedback from excitation, activation and normalized tension. Set 1 to undo.'},
  isolate:list({id:{type:'integer',minimum:0,maximum:goalCell-1}},['id']),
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

// Clear ordinary incoming and outgoing coefficients, retaining time constants.
// The resettable reference keeps thousands of zeros out of the sparse edit log.
function isolateCells(next,selection){
  const reference=next.reference.slice()
  const isolated=new Set(next.isolated),weights=new Map(next.weights)
  function clear(start,n=1){
    reference.fill(0,start,start+n)
    for(let i=start;i<start+n;i++)weights.delete(i)
  }
  for(const {id:c} of selection){
    index(c,goalCell)
    isolated.add(c)
    clear(c*features,features)
    clear(features*cells+c*cells,cells)
    for(let i=0;i<cells;i++)clear(features*cells+i*cells+c)
    clear(L.tau-cells+c)
    clear(L.cueStart+c*L.cues,L.cues)
    for(let i=0;i<L.motors;i++)clear(L.rowStart+i*L.rowWidth+c)
  }
  Object.assign(next,{reference,isolated,weights})
}

// Apply once to a fresh copy of the edited weights. At double strength, a
// matched trajectory should already halve drive, activation and force/capacity.
export function scaledMotorWeights(data,scale){
  if(!Number.isFinite(scale)||scale<.5||scale>1)throw RangeError('Expected motor input scale 0.5–1')
  const w=checkedMuscles(data)
  for(let i=0;i<L.motors;i++){
    const row=L.rowStart+i*L.rowWidth
    const p=row+cells
    for(let j=row;j<=p;j++)w[j]*=scale
    w[p+5]*=scale
    w[p+6]*=scale
  }
  return w
}

export function interventions(base){
  const empty={weights:new Map(),pins:new Map(),isolated:new Set(),reference:base.weights,motorInputScale:1}
  let current=empty,policy=base
  function restore(batch,next){
    if(next===current)return
    // Validate the whole transaction before publishing either buffer.
    if(next.weights!==current.weights||next.motorInputScale!==current.motorInputScale){
      const weights=next.reference.slice()
      for(const [i,p] of next.weights)weights[i]=p.value
      const data={kind:base.kind,weights}
      if(next.motorInputScale===1)checkedMuscles(data)
      else data.weights=scaledMotorWeights(data,next.motorInputScale)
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
    get modified(){return !!(current.weights.size+current.pins.size+current.isolated.size||current.motorInputScale!==1)},
    restore,
    edit(batch,{reset,releaseAll,isolate,parameters,clamps,release,motorInputScale}){
      if(!reset&&!releaseAll&&!isolate&&!parameters&&!clamps&&!release&&motorInputScale===undefined)
        throw Error('Specify an edit or reset')
      const next={...(reset?empty:current)}
      if(motorInputScale!==undefined)next.motorInputScale=motorInputScale
      if(isolate)isolateCells(next,isolate)
      if(parameters){
        next.weights=new Map(next.weights)
        for(const p of parameters){
          const i=parameter(p)
          if(p.field==='tau'&&(p.value<.01||p.value>2))throw Error('Tau must be 0.01–2 seconds')
          if(Math.fround(p.value)===next.reference[i])next.weights.delete(i)
          else next.weights.set(i,{...p,value:Math.fround(p.value)})
        }
        // A full stance recipe can occupy an entire 256-item transaction.
        // Leave room for the next experiment without enlarging each request.
        if(next.weights.size>512)throw Error('Limit of 512 simultaneous weight changes')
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
        isolated:[...current.isolated],motorInputScale:current.motorInputScale,
        changes:Array.from(current.weights,([i,p])=>({...p,original:base.weights[i],
          ...(current.motorInputScale===1?{}:{effective:policy.weights[i]})})),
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
