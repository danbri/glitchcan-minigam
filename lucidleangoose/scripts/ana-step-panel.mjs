// Compare fixed CMA means without selecting on the independent body set.
// node scripts/ana-step-panel.mjs <new directory> <port> <checkpoint directory> [finished development directory]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {plans,run,base} from './ana-twin-compare.mjs'
import {rows} from './ana-twin-summary.mjs'
import {check} from './ana-step-checkpoint.mjs'
import {gains} from './ana-step-search.mjs'
import {wire} from './ana-feedback-lateral.mjs'
import {reference,quiet} from './ana-feedback-trials.mjs'

const wide=JSON.parse(readFileSync(new URL('../docs/people-body/proprioception/cma/start-wide.json',import.meta.url))).gains
const actor=g=>wire(reference(),g)
const baseline={twin:base,wide}
export function candidates(dir){
  const variants={}
  for(const seed of [123,124]){
    const run=JSON.parse(readFileSync(join(dir,'step-'+seed+'.json')))
    assert.equal(seed,run.seed)
    const {means}=check(run)
    const latest={g:run.es.generation,mean:run.es.mean}
    const best=(a,b)=>a.score>=b.score?a:b
    const credit=(a,b)=>a.falls===b.falls?(a.credit>=b.credit?a:b):(a.falls<b.falls?a:b)
    const later=means.filter(m=>m.g>=latest.g/2)
    for(const entry of [latest,means.reduce(best),later.length?later.reduce(best):null,means.reduce(credit)]){
      if(!entry)continue
      const delta=gains(entry.mean,run.from,run.keys).g
      if(!Object.values(variants).some(v=>JSON.stringify(v)===JSON.stringify(delta)))
        variants['s'+seed+'g'+entry.g]=delta
    }
  }
  return {...variants,...baseline}
}
export function rank(data){
  const labels=[...new Set(data.map(r=>r.variant))]
  const both=e=>e.includes('R')&&e.includes('L')
  return labels.map(variant=>{
    const own=data.filter(r=>r.variant===variant),up=own.filter(r=>r.fall<0)
    return {variant,total:own.length,up:up.length,both:up.filter(r=>both(r.clear)).length,
      alternate:up.reduce((s,r)=>s+r.alt,0),published:own.filter(r=>both(r.published)).length,
      publishedUp:up.filter(r=>both(r.published)).length}
  }).sort((a,b)=>b.both-a.both||b.up-a.up||b.alternate-a.alternate)
}
export function independent(variants,dev){
  const order=rank(rows(dev))
  const label=order.find(r=>r.variant.startsWith('s')).variant
  const record=JSON.parse(readFileSync(join(dev,'plan.json')))
  assert.deepEqual(record.variants,variants)
  const selected={[label]:variants[label],...baseline}
  const actors=[],tickets=[],labels={}
  const bodies=[127601,127602,127603].flatMap(seed=>quiet(seed,6).slice(1,5).map((t,i)=>({
    ...t,id:seed+'-'+(i+1),request:{amount:1,from:10}})))
  for(const [name,g] of Object.entries(selected))for(let j=0;j<bodies.length;j+=2){
    actors.push(actor(g))
    tickets.push(...bodies.slice(j,j+2))
    labels[name+'_'+j/2]=g
  }
  return {actors,batches:[{label:'independent',blocks:80,tickets}],variants:labels}
}
if(import.meta.main){
  const [, ,dir,port,source,dev]=process.argv
  if(dir==='rank')console.table(rank(rows(port).map(r=>({...r,variant:r.variant.split('_')[0]}))))
  else{
    const variants=candidates(source)
    run(dir,port,dev?independent(variants,dev):plans(variants,actor))
  }
}
