// Two repeats of the same brake. All time indices are actual 720 Hz samples.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { Matrix3, Matrix4, Vector3 } from 'three'
import { stopTrial } from '../ape-stop.mjs'
import { bodyFor, choices } from '../ape-swing.mjs'
import { aims } from '../ape-grip.mjs'
import { variants } from '../ape-handover.mjs'
import { policies } from '../ape-release.mjs'
import { shifts } from '../ape-shift.mjs'
import { testWeightField } from '../fields/test-weight.mjs'
import { compileField } from '../../src/engine/field-program.js'
import { regionDistance } from '../../src/engine/field-sample.js'
import { crumbleChannels } from '../../src/worlds/crumble-c-body.js'
import assert from 'node:assert/strict'

export const root = new URL('../../docs/studies/05-figures/',import.meta.url)
const read = path=>JSON.parse(readFileSync(new URL(path,root)))
export const shot = f => {
  if (!Number.isInteger(f) || f<0 || f>=384) throw RangeError('Film frame')
  if (f<96) return {take:['long'],tick:f*24}
  if (f<288) return {take:['base','long'],tick:f<216 ? 1044+(f-96)*6 : 1764+Math.max(0,f-240)*9}
  return {take:['long'],tick:2196+(f-288)*29}
}

export function records(actor,box,centre,sim,loaded) {
  const data=sim.limbs.flatMap(l=>[...l.end,+loaded(l)])
  const groups=[...actor.groups,{op:'union',k:0,shapes:box.groups.flatMap(g=>g.shapes)}]
  data.push(groups.length)
  for (const g of groups) {
    if(g.op!=='union' && g.op!=='smoothUnion') throw Error(g.op)
    data.push(g.shapes.length,g.k)
    for(const s of g.shapes){
      const type=['ellipsoid','taper','box'].indexOf(s.type)
      if(type<0) throw Error(s.type)
      const c=s.center.clone()
      if(type===2)c.add(centre)
      // Local to actor columns. A dot with each axis maps the sample back to local space.
      const axes=new Matrix3().setFromMatrix4(new Matrix4().makeRotationFromQuaternion(s.quat))
      data.push(type,s.finish,s.round??0,...c,...s.size,...s.color,...axes.elements)
    }
  }
  if(!data.every(Number.isFinite))throw Error('Invalid pose')
  return new Float32Array(data)
}

function witnesses(actor,box,centre) {
  // Reference probes on the JS fields for the offline colour pass.
  const checks=[]
  const groups=[...actor.groups,{op:'union',k:0,shapes:box.groups.flatMap(g=>g.shapes)}]
  for(const [i,g] of groups.entries())for(const s of g.shapes){
    for(const d of [[1,.21,-.1],[.18,.93,-.23],[-.61,-.8,.18]]){
      const p=new Vector3(...d).multiply(s.size).applyQuaternion(s.quat).add(s.center)
      const distance=regionDistance(g,p)
      if(s.type==='box')p.add(centre)
      checks.push([i,...p,distance].join(' '))
    }
  }
  return checks.join('\n')+'\n'
}

export function exportTakes(dir) {
  mkdirSync(dir,{recursive:true})
  const doc=read('ape.json'), box=compileField(testWeightField())
  const base=read('ape-release.json').find(r=>r.id==='both' && r.trace && r.top===2)
  const shifted=read('ape-shift.json').results.find(r=>r.timing==='long' && r.late && r.top===2)
  const cuts=Array.from({length:384},(_,i)=>shot(i))
  const out={fps:24,clock:720,clips:[]}
  for(const [id,expected] of [['base',base],['long',shifted]]){
    const samples=new Set(cuts.filter(c=>c.take.includes(id)).map(c=>c.tick))
    const actor=compileField(doc)
    assert.equal(actor.count,114)
    const frames={}
    let tick=0
    const result=stopTrial({top:2,hz:72,phase:11/16,side:-1,method:'short',
      base:bodyFor('ease'), lead:choices.ease.lead, ...variants.both,
      aim:{...aims.track,...policies.both}, shift:id==='long'?shifts.long:undefined,
      observe({sim,wb,parcel,loaded}){
        const t=tick++
        const left=sim.limb('foreL'), right=sim.limb('foreR')
        const truth=t<=360 ? base.trace.ticks[t] : t>=1620 && t<=1980 ?
          (id==='long'?shifted.late:base.trace.late)[t-1620] : null
        if(truth){
          const supporting=sim.limbs.filter(l=>l!==right)
          const coords=supporting.flatMap(l=>[l.end[0],l.end[2]]).map(v=>Math.round(1000*v)||0)
          assert.deepEqual(coords,truth.slice(7,13))
          assert.equal(supporting.reduce((mask,l,i)=>mask|(+loaded(l)<<i),0),truth[13])
          assert.equal(+loaded(right),truth[2])
          assert.equal(Math.round(right.force[1]),truth[3])
          assert.equal(+wb.state.going.foreR,truth[0])
        }
        if(!samples.has(t))return
        const channels=crumbleChannels(sim,{},doc.physics.channels.shapes)
        assert.equal(Object.keys(channels).length,308)
        actor.update(channels)
        const centre=new Vector3(...parcel.position)
        const pose=records(actor,box,centre,sim,loaded)
        const path=join(dir,id+'-'+t)
        writeFileSync(path+'.bin',pose)
        if(t===1764)writeFileSync(path+'.txt',witnesses(actor,box,centre))
        frames[t]={left:Math.round(left.force[1]),right:Math.round(right.force[1]),
          loaded:loaded(left),weight:Math.round(parcel.forceN),state:parcel.state}
      }
    })
    assert.equal(tick,5040)
    assert.equal(result.ok,expected.ok)
    assert.equal(Object.keys(frames).length,samples.size)
    out.clips.push({id,ok:result.ok,frames})
  }
  for(const [tick,frame] of Object.entries(out.clips[0].frames)){
    assert.equal(frame.state,out.clips[1].frames[tick].state,'Grip caption requires both states to agree')
  }
  writeFileSync(join(dir,'take.json'),JSON.stringify(out))
  return out
}
if (import.meta.url===pathToFileURL(process.argv[1]??'').href) exportTakes(process.argv[2])
