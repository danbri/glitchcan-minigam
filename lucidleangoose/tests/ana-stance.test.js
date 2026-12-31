import test from 'node:test'
import assert from 'node:assert/strict'
import { improves,summary } from '../scripts/ana-stance-results.mjs'
import { balanceQuality } from '../scripts/ana-recovery.mjs'

test('quiet feedback distinguishes rotation, slipping, unloading and other support',()=>{
  const p={left:.5,right:.5,up:1,com:1,hip:.9,other:0,speed:0,spin:0,slip:0,offset:0}
  assert.equal(balanceQuality(p),1)
  for(const change of [{left:0},{right:0},{spin:.5},{speed:.18},{slip:.2},{other:.1},{up:.8},{hip:.65}]){
    assert.ok(balanceQuality({...p,...change})<1)
  }
})
test('standing selection preserves real holds, landing time and hand and head loads',()=>{
  const row={standing:false,grounded:1,early:.5,quality:.2,held:.06,head:0,digits:.3,effort:.1,variation:.2}
  const base=summary(Array(6).fill(row))
  const better={...base,quality:base.quality+.000001}
  assert.ok(improves(better,base))
  assert.ok(!improves(base,base))
  for(const change of [{grounded:.9},{held:.05},{head:.01},{digits:.4},{early:.4},{variation:.21}])
    assert.ok(!improves({...better,...change},base))
  assert.throws(()=>summary(Array(6).fill({...row,quality:NaN})))
})
