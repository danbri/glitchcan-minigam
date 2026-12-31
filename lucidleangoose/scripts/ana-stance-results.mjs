// Apply one authenticated, complete ana-direct.yml artifact on its original base.
// The continuation follows the last round. A deployed actor must win separately.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, readdirSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import { decodeLearner } from './ana-muscle-learner.mjs'
import { stanceBlocks } from './ana-recovery.mjs'
import { interval } from './ana-stability.mjs'
import { policyRound } from '../src/engine/ana/ctrnn-gpu.js'

export function summary(rows){
  assert.equal(rows.length,6)
  const scores={standing:0,falls:0}
  for(const row of rows){
    assert.equal(typeof row.standing,'boolean')
    scores.standing+=Number(row.standing)
    scores.falls+=Number(row.grounded!==null)
    for(const key of ['early','quality','held','head','digits','variation','effort','grounded']){
      const v=key==='grounded'&&row.grounded===null?1.4:row[key]
      assert.ok(Number.isFinite(v)&&v>=0)
      scores[key]=(scores[key]??0)+v/rows.length
    }
  }
  return scores
}

export function improves(a,b){
  // Prioritize real balance over a short-window training score. Reject
  // earlier falls, worse holds, or extra head and finger loading.
  return a.standing>=b.standing&&a.falls<=b.falls&&a.held>=b.held&&
    a.grounded>=b.grounded&&a.head<=b.head&&a.digits<=b.digits&&a.variation<=b.variation&&
    a.quality>=b.quality&&a.early>=b.early&&
    (a.quality>b.quality||a.standing>b.standing||a.held>b.held||a.falls<b.falls)
}

if(import.meta.main){
  const [dir,revision,run,count]=process.argv.slice(2)
  assert.match(run,/^[1-9]\d+$/)
  assert.ok(['4','16','32'].includes(count))
  const docs='docs/people-body/proprioception'
  const read=(folder,file)=>readFileSync(join(folder,file),'utf8')
  const [base]=readdirSync(docs).filter(f=>/^round-\d+\.json$/.test(f)).sort((a,b)=>parseInt(b.slice(6))-parseInt(a.slice(6)))
  assert.ok(read(docs,base)===read(dir,base),'Stale PPO base')
  const start=JSON.parse(read(docs,base)).state
  let previous=start,win=policyRound
  const assessment=r=>JSON.parse(read(dir,'assessment-'+r+'.json'))
  const results={[win]:summary(assessment(win))}
  const candidates=new Map()
  for(let r=start.round+1;r<=start.round+Number(count);r++){
    const s=decodeLearner(read(dir,'round-'+r+'.json'),revision)
    assert.equal(s.round,r)
    assert.equal(s.lesson,'stance')
    assert.equal(s.seed,start.seed)
    assert.equal(s.decisions-previous.decisions,6*(stanceBlocks[previous.level]*interval-1))
    assert.ok(s.actorAdam.step>previous.actorAdam.step)
    if((r-start.round)%4===0){
      results[r]=summary(assessment(r))
      candidates.set(r,s.actor)
      if(improves(results[r],results[win]))win=r
    }
    previous=s
  }
  const record={run,revision,from:start.round,to:previous.round,defaultBefore:policyRound,defaultAfter:win,results}
  console.log(JSON.stringify(record,null,2))
  const save=(file,string)=>writeFileSync(join(docs,file),string)
  save('stance-'+previous.round+'.json',JSON.stringify(record,null,2)+'\n')
  save('round-'+previous.round+'.json',read(dir,'round-'+previous.round+'.json'))
  unlinkSync(join(docs,base))
  if(win!==policyRound){
    save('assessment-'+win+'.json',read(dir,'assessment-'+win+'.json'))
    writeFileSync('src/engine/ana/muscle-policy.json',JSON.stringify({round:win,...candidates.get(win)})+'\n')
  }
}
