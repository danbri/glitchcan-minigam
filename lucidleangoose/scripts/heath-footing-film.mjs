// Assemble a matched pair of 120 Hz AVBD runs. Requires ffmpeg with libass.
// Run the two captures first. See docs/people-body/footing.md.
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const folder=resolve(process.argv[2])
const file=resolve(process.argv[3])
const forces=JSON.parse(readFileSync(resolve(folder,'loads.json'),'utf8'))
const tag=(x,y,style,start,end,text)=>`Dialogue: 0,${start},${end},${style},,0,0,0,,{\\pos(${x},${y})}${text}\n`
const title=(x,y,style,text)=>tag(x,y,style,'0:00:00.00','0:00:05.00',text)
let labels=`[Script Info]
ScriptType: v4.00+
PlayResX: 960
PlayResY: 680

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Header,DejaVu Sans,32,&H00EFF7FA,&H00FFFFFF,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,0,0,5,0,0,0,1
Style: Sub,DejaVu Sans,21,&H00D2DFD7,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,5,0,0,0,1
Style: Load,DejaVu Sans Mono,24,&H00EBEDED,&H00FFFFFF,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,0,0,5,0,0,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`
labels+=title(480,27,'Header','Right platform drops 20 mm')
labels+=title(480,58,'Sub','Ana   ·   74 kg   ·   AVBD   ·   Quarter speed')
function time(frame){
  const centis=Math.floor(100*frame/30)
  return '0:00:0'+Math.floor(centis/100)+'.'+String(centis%100).padStart(2,'0')
}
for(const [i,mode] of ['off','on'].entries()){
  const x=240+i*480
  assert.equal(forces[mode].length,121)
  labels+=title(x,606,'Header','Load reflex '+mode)
  for(let k=0;k<=120;k++){
    const [right,left]=forces[mode][k].map(n=>Math.round(n))
    const start=k===0?0:k+14,end=k===120?150:k+15
    labels+=tag(x-95,647,'Load',time(start),time(end),'{\\c&HDBE87F&}R '+String(right).padStart(3)+' N')
    labels+=tag(x+95,647,'Load',time(start),time(end),'{\\c&H7DBDFF&}L '+String(left).padStart(3)+' N')
  }
}
writeFileSync(resolve(folder,'footing.ass'),labels)
execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y',
  '-framerate','30','-i','off%03d.jpg','-framerate','30','-i','on%03d.jpg',
  '-filter_complex','[0:v][1:v]hstack=shortest=1,pad=960:680:0:80:color=0x0e1d1e,'+
    'drawbox=x=479:y=80:w=2:h=600:color=0x355353:t=fill,'+
    'tpad=start=14:stop=15:start_mode=clone:stop_mode=clone,ass=footing.ass',
  '-frames:v','150','-c:v','libx264','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',file],{cwd:folder})
