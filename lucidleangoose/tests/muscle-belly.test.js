import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { muscleBelly, sectionRadius } from '../src/engine/characters/muscle-belly.js'
import { trial } from '../scripts/carriers/stride.mjs'

const source = () => ({ name:'probe', fmax:3000, radius:.031, optimal:.14, a:.8, lnorm:1 })

test('passive, mixed and fully contractile paths share one tendon law', () => {
  const m = source()
  const paths = [0,.5,1].map(mu => muscleBelly(m,.4,.6,mu))
  const [off,half,on] = paths
  for (let i=0;i<240;i++) for (const p of paths) p.step(1/240)
  assert.equal(off.length,off.material.restLength)
  assert.equal(off.scale,1)
  assert.ok(on.length < half.length && half.length < off.length)
  assert.ok(on.tension > half.tension && half.tension > off.tension)
  const before = JSON.stringify(on)
  on.step(0)
  assert.equal(JSON.stringify(on),before)
  m.a=0
  m.lnorm=1.12
  for (let i=0;i<240;i++) for (const p of paths) p.step(1/240)
  assert.ok(off.tension>0 && Math.abs(off.length-on.length)<1e-8)
  m.lnorm=.8
  for (let i=0;i<240;i++) on.step(1/240)
  assert.equal(on.tension,0)
  on.reset()
  assert.equal(on.scale,1)
  assert.throws(()=>muscleBelly(m,.4,.6,1.2),RangeError)
})

test('cross-sections integrate to rest volume at different lengths and activations', () => {
  for (const strain of [.7,.95,1,1.25]) for (const focus of [0,.25,.65]) {
    let volume=0
    for (let i=0;i<128;i++) volume+=sectionRadius((i+.5)/128,strain,focus)**2 * strain / 128
    assert.ok(Math.abs(volume-.5)<1e-10)
    assert.equal(sectionRadius(0,strain,focus),0)
    assert.equal(sectionRadius(1,strain,focus),0)
  }
})

test('eight muscle paths change shape with identical bones and ground forces', () => {
  const cast = JSON.parse(readFileSync(new URL('../docs/studies/05-figures/walk/cast.json',import.meta.url)))
  for (const name of ['Rest','II']) {
    const walk = contractileFraction => trial(cast.find(p=>p.name===name),
      {free:true,kg:0,speed:1.15,record:true,contractileFraction})
    const { series, report, materials }=walk(1), control=walk(0)
    assert.deepEqual(report,control.report)
    assert.equal(materials.length,8)
    for (const [i,f] of series.entries()) {
      assert.deepEqual(f.joints,control.series[i].joints)
      assert.equal(f.left,control.series[i].left)
      assert.equal(f.right,control.series[i].right)
      f.fibres.forEach((p,j)=>{
        assert.ok(Object.values(p).every(Number.isFinite))
        assert.ok(p.tension>=0 && p.length>0 && p.length<p.path)
        assert.ok(p.scale>.8 && p.scale<1.3)
        assert.equal(control.series[i].fibres[j].activation,0)
      })
    }
    for (const side of [0,1]) {
      const means=[[],[]]
      for (const f of series) means[Number((side?f.right:f.left)>300)].push(f.fibres[side].scale)
      const mean=vals=>vals.reduce((a,b)=>a+b,0)/vals.length
      assert.ok(mean(means[1])>mean(means[0])+.025)
    }
  }
})
