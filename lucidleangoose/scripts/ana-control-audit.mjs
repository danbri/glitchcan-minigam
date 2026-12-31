// Counterexample search, outside the app. No training, checkpoint writes
// or pose edits. Replace only the diagnostic peak and spare report word.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, mkdtempSync, unlinkSync, rmdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { chromium } from 'playwright'
import { motorWGSL } from '../src/engine/ana/motor-gpu.js'
import { mechanicsWGSL } from '../src/engine/ana/mechanics-gpu.js'
import { cells, effectors, outputs, defaultWeights } from '../src/engine/ana/ctrnn-gpu.js'

const row = 2, axis = 17
async function sample() {
  assert.equal(effectors[row], axis)
  const original = defaultWeights()
  const start = original.length - (outputs - row) * cells
  const muted = original.slice()
  muted.fill(0, start, start + cells)
  assert.notDeepEqual(muted, original)
  const report = 'previous[4096*row+4094]=peak;'
  const tap = `previous[4096*row+4094]=ask[${axis}];previous[4096*row+4095]=reflexInput[${axis}];`
  assert.equal(motorWGSL.split(report).length, 2)
  const assignment = 'ask[jointEffector[i]]+=effort;'
  assert.ok(motorWGSL.includes(assignment))
  assert.ok(mechanicsWGSL.includes('let u=drives[(muscleCount+4)*id+i]'))
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: ['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan']
  })
  let runs
  try {
    const page = await browser.newPage()
    await page.route('**/*', r => {
      const {origin,pathname} = new URL(r.request().url())
      if (origin !== 'https://ana.test') return r.abort()
      if (pathname === '/') return r.fulfill({body:'<!doctype html>',contentType:'text/html'})
      if (!/^\/[a-z-]+\.(js|json|wasm)$/.test(pathname)) return r.abort()
      let body = readFileSync(new URL('../src/engine/ana'+pathname,import.meta.url))
      if (pathname === '/ctrnn-gpu.js') body = body.toString().replace(report,tap)
      // Read the same dispatch result before unmapping. gpu_output()
      // returns a null pointer after gpu_publish consumes the frame.
      if (pathname === '/motor-gpu.js') body = body.toString().replace(
        'neuralPeak:result[slip+4],','neuralPeak:result[slip+4],drives:[...result.subarray(at,at+count)],')
      return r.fulfill({body,contentType:pathname.endsWith('.js')?'text/javascript':
        pathname.endsWith('.json')?'application/json':'application/wasm'})
    })
    await page.goto('https://ana.test/')
    runs = await page.evaluate(async ({original, muted, shader}) => {
      const {motorBatch, studioActor, motorWGSL} = await import('./motor-gpu.js')
      const {features, cells, outputs} = await import('./ctrnn-gpu.js')
      if (shader !== motorWGSL) throw Error('Unexpected change to audited motor')
      const adapter = await navigator.gpu.requestAdapter()
      const device = await adapter.requestDevice()
      const faults = []
      device.addEventListener('uncapturederror', e=>faults.push(e.error.message))
      const module = await WebAssembly.compileStreaming(fetch('./controller.wasm'))
      const batch = await motorBatch(device,1)
      const samples = []
      for (const weights of [original, muted]) {
        const w = new WebAssembly.Instance(module,{}).exports
        w.ana_who(0); w.ana_body(2)
        if (!w.gpu_stand(1,0,0)) throw Error('Invalid physical seed')
        batch.setWeights(weights)
        const actor = {...studioActor(w,'balance'),monitor:true}
        // First tick bootstraps the same muscle history with no learned effort.
        const [{drives:bootstrap}] = await batch.step([actor])
        const [{monitor,neuralPeak,drives}] = await batch.step([actor])
        const offset = features+cells
        const reflex = new Float32Array(w.memory.buffer,w.gpu_mailbox(),4096)[4095]
        samples.push({bootstrap, input:[...monitor.slice(0,offset)],
          readouts:[...monitor.slice(offset,offset+outputs)], reflex, demand:neuralPeak, drive:drives})
        batch.release(w)
      }
      batch.close()
      device.destroy()
      if (faults.length) throw Error(faults.join(' / '))
      return samples
    }, {original:[...original], muted:[...muted], shader:motorWGSL.replace(report,tap)})
  } finally {
    await browser.close()
  }
  return runs
}
const capture = new URL('../docs/people-body/captures/ctrnn-control.json',import.meta.url)
const replay = process.argv.includes('--replay')
const record = replay ? JSON.parse(readFileSync(capture)) : {row, axis, runs:await sample()}
assert.equal(record.row,row)
assert.equal(record.axis,axis)
const {runs} = record
assert.equal(runs.length,2)
const [a,b] = runs
assert.deepEqual(a.bootstrap,b.bootstrap)
assert.deepEqual(a.input,b.input)
assert.equal(a.reflex,b.reflex)
assert.ok(a.readouts.every((x,i)=>i===row || x===b.readouts[i]))
assert.equal(b.readouts[row],0)
assert.notEqual(a.readouts[row],0)
for (const r of runs) {
  assert.ok(r.bootstrap.length===150 && r.bootstrap.some(x=>x>0) && r.drive.some(x=>x>0))
  assert.ok(r.drive.length===150 && r.drive.every(x=>x>=0 && x<=1))
  const v=r.readouts[row]
  assert.ok(Math.abs(r.demand-(r.reflex*(1+.005*v)+v))<1e-5)
}
console.log(JSON.stringify({axis,row,changedExcitations:a.drive.filter((v,i)=>v!==b.drive[i]).length,
  observations:runs.map(r=>({readout:r.readouts[row],reflex:r.reflex,demand:r.demand}))}))

// Give Lean both observations separately. No decimal tolerance or
// hash comparison in the proof. The browser and tap remain trusted.
function bits(x) {
  assert.ok(Number.isFinite(x) && Math.fround(x) === x)
  return new Uint32Array(Float32Array.of(x === 0 ? 0 : x).buffer)[0]
}
const observed = r => {
  assert.equal(r.input.length,53)
  assert.equal(r.bootstrap.length,150)
  assert.equal(r.readouts.length,22)
  return JSON.stringify([r.input.map(bits),r.bootstrap.map(bits),
    r.readouts.filter((_,i)=>i!==row).map(bits),bits(r.reflex),
    bits(r.readouts[row]),bits(r.demand),r.drive.map(bits)]).replace(/^\[/,'⟨').replace(/\]$/,'⟩')
}
const proof = readFileSync(new URL('../lean/AnaControl.lean',import.meta.url),'utf8') + `
open AnaControl
def published : Observation := ${observed(a)}
def muted : Observation := ${observed(b)}
theorem observed_violation : ¬ noJointChannel published muted :=
  (reject published muted ⟨rfl,rfl,rfl,rfl⟩ (by decide) (by decide)).2
#print axioms observed_violation
`
const dir = mkdtempSync(join(tmpdir(),'ana-control-'))
const file = join(dir,'Observed.lean')
try {
  writeFileSync(file,proof)
  execFileSync('lean',[file],{stdio:'inherit',cwd:new URL('../lean/',import.meta.url)})
} finally {
  unlinkSync(file)
  rmdirSync(dir)
}
if (process.argv.includes('--record') && !replay)
  writeFileSync(capture, JSON.stringify({axis,row,runs})+'\n',{flag:'wx'})
console.error('FAIL  The recurrent output changes a joint request before recruitment.')
process.exitCode = 2
