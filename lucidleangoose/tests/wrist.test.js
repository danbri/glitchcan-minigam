// Both sides of Ana's baked mesh. Measure actual triangle intersections in
// the joint plane, since the two wrists have different vertex densities.
import test from 'node:test'
import assert from 'node:assert/strict'
import { rest, who } from '../scripts/garments/figure-node.mjs'
import { skinShapes } from '../src/engine/characters/skin-shapes.js'
import { wristField } from '../src/engine/characters/body-tape.js'
import { shapesIn } from '../scripts/sdf-body/shapes.mjs'
import { border } from '../src/engine/ana/wrist.js'
const { clothesMesh } = await import('../src/engine/ana/clothes-mesh.js')
const { hands } = await import('../src/engine/ana/hands.js')

function section(a, index, y, side, centre) {
  const points = [], mid = [], p = a.pos
  for (let j=0; j<index.length; j+=3) {
    if (a.part[index[j]] !== 1 || side*p[3*index[j]+2] < .15) continue
    const start=points.length
    for (let c=0; c<3; ++c) {
      const u=3*index[j+c], v=3*index[j+(c+1)%3]
      if ((p[u+1] > y) === (p[v+1] > y)) continue
      const t=(y-p[u+1])/(p[v+1]-p[u+1])
      points.push([0,2].map(k=>1000*(p[u+k]+t*(p[v+k]-p[u+k]))))
    }
    if(points.length===start+2) {
      const [[x,z],[u,v]]=points.slice(start)
      if((x>centre)!==(u>centre))mid.push(z+(v-z)*(centre-x)/(u-x))
    }
  }
  const span=a=>Math.max(...a)-Math.min(...a)
  return [span(points.map(q=>q[0])),span(points.map(q=>q[1])),span(mid)]
}

test('both hypothenar pads have a valid fifth-ray frame during arm extraction',()=>{
  const body=skinShapes(), arm=b=>b.limbs.find(l=>l.n==='arm').parts.find(p=>p.n==='outer pad')
  const pad=arm(shapesIn({hand:'straight'}))
  assert.deepEqual(pad.v,arm(body).v)
  assert.deepEqual(pad.w,pad.v.map((x,i)=>i===2||i===5?-x:x))
})

// The articulated arm includes the thumb base, which extends forward
// past the central wrist section. Compare its entire envelope with the
// source field and keep the taper constraint through the wrist centre.
function envelope(field,[x,y,z],mm) {
  const reach=sign=>{
    let max=0
    for(let u=-40;u<=40;u++){
      let lo=0,hi=60
      for(let i=0;i<12;i++){
        const t=(lo+hi)/2
        if(field([x+u,y+mm,z+sign*t])<0)lo=t
        else hi=t
      }
      max=Math.max(max,lo)
    }
    return max
  }
  return reach(1)+reach(-1)
}

for (const real of [false, true]) test('closed wrist surfaces with consistent taper, body ' + (real ? 3 : 2), async () => {
  const joints = await rest(real), mesh = await clothesMesh(who, joints, real)
  const a = mesh.userData, index = mesh.geometry.index.array, y = joints[4][1]
  const body = skinShapes(), field = wristField(body,real)
  for (const side of [1, -1]) {
    const { near, free } = border(a, index, y - .012, side)
    assert.ok(near.length > 100)
    assert.equal(free.length, 0, 'no unmatched forearm edges or T junctions')
    // Coincident vertices can still pull apart under different skin weights.
    // Check connectivity by actual vertex ID along the entire stitched ring.
    const edges = new Map()
    for (const tri of near) for (let k = 0; k < 3; ++k) {
      const i = tri[k], j = tri[(k+1)%3]
      if ([i,j].some(v => Math.abs(a.pos[3*v+1] - (y - .012)) > .016)) continue
      const key = Math.min(i,j) * a.n + Math.max(i,j)
      edges.set(key, (edges.get(key) ?? 0) + 1)
    }
    // At the weld, the rendered surface must match the field. Compare
    // the normals independently, with a smaller finite difference step.
    const ring = new Set(near.flat().filter(i => Math.abs(a.pos[3*i+1] - (y - .012)) < .012))
    assert.ok(ring.size > 50, ring.size + " samples on wrist ring")
    for (const i of ring) {
      const p = body.joints.wrist.map((v,k) => v + 1000*((k === 2 ? side : 1)*a.pos[3*i+k] - joints[4][k]))
      assert.ok(Math.abs(field(p)) < .1, 'wrist surface within 0.1 mm of the field')
      const grad = p.map((v,k) => field(p.with(k,v+.1))-field(p.with(k,v-.1)))
      grad[2] *= side
      const dot = grad.reduce((sum,v,k) => sum + a.nor[3*i+k]*v, 0) / (Math.hypot(...grad)*Math.hypot(...a.nor.subarray(3*i,3*i+3)))
      assert.ok(dot > .998, 'outward field normal')
    }
    assert.ok(edges.size > 80)
    for (const count of edges.values()) assert.equal(count, 2, 'two faces per edge')
  }
  for (const mm of [20, 10, 0, -10, -15, -20, -25]) {
    const [right, left] = [1,-1].map(side => section(a,index,y + mm/1000,side,1000*joints[4][0]))
    const total=real && envelope(field,body.joints.wrist,mm)
    for (const [width, depth, central] of [right, left]) {
      assert.ok(width > 54 && width < 72)
      if(real)assert.ok(Math.abs(depth-total)<.4,'full depth at '+mm+' mm: '+depth+' vs '+total)
      const throughWrist=real ? central : depth
      assert.ok(throughWrist > 32 && throughWrist < 41)
      if (!mm) assert.ok(width < 62 && depth < 40)
    }
    for (const k of [0,1]) assert.ok(Math.abs(right[k] - left[k]) < 2, 'mismatch at ' + mm + ' mm')
  }
})

test('Relax keeps a gentle finger cascade on each hand, including after a fist', async () => {
  const t = await hands(who)
  for (const pose of [0, 1, 0]) {
    t.settings.find(s => s.id === 'pose').set(String(pose))
    for (let i = 0; i < 120; i++) t.advance(1/60)
    const { joints } = t.handAnatomy(b => t.links.slice(12*b,12*b+3))
    for (const side of [0, 23]) {
      const deg = i => joints[side+i].angle * 180 / Math.PI
      const knuckles = [3,7,11,15].map(deg)
      if (pose === 1) assert.ok(Math.min(...knuckles) > 45)
      else {
        assert.ok(Math.abs(deg(1)) < 10 && Math.abs(deg(2)) < 10)
        assert.ok(knuckles[0] > 5 && knuckles[0] < 24 && knuckles[3] < 38)
        assert.ok(knuckles.every((v,i) => !i || v > knuckles[i-1]))
      }
    }
  }
})
