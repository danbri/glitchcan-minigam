// The tissue volume (src/engine/characters/tissue.js): no tetrahedron turns over, the volume stays, and points that go with it are where they must be.
// Record: docs/people-body/body-sdf.md, "The tissue volume".
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { readHeadSdf } from '../src/engine/characters/skin-shell.js'
import { COUNT, boneIndex } from '../src/engine/characters/layer-rig.js'
import { workOf } from '../src/engine/ana/tissue-drive.js'
import { createTissue } from '../src/engine/characters/tissue.js'
import { tissueReference, tissueTables } from '../src/engine/characters/tissue-solve.js'
import { lateTrust, tissueCarrier } from '../src/engine/characters/tissue-bind.js'
const at = (f) => new URL('../public/characters/' + f, import.meta.url), have = existsSync(at('ana-tissue.bin'))
const read = () => { const b = readFileSync(at('ana-tissue.bin')); return readHeadSdf(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }
const still = () => { const M = new Float32Array(12 * COUNT); for (let i = 0; i < COUNT; i++) M[12 * i] = M[12 * i + 5] = M[12 * i + 10] = 1; return M }

test('the tissue volume keeps its volume and no cell turns over when half of the bones turn', { skip: !have && 'no volume in this branch' }, async () => {
  const file = await read(), body = await createTissue({ file, matrices: COUNT }), work = new Float32Array(2 * file.volume.groups.length)
  body.start(still()); assert.equal(body.check().turned, 0)
  const M = still(); for (let f = 1; f <= 40; f++) { const a = f / 40 * 0.5, c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < COUNT; i += 2) { M[12 * i] = c; M[12 * i + 1] = -s; M[12 * i + 3] = s; M[12 * i + 4] = s; M[12 * i + 5] = c; M[12 * i + 7] = 1 - c } body.step(1 / 60, M, work) } // this is no pose of a person: it is harder than one
  const r = body.check(); assert.equal(r.turned, 0); assert.ok(r.least > 0, 'least ' + r.least); assert.ok(r.volume > 0.8 && r.volume < 1.25, 'volume ' + r.volume)
})

test('points go with the volume: at rest they stay where they are, far points and points of another limb are not taken', { skip: !have && 'no volume in this branch' }, async () => {
  const file = await read(), go = tissueCarrier(file), n = file.a.node, p = new Float32Array([n[0], n[1], n[2], n[300], n[301], n[302], 0, 3, 0]), b = go.bind(p), out = new Float32Array(12)
  go.follow(still()); go.move(b, out); assert.equal(b.sure[2], 0)
  for (let i = 0; i < 2; i++) for (let k = 0; k < 3; k++) assert.ok(Math.abs(out[4 * i + k] - p[3 * i + k]) < 1e-4)
  assert.equal(go.bind(p, new Uint8Array(12).fill(250), new Uint8Array(12).fill(64)).sure[0], 0)
})

test('work of the muscle groups: left arm and leg have their own muscles, always 0 to 1', () => {
  const a = new Float32Array(150); a.fill(1,44,47); a.fill(0.5,17,21); a[13] = 0.5; assert.deepEqual([...workOf(['upper arm front', 'thigh front', 'sinew trunk'], a)], [0, 1, 0.5, 0, 0, 0])
})

test('contact of skin with skin does not push the two sides of a raised arm apart below the armpit', { skip: !have && 'no volume in this branch' }, async () => {
  const { poser, restOf } = await import('../scripts/layers/body-poses.mjs'), file = await read(), b = readFileSync(at('ana-body-bones.bin')), bones = await readHeadSdf(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), pose = poser(bones.rest, restOf(new URL('../scripts/layers/ana-poses.json', import.meta.url)))
  const far = [], up = { upper: [0, 0, 160] }, { TISSUE } = await import('../src/engine/characters/tissue.js'), places = []
  for (const press of [1e-6, TISSUE.press]) { const body = await createTissue({ file, matrices: COUNT, tissue: { ...TISSUE, press } }); for (let i = 1; i <= 40; i++) body.step(1 / 60, pose(up, Math.min(1, i / 30))); places.push(Float32Array.from(body.places())) }
  const n = file.a.node; for (let i = 0; i < n.length / 3; i++) if (n[3 * i + 2] > 0.17 && n[3 * i + 1] < 1.18) far.push(Math.hypot(...[0, 1, 2].map((k) => places[0][3 * i + k] - places[1][3 * i + k])))
  assert.ok(Math.max(...far) < 0.008, 'moved by contact, m: ' + Math.max(...far))
})

test('table of the quiet shape: nothing at rest, much nearer than the bones alone in a trunk bend, and it turns with her', { skip: !existsSync(at('ana-quiet.bin')) && 'no table in this branch' }, async () => {
  const { quietTable } = await import('../src/engine/characters/tissue-pose.js'), { POSES, poser, restOf } = await import('../scripts/layers/body-poses.mjs'), open = async (f) => { const b = readFileSync(at(f)); return readHeadSdf(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }
  const file = await read(), n = file.a.node.length / 3, table = quietTable(await open('ana-quiet.bin'), n), pose = poser((await open('ana-body-bones.bin')).rest, restOf(new URL('../scripts/layers/ana-poses.json', import.meta.url))), body = await createTissue({ file, matrices: COUNT })
  assert.ok(Math.max(...table.shift(pose({})).map(Math.abs)) < 1e-6)
  let M; for (let i = 1; i <= 50; i++) body.step(1 / 60, (M = pose(POSES['trunk bend'], Math.min(1, i / 30))), null, { rounds: 4 })
  const x = body.places(), b = body.plain(), q = Float32Array.from(table.shift(M)), skin = [...new Set(file.a.skin)], rms = (g) => Math.sqrt(skin.reduce((s, i) => s + [0, 1, 2].reduce((t, k) => t + g(3 * i + k) ** 2, 0), 0) / skin.length)
  const without = rms((k) => x[k] - b[k]), left = rms((k) => x[k] - b[k] - q[k]); assert.ok(left < 0.4 * without && left < 0.004, left + ' of ' + without)
  const T = M.slice(); for (let i = 0; i < COUNT; i++) for (let c = 0; c < 4; c++) { T[12 * i + c] = M[12 * i + 8 + c]; T[12 * i + 8 + c] = -M[12 * i + c] } // a quarter turn about the vertical
  const t = table.shift(T); for (const i of skin.slice(0, 200)) assert.ok(Math.abs(t[3 * i] - q[3 * i + 2]) < 1e-6 && Math.abs(t[3 * i + 2] + q[3 * i]) < 1e-6)
})

test('no cell turns over in the way down to a deep knee bend, in the shape that is drawn (swing included)', { skip: !have && 'no volume in this branch' }, async () => {
  const { POSES, poser, restOf } = await import('../scripts/layers/body-poses.mjs'), b = readFileSync(at('ana-body-bones.bin')), bones = await readHeadSdf(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), pose = poser(bones.rest, restOf(new URL('../scripts/layers/ana-poses.json', import.meta.url))), body = await createTissue({ file: await read(), matrices: COUNT })
  let least = 9; for (let i = 1; i <= 70; i++) { const u = Math.min(1, i / 60); body.step(1 / 60, pose(POSES['deep knee bend'], u * u * (3 - 2 * u))); least = Math.min(least, body.check().least) }
  assert.ok(least > 0, 'least ' + least)
})

test('a late shape of the tissue fades out, and comes back slowly', () => {
  assert.equal(lateTrust(0.03), 1); assert.equal(lateTrust(1), 0); assert.ok(lateTrust(1, 1, 1 / 60) > 0.8); assert.ok(lateTrust(0, 0, 1 / 60) < 0.06)
})

test('the muscles of the trunk do not hang on the arm below the armpit', { skip: !existsSync(at('ana-body-muscles.bin')) && 'no muscles in this branch' }, async () => {
  const b = readFileSync(at('ana-body-muscles.bin')), { a, muscles } = await readHeadSdf(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), { boneIndex } = await import('../src/engine/characters/layer-rig.js'), arm = [0, 1].map((s) => boneIndex('humerus', s))
  for (const g of muscles.groups) if (['broad back', 'abdomen', 'chest', 'upper back', 'sinew trunk'].includes(g.name)) for (let q = 8 * g.first; q < 8 * (g.first + g.count); q++) { const i = a.cell[q]; if (a.corner[3 * i + 1] < 1.15) for (let k = 0; k < 4; k++) assert.ok(!arm.includes(a.bone[8 * i + k]) || a.share[4 * i + k] < 3, g.name + ' ' + i) }
})

test('a compressed cell can translate as a whole while further collapse is refused', () => {
  // Put a cell just below the 2.4% predictor floor, as can happen on
  // changing reference frames at a compressed shoulder. No elastic rounds
  // here, to isolate the initial guess from the subsequent force solve.
  const tables = tissueTables({
    node: new Float32Array([0,0,0, 1,0,0, 0,1,0, 0,0,1]),
    tet: new Uint32Array([0,1,2,3]), stuff: new Float32Array([1,1,0,0,1,0,0,0,0]),
    bone: new Uint8Array(16), share: Float32Array.from({length:16}, (_,i) => +(i%4===0)),
    hold: new Float32Array(4).fill(1), way: new Float32Array(16),
    skin: new Uint32Array(), limb: new Uint8Array(4), matrices: 2, muscles: 0,
  })
  tables.bone[12]=1
  const body=tissueReference(tables,{slack:0,press:0,beat:[60,30,0]})
  const k=Math.cbrt(.023999)
  const pose=new Float32Array([k,0,0,0, 0,k,0,0, 0,0,k,0])
  body.turn(pose)
  const move=new Float32Array([...pose,...pose])
  move[3]=move[15]=.003
  body.step(1/60,move,0)
  assert.equal(body.passes,1)
  assert.ok(Math.abs(body.show[0]-.003)<1e-7)
  move[23]=-2*k
  body.step(1/60,move,0)
  assert.ok(body.passes>1)
  assert.ok(body.check().least>.0239)
})

test('a muscle keeps its own posed attachment and takes only scaled displacement from its cell', () => {
  const file = {
    volume: { bones: ['chest'] },
    a: {
      node: Float32Array.of(0,0,0, .02,0,0, 0,.02,0, 0,0,.02),
      tet: Uint16Array.of(0,1,2,3),
      bone: new Uint8Array(16),
      share: Float32Array.from({length:16}, (_,i)=>+(i%4===0)),
    },
  }
  const carrier=tissueCarrier(file)
  const point=Float32Array.of(.005,.005,.005)
  const tie=carrier.bind(point,Uint8Array.of(boneIndex('chest'),0,0,0),Uint8Array.of(255,0,0,0))
  assert.equal(tie.sure[0],1)
  const pose=still()
  for(let i=0;i<COUNT;i++)pose.set([0,-1.2,0,1, 1.2,0,0,2, 0,0,1.2,0],12*i)
  const posed=Float32Array.of(.2,.3,.4,1), out=posed.slice()
  carrier.follow(pose)
  carrier.move(tie,out)
  assert.deepEqual(out,posed)
  const delta=new Float32Array(12)
  delta[3]=.008
  carrier.take(delta)
  carrier.follow(pose,.5)
  carrier.move(tie,out)
  assert.ok(Math.abs(out[0]-posed[0]-.008*.25*1.2*.5)<1e-7)
  assert.deepEqual(out.slice(1),posed.slice(1))
})

test('exterior muscle sites sample the closest face, edge or corner without losing displacement',()=>{
  const carrier=tissueCarrier({
    volume:{bones:['chest']},
    a:{
      node:Float32Array.of(0,0,0, .02,0,0, 0,.02,0, 0,0,.02),
      tet:Uint16Array.of(0,1,2,3),
      bone:new Uint8Array(16),
      share:Float32Array.from({length:16},(_,i)=>+(i%4===0))
    }
  })
  for(const [p,expected] of [
    [[.005,.006,-.002],[.45,.25,.3,0]],
    [[.006,-.002,-.003],[.70,.30,0,0]],
    [[-.003,-.001,-.002],[1,0,0,0]],
    [[.014,.008,.004],[0,.60,.30,.10]]
  ]){
    const t=carrier.bind(p,Uint8Array.of(boneIndex('chest'),0,0,0),Uint8Array.of(255,0,0,0))
    assert.equal(t.sure[0],1)
    t.share.forEach((w,j)=>assert.ok(Math.abs(w-expected[j])<1e-6))
  }
})

test('distance to an exterior muscle point is compared in metres across cells of different sizes',()=>{
  const carrier=tissueCarrier({
    volume:{bones:['chest']},
    a:{
      // Larger tetrahedron ends at z=0. The smaller one starts at z=6 mm.
      node:Float32Array.of(0,0,0, 0,.03,0, .03,0,0, 0,0,-.03,
                            0,0,.006, .01,0,.006, 0,.01,.006, 0,0,.016),
      tet:Uint16Array.of(0,1,2,3,4,5,6,7),
      bone:new Uint8Array(32),
      share:Float32Array.from({length:32},(_,i)=>+(i%4===0))
    }
  })
  const t=carrier.bind([.002,.003,.004],Uint8Array.of(boneIndex('chest'),0,0,0),Uint8Array.of(255,0,0,0))
  assert.equal(t.sure[0],1)
  assert.deepEqual([...t.node],[4,5,6,7])
  t.share.forEach((w,j)=>assert.ok(Math.abs(w-[.5,.2,.3,0][j])<1e-6))
})

test('a close exterior match keeps searching for a nearer face on the same limb', () => {
  // A narrow gap between opposing surfaces. Either face lies within
  // the tolerance for the first match. The second face is nearer.
  const gap = 2e-6
  const carrier = tissueCarrier({
    volume: { bones: ['humerus', 'humerus/1'] },
    a: {
      node: Float32Array.of(0,0,0, 0,.03,0, .03,0,0, 0,0,-.03,
                            0,0,gap, .03,0,gap, 0,.03,gap, 0,0,.03),
      tet: Uint16Array.of(0,1,2,3,4,5,6,7),
      bone: new Uint8Array(32),
      share: Float32Array.from({length:32}, (_,i) => +(i%4===0))
    }
  })
  const right = boneIndex('humerus'), left = boneIndex('humerus', 1)
  const t = carrier.bind([.002,.003,1.5e-6, .002,.003,1.5e-6, .002,.003,.5e-6],
    Uint8Array.of(right,0,0,0, left,0,0,0, right,0,0,0),
    Uint8Array.of(255,0,0,0, 255,0,0,0, 255,0,0,0))
  assert.deepEqual([...t.sure], [1,0,1])
  assert.deepEqual([...t.node], [4,5,6,7, 0,0,0,0, 0,1,2,3])
})

test('lumbar closure spreads trunk rotation across six discs', async () => {
  const {discWeights}=await import('../src/engine/characters/layer-rig.js')
  const {low,high}=discWeights()
  for(const chain of [low,high]){
    assert.equal(chain.length,6)
    assert.ok(Math.abs(chain.reduce((a,b)=>a+b,0)-1)<1e-7)
    assert.ok(chain.every(w=>w>0 && w<=.20))
  }
})

test('the sliding sheet follows both shoulder blades and the rib-pelvis interface', async () => {
  const {tissueSetup}=await import('../src/engine/characters/tissue.js')
  const {slidingSupports}=await import('../src/engine/characters/tissue-glide.js')
  const {tables}=tissueSetup(await read(),COUNT)
  const before=tables.share.slice(),ids=slidingSupports(tables)
  const w=new Float32Array(ids.buffer)
  const blades=[0,1].map(s=>boneIndex('scapula',s))
  const sliding=[0,0], waist=[0,0]
  for(let i=0;i<tables.N;i++){
    const a=5*i,b=tables.bone[4*i]
    if(!ids[a])continue
    const shares=w.slice(a+1,a+5)
    assert.ok(shares.every(x=>0<=x && x<=1))
    assert.ok(Math.abs(shares.reduce((s,x)=>s+x,0)-1)<1e-6)
    if(!tables.hold[i])continue
    if([boneIndex('pelvis'),boneIndex('chest')].includes(b)){waist[Number(tables.node[3*i+2]>0)]++;continue}
    assert.ok(blades.includes(b)||[0,1].some(s=>b===boneIndex('clavicle',s)))
    const side=blades.indexOf(b)
    for(let k=0;k<4;k++){
      const frame=(ids[a]>>>(8*k))&255
      if(side>=0 && frame===boneIndex('chest') && shares[k]>.01)sliding[side]++
    }
  }
  assert.ok(sliding.every(n=>n>0) && waist.every(n=>n>0))
  assert.deepEqual(tables.share,before)
})
