// Frozen weights. Sweep maximum force on copies of the same quiet body.
// Use with ana-hardware-host.mjs in the same recording directory.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {quiet,reference} from './ana-feedback-trials.mjs'
import {catalogue,materialize,measure} from './ana-feedback-evaluate.mjs'
import {guardActors} from './ana-cue-check.mjs'

export function strengthTrials(){
  const [body]=quiet()
  return [90,100,105,110,115,130].map(percent=>({
    ...body,id:'strength-'+percent,condition:{...body.condition,strength:percent/100}
  }))
}

if(import.meta.main){
  const dir=process.argv[2]
  if(!dir)throw Error('Expected a hardware recording directory')
  const path=new URL('../docs/people-body/proprioception/feedback-201.json',import.meta.url)
  const {adjusted}=guardActors(materialize(JSON.parse(readFileSync(path))),.008)
  const source=reference()
  assert.deepEqual(source,catalogue(980).actor,'Expected the original PPO 980 reference')
  const actors={latest:catalogue(1008).actor,source,edited:adjusted}
  for(const [name,actor] of Object.entries(actors)){
    const result=await measure(dir,'strength-'+name,actor,{tickets:strengthTrials(),blocks:26})
    console.log(JSON.stringify({name,...result}))
  }
}
