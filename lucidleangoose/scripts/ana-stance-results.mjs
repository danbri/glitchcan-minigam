// Compare a completed practice batch on its original base. GitHub supplies a
// numeric run ID. Local batches identify the final learner by its full digest.
// The continuation follows the last round. A deployed actor must win separately.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync, readdirSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import { decodeLearner,resumeStance } from './ana-muscle-learner.mjs'
import { practiceBlocks } from './ana-recovery.mjs'
import { interval } from './ana-stability.mjs'
import { policyRound } from '../src/engine/ana/ctrnn-gpu.js'

export function summary(rows){
  assert.equal(rows.length,6)
  const scores={standing:0,falls:0}
  for(const row of rows){
    assert.equal(typeof row.standing,'boolean')
    scores.standing+=Number(row.standing)
    scores.falls+=Number(row.grounded!==null)
    for(const window of ['opening','stance']){
      const terms=scores[window]??={}
      for(const k of ['pressure','bend','head','calfCost','neckCost','bonus']){
        const v=row[window]?.[k]
        assert.ok(Number.isFinite(v)&&v>=(k==='bonus'?-.11:0)&&v<=1+1e-6)
        terms[k]=(terms[k]??0)+v/rows.length
      }
    }
    for(const key of ['early','quality','held','head','digits','variation','effort','grounded']){
      const v=key==='grounded'&&row.grounded===null?1.4:row[key]
      assert.ok(Number.isFinite(v)&&v>=0)
      scores[key]=(scores[key]??0)+v/rows.length
    }
  }
  return scores
}

// In seconds of support. Integrate continuous quality over the roughly
// 1.4 s trial, emphasizing the first 0.3 s where balance is usually lost.
// Penalize variation and effort at their training rates. A slower collapse
// or reduced effort alone cannot qualify a candidate.
export function stanceScore(s){
  return s.held+.3*s.early+1.4*s.quality+.1*s.grounded
    +.3*s.opening.bonus+1.4*s.stance.bonus
    -.3*s.effort-.02*s.variation-.01*s.digits
}

export function improves(a,b){
  if(a.standing<b.standing||a.falls>b.falls||a.head>b.head)return false
  // Protect against a collapse a full recording block earlier, and
  // against transferring substantial new impact to the fingers.
  if(a.grounded<b.grounded-.1||a.digits>Math.max(.5,b.digits))return false
  if(a.standing>b.standing||a.falls<b.falls)return true
  const physicalGain=['opening','stance'].some(w=>
    ['pressure','bend','head'].some(k=>a[w][k]>b[w][k]))
  return (a.held>b.held||a.quality>b.quality||a.early>b.early||physicalGain)&&stanceScore(a)>stanceScore(b)
}

if(import.meta.main){
  const [dir,revision,run,count]=process.argv.slice(2)
  assert.match(run,/^(?:[1-9]\d*|local-[a-f0-9]{64})$/)
  assert.ok(['4','16','32'].includes(count))
  const docs='docs/people-body/proprioception'
  const read=(folder,file)=>readFileSync(join(folder,file),'utf8')
  const [base]=readdirSync(docs).filter(f=>/^round-\d+\.json$/.test(f)).sort((a,b)=>parseInt(b.slice(6))-parseInt(a.slice(6)))
  assert.ok(read(docs,base)===read(dir,base),'Stale PPO base')
  const start=resumeStance(read(docs,base),revision)
  let previous=start,win=policyRound
  const assessment=r=>JSON.parse(read(dir,'assessment-'+r+'.json'))
  const results={[win]:summary(assessment(win))}
  const candidates=new Map()
  for(let r=start.round+1;r<=start.round+Number(count);r++){
    const s=decodeLearner(read(dir,'round-'+r+'.json'),revision)
    assert.equal(s.round,r)
    assert.equal(s.lesson,'stance')
    assert.equal(s.seed,start.seed)
    assert.equal(s.foundationFrom,start.foundationFrom)
    assert.ok(s.level===previous.level||s.level===previous.level+1)
    assert.equal(s.decisions-previous.decisions,6*(practiceBlocks(previous)*interval-1))
    assert.ok(s.actorAdam.step>previous.actorAdam.step)
    if((r-start.round)%4===0){
      results[r]=summary(assessment(r))
      candidates.set(r,s.actor)
      if(improves(results[r],results[win]))win=r
    }
    previous=s
  }
  if(run.startsWith('local-'))
    assert.equal(run,'local-'+JSON.parse(read(dir,'round-'+previous.round+'.json')).id)
  const record={run,revision,from:start.round,to:previous.round,levelBefore:start.level,
    trainingRollouts:6*(previous.round-start.round),trainingDecisions:previous.decisions-start.decisions,
    levelAfter:previous.level,defaultBefore:policyRound,defaultAfter:win,
    scores:Object.fromEntries(Object.entries(results).map(([r,s])=>[r,stanceScore(s)])),results}
  console.log(JSON.stringify(record,null,2))
  const save=(file,string)=>writeFileSync(join(docs,file),string)
  save('stance-'+previous.round+'.json',JSON.stringify(record,null,2)+'\n')
  save('round-'+previous.round+'.json',read(dir,'round-'+previous.round+'.json'))
  unlinkSync(join(docs,base))
  if(win!==policyRound){
    // The deployed actor may come from the middle of this batch. Keep
    // that precise critic and both sets of Adam moments beyond artifact
    // expiry. Only round-*.json is selected for ordinary continuation.
    save('deployed.json',read(dir,'round-'+win+'.json'))
    save('actor-'+win+'.sha256',createHash('sha256').update(JSON.stringify(candidates.get(win))).digest('hex')+'\n')
    save('assessment-'+win+'.json',read(dir,'assessment-'+win+'.json'))
    writeFileSync('src/engine/ana/muscle-policy.json',JSON.stringify({round:win,...candidates.get(win)})+'\n')
  }
}
