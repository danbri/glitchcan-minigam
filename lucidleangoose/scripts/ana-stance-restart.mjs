// Offline, explicit handoff at a completed batch boundary. The caller
// checks the last artifact against master and keeps that commit for rollback.
import {readFileSync,writeFileSync} from 'node:fs'
import {defaultWeights,policyRound} from '../src/engine/ana/ctrnn-gpu.js'
import {decodeLearner,encodeLearner,resumeStance} from './ana-muscle-learner.mjs'

export function restartStance(text,deployed,revision){
  const latest=decodeLearner(text,revision)
  const base=resumeStance(deployed,revision)
  const {kind,weights}=defaultWeights()
  if(base.round!==policyRound||base.actor.kind!==kind||
    weights.some((w,i)=>w!==base.actor.weights[i]))throw Error('Wrong deployed actor')
  if(latest.lesson!=='stance'||latest.level!==base.level||latest.seed!==base.seed||
    latest.round<=base.round||latest.decisions<=base.decisions||
    latest.restart?.round===latest.round)throw Error('Incompatible stance restart')
  // Carry global counters forward for fresh cohorts and ticket IDs. All
  // model parameters and optimizer histories come from the same parent.
  const {round,decisions}=latest
  return encodeLearner({...base,round,decisions,restart:{
    previous:JSON.parse(text).id,round,decisions,
    parent:JSON.parse(deployed).id,parentRound:base.round,parentDecisions:base.decisions,
  }})
}

if(import.meta.main){
  const [file,revision,output]=process.argv.slice(2)
  const deployed=readFileSync(new URL('../docs/people-body/proprioception/deployed.json',import.meta.url),'utf8')
  writeFileSync(output,restartStance(readFileSync(file,'utf8'),deployed,revision),{flag:'wx'})
}
