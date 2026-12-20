// Both the interactive plate and the MP4 use the recorded world joints in mm.
// The camera follows the midpoint between the two pelvis positions.
export function drawDescent(canvas, clip, index, oblique) {
  const { seed, hz, side, hit, before, after } = clip
  const frame = hit - hz/2 + index
  const c = canvas.getContext('2d', {alpha:false})
  const paper='#f7f1e3', ink='#16363b', muted='#546964', rule='#c9ccbe'
  const s = canvas.width/1280
  c.setTransform(s,0,0,s,0,0)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  function paint(color,alpha=1) {
    c.globalAlpha=alpha
    c.fillStyle=c.strokeStyle=color
  }
  function text(content,x,y,size,color=ink,align='left',font='mono') {
    c.font = font==='serif' ? size+'px Georgia, "Liberation Serif", serif' :
      font==='sans' ? '600 '+size+'px system-ui, sans-serif' : size+'px "Liberation Mono", monospace'
    c.textAlign=align
    paint(color)
    c.fillText(content,x,y)
  }
  function line(x,y,X,Y,w=1,color=rule,opacity=1) {
    paint(color,opacity)
    c.lineWidth=w
    c.beginPath(); c.moveTo(x,y); c.lineTo(X,Y); c.stroke()
  }
  function circle(x,y,r,color,opacity=1) {
    paint(color,opacity)
    c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill()
  }
  paint(paper); c.fillRect(0,0,1280,1000)
  paint(ink); c.fillRect(0,0,1280,108)
  text('Time to land',40,72,60,paper,'left','serif')
  text('LUCID GOOSE   /   SOUTH DOCK',1240,41,21,'#adcac0','right')
  text('WALKER '+seed+'   ·   '+side.toUpperCase()+' FOOT   ·   '+hz+' Hz',1240,80,24,paper,'right')
  const bodies = [before.frames[index].world,after.frames[index].world]
  const x0 = (bodies[0][0]+bodies[1][0])/2, z0=(bodies[0][2]+bodies[1][2])/2
  const yaw=oblique ? Math.PI/3 : 0, tilt=oblique ? .24:0
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(tilt),sp=Math.sin(tilt)
  const leg=side==='left'?10:14
  line(640,135,640,919,1.5)
  for (const [column,tape] of [before,after].entries()) {
    const x=40+column*636, w=564, cx=x+w/2
    const dark=column?'#074943':'#733221', color=column?'#087664':'#b44727'
    const light=column?'#92c6ac':'#f6b181'
    const frames=tape.frames, current=frames[index]
    text(column?'Earlier descent':'Previous walk',x,164,41,dark,'left','serif')
    text('FRAME '+frame,x+w,161,22,muted,'right')
    // The wide view shows the body. The close view keeps the hips in shot.
    const scale=oblique ? .357:.243, floor=638
    function project(X,Y,Z) {
      const dx=X-x0,dz=Z-z0, depth=dz*cy+dx*sy
      return [cx+(dx*cy-dz*sy)*scale,floor+scale*(depth*sp-Y*cp),depth]
    }
    function joint(f,k) {
      const q=f.world, i=k*3
      return project(q[i],q[i+1],q[i+2])
    }
    const points=Array.from({length:18},(_,k)=>joint(current,k))
    c.save()
    c.beginPath(); c.rect(x-4,184,w+8,526); c.clip()
    if (oblique) {
      for (let j=-6000;j<9000;j+=250) {
        const a=project(j,0,-6000),b=project(j,0,9000)
        const d=project(-6000,0,j),e=project(9000,0,j)
        line(a[0],a[1],b[0],b[1],1.5,rule,.85)
        line(d[0],d[1],e[0],e[1],1.5,rule,.85)
      }
    } else {
      for(let j=0;j<=3;j++) line(x,floor-500*j*scale,x+w,floor-500*j*scale,1.5,rule)
      for(let j=-5000;j<=5000;j+=250) {
        const [px,py]=project(j,0,z0)
        line(px,py,px,py+11,2,muted,.52)
      }
    }
    for(const k of [12,16]) {
      const [px,py]=project(current.world[3*k],0,current.world[3*k+2])
      c.save(); c.translate(px,py+4); c.scale(1,oblique ? .22:.09)
      circle(0,0,scale*142,ink,.11); c.restore()
    }
    // Earlier leg positions and a dotted ankle trajectory in the same camera.
    const trail = Math.round(hz*.24)
    for (let j=Math.max(0,index-trail); j<index; j++) {
      const u = 1-(index-j)/trail
      const a=joint(frames[j],leg+2),b=joint(frames[j+1],leg+2)
      if ((index-j)%Math.round(.07*hz)===0) for(let k=leg;k<leg+3;k++){
        const l=joint(frames[j],k),r=joint(frames[j],k+1)
        line(l[0],l[1],r[0],r[1],3,color,.06+.16*u)
      }
      line(a[0],a[1],b[0],b[1],3,color,.3+.7*u)
      if((index-j)%3===0)circle(a[0],a[1],3.5,color,.7)
    }
    const parts=[]
    function bone(i,j,r,R,bulge,lit=false) {
      const [a,b,z]=points[i],[A,B,Z]=points[j],h=Math.hypot(A-a,B-b)
      parts.push({depth:(z+Z)/2,draw() {
        c.save();c.translate(a,b);c.rotate(Math.atan2(B-b,A-a)-Math.PI/2)
        c.scale(scale,scale)
        const d=h/scale
        const g=c.createLinearGradient(-r-bulge,0,r+bulge,0)
        g.addColorStop(0,lit?dark:'#263f43')
        g.addColorStop(.62,lit?color:'#556867')
        g.addColorStop(1,lit?light:'#a6b2a7')
        paint(g)
        c.beginPath(); c.moveTo(-r,0)
        c.bezierCurveTo(-r,-1.3*r,r,-1.3*r,r,0)
        c.bezierCurveTo(r+bulge,d*.25,R+bulge*.38,d*.6,R,d)
        c.bezierCurveTo(R,d+R*1.32,-R,d+R*1.32,-R,d)
        c.bezierCurveTo(-R-bulge*.45,d*.63,-r-bulge,d*.36,-r,0)
        c.fill(); c.lineWidth=4; c.strokeStyle=paper; c.stroke()
        line(0,0,0,d,4,paper,.36)
        circle(0,0,12,paper,.94); circle(0,d,9,paper,.94)
        c.restore()
      }})
    }
    bone(0,1,94,140,34)
    bone(10,14,59,59,15)
    bone(4,7,47,47,10)
    bone(1,2,64,38,12)
    bone(2,3,36,34,3)
    const [X,Y,Z]=points[3]
    parts.push({depth:Z,draw(){
      c.save();c.translate(X,Y);c.scale(scale,scale)
      paint(ink); c.beginPath(); c.ellipse(0,0,85,108,0,0,Math.PI*2); c.fill()
      line(-60,5,60,5,4,paper,.42); c.restore()
    }})
    for (const k of [4,7]) {
      bone(k,k+1,39,28,21)
      bone(k+1,k+2,31,21,15)
    }
    for (const k of [10,14]) {
      bone(k,k+1,73,46,25,k===leg)
      bone(k+1,k+2,44,27,30,k===leg)
      bone(k+2,k+3,34,15,8,k===leg)
    }
    parts.sort((a,b)=>b.depth-a.depth).forEach(p=>p.draw())
    if (current.pad) {
      const [px,py]=project(current.pad[0],0,current.pad[1])
      circle(px,py,12,paper); circle(px,py,9,dark);circle(px,py,4,paper)
    }
    c.restore()
    // The force trace always shows a full second at the same vertical scale.
    const base=836
    for(let multiple=0; multiple<=8; multiple+=4) line(x,base-13*multiple,x+w,base-13*multiple,1.3,rule)
    const n=current.force.length
    const px=k=>x+w*k/(hz*n)
    const head=px((index+1)*n)
    paint(color,.09); c.fillRect(x,base-117,head-x,117)
    c.beginPath()
    for(let j=0;j<hz;j++) for(let k=0;k<n;k++){
      const t=j*n+k, val=base-13*frames[j].force[k]
      if(t===0)c.moveTo(px(t),val)
      else c.lineTo(px(t),val)
      c.lineTo(px(t+1),val)
    }
    c.strokeStyle=color; c.globalAlpha=1; c.lineWidth=2.8; c.stroke()
    line(head,base-118,head,base+6,3,ink)
    const [f,t,peak]=tape.peak
    circle(px((f-hit+hz/2)*n+t-.5),base-13*peak,6.5,dark)
    text('Peak '+peak.toFixed(2)+'×',x,891,32,dark,'left','sans')
    text('50 ms '+tape.sustained.toFixed(2)+'×',x+w,891,30,dark,'right','sans')
  }
  line(40,927,1240,927,1.5,ink)
  text(oblique?'60°  /  LEG DETAIL':'PROFILE  /  FULL BODY',40,969,22,muted)
  text('One-foot load in multiples of model weight',1240,969,27,ink,'right','serif')
}
