// The swing of the soft body (src/engine/characters/swing.js, src/engine/characters/soft-bind.js). Record: docs/people-body/body-sdf.md, "The swing of the soft body".
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { readHeadSdf } from '../src/engine/characters/skin-shell.js'
import { COUNT } from '../src/engine/characters/layer-rig.js'
import { SWING, createSwing } from '../src/engine/characters/swing.js'
import { REACH, skinOf, softBind } from '../src/engine/characters/soft-bind.js'
import { fadeOf, partOf } from '../src/engine/ana/soft-parts.js'
import RIG from '../src/engine/ana/bone-rig.json' with { type: 'json' }
const at = (f) => new URL('../public/characters/' + f, import.meta.url), open = (f) => { const b = readFileSync(at(f)); return readHeadSdf(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }, skip = !existsSync(at('ana-tissue.bin')) && 'no volume in this branch'
const pose = (d) => { const M = new Float32Array(12 * COUNT); for (let i = 0; i < COUNT; i++) { M[12 * i] = M[12 * i + 5] = M[12 * i + 10] = 1; M[12 * i + 7] = d } return M }
const REGIONS = { calf: (x, y) => y > 0.28 && y < 0.42 && x < -0.04, thigh: (x, y) => y > 0.6 && y < 0.8 && x < -0.05, seat: (x, y) => y > 0.86 && y < 0.98 && x < -0.09, belly: (x, y) => y > 1 && y < 1.1 && x > 0.09 }
/** She goes down at 0.6 m/s and stops: the way of a region in each picture, mm, and its swings a second. */
async function stop({ deeper = 1, swing = {} } = {}) {
  const file = await open('ana-tissue.bin'), body = createSwing(file, { ...SWING, ...swing }), { node, at: p } = skinOf(file), out = {}
  if (deeper !== 1) body.deeper(new Float32Array(body.nodes).fill(deeper)); let d = 0, moving = 0; body.follow(1 / 60, pose(0), true); for (let i = 0; i < 120; i++) body.follow(1 / 60, pose((d -= 0.01))); for (const v of body.way) moving = Math.max(moving, Math.abs(v))
  const lists = Object.entries(REGIONS).map(([n, f]) => [n, [...node.keys()].filter((j) => f(p[3 * j], p[3 * j + 1]))]), t = Object.fromEntries(lists.map(([n]) => [n, []])); let most = 0
  for (let i = 0; i < 90; i++) { body.follow(1 / 60, pose(d)); const w = body.way; for (const [n, l] of lists) t[n].push(-1000 * l.reduce((s, j) => s + w[3 * node[j] + 1], 0) / l.length); for (const v of w) most = Math.max(most, Math.abs(v)) }
  for (const [n, s] of Object.entries(t)) { const top = s.indexOf(Math.max(...s)), low = s.indexOf(Math.min(...s)); out[n] = { top: s[top], back: s[low], hz: 30 / (low - top), left: Math.abs(s.at(-1)) } }
  return { ...out, moving, most }
}
test('the swing follows from depth and tissue: none at constant speed, quick at the calf, slow at seat and belly, and it ends', { skip }, async () => {
  const r = await stop(); assert.ok(r.moving < 2e-4, 'at constant speed ' + r.moving)
  assert.ok(r.calf.hz > 7 && r.calf.hz < 12, 'calf ' + r.calf.hz); assert.ok(r.thigh.hz < r.calf.hz && r.seat.hz < r.thigh.hz, JSON.stringify(r)); assert.ok(r.seat.hz > 2.5 && r.belly.hz > 3 && r.belly.hz < 6, JSON.stringify(r))
  assert.ok(r.seat.top > 2 * r.calf.top); for (const n of Object.keys(REGIONS)) assert.ok(r[n].left < 0.5, n + ' after 1.5 s: ' + r[n].left)
})
test('deeper tissue swings further and slower', { skip }, async () => {
  const [a, b] = await Promise.all([stop(), stop({ deeper: 1.5 })]); for (const n of ['thigh', 'seat', 'belly']) assert.ok(b[n].top > 1.2 * a[n].top && b[n].hz < a[n].hz, n + JSON.stringify([a[n], b[n]]))
})
test('with reduced motion there is no swing back', { skip }, async () => { const r = await stop({ swing: { a: 60 } }); for (const n of Object.keys(REGIONS)) assert.ok(r[n].back > -0.4, n + ' ' + r[n].back) })
test('no point goes further than its part of the depth, also after a very hard stop', { skip }, async () => {
  const file = await open('ana-tissue.bin'), body = createSwing(file), deep = body.deep; let d = 0; body.follow(1 / 60, pose(0), true)
  for (let i = 0; i < 20; i++) body.follow(1 / 60, pose((d -= 0.15))); for (let i = 0; i < 20; i++) { body.follow(1 / 60, pose(d)); const w = body.way; for (let k = 0; k < body.nodes; k++) assert.ok(Math.hypot(w[3 * k], w[3 * k + 1], w[3 * k + 2]) <= SWING.most * deep[k] + 1e-6) }
})
test('points of the skin take the swing in full at belly and seat, not at all at neck, hand and foot, and never from the other thigh alone', { skip }, async () => {
  const skin = skinOf(await open('ana-tissue.bin')), bind = softBind(skin), node = new Uint16Array(4), share = new Uint8Array(4)
  const take = (x, y, z, arm = 0) => { const part = partOf(y, z, arm); bind(x, y, z, part, fadeOf(x, y, part), node, share, 0); return share.reduce((a, b) => a + b, 0) / 255 }
  let j = [...skin.node.keys()].find((k) => REGIONS.belly(skin.at[3 * k], skin.at[3 * k + 1])); assert.ok(take(...skin.at.subarray(3 * j, 3 * j + 3)) > 0.97); j = [...skin.node.keys()].find((k) => REGIONS.seat(skin.at[3 * k], skin.at[3 * k + 1])); assert.ok(take(...skin.at.subarray(3 * j, 3 * j + 3)) > 0.97)
  assert.equal(take(0, 1.5, 0), 0); assert.equal(take(0, 0.8, 0.27, 1), 0); assert.equal(take(0.05, 0.03, 0.09), 0); assert.equal(take(0, 1, 0.3 + REACH), 0)
  j = [...skin.node.keys()].find((k) => skin.part[k] === 3 && skin.at[3 * k + 1] > 0.6 && skin.at[3 * k + 1] < 0.7 && skin.at[3 * k + 2] < 0.05); take(...skin.at.subarray(3 * j, 3 * j + 3)); assert.equal(skin.part[node[0]], 3)
})
test('the joints of the bones for the swing are those of the bone file', { skip: !existsSync(at('ana-body-bones.bin')) && 'no bones in this branch' }, async () => assert.deepEqual(RIG, (await open('ana-body-bones.bin')).rest))

test('a stop moves relaxed tissue farther than recruited tissue and releasing restores the same response', { skip }, async () => {
  const file = await open('ana-tissue.bin'), body = createSwing(file), { node, at } = skinOf(file)
  const regions = Object.values(REGIONS).map(f => [...node].filter((_, j) => f(at[3*j], at[3*j+1])))
  const measure = (model, work) => {
    model.follow(0, pose(0), true, work)
    model.follow(1/60, pose(-.01), false, work)
    const peak = regions.map(() => 0)
    for (let i = 0; i < 16; i++) {
      model.follow(1/60, pose(-.01), false, work)
      regions.forEach((ids, k) => {
        const mm = -1000 * ids.reduce((s, j) => s + model.way[3*j+1], 0) / ids.length
        peak[k] = Math.max(peak[k], mm)
      })
    }
    return peak
  }
  const old = measure(createSwing(file, { ...SWING, muscle: 10000, other: 700, a: 1.5, b: .0139 }), null)
  const relaxed = measure(body, null)
  const active = measure(body, new Float32Array(file.volume.groups.length * 2).fill(1))
  assert.deepEqual(measure(body, null), relaxed)
  Object.keys(REGIONS).forEach((name, i) => {
    console.log(name, 'peak mm, prior / relaxed / active', ...[old, relaxed, active].map(p => p[i].toFixed(2)))
    assert.ok(relaxed[i] > old[i] && relaxed[i] > active[i], name)
  })
})

test('Tets uses every exterior triangle and the solver ordering, including attachments', {skip}, async()=>{
  const {boundary}=await import('../src/engine/ana/inspect-gpu.js')
  const volume=await open('ana-tissue.bin'),skin=skinOf(volume)
  const {nodes,faces}=boundary({volume,skin})
  assert.ok(nodes.every(Number.isFinite))
  assert.equal(nodes.length,12*skin.node.length)
  for(let j=0;j<skin.node.length;j++){
    assert.ok(Math.abs(nodes.slice(12*j+4,12*j+8).reduce((s,v)=>s+v,0)-1)<1e-5)
    for(let i=8;i<12;i++)assert.ok(nodes[12*j+i]>=0&&nodes[12*j+i]<COUNT)
  }
  assert.equal(faces.length,volume.a.skin.length)
  for(let i=0;i<faces.length;i++)assert.equal(skin.node[faces[i]],volume.a.skin[i])
})

test('a held separation pulls tissue without accelerating it, rigid yaw and translation do not', {skip}, async()=>{
  const file=await open('ana-tissue.bin'), body=createSwing(file)
  const M=pose(.15)
  for(let i=0;i<COUNT;i++){
    M.set([0,0,-1,.24,0,1,0,.15,1,0,0,.18],12*i)
  }
  function hold() {
    body.follow(0,M,true)
    for(let i=0;i<18;i++)body.follow(1/60,M)
    return body.way.reduce((s,v)=>Math.max(s,Math.abs(v)),0)
  }
  assert.ok(hold()<1e-6)
  M[12+7]+=.025 // synthetic separation between the chest attachment and pelvis
  assert.ok(hold()>.0001)
})

test('pre-tension shortens only surface links and recoils without resizing the rest body', {skip}, async()=>{
  const file=await open('ana-tissue.bin'), body=createSwing(file)
  const {node}=skinOf(file)
  const {mass,place,node:free,to,start,shell}=body.tables
  const rest=place.slice(), original=mass.slice(), M=pose(0)
  const edges=new Set(), n=file.a.node.length/3
  for(let t=0;t<file.a.skin.length;t+=3)for(let k=0;k<3;k++){
    const a=file.a.skin[t+k],b=file.a.skin[t+(k+1)%3]
    edges.add(a*n+b);edges.add(b*n+a)
  }
  for(let i=0;i<free.length;i++)for(let j=start[i];j<start[i+1];j++){
    assert.equal(shell[j],+edges.has(free[i]*n+free[to[j]]))
  }
  function measure(){
    let length=0,originalLength=0,peak=0
    for(const j of node)peak=Math.max(peak,1000*Math.hypot(...body.way.subarray(3*j,3*j+3)))
    for(const edge of edges){
      const a=3*Math.floor(edge/n),b=3*(edge%n)
      const d=[0,1,2].map(k=>place[b+k]-place[a+k])
      originalLength+=Math.hypot(...d)
      length+=Math.hypot(...d.map((x,k)=>x+body.way[b+k]-body.way[a+k]))
    }
    return {shortening:100*(1-length/originalLength),peak}
  }
  assert.throws(()=>body.setSurfaceScale(.9),RangeError)
  assert.throws(()=>body.setSurfaceScale(NaN),RangeError)
  body.follow(0,M,true)
  body.setSurfaceScale(.95)
  for(let t=0;t<36;t++)body.follow(1/60,M)
  const taut=measure()
  body.setSurfaceScale(1)
  for(let t=0;t<36;t++)body.follow(1/60,M)
  const released=measure()
  assert.ok(taut.shortening>0 && taut.peak<10,JSON.stringify(taut))
  assert.ok(released.peak<taut.peak*.1,JSON.stringify({taut,released}))
  assert.deepEqual(mass,original)
  assert.deepEqual(place,rest)
})
