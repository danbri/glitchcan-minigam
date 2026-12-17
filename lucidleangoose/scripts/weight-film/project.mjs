// node scripts/weight-film/project.mjs /tmp/weight [frame numbers for PNG proofs]
// Offline print. Requires @napi-rs/canvas, Liberation Serif, DejaVu Sans and FFmpeg.
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { resolve,join } from 'node:path'
const {createCanvas,ImageData}=createRequire(import.meta.url)('@napi-rs/canvas')
const dir=resolve(process.argv[2])
const read=name=>JSON.parse(readFileSync(join(dir,name)))
const {clips,fps,clock}=read('take.json'), frames=read('frames.json')
const proof=process.argv.slice(3).map(Number)
const width=1280,height=720
const stage=createCanvas(width,height), c=stage.getContext('2d')
const fonts=['"DejaVu Sans"','"Liberation Serif"','"DejaVu Sans Mono"']
const white='#fff2d8',mint='#7af4d5',honey='#ffc579',pale='#bbd0d1'
const plates=[createCanvas(1600,900),createCanvas(800,900)]
function text(str,x,y,n,color=white,font=0,align='left'){
  c.font=n+'px '+fonts[font]
  c.fillStyle=color
  c.textAlign=align
  c.fillText(str,x,y)
}
function line(x1,y1,x2,y2,color,w=1){
  c.lineWidth=w;c.strokeStyle=color;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()
}
function shade(x,y,a,b,stops){
  const grad=c.createLinearGradient(x,y,a,b)
  for(const [t,col] of stops)grad.addColorStop(t,col)
  c.fillStyle=grad
  c.fillRect(0,0,width,height)
}
function dot(x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
}
function picture(frame){
  const {tick,inputs}=frames[frame]
  for(const [i,input] of inputs.entries()){
    const src=readFileSync(join(dir,input.plate+'.rgba'))
    const canvas=plates[inputs.length-1]
    canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(src.buffer,src.byteOffset,src.byteLength),input.width,900),0,0)
    c.imageSmoothingEnabled=true
    c.imageSmoothingQuality='high'
    c.drawImage(canvas,i*640,0,input.width*.8,720)
  }
  if(inputs.length===1){
    shade(0,0,655,0,[[0,'#03141ddd'],[.52,'#04161cc8'],[1,'#03121a00']])
    line(56,68,108,68,mint,2)
    text('LUCID GOOSE   /   SOUTH DOCK',124,74,18,mint,2)
    if(frame<96){
      text('The weight',52,300,86,white,1)
      text('of a hand',52,383,86,white,1)
      text('Crumb reaches for a suspended',56,456,23,pale)
      text('35.5 kg parcel.',56,491,23,pale)
      text('Watch the left hand.',56,643,27)
    }else{
      text('One reach.',52,265,75,white,1)
      text('Slower shift.',52,343,75,white,1)
      text('LEFT HAND AT 2.45 s  /  BEFORE GRIP',56,422,18,pale,2)
      for(const [i,t] of ['0.78 s','1.20 s'].entries()){
        const n=clips[i].frames[1764].left
        const col=i?mint:honey,y=473+58*i
        text(t,56,y,25,white,2)
        line(174,y-8,174+n*.74,y-8,col,6)
        text(n+' N',196+n*.74,y,25,col)
      }
      const state=clips[1].frames[tick].state
      dot(63,642,6,state==='held'?mint:honey)
      text(({held:'Grip closed',released:'Released',landed:'On the ground'})[state],82,650,23)
    }
    return
  }
  shade(0,0,0,143,[[0,'#031015ef'],[.55,'#03121c99'],[1,'#03121c00']])
  shade(0,720,0,548,[[0,'#03121cfe'],[.52,'#03121ce5'],[1,'#03121c00']])
  line(640,0,640,720,'#071d21',4)
  for(const [j,clip] of clips.entries()){
    const x=640*j, sample=clip.frames[tick], col=sample.loaded?mint:honey
    text(j?'1.20 s shift':'0.78 s shift',x+(j?605:35),63,43,white,1,j?'right':'left')
    dot(x+44,653,7,col)
    text('LEFT HAND',x+62,660,18,pale,2)
    text(sample.left+' N',x+357,665,37,col,2,'right')
    line(x+380,653,x+603,653,'#324853',8)
    line(x+380,653,x+380+223*Math.min(1,sample.left/1000),653,col,8)
  }
  c.fillStyle='#06181ffa';c.beginPath();c.roundRect(539,24,202,86,7);c.fill()
  text((tick/clock).toFixed(3)+' s',640,60,26,white,2,'center')
  text(clips[1].frames[tick].state==='ready'?'BEFORE GRIP':'GRIP CLOSED',640,91,17,pale,2,'center')
}
// Keep titles in the authoring font even when the default font differs.
if(proof.length){
  for(const f of proof){picture(f);writeFileSync(join(dir,'proof-'+f+'.png'),stage.toBuffer('image/png'))}
}else{
  const encoder=spawn('ffmpeg',['-y','-v','error','-f','rawvideo','-pixel_format','rgba','-video_size','1280x720',
    '-framerate',String(fps),'-i','pipe:0','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
    '-c:v','libx264','-preset','medium','-crf','19','-threads','3','-colorspace','bt709','-color_primaries','bt709',
    '-color_trc','bt709','-movflags','+faststart','-metadata','title=The weight of a hand · Lucid Goose',join(dir,'shift.mp4')],
    {stdio:['pipe','ignore','inherit']})
  const closed=once(encoder,'close')
  for(let i=0;i<frames.length;i++){
    picture(i)
    if(!encoder.stdin.write(stage.data())) await once(encoder.stdin,'drain')
    if(i===81)writeFileSync(join(dir,'shift.jpg'),stage.toBuffer('image/jpeg',92))
  }
  encoder.stdin.end()
  if((await closed)[0]!==0)throw Error('Film encoder failed')
}
