// Two recordings of Ana's right-foot hop at 2 solver ticks per frame.
// The plots use reference trials from the full-rate paired GPU trace.
// Keep the peak sample even if it falls between two recorded frames.
import {execFileSync} from 'node:child_process'
import {readFileSync,statSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const [firm,soft,trace,file]=process.argv.slice(2)
const all=JSON.parse(readFileSync(trace))
const args=[],labels=[]
const text=(s,x,y,size,condition='1')=>
  `drawtext=font='DejaVu Sans':fontsize=${size}:fontcolor=0xe6efe8:x=${x}-text_w/2:y=${y}:text='${s}':enable='${condition}'`
const frames=108,w=928,h=88
const plot=Buffer.alloc(w*h*3*frames)
const background=0x0b1c1e
for(const [i,folder] of [firm,soft].entries()){
  for(let k=1;k<=frames;k++)statSync(resolve(folder,'ana-human'+String(k).padStart(3,'0')+'.jpg'))
  args.push('-framerate','24','-start_number','1','-i',resolve(folder,'ana-human%03d.jpg'))
  const rows=all[i*all.length/2]
  const land=rows.findIndex(r=>r.samples===1)
  const end=rows.at(-1)
  assert.ok(land>0&&land+60<180&&end.samples===60&&end.peak<4000)
  const centre=i*464+232,colour=i?0x76e0cd:0xf4b478
  labels.push(text(i?'Ana   ·   Soft':'Ana   ·   Firm',centre,16,27),
    text('Peak '+Math.round(end.peak)+' N     ·     Knee '+end.work.toFixed(1)+' J',centre,666,20))
  for(let n=0;n<frames;n++){
    const tick=(n+1-18)*2
    for(let x=0;x<464;x++){
      // 6 pixels per 1/120 second. Show 100 ms before contact through +500 ms.
      const sample=land-12+Math.floor((x-16)/6)
      const row=rows[sample]
      const height=Math.round((row.r+row.l)*80/4000)
      for(let y=0;y<h;y++){
        let rgb=background
        if(x>=16&&x<448){
          if(y===84||y===44||y===4)rgb=0x305152
          if(y<84&&y>=84-height)rgb=sample>tick?0x325657:colour
          if(sample===tick&&(x-16)%6<2)rgb=0xf9f5df
        }
        plot.writeUIntBE(rgb,((n*h+y)*w+i*464+x)*3,3)
      }
    }
  }
}
args.push('-f','rawvideo','-pixel_format','rgb24','-video_size',w+'x'+h,'-framerate','24','-i','pipe:0')
const filters=[
  '[0:v][1:v]hstack=shortest=1,pad=928:696:0:60:color=0x0b1c1e[pair];[pair][2:v]vstack=shortest=1,pad=928:828:0:0:color=0x0b1c1e',
  'drawbox=x=463:y=0:w=2:h=784:color=0x355353:t=fill',...labels,
  text('Right foot loaded    ·    0.4× speed',464,792,20,'lt(n,18)'),
  text('←    Shoulder push    ·    15 N·s    ·    0.4× speed',464,792,20,'between(n,18,36)'),
  text('Vertical force   ·   0–4 kN    /    0.6 s     ·     Knee energy absorbed',464,792,19,'gte(n,37)')
]
execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y',...args,
  '-filter_complex',filters.join(','),'-frames:v',String(frames),'-c:v','libx264',
  '-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',file],{input:plot})
