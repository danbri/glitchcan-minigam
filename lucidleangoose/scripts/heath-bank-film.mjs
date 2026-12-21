// The same terrain, 15 N·s impulse, camera and body on both sides.
// Frames sample two simulation ticks, with 18 frames before the push.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {readFileSync,statSync} from 'node:fs'

const [dir,movie]=process.argv.slice(2)
const settle=process.argv.includes('--settle')
const clearance=process.argv.includes('--clearance')
const inputs=[]
for(const name of ['control','sensed']){
  for(let k=1;k<=134;k++)statSync(resolve(dir,name+String(k).padStart(3,'0')+'.jpg'))
  inputs.push('-framerate','24','-start_number','1','-i',resolve(dir,name+'%03d.jpg'))
}
// Clearance starts during retraction. The other responses wait for contact.
const same=k=>readFileSync(resolve(dir,'control'+k+'.jpg')).equals(readFileSync(resolve(dir,'sensed'+k+'.jpg')))
assert.ok(same(clearance?'032':'039')&&!same('134'),'Verify the two recordings')
if(settle)assert.ok(same('054')&&!same('080'),'Rise changed before both feet landed or failed to change')
const text=(s,x,y,size,condition='1',colour='0xe6efe8')=>
  `drawtext=font='DejaVu Sans':fontsize=${size}:fontcolor=${colour}:x=${x}-text_w/2:y=${y}:text='${s}':enable='${condition}'`
const captions=clearance?[
  text('Original reach',232,20,26,'1','0xffc482'),
  text('Knee bends before reach',696,20,26,'1','0x84e5cf'),
  text('Ana    ·    30 mm raised edge',464,680,23,'lt(n,18)'),
  text('←    Shoulder push    ·    15 N·s',464,680,23,'between(n,18,34)'),
  text('Shoe catches on ascent',232,680,22,'between(n,35,56)','0xffc482'),
  text('Shoe lands on descent',696,680,22,'between(n,40,56)','0x84e5cf'),
  text('Leans past the edge',232,680,22,'between(n,57,80)'),
  text('Both feet carry weight',696,680,22,'between(n,57,80)'),
  text('Balance lost    ·    paused',232,680,22,'gte(n,81)','0xffc482'),
  text('Holding the landing',696,680,22,'gte(n,81)','0x84e5cf'),
]:[
  text(settle?'Original rise':'Height reflex off',232,20,26,'1','0xffc482'),
  text(settle?'Steady rise':'Height reflex on',696,20,26,'1','0x84e5cf'),
  text('Mira2    ·    Right foot loaded',464,680,23,'lt(n,18)'),
  text('←    Shoulder push    ·    15 N·s',464,680,23,'between(n,18,45)'),
  text('Right foot lands 20 mm lower',464,680,23,settle?'between(n,46,51)':'between(n,46,67)'),
  ...(settle?[
    // Frame 18 ends at tick 2. Left foot below 1 N at ticks
    // 93–145 in the control and 123–124 in the supported rise.
    text('Both feet take weight',464,680,23,'between(n,52,63)'),
    text('Left foot lifts again',232,680,22,'between(n,64,89)','0xffc482'),
    text('Less sideways lean',696,680,22,'between(n,64,89)','0x84e5cf'),
    text('Left foot unloaded for 442 ms',232,680,22,'gte(n,90)','0xffc482'),
    text('Left foot unloaded for 17 ms',696,680,22,'gte(n,90)','0x84e5cf'),
  ]:[
    text('Left knee extends',232,680,22,'between(n,68,104)'),
    text('Left knee keeps its bend',696,680,22,'between(n,68,104)'),
    text('Left foot loses contact',232,680,22,'gte(n,105)','0xffc482'),
    text('Both feet take weight',696,680,22,'gte(n,105)','0x84e5cf'),
  ]),
]
const filters=[
  '[0:v][1:v]hstack=shortest=1,pad=928:748:0:66:color=0x0b1c1e',
  'drawbox=x=463:y=0:w=2:h=666:color=0x355353:t=fill',
  ...captions,
  text('WebGPU    /    AVBD      ·      0.4× speed',464,715,16,'1','0xa7bfbd'),
  'tpad=stop_mode=clone:stop=18'
]
execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y',...inputs,
  '-filter_complex',filters.join(','),'-frames:v','152','-c:v','libx264','-crf','16',
  '-pix_fmt','yuv420p','-movflags','+faststart',resolve(movie)])
