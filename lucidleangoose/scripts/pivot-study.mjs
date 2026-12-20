// node scripts/pivot-study.mjs BEFORE_PREFIX AFTER_PREFIX OUTPUT_DIR [--roll]
// Read paired walker-response runs. The prefix convention is in docs/people-body/pivot.md.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [before, after, out] = process.argv.slice(2)
const roll = process.argv.includes('--roll')
const study = roll ? 'roll' : 'pivot'
assert.ok(before && after && out, 'Provide two data prefixes and an existing output directory')
const read = (prefix, name) => JSON.parse(readFileSync(prefix + '-' + name + '.json', 'utf8'))
const save = (name, data) => writeFileSync(join(out, name + '.json'), JSON.stringify(data) + '\n')
const common = ['maxSoleStepMm','slidingMs','peakBW','maxSagMm','unloadedMs','falls']
const crossing = [...common,'minimumBoxGapMm','firstMm','laterMm','bumps','recoveryMm','released']
const rows = []
for (const name of ['first','range','holdout','fresh60',...(roll ? ['repeat'] : []),'turns']) {
  const a = read(before,name).runs, b = read(after,name).runs
  assert.equal(a.length,b.length)
  const turns = name === 'turns'
  for (let i=0; i<a.length; i++) {
    const key = t => [t.hz,t.seed,t.carry,turns ? (t.reverse ? 'reverse' : 'quarter') : t.direction]
    assert.deepEqual(key(a[i]),key(b[i]))
    for (const entry of turns ? ['turn'] : ['approach','appear']) {
      const values = t => (turns ? common : crossing).map(k => {
        const result = turns ? t : t[entry]
        assert.ok(k in result, k)
        return result[k]
      })
      rows.push([...key(a[i]),entry,values(a[i]),values(b[i])])
    }
  }
}
save(study, { keys:['hz','seed','carry','direction','entry','before','after'], crossing, turn:common, rows })

const runs = [before,after].map(prefix => read(prefix,'motion'))
for (const run of runs) assert.equal(run.hz,72)
const clips = runs[0].clips.map(({seed,frames},i) => {
  const next = runs[1].clips[i]
  assert.equal(next.seed,seed)
  assert.deepEqual(next.frames.map(t=>t.f),frames.map(t=>t.f))
  for (const frame of [...frames,...next.frames]) assert.equal(frame.right.length,9,'Use --motion --pivot')
  return { seed, before:frames, after:next.frames }
})
save(study+'-frames', { hz:runs[0].hz, clips })
