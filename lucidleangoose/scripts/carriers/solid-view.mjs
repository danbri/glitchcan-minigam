import {volumeMesh,lineSections} from '../../src/engine/characters/muscle-volume.js'
import {sectionRadius} from '../../src/engine/characters/muscle-belly.js'

const $=id=>document.getElementById(id)
const {first,last,rows,cases,material}=JSON.parse($('rows').textContent)
const q=new URLSearchParams(location.search)
const {cos,sin,PI,round,max,min}=Math
const paper='#fcedd4',ink='#452626',flame='#faad77',jade='#82d4c6'
const mm=n=>(1000*n).toFixed(2)
const percent=n=>(n>=1?'+':'')+((n-1)*100).toFixed(3)+'%'
const clamp=t=>min(1,max(0,t))
let at=first,turn=14,playing=false,epoch
function panel(id,w,h){
  const el=$(id),g=el.getContext('2d')
  const size=round(el.clientWidth*min(devicePixelRatio,2))
  const height=round(size*h/w)
  if(el.width!==size||el.height!==height){
    el.width=size
    el.height=height
  }
  g.setTransform(size/w,0,0,height/h,0,0)
  const text=(str,x,y,px,col,face='system-ui',align='left')=>{
    g.fillStyle=col
    g.textAlign=align
    g.font=px+'px '+face
    g.fillText(str,x,y)
  }
  const poly=(points,col,stroke,width=1)=>{
    g.beginPath()
    for(const [x,y] of points)g.lineTo(x,y)
    if(col){g.closePath();g.fillStyle=col;g.fill()}
    if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
  }
  const line=(x,y,u,v,col,w)=>poly([[x,y],[u,v]],null,col,w)
  const rect=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)}
  return {g,text,line,poly,rect}
}
const equalArea=Math.sqrt(2*Math.SQRT2/PI)
function lineShape(row,mode){
  if(mode==='none')return null
  if(mode!=='spindle')return lineSections(cases.active.rest,row.belly,mode==='focused'?row.focus:0)
  // Project the sine spindle into an octagon of the same sectional area.
  const q=new Float64Array(98)
  for(let i=0;i<=48;i++){
    q[2*i]=row.belly*i/48
    q[2*i+1]=material.radius/equalArea*sectionRadius(i/48,row.belly/material.restLength,row.focus)
  }
  return q
}
function side(s,rest,row,shape){
  const w=770,h=330,{g,text,line,poly,rect}=panel('side',w,h)
  const angle=turn*PI/180
  const a=cos(angle),b=sin(angle),c=cos(.33),d=sin(.33)
  const k=641/material.restLength,origin=63
  function project([x,y,z]){
    const up=a*y-b*z,front=b*y+a*z
    const u=k*(c*x-d*front)
    return [origin+u,161+u*.043-up*k,k*(d*x+c*front)]
  }
  const wash=g.createLinearGradient(0,0,w,h)
  wash.addColorStop(0,'#f7edd8')
  wash.addColorStop(1,'#ddc5a3')
  rect(0,0,w,h,wash)
  text('I    Longitudinal view',24,35,22,ink,'Georgia')
  text((s.q.length/2-1)*24+' tetrahedra',w-24,34,16,ink,'system-ui','right')
  const small=$('side').clientWidth<500
  for(let i=0;i<=50;i++){
    const x=origin+i*.005*c*k
    line(x,61,x,262,i%5===0?'#81492223':'#8149220d')
    if(i%5===0)line(x,260,x,267,'#57392695')
    if(!(i%10))text(i*5+(i===50?' mm':''),x,285,small?21:14,'#694c3a','system-ui','center')
  }
  const y=x=>161+(x-origin)*.043
  line(12,y(12),w,y(w),'#6029145a')
  const {points,skin}=volumeMesh(s.q)
  const p=points.map(project)
  const end=p[p.length-9],ring=p.slice(-8)
  const junction=end[0]
  const tendon=g.createLinearGradient(0,end[1]-31,0,end[1]+34)
  tendon.addColorStop(0,'#603728')
  tendon.addColorStop(.35,'#f9e8c3')
  tendon.addColorStop(.7,'#b79266')
  tendon.addColorStop(1,'#784333')
  poly([[junction-6,end[1]-23],[junction+55,y(junction+55)-9],[w,y(w)-6],
    [w,y(w)+7],[junction+55,y(junction+55)+9],[junction-6,end[1]+24]],tendon,'#724329')
  for(let j=-5;j<=5;j++)line(junction,end[1]+j*4,w,y(w)+j,'#fff5d969',1.2)
  poly(ring,'#6c261b','#733527')
  // Draw the visible triangles of the same exterior that Save tetrahedra exports.
  for(const face of skin){
    const [u,v,t]=face.map(i=>p[i])
    const [ax,ay,az]=v.map((x,j)=>x-u[j])
    const [bx,by,bz]=t.map((x,j)=>x-u[j])
    const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx
    if(nz>=0)continue
    const light=clamp(.38+(.25*nx+.65*ny-.52*nz)/Math.hypot(nx,ny,nz))
    const band=clamp(min(...face.map(i=>min(i,p.length-1-i)))/18)
    const tone=.57+.43*band
    const color='rgb('+round((95+136*light)*tone)+' '+round((29+75*light)*tone)+' '+round((23+41*light)*tone)+')'
    poly([u,v,t],color,color,1.2)
    if(face.some(i=>i%9===0))continue
    // Longitudinal striation follows barycentric lines on each face.
    const equalAxial=(i,j)=>Math.floor(face[i]/9)===Math.floor(face[j]/9)
    const [e,f,pivot]=equalAxial(0,1)?[u,v,t]:equalAxial(0,2)?[u,t,v]:[v,t,u]
    const mix=(x,z,r)=>[x[0]+(z[0]-x[0])*r,x[1]+(z[1]-x[1])*r]
    for(let j=1;j<16;j++){
      const r=j/16
      const first=mix(e,f,r)
      const second=equalAxial(0,1)?mix(e,pivot,r):mix(pivot,f,r)
      poly([first,second],null,j%2?'#45171b38':'#ffdf963f',.8)
    }
    poly([u,v,t,u],null,'#ffdd9d73',.95)
  }
  const mid=(s.q.length-2)/4
  for(let i=0;i<s.q.length/2;i++){
    const ring=p.slice(i*9+1,i*9+9)
    for(let j=0;j<8;j++){
      const u=ring[j],v=ring[(j+1)%8]
      if((u[2]+v[2])/2>=p[9*i][2])poly([u,v],null,i===mid?'#fff0bd':'#63322983',i===mid?2.3:1)
    }
  }
  const mx=p[9*mid][0]
  if(shape){
    // Silhouette of each projected ring, measured perpendicular to the
    // axis, with the same camera and scale as the solved tetrahedra.
    const contour=[]
    for(let i=0;i<shape.length;i+=2){
      const points=[]
      for(let j=0;j<8;j++){
        const phi=j*PI/4
        points.push(project([shape[i],shape[i+1]*cos(phi),shape[i+1]*sin(phi)]))
      }
      points.sort((u,v)=>u[1]-y(u[0])-v[1]+y(v[0]))
      contour.push([points[0],points.at(-1)])
    }
    const path=[...contour.map(p=>p[0]),...contour.reverse().map(p=>p[1])]
    path.push(path[0])
    poly(path,null,'#fff7dba0',4)
    poly(path,null,'#126273',small?3.3:2.2)
  }
  line(mx,107,mx,78,'#683c2f')
  text('Midpoint',mx,72,small?22:15,ink,'system-ui','center')
  line(junction,222,junction,251,'#72371d')
  text('To heel →',w-19,78,small?22:15,ink,'system-ui','right')
  text('Muscle length   '+mm(s.q.at(-2))+' mm',24,315,small?22:17,ink)
  const slack=material.tendonRestLength+s.q.at(-2)-row.path
  text(slack>0?'Slack   '+mm(slack)+' mm':'Tendon engaged',w-24,315,small?22:17,ink,'system-ui','right')
}
function section(s,rest,shape){
  const small=innerWidth<=760
  const w=small?480:302,h=small?158:330
  const {g,rect,line,text,poly}=panel('section',w,h)
  rect(0,0,w,h,'#33262a')
  const x=small?91:w/2,y=small?79:161
  const radius=s.q[s.q.length/2],initial=rest[rest.length/2]
  const phi=turn*PI/180
  const rim=(r,i)=>[x+r*cos(phi+i*PI/4),y-r*sin(phi+i*PI/4)]
  const k=(small?63:98)*(shape ? .73 : 1),r=k*radius/initial
  for(let j=0;j<8;j++){
    const u=rim(r,j),v=rim(r,j+1)
    const grad=g.createLinearGradient(x,y,(u[0]+v[0])/2,(u[1]+v[1])/2)
    grad.addColorStop(0,'#6b231e')
    grad.addColorStop(1,j%2?'#bb4b37':'#d16643')
    poly([[x,y],u,v],grad,'#ffa56e85',1.3)
    for(let i=1;i<=3;i++){
      const a=rim(r*i/4,j),b=rim(r*i/4,j+1)
      poly([a,b],null,'#fcae7840')
    }
  }
  g.setLineDash([4,4])
  poly(Array.from({length:9},(_,i)=>rim(k,i)),null,'#fff3d4',1.6)
  g.setLineDash([])
  if(shape)poly(Array.from({length:9},(_,i)=>rim(k*shape[shape.length/2]/initial,i)),null,'#75e4ea',2.4)
  line(x-r*.9,y,x+r*.9,y,'#ffedcd90')
  const col=small?188:20
  text('II    Mid-section',col,small?35:35,22,paper,'Georgia')
  text('Area   '+(4*Math.SQRT1_2*radius*radius*1e6).toFixed(1)+' mm²',col,small?79:291,19,paper)
  text('Dashed outline at rest',col,small?115:315,15,'#d4b9ad')
}
function trace(s,row){
  const w=max(315,$('trace').clientWidth),h=164
  const {g,rect,text,line}=panel('trace',w,h)
  rect(0,0,w,h,'#221e24')
  const x=i=>16+(w-32)*i/(last-first)
  const y=N=>145-96*N/1800
  text('Tendon pull',16,27,w<500?15:18,paper,'Georgia')
  const series=cases[$('model').value].frames
  for(let i=0;i<last-first;i++)if(rows[i].ground>=80)rect(x(i),47,x(i+1)-x(i)+.4,98,'#3b3237')
  line(16,145,w-16,145,'#695453')
  line(x(at-first),40,x(at-first),153,'#fde9c6')
  for(const [data,col,u,name] of [[rows,flame,w<500?w*.34:w-295,'Line'],[series,jade,w<500?w*.67:w-143,'Solid']]){
    g.beginPath()
    for(let i=0;i<=last-first;i++)g.lineTo(x(i),y(data[i].N))
    g.strokeStyle=col
    g.lineWidth=1.8
    g.stroke()
    const value=data[at-first].N
    g.fillStyle=col
    g.beginPath()
    g.arc(x(at-first),y(value),4,0,2*PI)
    g.fill()
    text(name+'  '+round(value)+' N',u,27,w<500?13:16,col)
  }
}
function draw(){
  const model=cases[$('model').value],s=model.frames[at-first],row=rows[at-first]
  const mode=$('outline').value,shape=lineShape(row,mode)
  side(s,model.rest,row,shape)
  section(s,model.rest,shape)
  $('compare').hidden=!shape
  if(shape){
    const lineR=shape[shape.length/2]*equalArea,solidR=s.q[s.q.length/2]*equalArea
    $('compare').textContent='Midpoint radius   ·   Blue outline '+mm(lineR)+' mm   /   Solid '+mm(solidR)+' mm   ·   Gap '+mm(Math.abs(lineR-solidR))+' mm'
  }
  trace(s,row)
  $('seek').value=at
  $('clock').textContent='Frame '+at
  $('values').textContent='Foot '+round(row.ground)+' N  ·  Drive '+round(100*($('model').value==='passive'?0:row.a))+'%'
  $('volume').textContent='Volume '+percent(s.volume)+'  ·  Cell ratios '+s.j0.toFixed(3)+' – '+s.j1.toFixed(3)
  $('walk').href='https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/stride.html?figure=V&speed=1.40&angle=155&play=0&leg=left&fibre=yield&frame='+at+'&shape='+(mode==='matched'?'matched':'spindle')
}

function setPlay(value){
  playing=value
  epoch=performance.now()
  $('play').textContent=value?'Pause':'Play'
}
function share(){
  if(location.protocol==='file:')return
  history.replaceState(null,'','?frame='+at+'&model='+$('model').value+'&outline='+$('outline').value+'&turn='+round(turn)+'&play='+Number(playing))
}
function seek(value){
  setPlay(false)
  at=min(last,max(first,round(value)))
  draw()
  share()
}
function tick(time){
  if(playing){
    const n=Math.floor((time-epoch)*.024)
    if(n>0){
      at=first+(at-first+n)%(last-first+1)
      epoch+=n/.024
      draw()
    }
  }
  requestAnimationFrame(tick)
}
function save(){
  const {rest,frames}=cases[$('model').value],state=frames[at-first]
  const raw=volumeMesh(state.q)
  const shape=lineShape(rows[at-first],$('outline').value)
  const doc={schema:'lucid-goose/soleus/1',figure:'V',leg:'left',speed:1.4,frame:at,hz:72,
    coordinates:'metres from the proximal attachment, +x along the straightened path, y and z transverse',
    units:'SI, zero-based indices, positive signed tetrahedra, rest points in corresponding order',
    model:$('model').value,material,source:rows[at-first],state,rest:volumeMesh(rest).points,...raw,
    outline:$('outline').value,lineSections:shape?Array.from(shape):undefined}
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(doc)],{type:'application/json'}))
  a.download='Lucid-Goose-soleus-'+doc.model+'-'+at+'.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1500)
}
$('mesh').onclick=save
$('seek').min=first
$('seek').max=last
$('seek').oninput=()=>seek(+$('seek').value)
$('off').onclick=()=>seek(59)
$('land').onclick=()=>seek(102)
$('prev').onclick=()=>seek(at-1)
$('next').onclick=()=>seek(at+1)
$('model').onchange=()=>seek(at)
$('outline').onchange=()=>seek(at)
$('roll').onclick=()=>{turn=(turn+45)%360;draw();share()}
$('play').onclick=()=>{setPlay(!playing);share()}
let start
$('side').onpointerdown=e=>{
  $('side').setPointerCapture(e.pointerId)
  start={x:e.clientX,turn}
}
$('side').onpointermove=e=>{
  if(!$('side').hasPointerCapture(e.pointerId)||!start)return
  turn=(start.turn+360*(e.clientX-start.x)/$('side').clientWidth)%360
  draw()
}
$('side').onlostpointercapture=()=>{start=null;share()}
function scrub(e){
  const box=$('trace').getBoundingClientRect()
  seek(first+clamp((e.clientX-box.left-16)/(box.width-32))*(last-first))
}
$('trace').onpointerdown=e=>{$('trace').setPointerCapture(e.pointerId);scrub(e)}
$('trace').onpointermove=e=>{if($('trace').hasPointerCapture(e.pointerId))scrub(e)}
if(Object.hasOwn(cases,q.get('model')))$('model').value=q.get('model')
if([...$('outline').options].some(o=>o.value===q.get('outline')))$('outline').value=q.get('outline')
if(q.has('turn')&&Number.isFinite(+q.get('turn')))turn=+q.get('turn')%360
at=q.has('frame')&&Number.isFinite(+q.get('frame'))?max(first,min(last,round(+q.get('frame')))):59
if(location.protocol==='file:')$('offline').hidden=true
setPlay(q.has('play')?q.get('play')==='1':!matchMedia('(prefers-reduced-motion: reduce)').matches)
draw()
addEventListener('resize',draw)
requestAnimationFrame(tick)
if(q.has('film')){
  // Reproject each solved pose. Combine the diagrams at their native
  // aspect ratios so the volume change is legible at recording size.
  const sheet=document.createElement('canvas')
  sheet.width=1608
  sheet.height=1080
  const ctx=sheet.getContext('2d')
  ctx.scale(1.5,1.5)
  const label=(str,x,y,font,colour=paper)=>{
    ctx.fillStyle=colour
    ctx.font=font
    ctx.fillText(str,x,y)
  }
  window.recordSoleus=(i,mode)=>{
    $('outline').value=mode
    turn=14+66*(i-first)/(last-first)
    at=i
    draw()
    ctx.fillStyle='#19181c'
    ctx.fillRect(0,0,1072,720)
    label('L U C I D   G O O S E      /      A N A T O M Y',24,27,'13px system-ui','#d3a787')
    label('Inside the soleus',23,70,'italic 36px Georgia')
    label('Left calf   /   Figure V   /   1.40 m/s',710,40,'19px system-ui')
    label('Frame '+at+'    ·    One third speed',710,69,'16px system-ui','#d4b9ac')
    ctx.drawImage($('side'),0,91,770,330)
    ctx.drawImage($('section'),770,91,302,330)
    label($('values').textContent,24,456,'18px system-ui')
    label($('volume').textContent,626,456,'18px system-ui')
    ctx.drawImage($('trace'),0,477,1072,164)
    const title=mode==='matched'?'Matched':'Spindle'
    label('Blue   /   '+title,24,672,'19px system-ui','#91deee')
    label($('compare').textContent,232,672,'17px system-ui')
    const note=at===59?'Same step and same forces. The solid leaves 2.99 mm of tendon slack.':
      at===102?'As the foot takes weight both models pull. The solid predicts less tension.':
      'Both models follow the same heel. Shading marks foot loads of at least 80 N.'
    label(note,24,705,'21px Georgia')
    return sheet.toDataURL('image/jpeg',.963).split(',')[1]
  }
}
