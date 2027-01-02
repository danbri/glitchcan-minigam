// Convert the validated two-body batches into one table, including every failure.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'

export function rows(dir){
  const read=name=>JSON.parse(readFileSync(join(dir,name+'.json')))
  const plan=read('plan')
  return plan.batches.flatMap((batch,i)=>{
    const group=read(i)
    assert.equal(group.label,batch.label)
    assert.equal(group.rows.length,batch.tickets.length)
    return group.rows.map(({variant,id,fall,low,clear,minWidth,endWidth,hip,completed,error,command,published},lane)=>{
      assert.equal(id,batch.tickets[lane].id)
      assert.equal(variant,Object.keys(plan.variants)[lane>>1])
      const alternating=clear.replace(/(.)\1+/g,'$1')
      const promising=fall<0&&alternating.length>=3&&endWidth>60
      return {variant,id,fall,low,clear,alt:alternating.length,promising:+promising,
        minWidth,endWidth,hip,activation:error,command,...(published===undefined?{}:{published}),
        events:completed.map(e=>[e.foot,e.start,e.count,e.high,e.best,e.knee,e.approxWidth].join('/')).join(' ')}
    })
  })
}
if(import.meta.main){
  const data=rows(process.argv[2])
  console.log(Object.keys(data[0]).join(','))
  for(const r of data)console.log(Object.values(r).join(','))
}
