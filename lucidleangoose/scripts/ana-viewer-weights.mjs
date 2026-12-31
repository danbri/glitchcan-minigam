// Publish only the motor policy, never the critic, Adam history or training state.
// Keep a small rolling menu, including the highest-scoring accepted policy.
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { decodeLearner } from './ana-muscle-learner.mjs'
import { checkedMuscles, policyRound } from '../src/engine/ana/ctrnn-gpu.js'

const docs='docs/people-body/proprioception',dir='../ana-preview/holosuite/weights'
mkdirSync(dir,{recursive:true})
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
function add(file){
  const text=readFileSync(file,'utf8')
  const {actor,round}=decodeLearner(text,JSON.parse(text).state.revision)
  const bytes=Buffer.from(checkedMuscles(actor).buffer)
  writeFileSync(dir+'/'+round+'.bin',bytes)
  return round
}
const files=readdirSync(docs).filter(f=>/^round-\d+\.json$/.test(f))
if(files.length!==1)throw Error('Expected a single rolling checkpoint')
const latest=add(docs+'/'+files[0]),best=add(docs+'/deployed.json')
if(best!==policyRound||best>latest)throw Error('Inconsistent viewer checkpoint rounds')
const rounds={}
const list=readdirSync(dir).filter(f=>/^\d+\.bin$/.test(f)).map(f=>parseInt(f)).sort((a,b)=>b-a)
for(const [i,r] of list.entries()){
  const file=dir+'/'+r+'.bin'
  if(i>=6&&r!==best)unlinkSync(file)
  else rounds[r]=hash(readFileSync(file))
}
writeFileSync(dir+'/index.json',JSON.stringify({latest,best,rounds},null,2)+'\n')
