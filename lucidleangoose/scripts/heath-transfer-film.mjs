// Assemble a matched pair of 120 Hz AVBD runs. Requires ffmpeg with libass.
// Run the two captures first. See docs/people-body/transfer.md.
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const folder=resolve(process.argv[2])
const file=resolve(process.argv[3])
const forces=JSON.parse(readFileSync(resolve(folder,'transfer.json'),'utf8'))[3]
const tag=(x,y,style,start,end,text)=>`Dialogue: 0,${start},${end},${style},,0,0,0,,{\\pos(${x},${y})}${text}\n`
const title=(x,y,style,text)=>tag(x,y,style,'0:00:00.00','0:00:06.00',text)
let labels=`[Script Info]
ScriptType: v4.00+
PlayResX: 928
PlayResY: 692

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Header,DejaVu Sans,32,&H00EFF7FA,&H00FFFFFF,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,0,0,5,0,0,0,1
Style: Sub,DejaVu Sans,21,&H00D2DFD7,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,5,0,0,0,1
Style: Load,DejaVu Sans Mono,24,&H00EBEDED,&H00FFFFFF,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,0,0,5,0,0,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`
assert.equal(forces.length,721)
assert.ok(forces[360].r>700&&forces[360].l===0&&forces[720].l>300)
labels+=title(232,28,'Header','Ana   ·   74 kg')
labels+=title(696,28,'Header','SDF   ·   left knee')
labels+=tag(232,62,'Sub','0:00:00.00','0:00:03.00','Stand on the right foot')
labels+=tag(232,62,'Sub','0:00:03.00','0:00:06.00','Return to both feet')
function time(frame){
  const centis=Math.floor(100*frame/24)
  return '0:00:0'+Math.floor(centis/100)+'.'+String(centis%100).padStart(2,'0')
}
for(let k=0;k<144;k++){
  const row=forces[5*k]
  const force=n=>String(Math.round(n)).padStart(4)+' N'
  const tagAt=(x,text)=>tag(x,62,'Load',time(k),time(k+1),text)
  labels+=tagAt(604,'{\\c&HDBE87F&}R '+force(row.r))
  labels+=tagAt(788,'{\\c&H7DBDFF&}L '+force(row.l))
}
writeFileSync(resolve(folder,'transfer.ass'),labels)
execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y',
  '-framerate','24','-i','human%03d.jpg','-framerate','24','-i','sdf%03d.jpg',
  '-filter_complex','[0:v][1:v]hstack=shortest=1,pad=928:692:0:92:color=0x0e1d1e,'+
    'drawbox=x=463:y=92:w=2:h=600:color=0x355353:t=fill,ass=transfer.ass',
  '-frames:v','144','-c:v','libx264','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',file],{cwd:folder})
