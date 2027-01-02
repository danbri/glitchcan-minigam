// Evolution strategy on thousands of network weights (Salimans et al. 2017, arXiv 1703.03864): mirrored pairs,
// one shared step. A full covariance as in CMA-ES is not possible at this size.
//   node scripts/ana-es.mjs search <dir> <seed> <generations> <blocks> <start.json> <groups, such as motor,recur> [pairs] [spread] [rate]
//   node scripts/ana-es.mjs build <log.jsonl> <out.bin> [generation]     the weights again, from the scores in the log
//   node scripts/ana-es.mjs measure <start.json>                         how large a random change each group accepts
// Method and results: docs/people-body/proprioception/free-weights.md
import {readFileSync,existsSync,mkdirSync,appendFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {cells,features,muscleLayout as L,checkedMuscles} from '../src/engine/ana/ctrnn-gpu.js'
import {labs as openLabs} from './ana-feedback-cma.mjs'
import {wire} from './ana-feedback-lateral.mjs'
import {reference} from './ana-feedback-trials.mjs'
import {random} from './ana-stability.mjs'
import * as fast from './ana-quick.mjs'

// Weight indices of each group, and the size of a random change that it accepts.
const range=(a,n)=>Array.from({length:n},(_,i)=>a+i),row=m=>L.rowStart+m*L.rowWidth
export const groups={
  // All cells to the 72 body muscles, with offset and own feedback. Time constants stay.
  motor:[range(0,72).flatMap(m=>[...range(row(m),cells+1),row(m)+cells+2]),.004],
  // Cell to cell.
  recur:[range(features*cells,cells*cells),.008],
  // Sensor to cell.
  sense:[range(0,features*cells),.005],
}
const gauss=rng=>{let spare=null;return ()=>{if(spare!==null){const v=spare;spare=null;return v}
  const r=Math.sqrt(-2*Math.log(1-rng())),a=2*Math.PI*rng();spare=r*Math.sin(a);return r*Math.cos(a)}}
const noise=(seed,g,pair,n)=>{const z=gauss(random((Math.imul(seed,7919)+g*100003+pair*17+5)>>>0)),e=new Float32Array(n);for(let i=0;i<n;i++)e[i]=z();return e}

export function start({seed,names,pairs,spread,rate,base}){
  const index=[],size=[]
  for(const k of names){if(!groups[k])throw Error('Group '+k);for(const i of groups[k][0]){index.push(i);size.push(groups[k][1]*spread)}}
  return {seed,pairs,rate,index:Uint32Array.from(index),size:Float32Array.from(size),base:checkedMuscles(base),x:new Float32Array(index.length),v:new Float32Array(index.length),generation:0}
}
export function actor(s,e,sign=0){
  const weights=s.base.slice()
  for(let i=0;i<s.index.length;i++){const k=s.index[i];weights[k]=Math.max(-8,Math.min(8,weights[k]+s.size[i]*(s.x[i]+(sign?sign*e[i]:0))))}
  return {kind:reference().kind,weights}
}
// One step along the sum of the pairs, each weighted by its score difference. The length of the
// step is fixed (`rate` x the length of one random change), so a noisy generation cannot run away.
export function step(s,differences){
  const n=s.x.length,g=new Float32Array(n),sd=Math.sqrt(differences.reduce((a,d)=>a+d*d,0)/differences.length)
  if(!(sd>0)){s.generation++;return}
  differences.forEach((d,p)=>{const e=noise(s.seed,s.generation,p,n),k=Math.max(-2.5,Math.min(2.5,d/sd));for(let i=0;i<n;i++)g[i]+=k*e[i]})
  const unit=v=>{let a=0;for(const q of v)a+=q*q;return Math.sqrt(a)},length=unit(g)
  for(let i=0;i<n;i++)s.v[i]=.9*s.v[i]+.1*g[i]/length*Math.sqrt(n)
  for(let i=0;i<n;i++)s.x[i]=.998*s.x[i]+s.rate*s.v[i]
  s.generation++
}
const mean=x=>x.reduce((a,b)=>a+b,0)/x.length
const points=async(lab,a,tickets,blocks)=>(await lab.brief(a,tickets,blocks)).map(({ticket,path})=>fast.quick(ticket,path))
async function search(dir,seed,generations,blocks,file,names='motor,recur',pairs=160,spread=1,rate=.3,each=6){
  mkdirSync(dir,{recursive:true})
  const log=join(dir,`es-${seed}.jsonl`),gains=JSON.parse(readFileSync(file)).gains,setup={seed,file,gains,names:names.split(','),pairs,spread,rate,each,blocks}
  if(!existsSync(log))appendFileSync(log,JSON.stringify(setup)+'\n')
  const lines=readFileSync(log,'utf8').trim().split('\n').map(x=>JSON.parse(x)),s=start({...lines[0],base:wire(reference(),lines[0].gains)})
  let level=1;for(const r of lines.slice(1)){step(s,r.d);level=r.next}
  const lab=(await openLabs())[0]
  console.log('weights',s.index.length,'pairs',pairs,'from generation',s.generation)
  while(s.generation<generations&&!existsSync(join(dir,'STOP'))){
    const t=Date.now(),g=s.generation,all=fast.edges(1000*seed+g,level)
    // Each pair has its own share of new trials: both signs get the same ones, so the difference is fair.
    const sets=new Map(),share=p=>{const k=Math.floor(p*each/24);if(!sets.has(k))sets.set(k,fast.edges(1e6+1000*seed*7+g*97+k,level));const own=sets.get(k),n=24/each;return own.filter((_,i)=>i%n===p%n)}
    const [centre,...d]=await Promise.all([points(lab,actor(s),all,blocks).then(fast.brief),...Array.from({length:pairs},async(_,p)=>{
      const e=noise(seed,g,p,s.index.length),tickets=share(p),[a,b]=await Promise.all([1,-1].map(sign=>points(lab,actor(s,e,sign),tickets,blocks)))
      return +(mean(a.map(r=>r.points))-mean(b.map(r=>r.points))).toFixed(3)})])
    step(s,d)
    const next=fast.nextLevel(level,centre.falls),moved=Math.sqrt(mean(Array.from(s.x,v=>v*v)))
    appendFileSync(log,JSON.stringify({g,level,next,centre,d})+'\n')
    console.log('gen',g,'level',level,'| centre',centre.score.toFixed(2),'falls',centre.falls,'calm',centre.calm,JSON.stringify(centre.parts),'| difference',Math.sqrt(mean(d.map(x=>x*x))).toFixed(2),'moved',moved.toFixed(2),((Date.now()-t)/1000).toFixed(0)+'s')
    level=next
  }
  await lab.close()
}
function build(log,out,to=Infinity){
  const lines=readFileSync(log,'utf8').trim().split('\n').map(x=>JSON.parse(x)),s=start({...lines[0],base:wire(reference(),lines[0].gains)})
  for(const r of lines.slice(1))if(r.g<=to)step(s,r.d)
  writeFileSync(out,new Uint8Array(actor(s).weights.buffer));console.log('generation',s.generation,out)
}
async function measure(file){
  const lab=(await openLabs())[0],base=wire(reference(),JSON.parse(readFileSync(file)).gains),t=fast.edges(77003,1)
  const show=async(name,a)=>{const o=fast.brief(await points(lab,a,t,40));console.log(name.padEnd(16),o.score.toFixed(2),'falls',o.falls,JSON.stringify(o.parts))}
  await show('unchanged',{kind:base.kind,weights:base.weights})
  for(const k of Object.keys(groups))for(const spread of [.5,1,2,4]){const s=start({seed:5,names:[k],pairs:1,spread,rate:0,base});await show(k+' x '+spread,actor(s,noise(5,0,0,s.index.length),1))}
  await lab.close()
}
if(import.meta.main){
  const [, ,mode,...a]=process.argv
  await ({search:()=>search(a[0],+a[1],+a[2],+a[3],a[4],a[5],...a.slice(6).map(Number)),build:()=>build(a[0],a[1],a[2]?+a[2]:undefined),measure:()=>measure(a[0])})[mode]()
  process.exit(0)
}
