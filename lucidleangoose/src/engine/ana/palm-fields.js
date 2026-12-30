// Intrinsic palm musculature in the same straight wrist frame as the
// arm field. Millimetres. +x is radial, +z dorsal. The long flexors and
// extensors have their bellies in the forearm, not in the phalanges.
import { handSegments } from './hand-tissue.js'
import table from './hand-table.json' with { type: 'json' }
import { boneIndex } from '../characters/layer-rig.js'

const palm = (x,y,z) => [x,y,z,0]
const on = (i,t,x,z) => {
  const f=handSegments[i]
  return [...f.p.map((p,j)=>p-t*f.long*f.along[j]+x*f.across[j]+z*f.back[j]),i+1]
}

// One row per belly or broad head. Anatomical estimates except for the
// thumb and fifth ray spans, shared with the physical model in d3/hand.rs.
// Several heads share one motor channel. Never add their forces again.
export function palmFields() {
  const rows=[]
  function add(name,pull,a,b,width,depth) {
    rows.push({name,pull,a,b,width,depth})
  }
  const hand=table.sides[0], ray=hand.arch[1], span=table.pulls[34][3]
  if(span.child!==ray.link || span.parent!==hand.links[15][0])throw Error('Review fifth metacarpal span')
  const hook=span.origin.map(v=>1000*v)
  const insertion=span.insertion.map((v,i)=>1000*(ray.origin[i]+v))
  add('Opponens digiti minimi',34,[...hook,0],[...insertion,16],5,3.6)
  add('Abductor digiti minimi',19,palm(-22,-13,-9.5),on(9,-.015,-4.5,-4.5),6,4.7)
  add('Flexor digiti minimi brevis',19,palm(hook[0]-2,hook[1],hook[2]+2),on(9,.04,-2,-5),5.5,4)
  // Thenar group and the two heads of adductor pollicis. The latter
  // insert on the ulnar side of the thumb, across the first web.
  const thumb=table.pulls[22][3]
  if(thumb.child!==hand.links[12][0] || thumb.parent!==hand.links[15][0])throw Error('Review thumb saddle span')
  // The first metacarpal is tilted even in the straight SDF pose.
  // The export applies that tilt once when placing the insertion.
  add('Opponens pollicis',22,[...thumb.origin.map(x=>1000*x),0],
    [...thumb.rest.map(x=>1000*x),13],6.6,3.65)
  add('Abductor pollicis brevis',23,palm(12.75,-13,-15.5),on(13,.06,6.75,-2.9),6,4.5)
  add('Flexor pollicis brevis',21,palm(4,-20,-12.5),on(13,.03,3,-5.5),5.7,4.7)
  add('Adductor pollicis, oblique',24,palm(1.25,-28.5,-6.5),on(13,.03,-5,-6),6.5,4.8)
  add('Adductor pollicis, transverse',24,palm(2,-69,-5),on(13,.04,-5,-1),6,4.4)
  // Radial side of II, both sides of III and ulnar side of IV.
  add('First dorsal interosseous',3,on(12,.27,-3,4),on(0,.02,8.5,1.5),6.5,5)
  add('Second dorsal interosseous',8,palm(6.25,-32,1.75),on(3,.03,10.5,4.25),2.55,4.7)
  add('Third dorsal interosseous',9,palm(-6,-25,.5),on(3,.05,-7.5,-2.25),4,4.25)
  add('Fourth dorsal interosseous',14,palm(-14.25,-26.5,-2.5),on(6,.06,-7,-.75),3.55,4.1)
  // Adduct II, IV and V toward III. The little-finger origin rides
  // the fifth metacarpal, whose transform is slot 16 after the palm.
  add('First palmar interosseous',4,palm(11.5,-31,-6),on(0,.05,-8,-3.75),3.75,3)
  add('Second palmar interosseous',13,palm(-8.75,-31,-4.5),on(6,.05,7,-3.5),3.55,3.1)
  add('Third palmar interosseous',18,[-17.75,-31,-6,16],on(9,.045,5.5,-2.5),3.6,3)
  // Lumbricals arise on the deep flexor tendons. Estimate those origins
  // in the palm and attach distally on the radial extensor expansion.
  for(let i=0;i<4;i++) {
    const {p}=handSegments[3*i]
    add('Lumbrical '+(i+1),5*i+3,palm(.58*p[0]+3,-36,p[2]-9),
      on(3*i,.18,5.75,i<2?-5.75:-3),3.2-.2*i,2.4)
  }
  return rows
}

export function bindPalms(wrists) {
  const rows=palmFields()
  return wrists.flatMap(({at,k},side)=>{
    const sign=side?-1:1, base=boneIndex('palm',side)
    const place=p=>[at[0]+k*p[0]/1000,at[1]+k*p[1]/1000,at[2]+sign*k*p[2]/1000,base+p[3]]
    return rows.map(({name,pull,a,b,width,depth})=>({
      name,sign,a:place(a),b:place(b),width:k*width/1000,depth:k*depth/1000,
      channel:72+side*table.pulls.length+pull,peak:table.pulls[pull][1]
    }))
  })
}
