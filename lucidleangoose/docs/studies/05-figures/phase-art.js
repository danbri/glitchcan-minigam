// The interactive image and the SVG download use the same drawing.
// World joints, body lengths and contact positions are all in millimetres.
const ink='#18383d', paper='#f9f3e2', gold='#ae741c'
const paints=[
  {dark:'#103a43',mid:'#28727a',light:'#9ac4bc',wash:'#deebe0'},
  {dark:'#742b21',mid:'#b54a2c',light:'#edaa78',wash:'#f5dfc6'},
]
const n=x=>Math.round(x*10)/10
const xy=p=>n(p[0])+','+n(p[1])
const path=(d,stroke,w=1,fill='none',extras='')=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'" '+extras+'/>'
const line=(a,b,...args)=>path('M'+xy(a)+'L'+xy(b),...args)
const oval=([x,y],rx,ry,fill,stroke='none',w=1,extras='')=>'<ellipse cx="'+n(x)+'" cy="'+n(y)+'" rx="'+n(rx)+'" ry="'+n(ry)+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'" '+extras+'/>'
const dot=(p,r,...args)=>oval(p,r,r,...args)
const text=(x,y,s,size,color=ink,face='mono',align='start')=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color+'" text-anchor="'+align+'" font-family="'+(face==='mono'?'monospace':'Georgia,serif')+'">'+s+'</text>'
const fade=alpha=>'opacity="'+alpha+'"'
export const travel=s=>Math.max(...s.pads.map(v=>v?.[4]??-1))
export const support=s=>['None','Left','Right','Both'][(s.pads[0]?1:0)+(s.pads[1]?2:0)]
export const distance=s=>travel(s)<0?'—':travel(s).toFixed(1)+' mm'

function view(clip,angle) {
  const top=angle==='plan'
  const az=top?0:angle==='side'?1.22:-.56
  const c=Math.cos(az),s=Math.sin(az), up=top?1:.33, forward=Math.sqrt(1-up*up)
  const uv=(x,y,z)=>[c*x-s*z,up*(s*x+c*z)-forward*y,forward*(s*x+c*z)+up*y]
  let x0=Infinity, x1=-Infinity, y0=Infinity, y1=-Infinity
  // Lock both cameras to the same world rectangle through the entire walk.
  for(const tape of clip.tapes) for(const frame of tape) {
    for(let j=0;j<54;j+=3){
      const a=frame.world,[x,y]=uv(a[j],a[j+1],a[j+2])
      x0=Math.min(x0,x); x1=Math.max(x1,x)
      y0=Math.min(y0,y); y1=Math.max(y1,y)
    }
  }
  const k=Math.min(494/(x1-x0+320),454/(y1-y0+320))
  function project(x,y,z){
    const [u,v,d]=uv(x,y,z)
    return [274+k*(u-(x1+x0)*.5),254+k*(v-(y1+y0)*.5),d]
  }
  return {project,k,up,floor:(x,z)=>project(x,0,z)}
}

// Rounded, tapered sections with one light edge. The outline is a graphic
// convention. The centres, segment end points and joint order come from the rig.
function section(a,b,r,t,colors,style) {
  const d=Math.hypot(b[0]-a[0],b[1]-a[1])||1
  const x=(b[1]-a[1])/d,y=(a[0]-b[0])/d
  const q=(p,f)=>xy([p[0]+x*f,p[1]+y*f])
  const outline='M'+q(a,r)+'L'+q(b,t)+'A'+n(t)+' '+n(t)+' 0 0 1 '+q(b,-t)+
    'L'+q(a,-r)+'A'+n(r)+' '+n(r)+' 0 0 1 '+q(a,r)+'Z'
  if(style==='shadow')return path(outline,'none',0,ink)
  const {dark,mid,light}=colors
  const lit=x+y<0?1:-1
  return path(outline,dark,1.25,mid)+
    path('M'+q(a,lit*.78*r)+'L'+q(b,lit*.76*t)+'L'+q(b,lit*.16*t)+'Z','none',0,light,fade(.82))+
    path('M'+q(a,-lit*.35*r)+'L'+q(b,-lit*.15*t)+'L'+q(b,-lit*t)+'L'+q(a,-lit*r)+'Z','none',0,dark,fade(.54))+
    line(a,b,light,.7,'none',fade(.55))
}

function figure(frame,body,camera,colors) {
  const {project,k}=camera,{dark,light,mid}=colors
  const joints=Array.from({length:18},(_,i)=>frame.world.slice(i*3,i*3+3))
  const p=joints.map(v=>project(...v))
  const shadow=joints.map(([x,y,z])=>project(x+y*.48,0,z+y*.33))
  const parts=[]
  let shade=''
  function add(a,b,r,t,back=false){
    const color=back?{...colors,mid:dark}:colors
    parts.push({z:p[a][2]+p[b][2],svg:section(p[a],p[b],r*k,t*k,color)})
    shade+=section(shadow[a],shadow[b],r*k,t*k,color,'shadow')
  }
  const w=body.height
  add(0,1,body.hip*.79,body.shoulder*.48)
  add(1,2,.065*w,.036*w)
  add(2,3,.028*w,.035*w)
  add(10,14,.052*w,.052*w)
  add(4,7,.039*w,.039*w)
  for(const [a,type] of [[10,'thigh'],[11,'shin'],[12,'foot'],[14,'thigh'],[15,'shin'],[16,'foot'],
    [4,'upperArm'],[5,'foreArm'],[7,'upperArm'],[8,'foreArm']]) {
    const [r,t]=body.girth[type]
    add(a,a+1,r*w,t*w,a===12||a===16)
  }
  for(const j of [6,9]){
    const v=joints[j], u=joints[j-1]
    const len=Math.hypot(...v.map((x,i)=>x-u[i]))||1
    const hand=v.map((x,i)=>x+(x-u[i])*w*body.hand/len)
    parts.push({z:2*p[j][2],svg:section(p[j],project(...hand),.018*w*k,.013*w*k,colors)})
  }
  for(const j of [4,5,7,8,10,11,12,14,15,16]) {
    const r=(j===11 || j===15 ? .024 : .015)*w*k
    parts.push({z:2*p[j][2]+15,svg:dot(p[j],r,mid,dark,.95)+dot(p[j],r*.48,light)})
  }
  const R=body.head*k,h=p[3]
  shade+=dot(shadow[3],R,ink)
  const tip=project(joints[3][0]+body.head*Math.sin(frame.yaw),joints[3][1],joints[3][2]+body.head*Math.cos(frame.yaw))
  const head=oval(h,R*.84,R,mid,dark,1.5)+oval([h[0]-R*.15,h[1]-R*.14],R*.66,R*.74,light)+
    oval([h[0]-R*.35,h[1]-R*.36],R*.32,R*.41,paper,'none',0,fade(.46))+
    line(h,tip,dark,1.6)+dot(tip,2.2,dark)
  parts.push({z:2*h[2]+R,svg:head})
  if(frame.box) {
    const [x,y,z,w,h,d]=frame.box,c=Math.cos(frame.yaw),s=Math.sin(frame.yaw)
    const corners=Array.from({length:8},(_,i)=>{
      const u=i&1?w:-w,v=i&2?d:-d
      return project(x+c*u+s*v,y+(i&4?h:-h),z-s*u+c*v)
    })
    for(const face of [[0,1,3,2],[0,2,6,4],[1,3,7,5],[2,3,7,6],[0,1,5,4],[4,5,7,6]]) {
      const vertices=face.map(i=>corners[i])
      parts.push({z:vertices.reduce((v,p)=>v+p[2],0)/2,
        svg:path('M'+vertices.map(xy).join('L')+'Z',ink,1.2,face[0]===4?'#f0ca85':'#ce9950')})
    }
  }
  return {shadow:'<g opacity=".105">'+shade+'</g>',actor:parts.sort((a,b)=>a.z-b.z).map(p=>p.svg).join('')}
}

function stage(clip,index,i,camera) {
  const tape=clip.tapes[i],state=tape[index],colors=paints[i]
  const {k,up,floor}=camera, {shadow,actor}=figure(state,clip.body,camera,colors)
  let svg='<g clip-path="url(#mat)"><rect width="548" height="508" fill="'+colors.wash+'"/>'
  for(let v=-9000;v<=9000;v+=250){
    const a=v%1000===0 ? .24 : .09
    svg+=line(floor(v,-9000),floor(v,9000),colors.dark,1,'none',fade(a))
    svg+=line(floor(-9000,v),floor(9000,v),colors.dark,1,'none',fade(a))
  }
  if(state.player) {
    const [x,z]=state.player,r=k*300
    const p=floor(x,z)
    svg+=line(floor(x-5400,z),floor(x+5400,z),gold,1.8,'none','stroke-dasharray="5 7"')
    svg+=oval(p,r,up*r,'#efb953',gold,2.5,'fill-opacity=".32"')
    const u=clip.direction
    svg+=line(floor(x-130*u,z),floor(x+125*u,z),gold,3)
    for(const t of [-1,1])svg+=line(floor(x+125*u,z),floor(x+45*u,z+t*85),gold,3)
  }
  // Past and future are on one fixed floor. Keep the two parts distinct.
  const route=tape.map(s=>xy(floor(...s.root)))
  svg+=path('M'+route.join('L'),colors.mid,2,'none','stroke-dasharray="3 6" opacity=".65"')
  svg+=path('M'+route.slice(0,index+1).join('L'),colors.dark,3)
  for(let f=3*clip.hz;f<=clip.first+index;f+=clip.hz/2) {
    svg+=dot(floor(...tape[f-clip.first].root),4,paper,colors.dark,1.3)
  }
  const center=floor(...state.root)
  svg+=shadow+oval(center,115*k,up*115*k,'none',colors.dark,1.2)+dot(center,3,colors.dark)
  const pad=(s,j)=>floor(...s.pads[j])
  let rings=''
  for(let j=0;j<2;j++){
    for(let f=Math.max(2,index-Math.floor(clip.hz*.32));f<=index;f++){
      const v=tape[f].pads[j]
      if(v?.[4]==null) continue
      svg+=line(pad(tape[f-1],j),pad(tape[f],j),colors.mid,6,'none',fade(.9-(index-f)/(.43*clip.hz)))
    }
    const t=state.pads[j]
    if(t?.[0]!=null){
      const p=pad(state,j)
      if(t[4]>10){
        const prev=pad(tape[index-1],j)
        rings+=dot(prev,5,paper,colors.dark,1.8)+line(prev,p,colors.dark,2.3)
      }
      rings+=dot(p,6+Math.min(10,t[3]*5),'none',paper,3)+dot(p,5,colors.dark,paper,2)
    }
  }
  svg+=actor+rings+'</g>'
  const r=k*250
  svg+=line([20,484],[20+r,484],ink,2)+line([20,478],[20,490],ink,2)+line([20+r,478],[20+r,490],ink,2)
  svg+=text(n(30+r),490,'25 cm',16)
  return svg
}

function chart(clip,index,i) {
  const tape=clip.tapes[i], {dark,mid}=paints[i]
  const x=j=>j*548/(tape.length-1)
  const at=f=>x(f-clip.first)
  let svg=''
  for(const y of [0,30,60,90]) svg+=line([0,y],[548,y],ink,.9,'none',fade(.24))
  svg+=line([at(4*clip.hz),0],[at(4*clip.hz),90],gold,2,'none','stroke-dasharray="4 4"')
  let bars=''
  for(const [j,s] of tape.entries()) {
    const t=travel(s)
    if(t>0)bars+='M'+n(x(j))+' 90v-'+n(t*.5)
  }
  if(bars)svg+=path(bars,mid,2)
  const peak=clip.peak[i]-clip.first
  svg+=dot([x(peak),90-travel(tape[peak])*.5],4.8,mid,paper,1.5)
  svg+=line([x(index),-1],[x(index),92],dark,2.4)
  svg+=dot([x(index),90],4.5,dark)
  for(const sec of [3,4,5,6]) svg+=text(n(at(sec*clip.hz)),115,sec+' s',16,sec===4?gold:ink,'mono',sec===3?'start':sec===6?'end':'middle')
  return svg
}

export function phaseArt(clip,frame,angle) {
  const {seed,hz,first,tapes}=clip, index=frame-first
  const camera=view(clip,angle)
  let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 968" width="1200" height="968" role="img" aria-labelledby="plateTitle" stroke-linecap="round" stroke-linejoin="round">'
  svg+='<title id="plateTitle">Half a stride · walker '+seed+', frame '+frame+'. Original gait on the left, shifted half a cycle on the right.</title>'
  svg+='<defs><clipPath id="mat"><rect width="548" height="508"/></clipPath></defs>'
  svg+='<rect width="1200" height="968" fill="'+paper+'"/>'
  svg+=text(35,45,'LUCID GOOSE   /   SOUTH DOCK      '+({plan:'PLAN',oblique:'OBLIQUE',side:'SIDE'})[angle],19)
  svg+=text(1165,45,'WALKER '+seed+'    /    '+hz+' Hz    /    FRAME '+frame,19,ink,'mono','end')
  svg+=line([36,65],[1164,65],ink,1.5)
  for(const [i,tape] of tapes.entries()) {
    const {dark}=paints[i],state=tape[index]
    svg+='<g transform="translate('+(36+580*i)+' 0)">'
    svg+=text(0,122,i?'B   Half-cycle shift':'A   Original gait',37,dark,'serif')
    svg+='<g transform="translate(0 150)">'+stage(clip,index,i,camera)+'</g>'
    svg+=text(0,708,'Support',19)+text(109,708,support(state),23,dark)
    svg+=text(235,708,'Travel',19)+text(548,708,distance(state),31,dark,'mono','end')
    svg+='<g transform="translate(0 736)">'+chart(clip,index,i)+'</g></g>'
  }
  svg+=line([36,878],[1164,878],ink,1)
  svg+=text(36,916,'Half a stride',31,ink,'serif')
  svg+=text(1164,916,'Loaded foot travel   /   0–180 mm per frame',20,ink,'mono','end')
  svg+=text(36,947,'PLAYER   '+(clip.direction===1?'EAST':'WEST')+'    /    '+(clip.entry==='appear'?'SUDDEN ARRIVAL':'ONE SECOND OF APPROACH'),16,gold)
  svg+=text(1164,947,'Dots mark the largest travel after 4 s',16,ink,'mono','end')
  return svg+'</svg>'
}
