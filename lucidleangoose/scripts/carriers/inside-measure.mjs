// node --no-warnings scripts/carriers/inside-measure.mjs > docs/people-body/muscle-walk.json
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { trial } from './stride.mjs'
import { bindFigure } from './skin.mjs'
import { soleSkin } from './sole-skin.mjs'
import { loopWindow } from './loop.mjs'

const root=new URL('../../docs/studies/05-figures/walk/',import.meta.url)
const figures=JSON.parse(readFileSync(new URL('cast.json',root)))
const rows=[]
const round=x=>+x.toFixed(3)
for(const profile of figures){
  const data=readFileSync(new URL(profile.name+'.bin',root))
  const sole=soleSkin(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength))
  const bind=bindFigure(profile,{free:true})
  // Independent check of the shoe/shin blend, including the cuff.
  const vertices=[[],[]]
  for(let i=8;i<8+12*data.readUInt32LE(4);i+=12){
    const id=data[i+9]
    if(id!==4&&id!==10)continue
    const x=data.readInt16LE(i)/20000,y=data.readInt16LE(i+2)/20000,z=data.readInt16LE(i+4)/20000
    const t=Math.min(1,Math.max(0,(y-.011)/.028))
    vertices[id===4?0:1].push({x,y,z,w:data[i+11]/255,pad:1-t*t*(3-2*t)})
  }
  for(const speed of [.90,1.15,1.40]){
    const opts={free:true,kg:0,speed,record:true,compliance:1.35}
    const take=trial(profile,{...opts,contractileFraction:1})
    const passive=trial(profile,{...opts,contractileFraction:0})
    assert.deepEqual(take.report,passive.report)
    const {first,last}=loopWindow(take.series)
    let loaded=0,before=0,after=0,low=1,high=1,delta=0,over=0,guard=0
    for(let i=first;i<=last;i++){
      const f=take.series[i],control=passive.series[i]
      assert.deepEqual(f.joints,control.joints)
      assert.equal(f.left,control.left)
      assert.equal(f.right,control.right)
      const m=bind(f),pads=sole(m,f)
      for(let side=0;side<2;side++){
        const path=f.fibres[side],mat=take.materials[side]
        const strain=path.length/mat.restLength
        if(strain<=.55||strain>=1.45)guard++
        low=Math.min(low,path.scale)
        high=Math.max(high,path.scale)
        delta=Math.max(delta,1000*mat.radius*Math.abs(path.scale-control.fibres[side].scale))
        if((side?f.right:f.left)<80)continue
        loaded++
        let raw=Infinity,contact=Infinity
        const k=(side?10:4)*16
        for(const {x,y,z,w,pad} of vertices[side]){
          const foot=m[k+1]*x+m[k+5]*y+m[k+9]*z+m[k+13]
          const leg=m[k-15]*x+m[k-11]*y+m[k-7]*z+m[k-3]
          const height=foot*(1-w)+leg*w
          raw=Math.min(raw,height)
          contact=Math.min(contact,Math.max(0,height+pads[side]*pad))
        }
        const mm=1000*profile.height
        before=Math.max(before,Math.abs(raw)*mm)
        after=Math.max(after,contact*mm)
        if(contact*mm>1)over++
      }
    }
    rows.push({name:profile.name,speed,frames:last-first+1,loaded,rawMaxMm:round(before),padMaxMm:round(after),
      above1mm:over,calfScale:[round(low),round(high)],maxActivePassiveMm:round(delta),calfGuard:guard})
  }
}
console.log(JSON.stringify({hz:72,loadThresholdN:80,rows},null,2))
