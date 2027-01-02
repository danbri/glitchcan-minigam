// Put an offline feedback recipe in the Holosuite weight menu and make it the default.
// With --trial it is only a menu choice and the default does not change.
// The PPO rounds, the bundled fallback and the learner state do not change.
//   node scripts/ana-viewer-recipe.mjs <recipe.json> <key> <label> [--trial]
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { checkedMuscles } from '../src/engine/ana/ctrnn-gpu.js'
import { materialize } from './ana-feedback-evaluate.mjs'

const [, ,file,key,label,trial]=process.argv
if(!/^[a-z][a-z0-9-]*$/.test(key??'')||!label)throw Error('Usage: <recipe.json> <key> <label>')
const recipe=JSON.parse(readFileSync(file)),dir='../ana-preview/holosuite/weights/'
const bytes=Buffer.from(checkedMuscles(materialize(recipe)).buffer)
const index=JSON.parse(readFileSync(dir+'index.json'))
index.recipes={...index.recipes,[key]:{label,round:recipe.round,sha256:createHash('sha256').update(bytes).digest('hex')}}
if(trial!=='--trial')index.default=key
writeFileSync(dir+key+'.bin',bytes)
writeFileSync(dir+'index.json',JSON.stringify(index,null,2)+'\n')
console.log(key,index.recipes[key])
