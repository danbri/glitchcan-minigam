// Second pass of episodic policy search on the exact browser build. Keep the
// worst perturbation in the objective, so a lucky long run cannot dominate.
import {run,policy} from './ana-walk.mjs'
import {readFileSync} from 'node:fs'
let seed=12829
const uniform=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
const scale=[.006,.006,.023,.004,.12,95,12,3,.25,5,.004,.024,.04,.05,.004,.004,.004]
const cases=[{},{strength:.99},{strength:1.01},{push:[0,2]},{push:[-2,0]},{stop:4}]
function score(p){
 const rewards=[]
 for(const c of cases){
   const r=run(p,{seconds:12,...c})
   const walking=c.stop??12
   const progress=Math.min(walking*.14,r.travel,.14*r.steps)
   rewards.push((r.up?3:0)+r.time*.2+6*progress/walking+Math.min(1,r.steps/walking)-1.5*r.side-2*r.slip)
 }
 return Math.min(...rewards)*.4+.6*rewards.reduce((a,b)=>a+b)/rewards.length
}
let elite=[]
function consider(p){
 const reward=score(p)
 if(!elite.length||reward>elite[0].reward) console.log(reward,JSON.stringify(p))
 elite.push({reward,p})
 elite.sort((a,b)=>b.reward-a.reward)
 elite=elite.slice(0,5)
}
consider(policy)
if(process.argv[2]){
 const rows=readFileSync(process.argv[2],'utf8').trim().split('\n')
 for(const line of rows.sort((a,b)=>+b.split(' ')[1]-a.split(' ')[1]).slice(0,8))consider(JSON.parse(line.slice(line.indexOf('['))))
}
for(let i=0;i<Number(process.argv[3]??100);i++){
 const base=elite[Math.floor(uniform()**2*elite.length)].p
 const width=.15+uniform()*.85
 consider(base.map((v,j)=>v+scale[j]*width*(uniform()+uniform()-1)))
}
