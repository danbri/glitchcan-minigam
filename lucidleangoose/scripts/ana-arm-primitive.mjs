// Reconstruct the local WebMCP intervention. This emits ordinary weight edits,
// never time-varying joint targets or execution-time muscle commands.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {checkedMuscles,muscleLayout as L,muscleKind} from '../src/engine/ana/ctrnn-gpu.js'

const central=[105,104,23,34,85,7,82,47]
const decoder=[1.1986,-.6402,-.2222,-.5326,.5421,-.032,.4091,-.3553]
const elbow=[1,1,1.2,-.73,-.73]

export function armParameters(actor){
  const w=checkedMuscles(actor)
  const parameters=[]
  for(const start of [8,44]){
    for(const [i,g] of elbow.entries()){
      const id=start+i
      for(const [j,from] of central.entries()){
        const original=w[L.rowStart+id*L.rowWidth+from]
        const value=original+.065*g*decoder[j]
        parameters.push({target:'muscle',field:'central',id,from,value})
      }
    }
  }
  return parameters
}

export function armTrial(cues){
  const calls=[['trial',{action:'restart',limp:false,strengthPercent:100,cues}]]
  for(let i=0;i<3;i++){
    calls.push(['trial',{action:'step',ticks:24}],['joints',{match:'elbow'}],['muscles',{offset:8,limit:5}])
  }
  return calls
}

export function armCommands(){
  const bytes=readFileSync(new URL('../../ana-preview/holosuite/weights/980.bin',import.meta.url))
  if(createHash('sha256').update(bytes).digest('hex')!=='2541cc4a4bb0698f041b37ad2685b87fa9e1459564bf3ec8085c8cb8b6867e93')
    throw Error('Expected the original round 980 catalogue entry')
  const actor={kind:muscleKind,weights:new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4)}
  const parameters=armParameters(actor)
  const calls=[['edit',{reset:true}]]
  for(let i=0;i<parameters.length;i+=20)calls.push(['edit',{parameters:parameters.slice(i,i+20)}])
  calls.push(...armTrial({}),...armTrial({guard:1}),...armTrial({reach:1}),
    ['neural',{bank:'excitation',offset:8,limit:5}])
  return calls
}

if(import.meta.main)for(const request of armCommands())console.log(JSON.stringify(request))
