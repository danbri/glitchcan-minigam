// Record the same impulse through the two independent AVBD rigs.
// Frames start 18 samples before the push and advance two ticks per sample.
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {statSync} from 'node:fs'

const folder=resolve(process.argv[2])
const file=resolve(process.argv[3])
const args=[]
for(const name of ['ana','mira2']){
  for(let k=1;k<=108;k++)statSync(resolve(folder,name+'-human'+String(k).padStart(3,'0')+'.jpg'))
  args.push('-framerate','24','-start_number','1','-i',name+'-human%03d.jpg')
}
const text=(s,x,y,size,condition='1')=>
  `drawtext=font='DejaVu Sans':fontsize=${size}:fontcolor=0xe6efe8:x=${x}-text_w/2:y=${y}:text='${s}':enable='${condition}'`
const filters=[
  '[0:v][1:v]hstack=shortest=1,pad=928:706:0:60:color=0x0b1c1e',
  'drawbox=x=463:y=0:w=2:h=660:color=0x355353:t=fill',
  text('Ana   ·   74 kg',232,17,26),
  text('Mira2   ·   110 kg',696,17,26),
  text('Right foot loaded',464,669,21,'lt(n,18)'),
  text('←    Shoulder push    ·    15 N·s    ·    0.4× speed',464,669,21,'between(n,18,29)'),
  text('AVBD    ·    0.4× speed    ·    Mat lines every 10 cm',464,669,21,'gte(n,30)')
]
execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y',...args,
  '-filter_complex',filters.join(','),'-frames:v','108','-c:v','libx264',
  '-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',file],{cwd:folder})
