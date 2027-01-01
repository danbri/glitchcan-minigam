// Read previously verified GPU recordings. A low neural command alone
// cannot establish adequate mechanical leverage at every joint.
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {muscleBlock,muscleTape} from './ana-muscle-ppo.mjs'
import {interval} from './ana-stability.mjs'
import {stanceTrace} from './ana-recovery.mjs'
import {digest} from './ana-hardware-host.mjs'
import {muscleRows} from '../src/holosuite/circuit.js'

const names=muscleRows().map(([name])=>name)
export function usage(path){
  // A brief settling transient can break contact in the first few ticks.
  // Include the opening and the entire longest continuous stand.
  const {best}=stanceTrace(path)
  if(!best)return null
  const end=Math.round(best.end/path[0].seconds)
  let command=0,activation=0,id=null,tick=null
  for(let t=0;t<=end;t++){
    for(let i=0;i<names.length;i++){
      const u=path[t].command[i]
      const value=path[t].local[4*i]
      if(!(u>=0&&u<=1&&value>=0&&value<=1))throw Error('Invalid muscle signal')
      command=Math.max(command,u)
      if(value>activation){activation=value;id=i;tick=t}
    }
  }
  return {through:end,failed:best.failed,command,activation,id,name:names[id]??null,tick}
}

export function readUsage(dir,result){
  const {meta,tickets,blocks}=result
  if(!/^[a-f0-9]{64}$/.test(meta.id))throw Error('Invalid recording id')
  const bytes=readFileSync(join(dir,meta.id+'.bin'))
  if(digest(bytes)!==meta.sha||bytes.length!==4*muscleBlock*tickets.length*blocks)
    throw Error('Expected the complete original recording')
  const data=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4)
  return tickets.map(({id},i)=>{
    const path=[]
    for(let b=0;b<blocks;b++){
      const at=(b*tickets.length+i)*muscleBlock
      path.push(...muscleTape(data.subarray(at,at+muscleBlock),id,b*interval))
    }
    return {trial:id,...usage(path)}
  })
}

if(import.meta.main){
  const [, ,dir,file='pairs.json']=process.argv
  const raw=readFileSync(join(dir,file),'utf8')
  const rows=file.endsWith('.jsonl')?raw.trim().split('\n').map(line=>JSON.parse(line)):JSON.parse(raw)
  for(const {name,set,strength,probe,result,...rest} of rows)
    console.log(JSON.stringify({name,set,strength,probe,usage:readUsage(dir,result??rest)}))
}
