// node scripts/crossing-film.mjs old-motion.json new-motion.json docs/studies/05-figures
// See docs/people-body/arrival.md for the two replays. No simulation or interpolation in the camera.
import { chromium } from 'playwright'
import { readFileSync, writeFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const [oldPath, newPath, output] = process.argv.slice(2)
const data = [oldPath,newPath].map(path => JSON.parse(readFileSync(path)))
for (const tape of data) {
  assert.equal(tape.hz,72)
  assert.deepEqual(tape.clips.map(c => c.seed),[23,41])
  for (const {frames} of tape.clips) {
    assert.equal(frames.length,144)
    frames.forEach(({f,world},i) => { assert.equal(f,288+i); assert.equal(world.length,54) })
  }
}

function setup(data) {
  const canvas = document.createElement('canvas')
  canvas.width=1440
  canvas.height=1000
  const c=canvas.getContext('2d',{alpha:false})
  const ink='#142932', muted='#58655f', paper='#f6f1e5', rule='#c7c9bd'
  const set=(bg,alpha=1)=>{ c.fillStyle=bg; c.strokeStyle=bg; c.globalAlpha=alpha }
  function line(x,y,X,Y,color=rule,w=1,alpha=1) {
    set(color,alpha)
    c.lineWidth=w
    c.beginPath(); c.moveTo(x,y); c.lineTo(X,Y); c.stroke()
  }
  function dot(x,y,r,color,alpha=1) {
    set(color,alpha); c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill()
  }
  function label(text,x,y,size,color=ink,align='left',face='mono') {
    c.font=face==='serif' ? size+'px Georgia, "Liberation Serif", serif'
      : (face==='mono' ? '500 '+size+'px "Liberation Mono", monospace' : 'bold '+size+'px "Liberation Sans", sans-serif')
    c.textAlign=align
    set(color); c.fillText(text,x,y)
  }
  window.draw = (n) => {
    const index=n%144, angle=(n%288)>=144, j=Math.floor(n/288)
    const clips=data.map(t=>t.clips[j].frames)
    const f=clips[0][index].f
    const [a,b]=clips.map(fr=>fr[index].world)
    const X=(a[0]+b[0])/2, Z=(a[2]+b[2])/2
    const yaw=angle ? Math.PI/3 : 0, tilt=angle ? .23 : 0
    const cos=Math.cos(yaw),sin=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt)
    const scale=.249
    c.lineCap='round'
    set(paper);c.fillRect(0,0,1440,1000)
    label('LUCID GOOSE    /    JUBILEE PARK',48,48,21,muted)
    label('After the stop',46,112,62,ink,'left','serif')
    label('WALKER '+data[0].clips[j].seed+'    /    '+(angle?'60° OBLIQUE':'SIDE VIEW'),1392,48,21,muted,'right')
    label('STEP '+f+'     '+(f/72).toFixed(3)+' s     ⅓ SPEED',1392,102,25,ink,'right')
    line(48,140,1392,140,ink,2)
    line(720,167,720,825)
    for (let side=0;side<2;side++) {
      const frames=clips[side], frame=frames[index]
      const base=side*696+48, cx=base+324
      const pigment=side?'#006b65':'#ac4425', dark=side?'#083f43':'#70311f'
      const light=side?'#6fb6a7':'#dd9869'
      label(side?'Recovery step':'Route timing',base,197,37,pigment,'left','serif')
      label(frame.falls?'RESET AT '+frames.find(x=>x.falls).f:(frame.push>0?'EXTRA  '+(frame.push/1000).toFixed(2)+' m/s':' '),base+648,195,22,dark,'right')
      function project(x,y,z) {
        const depth=(z-Z)*cos-(x-X)*sin
        return [cx+((x-X)*cos+(z-Z)*sin)*scale,707+(depth*st-y*ct)*scale,depth]
      }
      const p=(world,i)=>project(world[i*3],world[i*3+1],world[i*3+2])
      const points=Array.from({length:18},(_,i)=>p(frame.world,i))
      c.save()
      c.beginPath();c.rect(base,206,648,578);c.clip()
      for(let i=0;i<=3;i++){
        const y=707-500*i*ct*scale
        line(base,y,base+648,y,rule,i===0?1.5:1,.8)
      }
      for(let x=-3000;x<=3000;x+=250) for (let z=1000;z<=5500;z+=250) {
        if (!angle && z!==1000) continue
        const q=project(x,0,z)
        if (q[1]>644 && q[1]<768) {
          line(q[0],q[1]-4,q[0],q[1]+4,muted,1.5,.6)
          if (angle) line(q[0]-4,q[1],q[0]+4,q[1],muted,1.5,.6)
        }
      }
      for(const k of [13,17]) {
        const q=points[k], ankle=points[k-1], foot=project(frame.world[k*3],0,frame.world[k*3+2])
        c.save()
        c.translate((q[0]+ankle[0])/2,foot[1]+3)
        c.scale(1,angle ? .22 : .12)
        dot(0,0,35,ink,.11);c.restore()
      }
      // Draw the left ankle in world space with the current camera, even
      // when one of the two roots has turned farther than the other.
      const first=Math.max(0,index-32)
      for(let i=first;i<index;i++) {
        if (frames[i+1].falls!==frames[i].falls) continue
        const u=p(frames[i].world,12),v=p(frames[i+1].world,12)
        line(u[0],u[1],v[0],v[1],pigment,2.8,1-(index-i)/38)
        if (i%4===0) dot(u[0],u[1],3.1,pigment,.65)
      }
      // Articulated ink study. Each tapered shape follows two world joints.
      const shapes=[]
      function bone(i,k,r,R,lit,belly=0) {
        const [x,y,z]=points[i], [xx,yy,zz]=points[k]
        const h=Math.hypot(xx-x,yy-y)
        shapes.push({depth:(z+zz)/2,draw(){
          c.save();c.translate(x,y);c.rotate(Math.atan2(yy-y,xx-x)-Math.PI/2)
          const paint=c.createLinearGradient(-r,0,r,0)
          paint.addColorStop(0,lit?dark:'#455154')
          paint.addColorStop(.72,lit?pigment:'#758482')
          paint.addColorStop(1,lit?light:'#b3b8ae')
          set(paint)
          c.beginPath(); c.moveTo(-r,0)
          c.quadraticCurveTo(0,-1.55*r,r,0)
          c.quadraticCurveTo(r+belly,h*.42,R,h)
          c.quadraticCurveTo(0,h+R*1.6,-R,h)
          c.quadraticCurveTo(-r-belly,h*.42,-r,0)
          c.fill()
          c.strokeStyle=paper;c.lineWidth=1.4;c.stroke()
          line(0,0,0,h,paper,1.1,.56)
          dot(0,0,3.6,paper,.95);dot(0,h,3.6,paper,.95)
          c.restore()
        }})
      }
      for(const k of [10,14]){
        bone(k,k+1,17,11,k===10,6)
        bone(k+1,k+2,11,6,k===10,7)
        bone(k+2,k+3,9,5,k===10,2)
      }
      for(const k of [4,7]){
        bone(k,k+1,12,7,k===4,3)
        bone(k+1,k+2,8,5,k===4,4)
      }
      bone(0,1,23,39,false,2)
      bone(4,7,13,13,false)
      bone(10,14,17,17,false)
      bone(1,2,16,11,false)
      bone(2,3,12,13,false)
      shapes.sort((a,b)=>a.depth-b.depth).forEach(m=>m.draw())
      const [hx,hy]=points[3], head=points[2]
      const yawX=(points[7][2]-points[4][2])/370
      c.save();c.translate(hx,hy);c.rotate(Math.atan2(hx-head[0],head[1]-hy))
      set(ink);c.beginPath();c.ellipse(0,0,23,31,0,0,Math.PI*2);c.fill()
      line(-17,-1,17,-1,paper,1,.6); dot(17*yawX,-1,3,paper)
      c.restore()
      const [ax,ay]=points[12]
      dot(ax,ay,8,paper);dot(ax,ay,5,pigment)
      const [px,py]=points[0]
      const y=py-frame.sag*scale*ct
      line(px-56,y,px+56,y,dark,1.8)
      line(px,py,px,y,pigment,4)
      dot(px,py,6,paper);dot(px,py,3,ink)
      c.restore()
      const graph=base+648
      label('PELVIS DROP',base,804,19,muted)
      label((Math.max(frame.sag,0)).toFixed(1)+' mm',graph,804,26,pigment,'right')
      line(base,830,graph,830,rule,2)
      const dx=648/144
      const depth=row=>830+Math.max(0,row.sag)*.69
      for(let i=1;i<frames.length;i++){
        if(frames[i].falls!==frames[i-1].falls) continue
        line(base+dx*(i-1),depth(frames[i-1]),base+dx*i,depth(frames[i]),pigment,2.7,i<=index?1:.25)
      }
      for(const [pos,title] of [[72,'STOP'],[108,'RELEASE']]){
        const x=base+pos*dx
        line(x,821,x,898,ink,1,.55)
        label(title,x,924,18,muted,'center')
      }
      dot(base+dx*index,depth(frame),6,pigment)
    }
    line(48,944,1392,944,ink,1.5)
    label('Colour traces the left ankle. The bar marks the planned pelvis height.',48,978,23,ink,'left','serif')
    label('72 Hz    /    24 fps',1392,979,20,muted,'right')
    return canvas.toDataURL('image/jpeg',.95).split(',')[1]
  }
}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
try {
  const page=await browser.newPage()
  await page.evaluate(setup,data)
  const frame=async n=>Buffer.from(await page.evaluate(n=>window.draw(n),n),'base64')
  if(process.argv.includes('--proof')){
    for(const n of [89,233,378,522]) writeFileSync(join(output,'proof-'+n+'.jpg'),await frame(n))
  } else {
    const ff=spawn('ffmpeg',['-nostdin','-loglevel','error','-y','-f','image2pipe','-framerate','24',
      '-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-threads','3','-pix_fmt','yuv420p',
      '-preset','medium','-crf','17','-movflags','+faststart',join(output,'recovery.mp4')],{stdio:['pipe','inherit','inherit']})
    const exit=once(ff,'close')
    for(let n=0;n<576;n++){
      const jpeg=await frame(n)
      if(n===89) writeFileSync(join(output,'recovery.jpg'),jpeg)
      if(!ff.stdin.write(jpeg)) await once(ff.stdin,'drain')
    }
    ff.stdin.end()
    assert.equal((await exit)[0],0)
  }
} finally {
  await browser.close()
}
