import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import cervical from '../src/engine/characters/muscle-body/cervical.json' with { type:'json' }
import { boneIndex, carry, layerRig } from '../src/engine/characters/layer-rig.js'

const b = gunzipSync(readFileSync(new URL('../public/characters/ana-body-bones.bin', import.meta.url))), head = JSON.parse(b.subarray(8, 8 + b.readUInt32LE(4)))
const w = (await WebAssembly.instantiate(readFileSync(new URL('../docs/studies/ana-push/ana.wasm', import.meta.url)), {})).instance.exports
w.ana_who(0); w.ana_stand(1)
const rest = Array.from({ length: 17 }, (_, i) => [0, 1, 2].map((k) => w.ana_rest(i, k))), one = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]
const still = () => { const m = new Float32Array(12 * 110); for (let i = 0; i < 110; i++) m.set(one, 12 * i); return m }

test('each bone of the body has a matrix, and at rest no bone moves', () => {
  const M = layerRig(head.rest, rest)(still())
  for (const q of head.bodies) for (const left of q.pair ? [0, 1] : [0]) {
    const o = 12 * boneIndex(q.name, left)
    for (let i = 0; i < 12; i++) assert.ok(Math.abs(M[o + i] - one[i]) < 1e-4, q.name + ' ' + left + ' ' + i + ': ' + M[o + i])
  }
})
test('both palms and all phalanges keep the registration supplied by the moving figure', () => {
  const move = layerRig(head.rest, rest), skin = still()
  for (const offset of [0, -.004, -.008]) {
    for (const side of [0, 1]) {
      const palm = boneIndex('palm', side)
      for (let i = 0; i < 16; i++) skin[12 * (palm + i) + 3] = side ? 0 : offset
      const bones = move(skin)
      assert.deepEqual(bones.slice(12 * palm, 12 * (palm + 16)), skin.slice(12 * palm, 12 * (palm + 16)))
    }
  }
})
test('bends of the hip, knee and elbow keep the ends of the bones on the joint', () => {
  const m = still(), turn = (i, p, a) => { const c = Math.cos(a), s = Math.sin(a); m.set([c, -s, 0, p[0] - c * p[0] + s * p[1], s, c, 0, p[1] - s * p[0] - c * p[1], 0, 0, 1, 0], 12 * i) }
  turn(10, rest[10], 1.2)
  const M = layerRig(head.rest, rest)(m), at = carry(M, boneIndex('femur'), rest[10])
  assert.ok(Math.hypot(...at.map((v, i) => v - rest[10][i])) < 1e-6)
})

test('the rays of the muscle cells start inside the covered part of a point: from its middle they miss small cells, and rows of dark dashes come', () => {
  const code = readFileSync(new URL('../src/engine/characters/muscle-bodies.js', import.meta.url), 'utf8'), cell = code.match(/struct Cell\{[^\n]*/)[0]
  assert.equal(cell.match(/@interpolate\(perspective,centroid\) [pu]:vec3f/g)?.length, 2)
})

test('body scale changes the size of every derived bone without changing its rotation', () => {
  const move=layerRig(head.rest,rest), input=still()
  for (const [i,angle] of [[1,.6],[16,-.3],[3,.7],[9,-.8],[10,1.4],[11,-.9],[14,.4]]) {
    const c=Math.cos(angle), s=Math.sin(angle)
    input.set([c,-s,0,.1,s,c,0,-.3,0,0,1,.4],12*i)
  }
  const neutral=move(input).slice()
  for (const scale of [.91,1.08]) {
    const scaled=move(Float32Array.from(input,v=>v*scale))
    scaled.forEach((v,i)=>assert.ok(Math.abs(v-scale*neutral[i])<2e-6,'component '+i))
  }
})

test('the head SDF counts from the atlas down to the body SDF at T1', () => {
  const file=gunzipSync(readFileSync(new URL('../public/characters/ana-head-bones.bin',import.meta.url)))
  const {neck,bodies}=JSON.parse(file.subarray(8,8+file.readUInt32LE(4)))
  const rig=JSON.parse(readFileSync(new URL('../src/engine/ana/bone-rig.json',import.meta.url)))
  assert.deepEqual(rig,head.rest)
  assert.equal(neck.length,7)
  const names=bodies.filter(b=>b.name.startsWith('neck ')).map(b=>b.name)
  assert.equal(names.length,7)
  names.forEach((name,i)=>{
    assert.equal(boneIndex(name),boneIndex('v:'+(24-i)))
    if(i===0)return
    assert.ok(neck[i][1]<neck[i-1][1])
    const pivot=i===1?rig.atlas:rig.disc[24-i]
    neck[i].forEach((v,k)=>assert.ok(Math.abs(pivot[k]-(v+neck[i-1][k])/2)<1e-7))
  })
  assert.throws(()=>boneIndex('neck 8'),/Unknown bone/)
})

test('turns engage C1/C2 in both directions and keep the upper pivot registered', () => {
  const {atlas,disc}=head.rest
  const joints=rest.slice()
  joints[16]=cervical.pivot
  const move=layerRig(head.rest,joints)
  cervical.pivot.forEach((x,k)=>assert.ok(Math.abs(x-disc.slice(17).reduce((s,p)=>s+p[k]/6,0))<1e-9))
  const distance=(m,a,b,p)=>Math.hypot(...carry(m,a,p).map((v,i)=>v-carry(m,b,p)[i]))
  for(const angle of [Math.PI/4,-Math.PI/4]){
    const m=still(), c=Math.cos(angle), s=Math.sin(angle), [x,,z]=joints[16]
    m.set([c,0,s,x-c*x-s*z,0,1,0,0,-s,0,c,z+s*x-c*z],16*12)
    const out=move(m), atlasRow=boneIndex('neck 1'), axisRow=boneIndex('neck 2')
    assert.ok(distance(out,atlasRow,axisRow,atlas)<1e-6)
    const yaw=row=>Math.atan2(out[12*row+2],out[12*row])
    assert.ok(Math.abs(yaw(atlasRow)-angle)<1e-6)
    assert.ok(Math.abs(yaw(axisRow)-angle/2)<1e-6)
    const gaps=[]
    for(let i=17;i<23;i++){
      const a=boneIndex('v:'+i), b=a+1
      assert.ok(Math.abs(yaw(b)-yaw(a))<.07)
      gaps.push(distance(out,a,b,disc[i]))
    }
    // The reference rig is slightly asymmetric. Bound both turns and
    // reject concentrating the remaining closure error in any one disc.
    assert.ok(Math.max(...gaps)<.00045)
    assert.ok(Math.max(...gaps)-Math.min(...gaps)<1e-6)
  }
})
