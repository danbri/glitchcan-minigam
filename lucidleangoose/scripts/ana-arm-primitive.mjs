// Reconstruct the local WebMCP intervention. This emits ordinary weight edits,
// never time-varying joint targets or execution-time muscle commands.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {checkedMuscles,muscleLayout as L,muscleKind,sensors,cells} from '../src/engine/ana/ctrnn-gpu.js'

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

// Small lab overlay. Keep other inputs and efferents on 45 and 66 intact.
// The larger stance experiment instead reassigns these cells completely.
export function headParameters(actor){
  const w=checkedMuscles(actor)
  const edits=[]
  for(const [id,sensor,value] of [[45,'Head gravity X',1.2],[66,'Head angular velocity Z',1]]){
    const from=sensors.indexOf(sensor)
    if(from<0)throw Error('Unknown head input')
    edits.push({target:'central',id,field:'sensor',from,value},
      {target:'central',id,field:'tau',value:.021})
  }
  for(const id of [34,35,70,71]){
    const row=L.rowStart+id*L.rowWidth
    const gain=id%2?-.7:1
    const trim=(id<70?-1:1)*(id%2?.0065:.013)
    for(const [from,delta] of [[45,-.22],[66,.16]]){
      edits.push({target:'muscle',id,field:'central',from,value:w[row+from]+gain*delta})
    }
    edits.push({target:'muscle',id,field:'bias',value:w[row+cells]+gain*.093+trim})
  }
  return edits
}

export function armCommands({head=false}={}){
  const bytes=readFileSync(new URL('../../ana-preview/holosuite/weights/980.bin',import.meta.url))
  if(createHash('sha256').update(bytes).digest('hex')!=='2541cc4a4bb0698f041b37ad2685b87fa9e1459564bf3ec8085c8cb8b6867e93')
    throw Error('Expected the original round 980 catalogue entry')
  const actor={kind:muscleKind,weights:new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4)}
  const parameters=armParameters(actor)
  const calls=[['edit',{reset:true}]]
  if(head)calls.push(['edit',{parameters:headParameters(actor)}])
  for(let i=0;i<parameters.length;i+=20)calls.push(['edit',{parameters:parameters.slice(i,i+20)}])
  calls.push(...armTrial({}),...armTrial({guard:1}),...armTrial({reach:1}),
    ['neural',{bank:'excitation',offset:8,limit:5}])
  return calls
}

if(import.meta.main){
  for(const request of armCommands({head:process.argv.includes('--head')}))console.log(JSON.stringify(request))
}
