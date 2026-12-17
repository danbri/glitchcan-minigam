// node scripts/weight-film/floor-print.mjs /tmp/glass [proof frame numbers]
import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createRequire } from 'node:module'
import { once } from 'node:events'
import { spawn } from 'node:child_process'
import { root } from './takes.mjs'
import { offset, frames, fps, chapters } from '../../docs/studies/05-figures/press-cut.js'
const {createCanvas,ImageData} = createRequire(import.meta.url)('@napi-rs/canvas')
const dir=resolve(process.argv[2]), proofs=process.argv.slice(3).map(Number)
const {results,clock}=JSON.parse(readFileSync(new URL('ape-press.json', root)))
const screen=createCanvas(1280,720), c=screen.getContext('2d')
const plate=createCanvas(720,640), raw=plate.getContext('2d')
const ink='#fff2d9', dim='#b9d1d4', amber='#ffc16f', mint='#73fadd', dark='#04151e'
const fonts=['"DejaVu Sans"','"Liberation Serif"','"DejaVu Sans Mono"']
function text(t,x,y,size,col=ink,font=0,align='left'){
  c.textAlign=align;c.fillStyle=col;c.font=size+'px '+fonts[font];c.fillText(t,x,y)
}
function segment(ax,ay,bx,by,col,w=1){
  c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(ax,ay);c.lineTo(bx,by);c.stroke()
}
function circle(x,y,r,col,w=0){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2)
  if(w){c.strokeStyle=col;c.lineWidth=w;c.stroke()}
  else{c.fillStyle=col;c.fill()}
}
const captions=[
  ['Before the lift','The left hand reaches. Watch the right knuckles.'],
  ['After release','The parcel is free. Watch the left hand.'],
  ['Holding 35.5 kg','The white dot tracks the combined centre of mass.'],
  ['A new stride','At 1.42 m/s the extra effort costs a lift.']
]
function deck(row, take, sample, i){
  const t=row[take].trace[sample], dx=i*640
  const data=readFileSync(join(dir,row.scene+'-'+take+'-'+(row.start+sample)+'.rgba'))
  raw.putImageData(new ImageData(new Uint8ClampedArray(data.buffer,data.byteOffset,data.byteLength),720,640),0,0)
  c.save()
  c.beginPath();c.rect(dx,72,640,522);c.clip()
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
  c.drawImage(plate,dx+12,78,616,616*640/720)
  // Same 1.60 m vertical span and 0.19 m centre as the camera in glass.mjs.
  const X=mm=>dx+320+mm*616/1800, Y=mm=>78+((190-mm)*.4+320)*616/720
  const cx=X(t[3]),cy=Y(t[4])
  const pads=Array.from({length:4},(_,j)=>({
    x:X(t[5+3*j]), y:Y(t[6+3*j]), n:t[7+3*j], on:!!(t[0]&(1<<j))
  }))
  const active=[pads[0],pads[1],pads[3],pads[2]].filter(p=>p.on)
  if(active.length>=3){
    c.beginPath()
    for(const p of active)c.lineTo(p.x,p.y)
    c.closePath()
    c.fillStyle='#61ffd008';c.fill()
    c.strokeStyle= t[2]<0?'#ffbf7ee0':'#9deaddca';c.lineWidth=1.8;c.stroke()
  }
  for(const [j,p] of pads.entries()){
    const {x,y,n,on}=p,col=on?mint:amber
    const r=35
    const glow=c.createRadialGradient(x,y,0,x,y,72)
    glow.addColorStop(0,col+(on?'63':'0e'));glow.addColorStop(.5,col+(on?'44':'13'))
    glow.addColorStop(1,col+'00')
    circle(x,y,72,glow)
    if(!on)c.setLineDash([4,6])
    circle(x,y,r,col,on?2.5:1.7)
    c.setLineDash([])
    if(on){
      c.beginPath();c.arc(x,y,r+6,-Math.PI/2,Math.PI*2*Math.min(n/2500,1)-Math.PI/2)
      c.strokeStyle=col;c.lineWidth=4;c.stroke()
    }
    if(j<2){
      const sign=j?-1:1
      const bx=sign<0?dx+14:dx+516, by=Math.max(155,y-4)
      segment(x+sign*36,y,bx+(sign<0?110:0),by,col+'b8',1.4)
      c.fillStyle='#061a22f5';c.beginPath();c.roundRect(bx,by-27,110,55,6);c.fill()
      text(j?'R HAND':'L HAND',bx+55,by-7,14,dim,2,'center')
      text(n+' N',bx+55,by+18,21,col,2,'center')
    }
  }
  circle(cx,cy,12,'#051721bb');circle(cx,cy,6,ink)
  circle(cx,cy,15,ink,1.5)
  c.fillStyle='#06141ff2';c.beginPath();c.roundRect(dx+16,84,153,36,4);c.fill()
  text(i?'EXTRA PRESS':'LONG SHIFT',dx+29,109,19,i?mint:ink,2)
  c.restore()
  const bothLow=!(t[0]&3)
  let label=bothLow?'Both hands below threshold':(t[0]&3)===3?'Both hands loaded':'One hand loaded'
  if(row.scene==='hold'&&t[2]!==null)label=(Math.abs(t[2])/100).toFixed(2)+' mm '+(t[2]<0?'outside':'inside')
  text(label,dx+320,634,27,bothLow||row.scene==='hold'&&t[2]<0?amber:mint,0,'center')
}
function project(frame){
  const i=Math.floor(frame/frames), scene=chapters[i], row=results.find(r=>r.scene===scene)
  const sample=offset(row,frame%frames)
  c.fillStyle=dark;c.fillRect(0,0,1280,720)
  deck(row,'plain',sample,0);deck(row,'press',sample,1)
  segment(640,72,640,639,dark,4)
  text('Through the floor',32,49,43,ink,1)
  text('0'+(i+1)+'   /   '+captions[i][0].toUpperCase(),640,45,22,mint,2,'center')
  text(((row.start+sample)/clock).toFixed(3)+' s',1248,48,28,ink,2,'right')
  segment(34,655,1246,655,'#2a515f')
  segment(34,655,34+1212*sample/720,655,mint,2)
  text(captions[i][1],35,697,23,ink)
  text('LUCID GOOSE   /   SOUTH DOCK',1245,695,17,dim,2,'right')
}
if(proofs.length){
  for(const f of proofs){
    project(f)
    writeFileSync(join(dir,'print-'+f+'.png'),screen.toBuffer('image/png'))
  }
}else{
  const encoder=spawn('ffmpeg',['-y','-v','error','-f','rawvideo','-pixel_format','rgba','-video_size','1280x720',
    '-framerate',String(fps),'-i','pipe:0','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
    '-c:v','libx264','-preset','medium','-crf','18','-g','24','-threads','3','-colorspace','bt709','-color_primaries','bt709',
    '-color_trc','bt709','-movflags','+faststart','-metadata','title=Through the floor · Lucid Goose',join(dir,'press.mp4')],
    {stdio:['pipe','ignore','inherit']})
  const closed=once(encoder,'close')
  for(let f=0;f<chapters.length*frames;f++){
    project(f)
    if(!encoder.stdin.write(screen.data()))await once(encoder.stdin,'drain')
    if(f===31)writeFileSync(join(dir,'press.jpg'),screen.toBuffer('image/jpeg',90))
  }
  encoder.stdin.end()
  if((await closed)[0]!==0)throw Error('Film encoder failed')
}
