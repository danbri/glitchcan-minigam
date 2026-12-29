// Check the rendered palette and shared SDF against real GPU poses.
// These are geometric checks. They do not score the quality of the skin.
import assert from 'node:assert/strict'
import './garments/figure-node.mjs'
import { layerRig, boneIndex } from '../src/engine/characters/layer-rig.js'
import rig from '../src/engine/ana/bone-rig.json' with { type:'json' }
import { startShapes } from '../src/engine/ana/start-body.js'
import { carry, FINGERS, THUMB } from '../src/engine/characters/skin-shapes.js'
import { frameOffset, handFrames, shoulderFrames } from '../src/engine/ana/hand-anatomy.js'
import table from '../src/engine/ana/hand-table.json' with { type:'json' }
const { matrices, frames, wrists } = await import('../docs/studies/rummage/figure.js')
const { BONES } = await import('../docs/studies/rummage/twist.js?v=3')
await frames()
const { FRAMES, PARTS } = await import('../docs/studies/hands/hand-skin.js?v=7')

export function registration({rest,poses}) {
  const inside=layerRig(rig,rest)
  const digits=[...FINGERS,THUMB]
  const errors=table.sides.map(()=>({acMm:0,socketMm:0,bladeRadians:0,sdfMm:0,outerPadMm:0,cupDegrees:[0,0],wristMm:0,carpalMm:0,flexionError:0,peakBend:[0,0],dorsalAxis:0}))
  const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
  for(const pose of poses){
    const links=Float32Array.from(pose)
    const hands=handFrames(links)
    const palette=matrices(links,rest,hands,true)
    palette.girdles=shoulderFrames(hands,rest)
    const layers=inside(palette,null,0)
    const parts=carry(startShapes(),palette).limbs[1].parts
    wrists(rest,true).forEach(({at},side)=>{
      const ids=table.sides[side].links.map(([b])=>b)
      const error=errors[side]
      const s=side?-1:1
      const apply=(i,v,w)=>[0,1,2].map(row=>{
        const o=12*(BONES+PARTS*side+i)+4*row
        return v.reduce((sum,n,k)=>sum+n*palette[o+k],w*palette[o+3])
      })
      const coord=(link,axis)=>[0,1,2].map(k=>links[frameOffset(link)+(axis===0?k:2+axis+3*k)])
      // The AC centre belongs to both bones. Test each end separately
      // against the GPU frame, including the rotated humeral socket.
      const project=(bone,v)=>[0,1,2].map(row=>{
        const o=12*boneIndex(bone,side)+4*row
        return v.reduce((sum,x,k)=>sum+x*layers[o+k],layers[o+3])
      })
      const sc=56+side,ac=58+side,upper=side?8:2
      for(const bone of ['clavicle','scapula'])
        error.acMm=Math.max(error.acMm,1000*distance(project(bone,rest[ac]),coord(ac,0)))
      error.socketMm=Math.max(error.socketMm,1000*distance(project('scapula',rest[upper]),coord(upper,0)))
      // Rotation about mirrored X at the AC joint, recovered independently
      // from the two live world-space frames.
      const product=(a,b)=>a.reduce((v,x,k)=>v+x*b[k],0)
      const turn=-s*Math.atan2(product(coord(sc,3),coord(ac,2)),product(coord(sc,2),coord(ac,2)))
      error.bladeRadians=Math.max(error.bladeRadians,Math.abs(turn-links[1164+side]))
      error.wristMm=Math.max(error.wristMm,1000*distance(coord(ids[15],0),apply(0,at,1)))
      assert.equal(links[1062],82)
      // Independently recover both rotations from the measured frames.
      // Midcarpal deviation about local Z leaves its dorsal axis unchanged.
      const carpus=table.sides[side].carpus.link
      const dot=(a,b)=>a.reduce((n,x,k)=>n+x*b[k],0)
      const angle=(a,b)=>s*Math.atan2(-dot(coord(a,2),coord(b,3)),dot(coord(a,3),coord(b,3)))
      const bends=[angle(side?32:3,carpus),angle(carpus,ids[15])]
      const expectedBends=[links[957+23*side]*Math.PI/180,links[1112+side]]
      bends.forEach((q,i)=>{
        error.peakBend[i]=Math.max(error.peakBend[i],Math.abs(q)*180/Math.PI)
        error.flexionError=Math.max(error.flexionError,Math.abs(q-expectedBends[i]))
      })
      const span=distance(rest[carpus],rest[ids[15]])
      const centre=coord(carpus,0).map((x,i)=>x-span*coord(carpus,2)[i])
      error.carpalMm=Math.max(error.carpalMm,1000*distance(centre,apply(0,at,1)))
      for(let n=0;n<2;n++) error.cupDegrees[n]=Math.max(error.cupDegrees[n],links[1063+2*side+n]*180/Math.PI)
      const fifth=table.sides[side].arch[1]
      const pad=parts.find(p=>p.n==='outer pad')[side?'w':'v']
      const expected=apply(16,at.map((x,k)=>x+[-.028,-.058,-.008*s][k]),1)
      error.outerPadMm=Math.max(error.outerPadMm,1000*distance(coord(fifth.child,0),apply(16,rest[fifth.child],1)),
        distance(expected.map(x=>x*1000),pad.slice(3,6)))
      FRAMES.forEach((frame,i)=>{
        const name=digits[Math.floor(i/3)].n+' '+(i%3+1)
        const segment=parts.find(p=>p.n===name)[side?'w':'v']
        const start=coord(ids[i],0).map(v=>1000*v)
        // A distal SDF capsule stops before the end of its rounded pad.
        const pad=i%3===2 ? digits[Math.floor(i/3)].r[3]+1 : 0
        const end=coord(ids[i],2).map((v,k)=>start[k]-v*(frame.long*1000-pad))
        error.sdfMm=Math.max(error.sdfMm,distance(start,segment),distance(end,segment.slice(3,6)))
        // The third column of S R S changes the signs of x and y.
        // Check the whole orientation including roll about a straight digit.
        const dorsal=apply(i+1,[s*frame.r[2],s*frame.r[5],frame.r[8]],0)
        error.dorsalAxis=Math.max(error.dorsalAxis,distance(dorsal,coord(ids[i],3)))
      })
    })
  }
  assert.ok(poses.length>=12)
  for(const e of errors) assert.ok(e.acMm<.001 && e.socketMm<.001 && e.bladeRadians<1e-5 && e.sdfMm<.3 && e.outerPadMm<.3 && e.cupDegrees[0]>.2 && e.cupDegrees[1]>4 && e.wristMm<.001 && e.carpalMm<.001 && e.peakBend.every(q=>q>1) && e.flexionError<1e-5 && e.dorsalAxis<1e-5,JSON.stringify(e))
  return errors
}
