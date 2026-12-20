// Hampstead Heath on Earth -1. One stage, metres, +Z faces the audience.
// The globe and the close camera share this model. The projection is
// replaceable, so no films or external textures stream into the street.
import {
  BoxGeometry, BufferGeometry, CanvasTexture, Color, Float32BufferAttribute, Group, LinearFilter,
  Mesh, MeshBasicMaterial, SRGBColorSpace, Uint8BufferAttribute,
} from 'three'

export const screen = { width:12.8,height:7.2,y:5.54,z:1.33 }

export function scenery(name) {
  const geo=new BoxGeometry(), corners=geo.attributes.position,normals=geo.attributes.normal
  const positions=[],colours=[],axes=[],indices=[]
  function box(x,y,z,w,h,d,colour,rotation=0,lit=false) {
    const cos=Math.cos(rotation),sin=Math.sin(rotation),ink=new Color(colour),offset=positions.length/3
    for(let i=0;i<corners.count;i++){
      const u=corners.getX(i)*w,v=corners.getY(i)*h
      positions.push(x+cos*u-sin*v,y+sin*u+cos*v,z+corners.getZ(i)*d)
      const a=normals.getX(i),b=normals.getY(i),c=normals.getZ(i)
      const nx=cos*a-sin*b,ny=sin*a+cos*b
      axes.push(nx,ny,c)
      const k=lit?1:Math.max(.18,.50+.5*c+.28*ny-.30*nx)
      colours.push(ink.r*k,ink.g*k,ink.b*k)
    }
    for(let i=0;i<geo.index.count;i++)indices.push(offset+geo.index.getX(i))
  }
  function rail(x,y,X,Y,z,width,depth,col,lit=false){
    box((x+X)/2,(y+Y)/2,z,Math.hypot(X-x,Y-y)+width*.36,width,depth,col,Math.atan2(Y-y,X-x),lit)
  }
  function finish(poster=null,reverse=false){
    geo.dispose()
    const g=new BufferGeometry()
    if (poster) {
      const first=positions.length/3, {width,height,y,z}=screen
      // All other faces sample the white corner. V starts at the top of the canvas.
      const uv=new Uint8BufferAttribute((first+4)*2,2,true)
      for(const [x,h] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        const index=positions.length/3
        positions.push(x*width/2,y+h*height/2,z)
        axes.push(0,0,1)
        colours.push(1,1,1)
        uv.array[index*2]=(reverse ? -x : x)>0 ? 250 : 5
        uv.array[index*2+1]=h>0 ? 8 : 247
      }
      indices.push(first,first+1,first+2,first,first+2,first+3)
      g.setAttribute('uv',uv)
    }
    g.setAttribute('position',new Float32BufferAttribute(positions,3))
    g.setAttribute('normal',new Float32BufferAttribute(axes,3))
    g.setAttribute('color',new Float32BufferAttribute(colours,3))
    g.setIndex(indices)
    const mat=new MeshBasicMaterial({vertexColors:true,toneMapped:false,map:poster})
    const mesh=new Mesh(g,mat)
    mesh.name=name
    return mesh
  }
  return {box,rail,finish}
}

const letters={
 L:['1000','1000','1000','1000','1000','1000','1111'],
 U:['10001','10001','10001','10001','10001','10001','01110'],
 C:['01111','10000','10000','10000','10000','10000','01111'],
 I:['1','1','1','1','1','1','1'],
 D:['11110','10001','10001','10001','10001','10001','11110'],
 G:['01111','10000','10000','10111','10001','10001','01110'],
 O:['01110','10001','10001','10001','10001','10001','01110'],
 S:['01111','10000','10000','01110','00001','00001','11110'],
 E:['1111','1000','1000','1110','1000','1000','1111'],
}
export function buildPictureHouse({reverseSign=false, projection=false, poster=null}={}) {
  const root=new Group()
  root.name='Lucid Goose Picture House'
  root.userData.pictureHouse=true
  const {box:B,rail,finish}=scenery('Hampstead Heath · Picture House')
  const black=0x101421,ink=0x192341,navy=0x2b3a52,bronze=0xa66a42,gold=0xf8b35b,light=0xffebbc
  const jade=0x24d4c4,white=0xadfff0,crimson=0x9e2134,red=0xff3145
  const lamp=(x,y,z,w,h,d,c)=>B(x,y,z,w,h,d,c,0,true)
  // Platform and shallow proscenium.
  B(0,.22,0,21,.96,12,black)
  B(0,.77,0,21.18,.22,12.12,navy)
  B(0,.62,6.08,21,.06,.06,bronze)
  B(0,5,-1.9,18,8.5,5.5,ink)
  B(0,5.6,-.8,14.6,9.8,3.8,black)
  for(const side of [-1,1]){
    const b=(x,y,z,w,h,d,c)=>B(side*x,y,z,w,h,d,c)
    const l=(x,y,z,w,h,d,c)=>lamp(side*x,y,z,w,h,d,c)
    b(9,4.7,-.4,2.8,7.6,5,navy)
    b(9,5.2,1.95,2.4,7.2,.4,black)
    for(let i=0;i<4;i++){
      const x=7.25+i*.86,h=11.18-i*.97
      b(x,h/2+.88,1.4,.68,h,1.6,ink)
      b(x,h/2+.88,2.23,.44,h-.14,.115,bronze)
      b(x,h/2+.88,2.315,.34,h-.24,.1,black)
      l(x,h/2+1.19,2.38,.105,h-.94,.06,i%2?gold:white)
      l(x,h+.84,2.28,.66,.12,.3,jade)
      for(let j=0;j<3;j++)b(x,1.55+j*.18,2.35,.68,.087,.14,bronze)
    }
    for(const h of [1.02,2.18,7,7.27]){
      b(8.67,h,2.49,3.56,.195,.39,bronze)
      l(8.67,h+.02,2.71,3.56,.07,.065,h>6?gold:jade)
    }
    for(let i=0;i<11;i++){
      b(6.93+i*.03,5.56,1.2,.065,7.3-i*.08,.61,crimson)
    }
    // Faceted, stepped crown.
    for(let i=0;i<3;i++){
      b(5.25-i*.39,10.52+i*.34,.1,4-i*.22,.51,2.1,navy)
      l(5.25-i*.39,10.73+i*.34,1.18,4-i*.22,.065,.13,gold)
    }
    for(let x=1.22;x<5.6;x+=.49){
      rail(side*x,11,side*(x-.74),12.13-x*.16,1.48,.074,.1,gold,true)
    }
    b(6.55,5.54,1.24,.25,7.65,.42,bronze)
    l(6.56,5.54,1.47,.045,7.45,.05,light)
    for(let j=0;j<3;j++) {
      b(9.95,1.5,3+j*1.43,.21,1.33,.2,bronze)
      l(9.95,2.24,3+j*1.43,.20,.22,.2,light)
    }
    b(9.95,1.91,4.42,.1,.11,3.05,gold)
  }
  // Screen, footlights and marquee.
  B(0,5.54,1.14,13.25,7.7,.24,bronze)
  B(0,5.54,1.27,13.05,7.46,.08,black)
  for(const y of [1.81,9.27])lamp(0,y,1.41,13.12,.065,.085,light)
  for(let i=0;i<3;i++)B(0,1.32-i*.155,2.16+i*.42,13.6,.2,.49,[bronze,crimson,black][i])
  for(let i=-14;i<=14;i++) lamp(i*.448,1.355,2.44,.102,.082,.055,light)
  B(0,10.17,1.2,13.82,1.61,1,black)
  for(const y of [9.48,10.86])lamp(0,y,1.74,13.69,.069,.12,gold)
  let cursor=-35
  for(const c of 'LUCID GOOSE'){
    if(c===' '){cursor+=3;continue}
    const glyph=letters[c]
    for(let j=0;j<glyph.length;j++) for(const m of glyph[j].matchAll(/1+/g)){
      const n=m[0].length
      lamp((cursor+m.index+n*.5)*(reverseSign?-.165:.165),10.17+(3-j)*.136,1.78,n*.165,.137,.11,light)
    }
    cursor+=glyph[0].length+2.6
  }
  // Flight mark over the screen. Separate wings leave an open notch.
  B(0,11.43,.31,6.4,1.58,2.07,ink)
  for(const side of [-1,1]){
    for(let i=0;i<2;i++){
      rail(0,11.35+i*.24,side*1.22,12.17+i*.24,1.61,.115,.18,white,true)
      rail(side*1.22,12.17+i*.24,side*2.7,12.52+i*.24,1.61,.115,.18,jade,true)
    }
  }
  // Visible at globe distance even with no video decoder.
  if (!projection && !poster){
    B(0,screen.y,1.32,screen.width,screen.height,.02,0x20364c)
    for(const side of [-1,1]){
      for(let i=0;i<3;i++){
        rail(0,4.76+i*.39,side*1.63,6.06+i*.39,1.39,.14,.12,i===2?light:white,true)
        rail(side*1.63,6.06+i*.39,side*4.42,6.43+i*.39,1.39,.14,.12,i===2?gold:jade,true)
      }
    }
    for(let i=0;i<3;i++)lamp(0,3.83-i*.3,1.41,4.6-i*1.23,.066,.12,gold)
  }
  const mesh=finish(projection ? null : poster,reverseSign)
  mesh.userData.pictureHouse=true
  root.add(mesh)
  return root
}

function makePoster() {
  if (typeof document === 'undefined') return null
  const canvas=document.createElement('canvas')
  canvas.width=224
  canvas.height=128
  const ctx=canvas.getContext('2d',{alpha:false})
  if (!ctx) return null
  ctx.fillStyle='#fff'
  ctx.fillRect(0,0,224,128)
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  map.flipY=false
  map.generateMipmaps=false
  map.minFilter=LinearFilter
  function paint(image) {
    ctx.fillStyle='#142638'
    ctx.fillRect(2,2,220,124)
    if (image) {
      // Keep the complete composition, including both subjects in comparison films.
      const scale=Math.min(220/image.naturalWidth,124/image.naturalHeight)
      const w=image.naturalWidth*scale,h=image.naturalHeight*scale
      ctx.drawImage(image,112-w/2,64-h/2,w,h)
    } else {
      // Inverted pendulum, with its arc of travel above the contact.
      ctx.strokeStyle='#419796'
      ctx.lineWidth=2
      ctx.beginPath()
      ctx.arc(112,93,68,-2.42,-.72)
      ctx.stroke()
      for(const a of [-.54,-.27,0,.27,.54]){
        const x=112+Math.sin(a)*68,y=93-Math.cos(a)*68
        ctx.strokeStyle=ctx.fillStyle=a===.27?'#ffd797':'#388c88'
        ctx.beginPath()
        ctx.moveTo(112,93)
        ctx.lineTo(x,y)
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(x,y,a===.27?8:4,0,Math.PI*2)
        ctx.fill()
      }
      ctx.fillStyle='#ffebbc'
      ctx.fillRect(89,93,46,2)
      ctx.textAlign='center'
      ctx.font='bold 12px sans-serif'
      ctx.fillText('L I V E    /    B A L A N C E',112,116)
    }
    map.needsUpdate=true
  }
  paint(null)
  return {map,paint}
}

export function pictureHouseContent(sub,{host}={}) {
  const poster=makePoster()
  const house=sub.add('picture-house',buildPictureHouse({reverseSign:true,poster:poster?.map}))
  if (host?.mirror) {
    const orient=()=>{ house.scale.x=host.mirror.on ? 1 : -1 }
    orient()
    sub.animate(orient)
  }
  if (poster) {
    sub.projectPoster=(image)=>{
      poster.paint(image)
      sub.revision++
    }
    sub.cleanup(()=>{ sub.projectPoster=null })
  }
  return {}
}
