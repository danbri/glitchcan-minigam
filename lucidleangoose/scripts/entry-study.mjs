// node scripts/entry-study.mjs > docs/people-body/entry.json
// Reproduce the published crossing measurements and locate the step inside them.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { crossing } from './walker-response.mjs'

const mm = x => x == null ? null : Math.round(x*10000)/10
const force = x => +x.toFixed(4)
const examples = [[90,112,-1],[90,120,-1],[90,99,1],[72,166,-1]]
const columns = ['hz','seed','carry','direction','entry','correctionMm','leftMm','rightMm',
  'beforeMm','afterMm','stepFrame','peakBefore','peakAt','peakAfter','peakFrame']

// References are read synchronously. The solver owns them and can reuse
// every object on the next step. Keep copies only for the four exhibits.
export function recordEntry(hz, frames) {
  const event = 4*hz
  const travel = [0,0,0], load = [0,0,0]
  let stepFrame = null, peakFrame = null, maxStep = 0, peak = 0, correction, left, right
  return {
    inspect(f,p,player,feet,framePeak) {
      const part = 1 + Math.sign(f-event)
      const step = Math.max(feet[0]?.step ?? 0, feet[1]?.step ?? 0)
      if (f === event) {
        correction = Math.hypot(p.x-p.ox,p.z-p.oz)
        left = feet[0]?.step
        right = feet[1]?.step
      }
      if (step > maxStep) { maxStep = step; stepFrame = f }
      if (framePeak > peak) { peak = framePeak; peakFrame = f }
      travel[part] = Math.max(travel[part],step)
      load[part] = Math.max(load[part],framePeak)
      if (frames && f >= event-Math.round(.2*hz) && f <= 5*hz) {
        frames.push({
          f, player:player && [mm(player.x),mm(player.z),mm(player.r)],
          planned:[mm(p.ox),mm(p.oz)], root:[mm(p.x),mm(p.z),mm(p.rKind)],
          world:Array.from(p.world,mm), force:force(framePeak),
          feet:feet.map(s=>s ? [mm(s.x),mm(s.z),s.point,mm(s.step)] : null)
        })
      }
    },
    finish(trial) {
      assert.equal(mm(maxStep),trial.maxSoleStepMm)
      assert.equal(+peak.toFixed(2),trial.peakBW)
      assert.ok(Number.isFinite(correction))
      return [mm(correction),mm(left),mm(right),mm(travel[0]),mm(travel[2]),stepFrame,...load.map(force),peakFrame]
    }
  }
}

function run() {
  const published = JSON.parse(readFileSync(new URL('../docs/people-body/descent-trials.json',import.meta.url)))
  const reference = published.rows.filter(r=>r[4]!=='turn')
  const rows = [], clips = []
  for (let i=0;i<reference.length;i+=2) {
    const [hz,seed,carry,direction] = reference[i]
    const show = !carry && examples.some(([rate,id,d])=>rate===hz && id===seed && d===direction)
    const clip = show ? { hz,seed,direction,appear:[],approach:[] } : null
    const appear = recordEntry(hz,clip?.appear), approach = recordEntry(hz,clip?.approach)
    const result = crossing(hz,seed,carry,direction,{ appear:appear.inspect, approach:approach.inspect })
    for (const [entry,observer] of [['approach',approach],['appear',appear]]) {
      const old = reference[rows.length], trial = result[entry]
      const key = [hz,seed,carry,direction,entry]
      assert.deepEqual(old.slice(0,5),key)
      assert.deepEqual(published.crossing.map(name=>trial[name]),old[6])
      const data = observer.finish(trial)
      if (entry === 'appear') assert.equal(data[0],trial.firstMm)
      rows.push([...key,...data])
    }
    if (clip) {
      assert.equal(clip.appear.length,clip.approach.length)
      for (const [j,s] of clip.appear.entries()) {
        assert.equal(s.f,clip.approach[j].f)
        if (s.f>=4*hz) assert.deepEqual(s.player,clip.approach[j].player)
      }
      clips.push(clip)
    }
  }
  assert.equal(clips.length,examples.length)
  clips.sort((a,b)=>examples.findIndex(v=>v[1]===a.seed)-examples.findIndex(v=>v[1]===b.seed))
  console.log(JSON.stringify({ columns, rows, clips }))
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) run()
