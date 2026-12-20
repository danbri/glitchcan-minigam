// Run in both isolated trees with the current walker-response and sole-window scripts.
// node scripts/descent-record.mjs > /tmp/earlier.json
// node scripts/descent-record.mjs /tmp/earlier.json > docs/studies/05-figures/descent.json
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { traceCrossing } from './walker-response.mjs'
import { peakMean } from './sole-window.mjs'

const cases = [
  { seed:158, hz:90, side:'left', hit:449, direction:1, entry:'approach' },
  { seed:75, hz:72, side:'right', hit:350, direction:1, entry:'approach' },
  { seed:166, hz:60, side:'left', hit:271, direction:-1, entry:'appear' },
  { seed:9, hz:90, side:'left', hit:446, direction:1, entry:'approach' }
]
const earlier = process.argv[2] && JSON.parse(readFileSync(process.argv[2],'utf8'))
const clips = cases.map((key,i) => {
  const { seed,hz,side,hit,direction,entry } = key
  const frames = []
  const { rows } = traceCrossing(hz,seed,0,direction,entry,4*hz,6*hz-1,frames)
  // One second around the landing. The first 60 Hz event occurs at 4.5 s.
  const start = hit - hz/2
  const ticks = rows.filter(t=>t.side===side && t.frame>=start && t.frame<start+hz)
  const perFrame = ticks.length/hz
  assert.ok(Number.isInteger(perFrame) && perFrame>0)
  const loads = ticks.map(t=>t.load)
  const peak = ticks.reduce((a,b)=>a.load>b.load?a:b)
  const first = ticks.find(t=>t.frame>=hit-Math.round(hz*.09) && t.load>=.02)
  assert.ok(first && first.frame>hit-Math.round(hz*.09) && first.before)
  const recording = {
    first:[first.frame,first.tick,first.before[1]],
    peak:[peak.frame,peak.tick,peak.load],
    sustained:+peakMean(loads,hz*perFrame/20).toFixed(4),
    frames:frames.filter(t=>t.f>=start && t.f<start+hz).map(({f,world,support},j) => {
      assert.equal(f,start+j)
      const group = ticks.slice(j*perFrame,(j+1)*perFrame)
      assert.ok(group.every((t,k)=>t.frame===f && t.tick===k+1))
      const pad = support[side==='left'?0:1]
      return { world, pad:pad && [pad.x,pad.z], force:group.map(t=>t.load) }
    })
  }
  assert.equal(recording.frames.length,hz)
  if (earlier) {
    const { recording:before, ...old } = earlier[i]
    assert.deepEqual(key,old)
    assert.equal(before.frames.length,hz)
    return { ...key,before,after:recording }
  }
  return { ...key,recording }
})
console.log(JSON.stringify(clips))
