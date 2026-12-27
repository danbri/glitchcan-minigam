// Guildhall of the tide. +Y up, +Z towards the entrance, metres.
// A box in the contact set has the same extent in the field and in the solver.
import { Color, Vector3, BoxGeometry, SphereGeometry } from 'three'
import { compileField } from '../engine/field-program.js'

export const actors = [
  // kind, x, z, heading, avoidance radius
  [1, 0, 0, 0, .40], [1, -.84, .17, 0, .40], [1, 1.94, -1.28, 0, .40],
  [2, -1.59, .85, 1.12, .47], [2, 1.60, .15, -.91, .47],
  [3, .70, 1.25, -1.35, .40], [3, -2.62, .44, .65, .40],
  [4, -.49, 1.77, -.65, .22], [4, 2.33, .80, -1.30, .22], [4, -1.96, 1.62, 1.66, .22],
]
export const humans = actors.filter(a => a[0] === 1).length
export const fruit={x:-.203,y:1.034,z:.417,r:.036,mass:.165}
export function hall() {
  const children = [], solid = new Set(), materials = []
  let seed = 238
  const rnd = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296)
  function part(type, center, size, colour, kind, rotate, physical) {
    const id = 'part' + children.length
    if (physical) solid.add(id)
    materials.push(kind)
    children.push({ type, id, params: type === 'box' ? { size } : { radii: size },
      material: { color: new Color(colour).toArray() }, transform: { translate: center, rotate } })
  }
  const box = (x,y,z,w,h,d,col,kind=0,rot=[0,0,0],physical=false) =>
    part('box',[x,y,z],[w/2,h/2,d/2],col,kind,rot,physical)
  const oval = (x,y,z,w,h,d,col,kind=0,rot=[0,0,0]) => part('ellipsoid',[x,y,z],[w,h,d],col,kind,rot,false)
  const block = (x,y,z,w,h,d,col,kind=0) => box(x,y,z,w,h,d,col,kind,[0,0,0],true)
  const iron=0x244748, jade=0x34716a, night=0x102d32, brass=0xd69448, cream=0xf2ce96, brick=0xac593b, oak=0x84452a
  block(0,-.1,4,11.4,.2,17,0x7e847b,2)
  // A small oak counter beside the second Ana, with one loose apple.
  const {x,y,z,r}=fruit
  block(x,y-r-.020,z+.158,.34,.04,.36,oak,7)
  block(x,.469,z+.158,.084,.938,.084,jade)
  block(x,.029,z+.158,.30,.058,.30,iron)
  box(x,.947,z+.158,.348,.013,.368,brass,6)
  box(x,.083,z+.158,.103,.044,.103,brass,6)
  block(0,.32,-4.2,11.4,.64,.38,iron,3)
  block(0,2.6,12.4,11.4,5.2,.2,brick,4)
  for (const s of [-1,1]) block(5.6*s,1.6,4,.28,3.2,17,brick,4)
  // The waterside wall, with arched iron fanlights.
  const beam=(a,b,z,w,d,col,kind=0)=>{
    const dx=b[0]-a[0],dy=b[1]-a[1]
    box((a[0]+b[0])/2,(a[1]+b[1])/2,z,Math.hypot(dx,dy)+.012,w,d,col,kind,[0,0,Math.atan2(dy,dx)*180/Math.PI])
  }
  for(const x of [-3.6,0,3.6]){
    const tip = (a,r) => [x+Math.cos(a)*r,2.78+Math.sin(a)*r]
    for(let k=0;k<24;k++){
      const a=k*Math.PI/24,b=a+Math.PI/24
      for(const [r,w,z,c] of [[1.65,.24,-4,brick],[1.49,.1,-3.95,iron],[1.56,.04,-3.86,cream],[.66,.046,-4,iron]]){
        beam(tip(a,r),tip(b,r),z,w,.145,c)
      }
      if(k%3===0) beam(tip(a,.03),tip(a,1.5),-4,.037,.09,night)
      const [xx,yy]=tip((a+b)/2,1.66)
      box(xx,(yy+5.15)/2,-4.18,.25,5.25-yy,.26,brick,4)
    }
    for(let j=-3;j<=3;j++) box(x+j*.49,1.73,-4,.044,2.2,.1,iron)
    for(const y of [.70,1.47,2.78]) box(x,y,-4,3.5,.083,.14,iron)
    box(x,.66,-4,3.6,.065,.65,brass)
  }
  for(const x of [-5.4,-1.8,1.8,5.4]){
    box(x,2.55,-3.94,.43,5.1,.45,brick,4)
    box(x,1.83,-3.67,.23,3.66,.17,jade)
    for(const y of [.18,.56,.67,2.7,2.81,3.65]) box(x,y,-3.66,y===.18?.5:.36,y===.18?.36:.062,.25,y===.18?night:brass)
    box(x,1.7,-3.575,.033,1.89,.022,cream)
  }
  // Sawtooth skylights, open steel trusses and pendant opal lamps.
  for(const s of [-1,1]){
    box(5.39*s,.42,3,.18,.84,16,iron,3)
    box(5.32*s,.88,3,.25,.06,16,brass)
    for(let i=0;i<12;i++) box(s*(i+.45)*.47,5.54-.123*i,3,.059,.13,16,iron)
    for(let z=-3.8;z<12;z+=2.9){
      const x=5.26*s
      box(x,2.1,z,.28,4.2,.35,iron)
      beam([0,5.58],[x,4.17],z,.22,.22,iron)
      beam([x,2.8],[s*3.3,4.66],z,.16,.16,jade)
      box(x,3,z,.38,.1,.47,brass)
      box(x/2,4.25,z,5.3,.115,.128,iron)
      for(let i=0;i<5;i++) beam([i*s,4.26],[(i+1)*s,5.55-(i+1)*.26],z,.061,.065,jade)
      const xx=s*2.56
      box(xx,3.92,z,.021,1.85,.021,night)
      oval(xx,3,z,.163,.225,.163,0xffce75,5)
      oval(xx,3.18,z,.258,.084,.258,brass,6)
      oval(xx,2.80,z,.086,.048,.086,iron)
    }
    // Walnut seats and ceramic tubs. A physical box under each bench.
    for(const z of [-2.05,2.34,6.73]){
      const x=s*4.68
      block(x,.245,z,.68,.49,2.65,night)
      for(let k=0;k<5;k++)box(x+s*(k-2)*.131,.51,z,.119,.056,2.65,oak,7)
      for(let k=0;k<4;k++)box(x+s*(.29+k*.024),.61+k*.128,z,.075,.113,2.65,oak,7,[0,0,-s*10])
      for(const v of [-1.14,1.14])box(x,.37,z+v,.72,.72,.055,iron)
    }
    for(const [x,z] of [[3.7,-3.12],[4.54,.11],[4.51,4.49]]){
      block(s*x,.37,z,.77,.74,.77,jade,3)
      for(const y of [.1,.66,.75])box(s*x,y,z,.81,.045,.81,brass,6)
      for(let k=0;k<44;k++){
        const a=360*rnd(),h=.38+rnd()*.65,r=.13+rnd()*.32
        oval(s*x+r*Math.cos(a*.01745),.75+h*.61,z-r*Math.sin(a*.01745),.095,h*.64,.041,
          [0x327452,0x819241,0x36644b,0x175142,0x689854][k%5],8,[0,a,-18-rnd()*32])
      }
    }
  }
  // A big regulator clock under the keystone.
  box(0,4.15,-3.47,.047,2,.051,iron)
  for (const [z,r,c] of [[-3.47,.50,night],[-3.40,.465,brass],[-3.35,.421,cream]]) oval(0,3.31,z,r,r,.055,c,0)
  for(let k=0;k<12;k++){
    const a=Math.PI*k/6
    box(.355*Math.sin(a),3.31+.355*Math.cos(a),-3.30,.021,.075,.022,iron,0,[0,0,-k*30])
  }
  beam([0,3.31],[.15,3.5],-3.275,.031,.012,night)
  beam([0,3.31],[-.28,3.45],-3.275,.025,.012,night)
  // Outside the windows, a distant stepped skyline and a sliver of water.
  box(0,-.16,-31,160,.1,54,0x609798,9)
  for(let i=-48;i<=48;i++){
    const h=1+Math.pow(rnd(),3)*8
    box(i*1.3,h/2,-23-rnd()*8,1.2+rnd(),h,1.6,0x587984,10)
  }
  const document={fieldVersion:1,root:{type:'union',children}}
  const program=compileField(document)
  const shapes=program.groups.flatMap(g=>g.shapes)
  if (shapes.length!==children.length) throw Error('Hall field changed')
  const solids=shapes.filter(p=>solid.has(p.id)).map(p=>({
    kind:'box',at:p.center.toArray(),half:p.size.toArray()
  }))
  if (solids.length!==solid.size) throw Error('Missing a solid in the hall')
  return {document,program,shapes,solids,materials}
}

// The box surface is exact. Ellipsoids are sampled once for the surface cache.
export function architecture({shapes,materials}) {
  const b=new BoxGeometry(), e=new SphereGeometry(1,14,10), clock=new SphereGeometry(1,48,20)
  const position=[],normal=[],color=[],index=[],layer=[]
  const p=new Vector3(),n=new Vector3()
  for(const s of shapes){
    const k=materials[+s.id.slice(4)], box=s.type==='box', g=box?b:s.size.x>.4?clock:e
    const size=s.size.clone().multiplyScalar(box?2:1),start=layer.length
    for(let i=0;i<g.attributes.position.count;i++){
      p.fromBufferAttribute(g.attributes.position,i).multiply(size).applyQuaternion(s.quat).add(s.center)
      n.fromBufferAttribute(g.attributes.normal,i).divide(size).normalize().applyQuaternion(s.quat)
      position.push(p.x,p.y,p.z); normal.push(n.x,n.y,n.z)
      color.push(s.color.x,s.color.y,s.color.z);layer.push(k)
    }
    for(const a of g.index.array) index.push(start+a)
  }
  return {position,normal,color,index,layer}
}


// The collision sphere defines the flesh. Stem and leaf travel in its local frame.
export function appleSurface(){
  const {r}=fruit
  const children=[
    [[0,0,0],[r,r,r],0xc5190b,0],
    [[.002,r+.004,0],[.002,.011,.002],0x53250a,-.31],
    [[.014,r+.007,.002],[.015,.002,.007],0x527c14,.35],
  ].map(([translate,radii,color,tilt],i)=>({type:'ellipsoid',id:'part'+i,params:{radii},
    material:{color:new Color(color).toArray()},transform:{translate,rotate:[0,0,tilt*180/Math.PI]}}))
  const shapes=compileField({fieldVersion:1,root:{type:'union',children}}).groups.flatMap(g=>g.shapes)
  return architecture({shapes,materials:[6,0,8]})
}
