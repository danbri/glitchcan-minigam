// Publish only the motor policy, never the critic, Adam history or training state.
// Keep a small rolling menu, including the highest-scoring accepted policy.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs'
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
// Keep the named recipes and the default that scripts/ana-viewer-recipe.mjs set.
const old=existsSync(dir+'/index.json')?JSON.parse(readFileSync(dir+'/index.json')):{}
const chosen=old.default in {...rounds,...old.recipes}?{default:old.default}:{}
writeFileSync(dir+'/index.json',JSON.stringify({latest,best,...chosen,rounds,...(old.recipes?{recipes:old.recipes}:{})},null,2)+'\n')

// A newer rollout can ship without rebuilding the bundled best actor.
// In that case this generator alone supplies the viewer publication inputs.
// A full Vite build writes the complete module list in its place.
if(process.env.ANA_BUILD_INPUTS){
  const inputs=['scripts/ana-viewer-weights.mjs','scripts/ana-muscle-learner.mjs',
    'scripts/ana-cohort.mjs','scripts/ana-recovery.mjs','scripts/ana-muscle-ppo.mjs',
    'scripts/ana-stability.mjs','src/engine/ana/ctrnn-gpu.js']
  writeFileSync(process.env.ANA_BUILD_INPUTS,inputs.map(p=>'lucidleangoose/'+p+'\0').join(''))
}
