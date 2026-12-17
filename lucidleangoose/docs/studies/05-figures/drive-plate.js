// Orthographic study built from the four recorded chains, head and load.
// Coordinates in the file are millimetres. The contours are illustration.
// No controller or interpolation of the support forces runs here.
export function illustrate(ctx, row, tick, view, label, small=false) {
  const ink='#e9e1c9', dim='#74979a', aqua='#6fe6c1', warm='#ffb267', red='#ff7657'
  const braking=!!row.belt
  const u=braking?tick:tick/2, f=Math.floor(u), force=row.force[tick]
  const cos=Math.cos(view), sin=Math.sin(view), tilt=.175
  // For the stop, draw from the other side and mirror the horizontal
  // projection so forward remains to the right. The near arm is now R.
  const side=braking?-1:1
  const pos=(x,y,z)=>[(braking?369:338)+(z*cos-side*x*sin)*320,488+((side*x*cos+z*sin)*tilt-y*Math.sqrt(1-tilt*tilt))*320]
  function project(frames) {
    const a=frames[f], b=frames[f+1]??a, points=[]
    for(let i=0;i<a.length;i+=3) {
      const coord=k=>(a[i+k]+(b[i+k]-a[i+k])*(u-f))/1000
      points.push(pos(coord(0),coord(1),coord(2)))
    }
    return points
  }
  const p=project(row.poses)
  const midpoint=(a,b,t=.5)=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]
  const add=(a,x,y)=>[a[0]+x,a[1]+y]
  function line(colour,width,...pts) {
    ctx.beginPath()
    for (const p of pts)ctx.lineTo(...p)
    ctx.lineWidth=width
    ctx.strokeStyle=colour
    ctx.stroke()
  }
  function oval(point,x,y,colour,stroke,rot=0) {
    ctx.beginPath()
    ctx.ellipse(...point,x,y,rot,0,Math.PI*2)
    if(colour){ctx.fillStyle=colour;ctx.fill()}
    if(stroke){ctx.lineWidth=1.2;ctx.strokeStyle=stroke;ctx.stroke()}
  }
  function tissue(a,b,r,s,colour,stroke) {
    ctx.save()
    ctx.translate(...a)
    const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)
    ctx.rotate(Math.atan2(dy,dx))
    ctx.beginPath()
    ctx.moveTo(0,-r)
    ctx.bezierCurveTo(.38*d,-1.35*r,.77*d,-.83*s,d,-s)
    ctx.bezierCurveTo(d+1.22*s,-s,d+1.22*s,s,d,s)
    ctx.bezierCurveTo(.65*d,s,.62*d,r*1.28,0,r)
    ctx.bezierCurveTo(-r*1.33,r,-r*1.33,-r,0,-r)
    ctx.fillStyle=colour
    ctx.fill()
    ctx.strokeStyle=stroke
    ctx.lineWidth=1.25
    ctx.stroke()
    ctx.restore()
  }
  function bone(a,b,col,r) {
    line(col,r,a,b)
    for(const c of [a,b])oval(c,r*.88,r*.88,col)
    line('#102d35aa',1.2,a,b)
  }
  function text(t,x,y,c=ink,font='15px monospace',align='left'){
    ctx.textAlign=align
    ctx.font=font
    ctx.fillStyle=c
    ctx.fillText(t,x,y)
  }
  ctx.save()
  ctx.scale(ctx.canvas.width/800,ctx.canvas.height/570)
  const grd=ctx.createLinearGradient(0,0,0,570)
  grd.addColorStop(0,'#0a1923')
  grd.addColorStop(.68,'#102a32')
  grd.addColorStop(1,'#081d28')
  ctx.fillStyle=grd;ctx.fillRect(0,0,800,570)
  ctx.lineJoin=ctx.lineCap='round'
  ctx.save()
  for(let i=-24;i<=24;i++){
    const d=i/4
    const colour=i===0?'#52707570':'#41717b48'
    line(colour,1,pos(d,0,-6),pos(d,0,6))
    line(colour,1,pos(-6,0,d),pos(6,0,d))
  }
  ctx.restore()
  for(let i=0;!small&&i<=14;i++){
    const y=pos(0,i/10,0)[1]
    line('#91bac584',1,[33,y],[i%5===0?52:39,y])
    if(i%5===0)text((i/10).toFixed(1)+' m',47,y-7,dim,'13px monospace')
  }
  const loaded=force>.01*355*9.81
  const active=braking?(loaded?aqua:warm):row.loss[tick]?red:loaded?aqua:dim
  const hip=midpoint(p[0],p[10]), shoulder=midpoint(p[5],p[15])
  const far='#84a5a9', back='#183742e8', tone='#34616c96'
  function chain(k,fore,near){
    const c=near?ink:far, rim=near?'#98c4bfbb':'#5d849580'
    const [a,b,d,e,pad]=p.slice(k,k+5)
    const colour=near?tone:back
    const depth=near?1:.82
    tissue(a,b,(fore?42:47)*depth,22*depth,colour,rim)
    tissue(b,d,(fore?31:29)*depth,15*depth,colour,rim)
    tissue(d,e,14*depth,17*depth,colour,rim)
    if(!fore) {
      oval(add(e,2,7),26,10,colour,rim,-.08)
      for(let j=0;j<3;j++)oval(add(e,18+6*j,10-j),4,5,colour,rim)
    }
    if(fore) {
      const mid=midpoint(e,pad)
      oval(mid,19,16,colour,rim)
      for(let i=0;i<4;i++)oval(add(pad,8*i-11,6-i*.55),4.5,10-i*.5,colour,rim,.14)
    }
    bone(a,b,c,8*depth);bone(b,d,c,6*depth);bone(d,e,c,4*depth)
    for(const j of [a,b,d])oval(j,5,5,'#16343a',c)
    if(!fore&&near&&row.path){
      const points=project(row.path)
      line('#381d21',6,...points)
      line(warm,3.2,...points)
      for(const end of [points[0],points[8]])oval(end,4,4,warm,'#381d21')
    }
  }
  const front=braking?0:10, distant=10-front
  chain(distant,false,false)
  chain(distant+5,true,false)
  const brace=p[9]
  if(!braking)oval(add(brace,0,17),39,9,active+'26',active)
  tissue(hip,shoulder,70,95,'#1e414bd6','#77a2aa98')
  tissue(shoulder,p[20],52,40,'#2b5760cc','#8fb2af8a')
  for(let i=0;i<7;i++){
    const q=midpoint(hip,shoulder,.47+i*.073)
    oval(add(q,0,7),24+i,51+13*Math.sin(i*.47),'#14394414','#b7d9cf71',-.27)
  }
  line('#c2d8cc9e',3,p[0],p[10]);line('#c2d8cc9e',3,p[5],p[15])
  const spine=[]
  for(let i=0;i<=16;i++){
    const t=i/16
    const j=add(midpoint(hip,p[20],t),0,-34-32*Math.sin(t*Math.PI))
    spine.push(j)
    if(i)line('#92ada6',6,spine[i-1],j)
    oval(j,8,5.5,'#cddfd1','#49666a',-.55)
  }
  const head=p[20],face=p[21]
  tissue(spine[14],head,21,25,'#41676b99','#8fb2afaa')
  // Crest and cheek are schematic. The recorded head axis runs to the snout.
  ctx.beginPath()
  ctx.moveTo(...add(head,-61,12))
  ctx.bezierCurveTo(...add(head,-77,-29),...add(head,-32,-53),...add(head,-14,-65))
  ctx.bezierCurveTo(...add(head,10,-73),...add(face,2,-43),...add(face,7,-27))
  ctx.lineTo(...add(face,14,3))
  ctx.bezierCurveTo(...add(face,28,50),...add(head,-25,65),...add(head,-61,12))
  ctx.fillStyle='#365760e6';ctx.fill()
  ctx.strokeStyle='#a9c7bd';ctx.lineWidth=1.6;ctx.stroke()
  oval(add(head,-23,-6),11,14,'#122e39','#8eb3b1',-.15)
  oval(add(head,-22,-5),5,7,'#365760')
  tissue(add(head,8,-14),add(face,0,12),27,27,'#273e44',ink)
  oval(add(face,-2,19),24,21,'#667a78',null,-.09)
  line('#152b30',2,add(face,-21,26),add(face,-2,23),add(face,16,24))
  oval(add(face,4,7),18,10,'#0b202b','#a7b7ad',-.09)
  for(const d of [-5,11])oval(add(face,d,8),3.8,2.6,'#617f7e',null,d/15)
  oval(add(face,-14,-12),8,5,'#081721','#a9c7bd')
  oval(add(face,-12,-12),2.3,2.3,warm)
  line('#99b0a8',8,add(face,-30,-21),add(face,-19,-23),add(face,-3,-18),add(face,8,-21))
  chain(front,false,true)
  chain(front+5,true,true)
  if(braking){
    // Highlight the right arm. Follow the centre of the round knuckle pad
    // and measure clearance from its lower edge to the floor.
    const height=Math.max(0,row.height[tick])
    const frame=row.poses[tick]
    const floor=pos(frame[27]/1000,0,frame[29]/1000)
    const trace=[]
    for(let n=Math.max(0,tick-32);n<=tick;n++){
      const a=row.poses[n]
      trace.push(pos(a[27]/1000,a[28]/1000,a[29]/1000))
    }
    line(active+'91',3,...trace)
    line('#102832',9,p[5],p[6],p[7],brace)
    line(active,4,p[5],p[6],p[7],brace)
    for(const joint of [p[5],p[6],p[7]])oval(joint,6,6,active,'#081d28')
    oval(brace,20,20,active+'2a',active)
    oval(brace,4,4,active)
    oval(floor,36,8,active+'2a',active)
    if(height>.02) {
      ctx.setLineDash([4,5])
      line(active,2,add(brace,0,21),floor)
      ctx.setLineDash([])
    }
    if(small){ctx.restore();return}
    text(label,32,38,ink,'26px Georgia')
    text(row.belt[tick]===0?'BELT STOPPED':row.belt[tick].toFixed(2)+' m/s',766,39,row.belt[tick]===0?warm:ink,'bold 18px monospace','right')
    text('RIGHT HAND',34,67,active,'bold 15px monospace')
    text(Math.round(height*100)+' cm',34,107,ink,'33px Georgia')
    text(Math.round(force)+' N',34,132,active,'16px monospace')
    ctx.restore()
    return
  }
  const box=p[22],handle=add(box,0,-50)
  if(tick<180){
    ctx.setLineDash([5,6])
    line('#f2ba7d91',1.6,add(handle,0,-52),handle)
    ctx.setLineDash([])
  }
  line('#fed5a6',5,add(box,-16,-19),add(handle,-16,0),add(handle,16,0),add(box,16,-19))
  ctx.fillStyle='#b74720'
  ctx.fillRect(box[0]-34,box[1]-25,68,50)
  ctx.fillStyle=warm;ctx.fillRect(box[0]-34,box[1]-25,68,5)
  text('35.5',box[0],box[1]+3,ink,'bold 18px monospace','center')
  text('kg',box[0],box[1]+17,'#ffdca5','13px monospace','center')
  // A pressure pointer stays visible even when the two hands overlap in projection.
  const x=Math.min(675,brace[0]+71)
  line(active,1.5,add(brace,18,14),[x,brace[1]+14],[x,brace[1]-37])
  oval([x,brace[1]-37],3,3,active)
  text('RIGHT HAND',x+9,brace[1]-33,active,'14px monospace')
  text(Math.round(force)+' N',x+8,brace[1]-7,ink,'25px Georgia')
  const length=Math.min(108,force*.087)
  if(length>10){
    const top=add(brace,0,14-length)
    line(active,3,add(brace,0,14),top)
    line(active,3,add(top,-6,8),top,add(top,6,8))
  }
  text(tick<180?'REACH':tick<360?'HOLD':'RELEASE',766,40,warm,'bold 16px monospace','right')
  text((tick/60).toFixed(2)+' s',766,72,ink,'26px Georgia','right')
  text(label,33,41,ink,'25px Georgia')
  text(row.loss[tick]?'SUPPORT LOST':force<=.01*355*9.81?'BOTH HANDS DOWN':'HAND LOADED',34,68,active,'bold 15px monospace')
  ctx.restore()
}
