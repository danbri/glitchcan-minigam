// node scripts/weight-film/glass.mjs /tmp/glass
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFile, execFileSync } from 'node:child_process'
import { promisify } from 'node:util'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { compileField } from '../../src/engine/field-program.js'
import { crumbleChannels } from '../../src/worlds/crumble-c-body.js'
import { testWeightField } from '../fields/test-weight.mjs'
import { pressTrial } from '../ape-press.mjs'
import { encode } from '../ape-handover.mjs'
import { records, root } from './takes.mjs'
import { frames, offset, chapters } from '../../docs/studies/05-figures/press-cut.js'

const dir = resolve(process.argv[2]), paint = join(dir, 'glass')
const check = process.argv.includes('--check')
const run = promisify(execFile), jobs = []
mkdirSync(dir, {recursive:true})
const read = path => JSON.parse(readFileSync(new URL(path, root)))
const db = read('ape-press.json')
const doc = read('ape.json')
const box = compileField(testWeightField())
for (const scene of chapters) {
  const row = db.results.find(r => r.scene === scene)
  const keep = new Set(Array.from({length:frames}, (_,i) => row.start + offset(row,i)))
  for (const take of ['plain','press']) {
    const body = compileField(doc)
    const replay = pressTrial(row,take==='press',true,(tick,{sim,parcel,loaded}) => {
      if (!keep.has(tick)) return
      body.update(crumbleChannels(sim,{},doc.physics.channels.shapes))
      const pose = records(body,box,new Vector3(...parcel.position),sim,loaded)
      const name = scene+'-'+take+'-'+tick
      const file = join(dir,name+'.bin')
      if (check) assert.deepEqual(readFileSync(file), Buffer.from(pose.buffer), name)
      else writeFileSync(file,pose)
      jobs.push(name)
    })
    replay.trace = replay.trace.slice(row.start,row.start+721)
    assert.deepEqual(JSON.parse(encode(replay)),row[take])
  }
  console.log('Verified both takes',scene)
}
execFileSync('g++',['-std=c++17','-O3','-ffast-math','-march=native','-Wall','-Wextra',
  fileURLToPath(new URL('render.cpp',import.meta.url)),'-o',paint],{stdio:'inherit'})
let next=0, done=0
async function worker(){
  while(next<jobs.length){
    const name=jobs[next++]
    // Nearly vertical to leave a stable horizontal axis in the camera frame.
    const {stdout}=await run(paint,[name+'.bin','720','640','0','-89.999','0','0','.19','1.60','0'],
      {cwd:dir,encoding:'buffer',maxBuffer:4<<20})
    if(stdout.length!==720*640*4) throw Error('Incomplete frame '+name)
    const file=join(dir,name+'.rgba')
    if (check) assert.deepEqual(readFileSync(file),stdout,name)
    else writeFileSync(file,stdout)
    if(++done%100===0 || done===jobs.length)console.log('Painted',done)
  }
}
if (check) {
  // All exported poses above, then an independent print at the key instant
  // of each of the eight takes. The same camera and executable must agree.
  const keys = new Set(db.results.filter(r=>r.scene).flatMap(r =>
    ['plain','press'].map(take => r.scene+'-'+take+'-'+r.focus)))
  const selected = jobs.filter(name=>keys.has(name))
  assert.equal(selected.length,8)
  jobs.splice(0,jobs.length,...selected)
}
await Promise.all(Array.from({length:4},worker))
