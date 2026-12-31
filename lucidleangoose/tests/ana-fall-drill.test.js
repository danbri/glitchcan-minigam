import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fallDrill } from '../src/engine/ana/fall-drill.js'

function trial(mode){
  const drill=fallDrill(),events=[]
  let time=0,fallen=false
  const down=()=>fallen
  const push=(x,z)=>events.push({time,x,z})
  drill.restart(mode)
  return {events,
    advance(ticks,manual=false){
      const end=time+ticks
      while(time<end){
        const count=Math.min(end-time,1+time%8)
        const step=drill.take(count,down,push,manual)
        assert.ok(step>0&&step<=count)
        time+=step
        manual=false
      }
    },
    change(next){drill.change(next,down)},
    restart(next){time=0;fallen=false;drill.restart(next)},
    land(){fallen=true},
  }
}

test('a fresh Get up receives one disturbance, even across repeated mode changes',()=>{
  const a=trial('rise')
  a.advance(103)
  a.change('fall')
  a.advance(34)
  a.change('rise')
  a.advance(112)
  a.change('rise')
  a.advance(900)
  assert.deepEqual(a.events,[{time:144,x:-100,z:0}])
})

test('Get up continues a passive fall and restart creates a fresh trial',()=>{
  const a=trial('fall')
  a.advance(530)
  a.land()
  a.change('rise')
  a.advance(600)
  assert.equal(a.events.length,1)
  a.restart('rise')
  a.advance(350)
  assert.equal(a.events.length,2)
})

test('never shove a fallen body or add a second impact to an explicit push',()=>{
  for(const when of ['before','during','manual']){
    const a=trial('balance')
    if(when==='before')a.land()
    a.change('rise')
    a.advance(100)
    if(when==='during')a.land()
    a.advance(400,when==='manual')
    assert.deepEqual(a.events,[])
  }
})

test('the studio trial includes both ways to get up and independent disturbances',async()=>{
  const {riseCases}=await import('../scripts/ana-get-up.mjs')
  const a=riseCases(17),b=riseCases(42)
  assert.deepEqual(a,riseCases(17))
  assert.deepEqual(a.slice(0,3),b.slice(0,3))
  assert.equal(a[1].passive,true)
  assert.ok(a.slice(3).every((c,i)=>c.impulse[0]!==b[i+3].impulse[0]))
  assert.ok(a.some(c=>c.impulse?.[0]>0))
  assert.ok(a.some(c=>c.impulse?.[0]<0))
})

test('seated sweeps cover the impulse range and measure both knees relative to seat acquisition',async()=>{
  const {riseCases,observeSeat}=await import('../scripts/ana-get-up.mjs')
  const trials=riseCases(37,true)
  assert.equal(trials.length,8)
  assert.deepEqual(trials,riseCases(37,true))
  assert.notDeepEqual(trials,riseCases(51,true))
  for(const [i,{impulse:[x,z],at}] of trials.entries()){
    assert.ok(-x>=36+2*i&&-x<38+2*i&&Math.abs(z)<=3&&at>=120&&at<264)
  }
  for(const t of [300,611,1200]){
    const f=new Float32Array(512)
    const s={ticks:t-1}
    observeSeat(s,f)
    assert.equal(s.entry,undefined)
    s.satAt=t
    s.riseAt=t
    for(const [dt,right,left] of [[0,1,1.5],[2,.25,1.5],[35,.5,1],[95,0,0]]){
      s.ticks=t+dt
      f[128+12*20]=right
      f[128+12*26]=left
      observeSeat(s,f)
    }
    assert.deepEqual(s.entry,{knees:[1,1.5],extension:[.75,.5],risingBeforeSeat:false})
  }
})
