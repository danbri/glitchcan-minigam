// Compare two tissue responses over one stride sequence. Both materials
// observe the same posed skeleton. Only Yield supplies the cutaway.
import { trial } from './stride.mjs'
import { loopWindow } from './loop.mjs'
import { stage, bindFigure } from './skin.mjs'
import { soleSkin } from './sole-skin.mjs'
import { dissect, landmarks } from './fibre-art.mjs'

export async function plate(){
  const cast=await (await fetch('walk/cast.json')).json()
  const profile=cast.find(p=>p.name==='V')
  const bytes=await (await fetch('walk/V.bin')).arrayBuffer()
  const H=profile.height
  const run=tensionOnly=>trial(profile,{free:true,kg:0,speed:1.4,record:true,
    compliance:1.35,contractileFraction:1,achilles:'independent',tensionOnly})
  const a=run(false), b=run(true)
  const {first,last}=loopWindow(b.series)
  const canvas=document.createElement('canvas'), gl=document.createElement('canvas')
  const w=canvas.width=gl.width=1280,h=canvas.height=gl.height=832
  const ctx=canvas.getContext('2d')
  const body=stage(gl), detail=dissect(gl.getContext('webgl2'))
  body.install(bytes,profile)
  const skin=bindFigure(profile,{free:true}),sole=soleSkin(bytes)
  const ink='#3b2521', paper='#ffebcb', muted='#c9ac9a'
  const colours=['#f5e2cb','#fc966b','#6bd4c5']
  const {cos,sin,round,PI}=Math
  function label(t,x,y,sz,col=paper,font='system-ui',align='left'){
    ctx.font=sz+'px '+font
    ctx.fillStyle=col
    ctx.textAlign=align
    ctx.fillText(t,x,y)
  }
  function bar(x,y,w,h,fill){
    ctx.fillStyle=fill
    ctx.fillRect(x,y,w,h)
  }
  const values=b.series.map(({calves:[c]},i)=>[c.motorMoment,a.series[i].calves[0].ankleMoment,c.ankleMoment])
  const plotX=i=>36+1208*(i-first)/(last-first)
  const bottom=795
  const title='Georgia, serif'
  function draw(i){
    const f=b.series[i]
    const yaw=(124+33*cos((i-first)*PI/(last-first)))*PI/180
    const c=cos(yaw),s=sin(yaw),turn=[c,0,-s,0,1,0,s,0,c]
    const leg=landmarks(f,H,0)
    const floor=603,size=512,zoom=859
    const x1=191-.025*s*size
    const x2=623-zoom/H*(c*leg.H.x+s*(.52*leg.H.z+.48*leg.A.z))
    const bg=ctx.createLinearGradient(0,0,0,624)
    bg.addColorStop(0,'#f9eed6')
    bg.addColorStop(1,'#d8c299')
    bar(0,0,390,624,bg)
    const shade=ctx.createRadialGradient(620,300,40,620,300,540)
    shade.addColorStop(0,'#583437')
    shade.addColorStop(1,'#211b24')
    bar(390,0,890,624,shade)
    for(let n=0;n<11;n++){
      bar(0,floor-n*size/10,390,1,'#57331e20')
      bar(390,floor-n*zoom/16,463,1,'#f5cfb916')
    }
    for(const side of [0,1]){
      const {A,T}=landmarks(f,H,side)
      const load=side?f.right:f.left
      const x=x1+((A.x+T.x)*c+(A.z+T.z)*s)*.5*size/H
      ctx.save()
      ctx.translate(x,floor)
      ctx.scale(65,9)
      const shadow=ctx.createRadialGradient(0,0,0,0,0,1)
      shadow.addColorStop(0,'#4a2017')
      shadow.addColorStop(1,'#4a201700')
      ctx.globalAlpha=.16+.64*Math.min(1,load/(a.report.mass*9.81))
      bar(-1,-1,2,2,shadow)
      ctx.restore()
    }
    body.start(turn)
    const m=skin(f)
    body.draw(1,m,2*size/w,2*size/h,2*x1/w-1,1-2*floor/h,f.offset,H,f.fibres,sole(m,f))
    detail(f,b.materials,H,turn,[2*zoom/w/H,2*zoom/h/H,2*x2/w-1,1-2*floor/h],'left',b.calves)
    ctx.drawImage(gl,0,0)
    label('L U C I D   G O O S E     /     A N A T O M Y',24,30,14,ink)
    label('Inside a stride',23,68,36,ink,title)
    label('Left calf   /   Yield',417,44,25,paper,title)
    bar(863,30,1,561,'#ab806d55')
    label('Figure V   ·   1.40 m/s',897,55,28,paper,title)
    label('Frame '+i+'   /   ⅓ speed',898,88,18,muted)
    const vertical=f.left
    label('Left foot',898,141,21,muted)
    label(round(vertical)+' N',1240,141,24,paper,'system-ui','right')
    label('Calf activation',898,182,21,muted)
    label(round(f.fibres[0].activation*100)+'%',1240,182,24,paper,'system-ui','right')
    bar(897,214,344,1,'#ab806d66')
    label('Calf torque   /   N m',898,252,18,muted)
    ;['Motor','Resist','Yield'].forEach((name,j)=>{
      const y=299+j*72,v=values[i][j]
      label(name,897,y,23,colours[j])
      label(v.toFixed(1),1240,y,26,colours[j],'system-ui','right')
      bar(898,y+14,342,5,'#655052')
      bar(898,y+14,342*v/200,5,colours[j])
    })
    const lines=i===59?['Just before toe-off.','Resist has lost all pull.']:
      i===102?['The foot takes weight.','Yield still trails the motor.']:
      ['Same step, same drive.','Only the passive response','to shortening changes.']
    lines.forEach((v,j)=>label(v,897,519+31*j,23,paper,title))
    bar(0,624,w,h-624,'#1c191f')
    label('Left calf torque',36,662,23,paper,title)
    label('Shading marks foot loads of 80 N or more',1244,661,17,muted,'system-ui','right')
    for(let n=first;n<last;n++)if(b.series[n].left>=80)bar(plotX(n),681,plotX(n+1)-plotX(n)+.4,114,'#392c32')
    bar(35,bottom,1210,1,'#b4847055')
    bar(plotX(i)-.8,674,1.6,133,'#ffefccaf')
    colours.forEach((col,j)=>{
      ctx.lineWidth=2.7
      ctx.strokeStyle=col
      ctx.beginPath()
      for(let n=first;n<=last;n++)ctx.lineTo(plotX(n),bottom-.57*values[n][j])
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(plotX(i),bottom-.57*values[i][j],5.3,0,2*PI)
      ctx.fillStyle=col
      ctx.fill()
    })
    return canvas.toDataURL('image/jpeg',.967).split(',')[1]
  }
  return {first,last,draw}
}
