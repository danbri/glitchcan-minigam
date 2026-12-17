// One side elevation. Data are millimetres in the actor frame. The cutaway
// keeps the handle centred. Only the three-dimensional distance scores a catch.
export const names = { free:'Free wrist', wrist:'Turn wrist', fine:'Fine aim', track:'Turn and follow' }
const ink = '#f6efdb', brass = '#ffc074', jade = '#81efd3', muted = '#a5c5c6'
const tau = Math.PI * 2
export function plate(ctx,row,tick,right) {
  const frame = row.trace[tick], col = right ? jade : brass
  const x = i => frame[i*3+2], y = i => frame[i*3+1]
  const base = 620, scale = .442
  const pt = i => [10 + x(i)*scale,base-y(i)*scale]
  const [shoulder,elbow,wrist,tip,pad,box] = [0,1,2,3,4,5].map(pt)
  const handle = [box[0],box[1]-160*scale]
  const gap = Math.hypot(frame[12]-frame[15], y(4)-y(5)-160, x(4)-x(5))
  const c = ctx
  c.save()
  c.scale(c.canvas.width/800,c.canvas.height/660)
  const text = (s,x,y,size,color=ink,font='monospace',align='left') => {
    c.fillStyle=color
    c.font=size+'px '+font
    c.textAlign=align
    c.fillText(s,x,y)
  }
  function line(points,color,width=1) {
    c.strokeStyle=color
    c.lineWidth=width
    c.beginPath()
    for(const [x,y] of points) c.lineTo(x,y)
    c.stroke()
  }
  function disc([x,y],r,fill,stroke,width=1) {
    c.beginPath()
    c.arc(x,y,r,0,tau)
    if(fill) {c.fillStyle=fill;c.fill()}
    if(stroke) {c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  }
  function rect(x,y,w,h,color,r=0) {
    c.fillStyle=color
    c.beginPath()
    c.roundRect(x,y,w,h,r)
    c.fill()
  }
  const light = c.createRadialGradient(220,265,10,210,290,550)
  light.addColorStop(0,right?'#123f44':'#25343a')
  light.addColorStop(1,'#071923')
  rect(0,0,800,660,light)
  for(let i=0;i<11;i++)line([[10+i*44.2,75],[10+i*44.2,base]],'#a7d5cd13')
  for(let i=0;i<13;i++)line([[10,base-i*44.2],[465,base-i*44.2]],'#a7d5cd13')
  line([[10,base],[465,base]],'#9bbbbf',1.5)
  text((right?'B':'A')+'    /    '+names[row.id].toUpperCase(),30,48,25,col)
  text(frame[19].toUpperCase(),765,48,24,ink,'monospace','right')
  // Handle and case. The only physical representation is a point grip,
  // centre of mass and floor radius. The box is a visual marker.
  const [bx,by] = box
  const [hx,hy] = handle
  line([[bx-19,by-31],[hx-12,hy],[hx+12,hy],[bx+19,by-31]],'#e58559',7)
  line([[hx-8,hy],[hx+8,hy]],ink,8)
  rect(bx-51,by-35,102,70,'#a9462c',6)
  const paint=c.createLinearGradient(bx-51,by-35,bx+51,by+35)
  paint.addColorStop(0,'#ee8450')
  paint.addColorStop(.6,'#c55432')
  paint.addColorStop(1,'#802f23')
  rect(bx-51,by-35,102,61,paint,6)
  for(const d of [-41,35]) {
    rect(bx+d,by-35,6,70,'#402d2b')
    rect(bx+d,by-34,2,66,'#ffb577')
  }
  line([[bx-49,by-21],[bx+48,by-21]],'#7d301e',2)
  text('35.5',bx,by+8,21,'#fff3cf','monospace','center')
  text('kg',bx,by+23,13,'#fff3cf','monospace','center')
  // Draw a spindle along each measured segment, then the shaft and its ends.
  function segment(a,b,w,pair=false) {
    const len=Math.hypot(b[0]-a[0],b[1]-a[1])
    c.save()
    c.translate(...a)
    c.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]))
    c.beginPath()
    c.moveTo(-w*.39,0)
    c.bezierCurveTo(0,-w,len*.54,-w,len+w*.3,-w*.17)
    c.quadraticCurveTo(len+w*.57,0,len+w*.25,w*.28)
    c.bezierCurveTo(len*.56,w*.62,len*.03,w*1.15,-w*.39,0)
    c.fillStyle=right?'#145952':'#604332'
    c.fill()
    c.strokeStyle=col
    c.lineWidth=1.7
    c.stroke()
    c.save()
    c.clip()
    for(let i=-16;i<=16;i++){
      const h=i*w/15
      c.beginPath()
      c.moveTo(-w,h*.2)
      c.bezierCurveTo(.1*len,h*1.6,.54*len,h*1.25,len+w*.2,h*.12)
      c.strokeStyle=i%3?col+'50':col+'85'
      c.lineWidth=1
      c.stroke()
    }
    c.restore()
    for(const k of pair?[-1,1]:[0]){
      const offset=k*7
      line([[0,offset],[len*.46,offset*1.6],[len,offset]],'#102129',pair?11:19)
      line([[0,offset],[len*.46,offset*1.6],[len,offset]],ink,pair?6:12)
    }
    c.restore()
  }
  c.lineJoin=c.lineCap='round'
  segment(shoulder,elbow,79)
  segment(elbow,wrist,53,true)
  segment(wrist,tip,32)
  for(const [i,p] of [shoulder,elbow,wrist].entries()){
    disc(p,24-5*i,'#112732',ink,3)
    disc(p,16-4*i,ink)
    disc(p,6-i,'#243e43')
  }
  line([tip,pad],ink,7)
  disc(pad,8,col,'#081b24',3)
  c.setLineDash([4,5])
  line([[hx+17,hy],[490,214]],muted)
  c.setLineDash([])
  // 25 mm capture sphere projected on the elevation. Show depth in the value below.
  const cx=622,cy=218,r=119
  disc([cx,cy],r+8,'#071a22','#567378',1)
  disc([cx,cy],r,'#0e2c35',col,2)
  c.save()
  c.clip()
  const dx=(x(4)-x(5))*1.9,dy=(y(5)+160-y(4))*1.9
  for(const k of [-95,-47.5,0,47.5,95]){
    line([[cx+k,cy-r],[cx+k,cy+r]],'#406069')
    line([[cx-r,cy+k],[cx+r,cy+k]],'#406069')
  }
  disc([cx,cy],47.5,col+'23',col,2)
  line([[cx-9,cy],[cx+9,cy]],ink,3)
  line([[cx,cy-9],[cx,cy+9]],ink,3)
  if(Math.hypot(dx,dy)<r+9){
    line([[cx,cy],[cx+dx,cy+dy]],col,2)
    disc([cx+dx,cy+dy],9,col,'#081b24',2)
  }
  c.restore()
  text('25 mm',cx,cy-64,19,muted,'monospace','center')
  text(tick<90?'GAP NOW':'GAP AT CLOSE',cx,391,21,muted,'monospace','center')
  text((tick<90?gap:row.initialPad*1000).toFixed(1)+' mm',cx,451,58,col,'Georgia','center')
  text('GRIP',500,518,21,muted)
  text(frame[18]+' N',745,518,23,ink,'monospace','right')
  rect(499,539,248,80,'#04161e')
  line([[499,539],[747,539]],'#a65c43',2)
  const curve=row.trace.map((v,t)=>[501+244*t/209,618-78*v[18]/500])
  line(curve,col,2)
  const p=curve[tick]
  line([[p[0],539],[p[0],618]],ink)
  disc(p,5,ink)
  c.restore()
}
