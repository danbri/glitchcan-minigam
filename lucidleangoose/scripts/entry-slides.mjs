// Follow the contact point through each of the large slides after entry.
// node scripts/entry-slides.mjs > docs/people-body/entry-slides.json
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { traceCrossing } from './walker-response.mjs'

const data=JSON.parse(readFileSync(new URL('../docs/people-body/entry.json',import.meta.url)))
const slides=[]
for(const r of data.rows) {
  const [hz,seed,carry,direction,entry,,,,,mm,frame]=r
  if(mm<=60) continue
  assert.ok(frame>4*hz)
  const frames=[]
  const trace=traceCrossing(hz,seed,carry,direction,entry,3*hz,frame,frames)
  const pair=frames.find(s=>s.f===frame).support
  const foot=pair.findIndex(p=>p?.step===mm)
  assert.ok(foot!==-1)
  const side=foot?'right':'left', point=pair[foot].point
  const ticks=trace.rows.filter(t=>t.side===side)
  const loaded=t=>t.point===point && t.load>=.02
  const at=ticks.filter(t=>t.frame===frame)
  assert.ok(at.length && at.every(loaded))
  const start=ticks.findLastIndex(t=>!loaded(t))+1
  const first=ticks[start]
  assert.ok(start>0)
  assert.ok(first.frame<frame)
  const speed=t=>+Math.hypot(t.before[0],t.before[2]).toFixed(3)
  slides.push({hz,seed,carry,direction,entry,frame,mm,side,point,
    otherMm:pair[1-foot]?.step??null,ticks:at.length,
    slidingTicks:at.filter(t=>t.sliding).length,
    firstLoaded:[first.frame,first.tick],
    firstSpeedMps:speed(first),frameSpeedMps:speed(at[0])})
}
console.log(JSON.stringify(slides,null,2))
