// A side projection for browsers without WebGL 2. The two screen axes
// are orthogonal, so a ball stays circular. For a projected ellipsoid
// take the eigenvectors and radii of its 2 by 2 shape matrix.
import { Matrix4, Quaternion, Vector3 } from 'three'
import { fieldPose } from './coat.mjs'
import { delivery as cfg } from '../../src/worlds/crumb-delivery.js'
import { testWeightField } from '../../src/worlds/test-weight.js'

const sin=.19,cos=Math.sqrt(1-sin*sin)
const right=(x,z)=>cos*z-sin*x
const ink='#101226',gold='#ffc779',sun='#fff2c9'
function city(width,height,s){
  const sky=document.createElement('canvas')
  sky.width=width
  sky.height=height
  const c=sky.getContext('2d')
  const g=c.createLinearGradient(0,0,0,height)
  for(const [h,col] of [[0,'#181c42'],[.22,'#894689'],[.55,'#ff9167'],[.61,'#ffd380'],[.98,'#251936']])g.addColorStop(h,col)
  c.fillStyle=g
  c.fillRect(0,0,width,height)
  let seed=2
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const horizon=height*.59,x=width*.655
  c.fillStyle=sun
  for(let i=0;i<116;i++)c.fillRect(random()*width,height*.3*random(),1,1)
  c.beginPath()
  c.arc(x,horizon-.38*s,.539*s,0,2*Math.PI)
  c.fill()
  for(let layer=0;layer<2;layer++){
    const shade=layer?'#261d3a':'#673551'
    for(let i=-.2;i<width/s;){
      const w=.075+random()*.25,h=(.11+random()**2*.78)*(layer ? .48 : 1)
      c.fillStyle=shade
      c.fillRect(i*s,horizon-h*s,w*s,h*s+1)
      c.fillStyle='#ffcb879c'
      for(let j=.028;j<h;j+=.037)for(let k=.018;k<w-.01;k+=.026)
        if(random()>.77)c.fillRect((i+k)*s,horizon-(h-j)*s,.013*s,.01*s)
      i+=w+.045*random()
    }
  }
  c.fillStyle='#3f2c51'
  c.fillRect(0,horizon,width,height-horizon)
  for(let i=0;i<980;i++){
    const d=random()*width
    c.fillStyle=Math.abs(d-x)<s*random()*.47?'#ffd59799':random()>.4?'#fe986437':'#10122660'
    c.fillRect(d,horizon+random()*(height-horizon),s*random()*.21,random()*.008*s)
  }
  return sky
}

function project(c,part,matrix){
  const {center:p,quat,size:d,type}=part
  c.beginPath()
  if(type==='ellipsoid'){
    const m=matrix.makeRotationFromQuaternion(quat).elements
    const x=right(m[0],m[2])*d.x,y=right(m[4],m[6])*d.y,z=right(m[8],m[10])*d.z
    const a=m[1]*d.x,b=m[5]*d.y,e=m[9]*d.z
    const u=x*x+y*y+z*z,v=a*a+b*b+e*e,w=x*a+y*b+z*e
    const delta=Math.hypot(u-v,2*w)
    c.ellipse(right(p.x,p.z),p.y,Math.sqrt((u+v+delta)/2),
      Math.sqrt(Math.max(0,(u+v-delta)/2)),.5*Math.atan2(2*w,u-v),0,2*Math.PI)
  }else{
    const {a,b}=part
    const x=right(a.x,a.z),X=right(b.x,b.z),h=b.y-a.y,l=Math.hypot(X-x,h)
    if(l<=Math.abs(d.z-d.x)){
      if(d.z>d.x)c.arc(X,b.y,d.z,0,2*Math.PI)
      else c.arc(x,a.y,d.x,0,2*Math.PI)
    }else{
      const t=Math.atan2(h,X-x),s=Math.acos((d.x-d.z)/l)
      c.arc(x,a.y,d.x,t+s,t-s)
      c.arc(X,b.y,d.z,t-s,t+s)
    }
  }
  c.fill()
}

// Project the same rotating bar, struts and case as the 3D camera.
// The ink print needs only the convex outline of each box.
function parcelPrint(c){
  const matrix=new Matrix4(),rotation=new Quaternion()
  const shapes=testWeightField(cfg.handle).root.children.map(({params,transform,material})=>{
    const corners=[]
    for(let i=0;i<8;i++)corners.push(params.size.map((size,k)=>transform.translate[k]+(i&(1<<k)?size:-size)))
    const color=material.color[0]
    return {corners,center:transform.translate,depth:0,ink:color>.9?'#ff891f':color>.5?sun:ink}
  })
  const m=matrix.elements
  return p=>{
    const [x,y,z]=p.position
    matrix.makeRotationFromQuaternion(rotation.fromArray(p.rotation))
    // The back strap should disappear behind the case as it turns.
    for(const shape of shapes){
      shape.depth=0
      for(let j=0;j<3;j++)shape.depth+=shape.center[j]*(m[4*j]*cos+m[4*j+2]*sin)
    }
    shapes.sort((a,b)=>b.depth-a.depth)
    for(const shape of shapes){
      c.beginPath()
      for(let f=0;f<3;f++){
        const a=1<<f,b=1<<((f+1)%3),d=1<<((f+2)%3)
        const face=m[f*4]*cos+m[f*4+2]*sin<0?a:0
        for(let i=0;i<4;i++){
          const v=shape.corners[face|(i===1||i===2?b:0)|(i>=2?d:0)]
          const u=x+m[0]*v[0]+m[4]*v[1]+m[8]*v[2]
          const h=y+m[1]*v[0]+m[5]*v[1]+m[9]*v[2]
          const w=z+m[2]*v[0]+m[6]*v[1]+m[10]*v[2]
          if(i===0)c.moveTo(right(u,w),h)
          else c.lineTo(right(u,w),h)
        }
        c.closePath()
      }
      c.fillStyle=shape.ink
      c.fill()
    }
  }
}

export function silhouette(canvas,doc,trail){
  const c=canvas.getContext('2d'),matrix=new Matrix4()
  const spin=new Quaternion(),axis=new Vector3(),v=new Vector3()
  const {parts,update}=fieldPose(doc)
  const cargo=parcelPrint(c)
  const dot=(i,x,y,z,s)=>{
    c.beginPath()
    c.arc(right(x,z),y,s,0,2*Math.PI)
    c.fill()
  }
  function box(x,y,w,h,col){
    c.fillStyle=col
    c.fillRect(x-w/2,y-h/2,w,h)
  }
  let picture,s
  const stats={calls:0,triangles:0}
  function render(game,follow){
    const w=canvas.clientWidth,h=canvas.clientHeight,ratio=Math.min(2,devicePixelRatio,1750/w)
    const width=Math.max(1,Math.round(w*ratio)),height=Math.max(1,Math.round(h*ratio))
    if(!picture||width!==canvas.width||height!==canvas.height){
      canvas.width=width
      canvas.height=height
      s=Math.min(width/6.25,height/2.69)
      picture=city(width,height,s)
    }
    c.resetTransform()
    c.drawImage(picture,0,0)
    const [x,y,z]=game.parcel.position
    if(game.volley&&follow==='face'){
      const [px,py,pz]=game.ape.sim.headFrame.origin
      const k=Math.min(width/2.05,height/.99)
      c.setTransform(k,0,0,-k,width/2-(right(px,pz)+.62)*k,height/2+(py-.07)*k)
    }else if(game.volley&&follow==='hand'){
      const [px,py,pz]=game.ape.pad
      const k=Math.min(width/1.16,height/.82)
      c.setTransform(k,0,0,-k,width/2-(right(px,pz)+.035)*k,height/2+(py+.16)*k)
    }else if(follow==='face'){
      const [px,py,pz]=game.ape.sim.headFrame.origin
      const k=Math.min(width/.76,height/.66)
      c.setTransform(k,0,0,-k,width/2-right(px,pz)*k,height/2+py*k)
    }else if(follow==='hand'){
      const [px,py,pz]=game.ape.pad
      const k=Math.min(width/.636,height/.414)
      c.setTransform(k,0,0,-k,width/2-(right(px,pz)+.046)*k,height/2+(py+.046)*k)
    }else if(follow){
      const k=Math.min(width/1.64,height/.74)
      c.setTransform(k,0,0,-k,width/2-right(x,z)*k,height/2+(y+.015)*k)
    }else if(game.atRack){
      const k=Math.min(width/2.42,height/2.02)
      c.setTransform(k,0,0,-k,width/2-.39*k,height/2+.73*k)
    }else c.setTransform(s,0,0,-s,width*.169,height/2+s*.919)
    box(2,-.119,10,.24,ink)
    box(2,-.064,10,.012,gold)
    for(let x=-2;x<7;x+=.96){
      box(x,.091,.042,.2,ink)
      box(x,.198,.058,.042,sun)
    }
    if(game.rack){
      const {boxes,slide,travel}=game.rack
      const shift=slide(game.rackTime)
      if(game.feed){
        const [x,,z]=boxes[4].center
        box(right(x,z-.04),0,.59,.008,ink)
        for(let i=-6;i<=4;i++)box(right(x,z+i*.05),.004,.008,i===0?.05:.018,gold)
      }
      for(const part of boxes){
        const [x,y,z]=part.center,[a,b,d]=part.half
        const t=part.moving?shift:0
        const u=Math.cos(part.angle),v=Math.sin(part.angle)
        const cx=right(x+t*travel[0],z+(game.feed?.z??0)),cy=y+t*travel[1]
        // The side outline is a rectangle swept along the depth axis.
        const side=(i,j,k)=>c.lineTo(cx-sin*(i*a*u-j*b*v)+k*d*cos,cy+i*a*v+j*b*u)
        c.beginPath()
        side(1,-1,1)
        side(1,-1,-1)
        side(1,1,-1)
        side(-1,1,-1)
        side(-1,1,1)
        side(-1,-1,1)
        c.closePath()
        c.fillStyle=part.moving?sun:'#262942'
        c.fill()
      }
    }
    update(game.ape.sim,game)
    c.fillStyle=ink
    for(const p of parts)project(c,p,matrix)
    c.fillStyle=sun
    trail.draw(game,dot)
    if(game.volley){
      const {radius,rotation}=game.parcel
      const a=1-game.amount,b=1/Math.sqrt(a)
      spin.fromArray(rotation)
      axis.fromArray(game.axis)
      const dx=right(axis.x,axis.z),dy=axis.y
      const u=Math.sqrt(b*b+(a*a-b*b)*(dx*dx+dy*dy))
      c.beginPath()
      c.ellipse(right(x,z),y,radius*u,radius*b,Math.atan2(dy,dx),0,2*Math.PI)
      c.fillStyle=gold
      c.fill()
      c.save()
      c.clip()
      c.beginPath()
      let pen=false
      for(let j=0;j<=64;j++){
        const t=j*Math.PI/32
        v.set(Math.cos(t),.29*Math.cos(t*2),Math.sin(t)).normalize().applyQuaternion(spin)
        const d=v.dot(axis)
        const front=cos*(v.x+(b/a-1)*d*axis.x)+sin*(v.z+(b/a-1)*d*axis.z)<0
        v.multiplyScalar(b).addScaledVector(axis,(a-b)*d)
        const px=right(x,z)+radius*right(v.x,v.z),py=y+radius*v.y
        if(front&&pen)c.lineTo(px,py)
        else c.moveTo(px,py)
        pen=front
      }
      c.strokeStyle=ink
      c.lineWidth=.041
      c.stroke()
      c.restore()
    }else cargo(game.parcel)
    const deck=right(cfg.lane,game.bot[2])
    const end=game.phase==='done'||game.phase==='return'
    const light=end?(game.arrival.hit?'#69ffd5':'#ff7969'):game.cue?'#69ffd5':gold
    box(deck,.16,2*cfg.halfDepth*cos,.17,ink)
    box(deck,cfg.deck-.014,2*cfg.halfDepth*cos,.028,light)
    for(const k of [-1,1]){
      box(deck+k*.32,.06,.15,.12,ink)
      box(deck+k*.071,.147,.04,.042,sun)
    }
    return stats
  }
  return {render}
}
