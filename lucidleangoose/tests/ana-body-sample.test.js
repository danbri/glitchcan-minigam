import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { root, who } from '../scripts/garments/figure-node.mjs'
import { layerRig, boneIndex } from '../src/engine/characters/layer-rig.js'
import rig from '../src/engine/ana/bone-rig.json' with { type: 'json' }
import table from '../src/engine/ana/anatomy-table.json' with { type: 'json' }
import { frameOffset, shoulderFrames } from '../src/engine/ana/hand-anatomy.js'
import { bodySample } from '../src/engine/ana/body-sample.js'

const { frames, matrices } = await import(new URL('docs/studies/rummage/figure.js', root))
const task = async name => (await import(new URL('src/engine/ana/' + name + '.js', root)))[name](who, { anatomical: true })
await frames()

function close(a, b) {
  assert.ok(Math.abs(a-b) < 1e-6, a + ' vs ' + b)
}

function rigid(s, i) {
  for (let j = 0; j < 3; j++) {
    for (let k = j; k < 3; k++) {
      let dot = 0
      for (let r = 0; r < 3; r++) dot += s[i+3+3*r+j]*s[i+3+3*r+k]
      close(dot, Number(j === k))
    }
  }
}

test('Both Hands and Bin require independent palms', async () => {
  const hands = await task('hands')
  const w = (await WebAssembly.instantiate(await readFile(new URL('src/engine/ana/controller.wasm', root)), {})).instance.exports
  w.hand_who(0)
  const at = w.hand_state()
  assert.deepEqual(hands.links, new Float32Array(w.memory.buffer, at, 588))
  const first = matrices(hands.links, hands.rest, hands.fingers, true)
  const bin = await task('bin')
  bin.advance(.08)
  assert.throws(() => matrices(bin.links, bin.rest), /Missing articulated/)
  const next = matrices(bin.links, bin.rest, bin.fingers, true)
  assert.equal(first, next)
  assert.notDeepEqual(next.slice(109*12, 110*12), next.slice(9*12, 10*12))
})

for (const name of ['pick', 'bin', 'dance']) {
  test(name + ' keeps the skin, bones and solver aligned at half ticks', async () => {
    const live = await task(name), rest = live.rest, inside = layerRig(rig, rest)
    // Test the parent chain from the current body itself. The frozen
    // body-2 table goes directly from forearm to palm at link 4.
    const runtime = (await WebAssembly.instantiate(await readFile(new URL('src/engine/ana/controller.wasm', root)), {})).instance.exports
    runtime.hand_who(0)
    const sockets = [56,57,58,59].map(b => [0,1,2].map(k => runtime.hand_rest(b,k)))
    const anchors = [54,55].map(b => [0,1,2].map(k => runtime.hand_rest(b,k)))
    for (let n = 0; n < 180; n++) {
      live.advance(1/60)
      const s = live.links
      const sample = live.handSample
      assert.equal(sample[1062],82)
      for (const [side, [fore,palm]] of [[3,4],[32,33]].entries()) {
        const row = frameOffset(54+side), centre = anchors[side]
        rigid(sample,row)
        for (let k=0;k<3;k++) {
          const project = (p,a,b) => sample[p+k] + b.reduce((v,x,i) => v+(x-a[i])*sample[p+3+3*k+i],0)
          close(sample[row+k],project(12*fore,rest[fore],centre))
          close(s[12*palm+k],project(row,centre,rest[palm]))
        }
      }
      for (const [j, [parent]] of table.links.entries()) {
        rigid(s, 12*j)
        if (parent < 0 || j === 4) continue
        if (j === 2 || j === 8) {
          const side = j === 2 ? 0 : 1, p=frameOffset(56+side), q=sockets[side]
          const ac=frameOffset(58+side), outer=sockets[2+side]
          rigid(sample,p)
          rigid(sample,ac)
          for (let k=0;k<3;k++) {
            close(sample[p+k],s[12+k]+q.reduce((v,x,i)=>v+(x-rest[1][i])*s[15+3*k+i],0))
            close(sample[ac+k],sample[p+k]+outer.reduce((v,x,i)=>v+(x-q[i])*sample[p+3+3*k+i],0))
            close(s[12*j+k],sample[ac+k]+rest[j].reduce((v,x,i)=>v+(x-outer[i])*sample[ac+3+3*k+i],0))
          }
          continue
        }
        for (let k = 0; k < 3; k++) {
          const p = 12*parent, r = p + 3 + 3*k
          close(s[12*j+k], s[p+k] + rest[j].reduce((v, x, i) => v + (x-rest[parent][i])*s[r+i], 0))
        }
      }
      if (n % 8 !== 0) continue
      const h = live.fingers, M = matrices(s, rest, h, true)
      M.girdles=shoulderFrames(h,rest)
      const layers = inside(M,null,0.7)
      for (const [side,upper] of [2,8].entries()) {
        const sc=frameOffset(56+side), ac=frameOffset(58+side)
        const pivot=M.girdles[side].pivot
        for (const name of ['clavicle','scapula']) {
          const index=boneIndex(name,side), b=name==='clavicle'?sc:ac
          const points=[[sockets[side+2],ac],name==='clavicle'?[pivot,sc]:[rest[upper],12*upper]]
          for(let k=0;k<3;k++){
            const o=12*index+4*k
            // The medial joint and the humeral head both remain seated.
            for (const [at,target] of points) {
              close(at.reduce((y,x,i)=>y+x*layers[o+i],layers[o+3]),sample[target+k])
            }
            for(let i=0;i<3;i++) close(layers[o+i],sample[b+3+3*k+i])
          }
        }
      }
      assert.deepEqual(h.map(hand => hand.length), [16, 16])
      for (const [b, index] of [[0,0],[1,1],[4,boneIndex('palm')],[16,16]]) {
        for (let k = 0; k < 3; k++) {
          const r = index*12 + 4*k
          close(layers[r+3] + rest[b].reduce((v,x,i) => v + x*layers[r+i],0), s[b*12+k])
          for (let i = 0; i < 3; i++) close(layers[r+i], s[b*12+3+3*k+i])
        }
      }
    }
  })
}

test('Hand readouts and the fruit follow the pose without modifying either saved tick', async () => {
  const live = await task('pick')
  live.advance(.1)
  const a = live.trial.state, old = a.slice()
  live.advance(.1)
  const b = live.trial.state, last = b.slice()
  assert.equal(a.length, 1040+1264+68*37+92+4*72)
  for (const t of [0,.5,1]) {
    const sample = bodySample(a, b, t, live.rest, 1040, 1)
    rigid(sample, 290)
    for (let j = 1040; j < sample.length; j++) assert.equal(sample[j], Math.fround(a[j]*(1-t)+b[j]*t))
  }
  assert.deepEqual(old, a)
  assert.deepEqual(last, b)
})
