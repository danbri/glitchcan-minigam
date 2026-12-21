import {sole,soleDrop,soleHalfWidth} from '../src/engine/characters/reflex-balance.js'
import {halfStance,ankleShift} from '../src/engine/characters/reflex-lateral.js'
import {capHeight,fitHair} from './heath-appearance.mjs'
// Build garments once in the fitted atlas frame. Measurements are mm.
// The vertex layout is shared with the two textured human models. New
// layers >=16 encode material and blue. Red and green use the UV slots.
export const materials=['cloth','rubber','metal','reflect','silk','leather','skin','glass','twill','wool','print']
// The ends of a rounded tread coincide with the midpoints of the two
// contact edges. Keep the heavier boot's extra width above this ring.
export function treadRing(side){
  return [-1000*soleDrop,500*(sole[0]+sole[1]),side*1000*(halfStance-ankleShift),
    500*(sole[1]-sole[0]),1000*soleHalfWidth]
}
export function treadOptions(tread,shape=.66){
  // A cap fan centred on the bend line has a real vertex under the
  // ball of the foot. Two matching edge vertices keep triangles on
  // their own side of that line as the forefoot folds.
  const fold=(p,a,j)=>{
    const i=Math.round(16*a/Math.PI)
    if(i===6||i===26){
      p[0]=100
      if(!j)p[2]=tread[2]+(i===6?1:-1)*tread[4]
    }
    return p
  }
  return {n:32,shape,split:100,warp:fold}
}
const parts=['source','body','head','pack','arm','leg','foot','robe','apron','tie','looseArm','glove','waist','shell','skirt']
export const shellId=parts.indexOf('shell')
const add=(a,b)=>a.map((v,i)=>v+b[i])
const sub=(a,b)=>a.map((v,i)=>v-b[i])
const scale=(a,s)=>a.map(v=>v*s)
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x]
const unit=a=>scale(a,1/Math.max(.000001,Math.hypot(...a)))
const polar=(v,n)=>Math.sign(v)*Math.abs(v)**n
const tau=2*Math.PI
// Small buttons and seams can collapse at the atlas' 0.1 mm precision.
// Cull after quantisation so a degenerate face never reaches either pass.
function triangles(bytes,index){
  const v=new Int16Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/2)
  let count=0
  for(let i=0;i<index.length;i+=3){
    const a=12*index[i],b=12*index[i+1],c=12*index[i+2]
    const x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2]
    const u=v[c]-v[a],w=v[c+1]-v[a+1],t=v[c+2]-v[a+2]
    if(y*t===z*w&&z*u===x*t&&x*w===y*u)continue
    index[count++]=a/12;index[count++]=b/12;index[count++]=c/12
  }
  index.length=count
  return {bytes,indices:new Uint32Array(index)}
}
const smooth=(a,b,y)=>{
  const t=Math.max(0,Math.min(1,(y-a)/(b-a)))
  return t*t*(3-2*t)
}

function weights(part,y){
  if(part==='foot')return [0,0,1,0,0]
  if(part==='arm'||part==='looseArm'||part==='glove'){
    const arm=part==='glove'?1:smooth(1410,1330,y)
    const upper=arm*smooth(1003,1103,y)
    return [0,0,0,upper,arm-upper]
  }
  if(part==='leg'){
    const leg=smooth(943,802,y)
    const foot=smooth(70,-16,y)
    const thigh=leg*smooth(355,495,y)
    return [thigh,leg-thigh-foot,foot,0,0]
  }
  return [0,0,0,0,0]
}

export function cutter(f,look){
  const pos=[],normal=[],style=[],index=[]
  function begin(color,part,material){
    const type=materials.indexOf(material)
    if(look==='titan'&&['head','pack','body'].includes(part))part='shell'
    const code=parts.indexOf(part)
    if(!/^#[a-f0-9]{6}$/i.test(color)||type<0||code<0)throw Error('Bad garment '+[color,part,material])
    const rgb=parseInt(color.slice(1),16)
    return {rgb,part,material,code,layer:16+256*type+(rgb&255)}
  }
  function point(p,n,s){
    pos.push(p);normal.push(n);style.push(s)
    return pos.length-1
  }
  function cap(row,s,sign,split){
    const n=row.length
    const c=scale(row.reduce(add,[0,0,0]),1/n)
    if(split!==undefined)c[0]=split
    const axis=unit(cross(sub(row[1],c),sub(row[0],c)))
    const norm=scale(axis,sign)
    const a=point(c,norm,s)
    row.forEach(p=>point(p,norm,s))
    for(let i=0;i<n;i++){
      const u=a+1+i,v=a+1+(i+1)%n
      index.push(a,sign>0?v:u,sign>0?u:v)
    }
  }
  function skin(rows,s,caps=true,open=false,split){
    const offset=pos.length,n=rows[0].length
    for(let j=0;j<rows.length;j++){
      const row=rows[j],a=rows[Math.max(0,j-1)],b=rows[Math.min(rows.length-1,j+1)]
      for(let i=0;i<n;i++){
        const next=(i+1)%n
        const side=sub(row[open?Math.min(i+1,n-1):next],row[open?Math.max(0,i-1):(i+n-1)%n])
        const u=point(row[i],unit(cross(sub(b[i],a[i]),side)),s)
        const v=offset+n*j+next
        if(j&&(!open||next))index.push(u-n,u,v,v,v-n,u-n)
      }
    }
    if(caps&&!open){cap(rows[0],s,-1,split);cap(rows.at(-1),s,1,split)}
  }
  function loft(rows,color,part='body',material='cloth',options={}){
    const {n=32,shape=1,caps=true,warp,start=0,end=tau}=options
    const open=end-start<tau-.00001
    const rings=rows.map(([y,x,z,rx,rz],j)=>Array.from({length:n},(_,i)=>{
      const a=start+(end-start)*i/(open?n-1:n)
      const p=[x+rx*polar(Math.cos(a),shape),y,z+rz*polar(Math.sin(a),shape)]
      return warp?warp(p,a,j):p
    }))
    skin(rings,begin(color,part,material),caps,open,options.split)
  }
  function oval([x,y,z],[rx,ry,rz],color,part='body',material='cloth',segments=20){
    const count=Math.max(4,Math.ceil(segments/2))
    const rows=Array.from({length:count+1},(_,i)=>{
      const t=Math.PI*(i/count-.5),r=Math.max(.001,Math.cos(t))
      return [y+ry*Math.sin(t),x,z,rx*r,rz*r]
    })
    loft(rows,color,part,material,{n:segments,caps:false})
  }
  function box([x,y,z],[w,h,d],color,part='body',material='cloth',bevel=3){
    const a=w*.5,b=h*.5,c=d*.5,r=Math.max(.01,Math.min(a*.96,b*.96,c*.96,bevel))
    const rings=[[-b,.05],[-b+r*.32,.72],[-b+r,1],[b-r,1],[b-r*.32,.72],[b,.05]]
    skin(rings.map(([dy,k])=>Array.from({length:12},(_,i)=>{
      const q=Math.floor(i/3),t=q*Math.PI/2+i%3*Math.PI/4
      return [x+(q===0||q===3?a-r:r-a)+r*k*Math.cos(t),y+dy,z+(q<2?c-r:r-c)+r*k*Math.sin(t)]
    })),begin(color,part,material))
  }
  function pipe(path,r,color,part='body',material='cloth',segments=8){
    if(path.length<2)return
    let right
    const rows=path.map((p,i)=>{
      const axis=unit(sub(path[Math.min(path.length-1,i+1)],path[Math.max(0,i-1)]))
      if(!right||Math.abs(axis.reduce((sum,x,j)=>sum+x*right[j],0))>.98)
        right=Math.abs(axis[0])<.84?[1,0,0]:[0,0,1]
      const side=unit(cross(right,axis))
      right=cross(axis,side)
      return Array.from({length:segments},(_,j)=>{
        const t=tau*j/segments
        return add(p,add(scale(right,r*Math.cos(t)),scale(side,r*Math.sin(t))))
      })
    })
    skin(rows,begin(color,part,material))
  }
  function patch(path,color,part='body',material='cloth'){
    const s=begin(color,part,material)
    const norm=unit(cross(sub(path[1],path[0]),sub(path[2],path[0])))
    const first=pos.length
    path.forEach(p=>point(p,norm,s))
    for(let i=2;i<path.length;i++)index.push(first,first+i-1,first+i)
  }
  function finish(){
    const bytes=new Uint8Array(pos.length*24)
    const data=new DataView(bytes.buffer)
    for(let i=0;i<pos.length;i++){
      const d=i*24,p=pos[i],s=style[i],{part,material}=s
      const w=weights(s.part,p[1])
      if(!p.every(Number.isFinite)||!normal[i].every(Number.isFinite))throw Error('Invalid garment vertex')
      for(let j=0;j<3;j++){
        data.setInt16(d+2*j,Math.round(10*p[j]),true)
        data.setInt8(d+8+j,Math.round(127*normal[i][j]))
      }
      data.setInt16(d+6,(p[2]<0?-1:1)*(2+s.layer),true)
      bytes[d+11]=s.code
      for(let j=0;j<2;j++)data.setUint16(d+12+2*j,0x3c00+4*((s.rgb>>(16-j*8))&255),true)
      let remaining=255
      for(let j=0;j<5;j++){
        const value=Math.min(remaining,Math.max(0,Math.round(w[j]*255)))
        bytes[d+16+j]=value
        remaining-=value
      }
      bytes[d+21]=f?0:255
      // Fraction of skin travel screened by a garment (unorm8). Rigid
      // assemblies bypass skinning altogether, including the pack spring.
      if(look==='titan')bytes[d+22]=part==='shell'?255:232
      else if(material==='metal'||material==='glass')bytes[d+22]=255
      else if(look==='fire'||look==='police')bytes[d+22]=184
      else if(['fatigues','business','surgeon','baker'].includes(look)&&material!=='skin')bytes[d+22]=97
    }
    return triangles(bytes,index)
  }
  return {loft,oval,box,pipe,patch,finish}
}

// Retain the textured head and hands. The source clothing is cut away
// before dressing, including the sports shirt's shoulder panels.
export function cutSource(data,f,look,id){
  const [,count,n]=new Uint32Array(data,0,4)
  const source=new DataView(data,16,count*24)
  const srcIndex=new Uint32Array(data,16+24*count,n)
  const snug=look==='titan'||look==='fire'
  const top=capHeight(id,look)
  const mirror=['anya','jules','ian','omar'].includes(id)
  const bottom=f?1394:1415
  // The F scan packs the blouse collar, hair ends and jaw into the same
  // height band. Keep the two UV islands, including the hair below the
  // collar. Positive half-float cutoffs are u=.43/.576 and v=.719.
  function headIsland(i){
    const d=24*i
    const u=source.getUint16(d+12,true),v=source.getUint16(d+14,true)
    if(v<=0x39c0||u>=0x389c)return false
    if(u>=0x36e0)return source.getInt16(d,true)>100
    const z=source.getInt16(d+4,true)
    return Math.abs(z)<1660&&!(z<0&&u>0x3640&&source.getInt16(d+2,true)<14370)
  }
  const keep=[],remap=new Map()
  const out=new Uint8Array(24*count),v=new DataView(out.buffer)
  for(let j=0;j<n;j+=3){
    const tri=[srcIndex[j],srcIndex[j+1],srcIndex[j+2]]
    const h=tri.map(i=>source.getInt16(24*i+2,true)/10)
    const layer=Math.abs(source.getInt16(24*tri[0]+6,true))-2
    const head=h.some(y=>y>=bottom)&&h.some(y=>y<top)&&
      (f?tri.every(headIsland):layer!==0&&layer!==3)
    const hand=h.some(y=>y<822)&&tri.every(i=>source.getUint8(24*i+20)>160)
    if(look&&!head&&!hand)continue
    for(const i of tri){
      if(!remap.has(i)){
        const d=24*remap.size
        remap.set(i,remap.size)
        out.set(new Uint8Array(data,16+24*i,24),d)
        if(head||!look)fitHair(v,d,id,look)
        // Mirror the part with the face. Both copies of a hairline
        // vertex must receive the same transformation and normal sign.
        if(mirror&&head){
          v.setInt16(d+4,-v.getInt16(d+4,true),true)
          v.setInt8(d+10,-v.getInt8(d+10))
        }
        const y=v.getInt16(d+2,true)/10
        const z=v.getInt16(d+4,true)/10
        if(!look){
          if(y>top)v.setInt16(d+2,10*top,true)
        }else if(head){
          v.setInt16(d+2,Math.round(10*Math.min(top,Math.max(bottom,y))),true)
          if(f&&snug&&Math.abs(z)>88)v.setInt16(d+4,Math.round(Math.sign(z)*(880+1.8*(Math.abs(z)-88))),true)
          out.fill(0,d+16,d+21)
        }else{
          v.setInt16(d+2,Math.round(10*Math.min(y,822)),true)
          if(look==='flight'){
            v.setInt16(d+6,(z<0?-1:1)*(16+256*materials.indexOf('leather')+38+2),true)
            v.setUint16(d+12,0x3c00+4*44,true)
            v.setUint16(d+14,0x3c00+4*39,true)
          }
          if(snug){
            out[d+11]=parts.indexOf('glove')
            v.setInt16(d+6,(z<0?-1:1)*(16+256+45+2),true)
            v.setUint16(d+12,0x3c00+4*35,true)
            v.setUint16(d+14,0x3c00+4*40,true)
          }
        }
      }
      keep.push(remap.get(i))
    }
  }
  return triangles(out.slice(0,24*remap.size),keep)
}
