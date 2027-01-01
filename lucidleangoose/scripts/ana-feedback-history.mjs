// Verify the saved six-body summaries and regenerate every proposed actor.
// Full tape replay happens at recording time, before practice tapes expire.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {digest} from './ana-hardware-host.mjs'
import {wire,routes} from './ana-feedback.mjs'
import {initial,conditions,propose,objective,status} from './ana-feedback-search.mjs'
import {reference,version} from './ana-feedback-trials.mjs'

export function history(dir){
  const read=name=>JSON.parse(readFileSync(join(dir,name+'.json')))
  const state=read('search')
  const source=reference()
  assert.equal(state.version,version)
  assert.equal(state.source,digest(JSON.stringify(source)))
  const lines=['trial,label,blocks,accepted,objective,mean,worst,quiet,standing,falls,peakHead,peakDigits,activationError,actor,request,tape']
  let parent,gains=initial,blocks=10,wins=0
  const length=2*Object.keys(routes).length+12
  for(let epoch=0;lines.length<=state.count;epoch++){
    const tickets=conditions(epoch)
    for(let index=-1;index<length&&lines.length<=state.count;index++){
      const params=index<0?gains:propose(gains,epoch,index)
      if(index>=0&&index<length-12&&JSON.stringify(params)===JSON.stringify(gains))continue
      const label='e'+epoch+'-'+(index<0?'start':index)
      const row=read('results/'+label)
      const actor=wire(source,params)
      const metrics=status(row.stats)
      assert.equal(row.stats.length,6)
      assert.equal(row.parent,parent?.meta.id)
      assert.equal(row.blocks,blocks)
      assert.deepEqual(row.params,params)
      assert.equal(row.actor,digest(JSON.stringify(actor)))
      assert.equal(row.meta.id,digest(JSON.stringify({version,label,actor,tickets,blocks})))
      assert.match(row.meta.sha,/^[a-f0-9]{64}$/)
      assert.deepEqual(row.metrics,metrics)
      assert.equal(row.score,objective(row.stats))
      const {held,worst,quiet,standing,falls,head,digits}=metrics
      const previous=parent?.metrics
      const accepted=index<0||(row.score>parent.score&&head<=previous.head&&
        digits<=Math.max(.5,previous.digits)&&falls<=previous.falls&&standing>=previous.standing)
      assert.equal(row.accepted,accepted)
      if(accepted){
        if(index>=0)wins++
        parent=row
        gains=params
      }
      lines.push([lines.length,label,blocks,Number(accepted),row.score,held,worst,quiet,standing,falls,
        head,digits,row.activationError,row.actor,row.meta.id,row.meta.sha].join(','))
    }
    if(parent.metrics.quiet>.6*blocks/10||parent.metrics.held>.55*blocks/10)blocks=Math.min(28,blocks+4)
  }
  assert.equal(parent.meta.id,state.id)
  assert.deepEqual(gains,state.gains)
  assert.equal(wins,state.wins)
  return lines.join('\n')+'\n'
}

if(import.meta.main)process.stdout.write(history(process.argv[2]))
