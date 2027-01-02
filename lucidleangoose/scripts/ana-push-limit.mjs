// Largest push in each direction that she survives: a single push of .1 s on a quiet body, as from the button of the page.
//   node scripts/ana-push-limit.mjs <recipe.json>...      SEED=<n> for other bodies. Front means from the front: she moves backwards.
// Rule for a new version: docs/people-body/proprioception/free-weights.md
import {readFileSync} from 'node:fs'
import {basename} from 'node:path'
import {labs} from './ana-feedback-cma.mjs'
import {wire} from './ana-feedback-lateral.mjs'
import {reference,quiet} from './ana-feedback-trials.mjs'
const ways={front:[-1,0],back:[1,0],left:[0,1],right:[0,-1]},sizes=[9,12,15,18,21,24,28,32],lab=(await labs())[0]
const bodies=quiet(process.env.SEED?+process.env.SEED:undefined,6).slice(0,3)
for(const f of process.argv.slice(2)){
  const {gains,extra={}}=JSON.parse(readFileSync(f)),actor=wire(reference(),{...gains,...extra}),line=[]
  for(const [name,v] of Object.entries(ways)){
    const jobs=sizes.flatMap(n=>bodies.map((b,i)=>({...b,id:`limit-${n}-${i}`,shove:{block:5,impulse:v.map(x=>x*n)}})))
    const up=(await lab.brief(actor,jobs,50)).map(({path})=>path.every(s=>s.physics.hip>=.6))
    line.push(name+' '+sizes.map((n,i)=>`${n}:${up.slice(3*i,3*i+3).filter(Boolean).length}`).join(' '))
  }
  console.log(basename(f,'.json'),'(standing bodies of 3)\n  '+line.join('\n  '))
}
await lab.close();process.exit(0)
