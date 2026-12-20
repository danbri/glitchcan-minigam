import { soleSkin } from './sole-skin.mjs'
import { trial } from './stride.mjs'
import { loopWindow } from './loop.mjs'
import { stage, bindFigure } from './skin.mjs'
import { dissect, landmarks } from './fibre-art.mjs'
import { lineTaper } from '../../src/engine/characters/muscle-volume.js'

const $=key=>document.getElementById(key)
const url=new URL(location.href), query=url.searchParams
const paper=$('paper'), ctx=paper.getContext('2d'), layers=document.createElement('canvas')
const {sin,cos,PI,round,max,min}=Math
const fields=['figure','speed','drive','leg','angle','rate','tendon','fibre','shape']
const colours=['#ffc684','#7ad7d2']
let surface,detail,skin,sole,cast,profile,take,first,last,at=0,angle=52,run=false,epoch=0,token=0

function fail(e){
  run=false
  $('status').hidden=false
  $('status').textContent=e.message+' · Use the MP4 link above for the recorded study.'
}
const embedded=document.getElementById('localFiles')
const archive=embedded&&JSON.parse(embedded.textContent)
async function get(path){
  if(archive){
    if(!archive[path])throw Error('Missing '+path)
    return new Response(Uint8Array.from(atob(archive[path]),c=>c.charCodeAt(0)))
  }
  const r=await fetch(path)
  if(!r.ok)throw Error('Could not load '+path)
  return r
}
function label(str,x,y,colour,size,align='left',face='system-ui'){
  ctx.textAlign=align
  ctx.font=size+'px '+face
  ctx.fillStyle=colour
  ctx.fillText(str,x,y)
}
function line(x,y,x1,y1,stroke,width=1){
  ctx.beginPath()
  ctx.moveTo(x,y)
  ctx.lineTo(x1,y1)
  ctx.strokeStyle=stroke
  ctx.lineWidth=width
  ctx.stroke()
}
const gauge=$('forces'), chart=gauge.getContext('2d')
function readout(frame,w,d){
  if(gauge.width!==round(w*d)||gauge.height!==round(108*d)){
    gauge.width=round(w*d)
    gauge.height=round(108*d)
  }
  chart.setTransform(d,0,0,d,0,0)
  chart.clearRect(0,0,w,108)
  const small=w<670, pad=small?7:18
  const labels=small?['Soleus','Inner','Outer','Ground','Motor','Model']:
    ['Soleus','Medial head','Lateral head','Ground force','Motor torque','Model torque']
  const start=small?26:65, cell=(w-start-pad)/6
  chart.textAlign='center'
  chart.fillStyle='#ded1c5'
  chart.font=(small?10:13)+'px system-ui'
  for(let i=0;i<6;i++)chart.fillText(labels[i],start+(i+.5)*cell,20)
  for(let side=0;side<2;side++){
    const a=frame.calves[side],y=46+side*38
    chart.fillStyle=colours[side]
    chart.font=(small?11:13)+'px system-ui'
    chart.fillText(side?'R':'L',start*.5,y)
    const vals=[...a.branches.map(b=>b.tension),side?frame.right:frame.left,a.motorMoment,a.ankleMoment]
    for(let k=0;k<6;k++){
      const x=start+k*cell
      const length=cell-2*pad*.6
      chart.fillStyle='#4e434a'
      chart.fillRect(x+.6*pad,y+6,length,3)
      chart.fillStyle=colours[side]
      chart.fillRect(x+.6*pad,y+6,length*min(1,vals[k]/(k<4?2000:140)),3)
      chart.fillStyle='#fff4e5'
      chart.font=(small?10:14)+'px system-ui'
      chart.fillText(round(vals[k])+(k>=4?' Nm':' N'),x+cell*.5,y)
    }
  }
}
// Both traces share a scale. Use the same frame-mean support threshold
// as Largest torque gap. The research script also scores each substep.
const plot=$('torque'), pen=plot.getContext('2d'), gutter=31
function torque(w,d){
  const sides=$('leg').value==='both'?[0,1]:[$('leg').value==='left'?0:1]
  const height=35+73*sides.length
  if(plot.width!==round(w*d)||plot.height!==round(height*d)){
    plot.width=round(w*d)
    plot.height=round(height*d)
    plot.style.height=height+'px'
  }
  pen.setTransform(d,0,0,d,0,0)
  pen.clearRect(0,0,w,height)
  const x=i=>gutter+(w-2*gutter)*(i-first)/(last-first)
  const colours=['#ffbc74','#83dace']
  pen.font='12px system-ui'
  pen.textAlign='left'
  for(let i=0;i<2;i++){
    const u=gutter+i*78
    pen.fillStyle=colours[i]
    pen.fillRect(u,15,14,2)
    pen.fillText(i?'Model':'Motor',u+19,20)
  }
  pen.textAlign='right'
  pen.fillStyle='#cdbbad'
  pen.fillText('0–'+take.range+' N m',w-gutter,20)
  sides.forEach((side,row)=>{
    const top=30+row*73,bottom=top+59,key=side?'right':'left'
    pen.fillStyle='#d7c1ab'
    pen.fillText(side?'R':'L',gutter-10,top+34)
    pen.fillStyle='#40363a'
    let start
    for(let i=first;i<=last+1;i++){
      const load=i<=last&&take.series[i][key]>=80
      if(load&&start===undefined)start=i
      if(!load&&start!==undefined){
        pen.fillRect(x(start),top,x(min(i,last))-x(start),bottom-top)
        start=undefined
      }
    }
    pen.lineWidth=1.6
    for(let j=0;j<2;j++){
      pen.beginPath()
      for(let i=first;i<=last;i++){
        const calf=take.series[i].calves[side]
        const value=j?calf.ankleMoment:calf.motorMoment
        pen.lineTo(x(i),bottom-(bottom-top)*value/take.range)
      }
      pen.strokeStyle=colours[j]
      pen.stroke()
    }
    pen.fillStyle='#f4e0c8'
    pen.fillRect(x(at)-.6,top-2,1.2,bottom-top+5)
  })
  $('read').textContent='Frame '+at+'  ·  Shaded steps carry at least 80 N'
}
function draw(){
  if(!take)return
  const w=paper.clientWidth,h=paper.clientHeight,d=min(devicePixelRatio,2)
  if(!w||!h)return
  if(paper.width!==round(w*d)||paper.height!==round(h*d)){
    paper.width=layers.width=round(w*d)
    paper.height=layers.height=round(h*d)
  }
  ctx.setTransform(d,0,0,d,0,0)
  const frame=take.series[at],H=profile.height
  const small=w<620,top=small?36:48,foot=h-(small?78:107)
  const sep=.411*w, a=angle*PI/180, c=cos(a),s=sin(a)
  const turn=[c,0,-s,0,1,0,s,0,c]
  const size=min(foot-top,sep*1.79)
  const zoom=min((foot-top)/.59,(w-sep)/(.56+.14*Math.abs(s)))
  const x1=.5*sep-.025*s*size,x2=(w+sep)*.5-.034*s*zoom
  const paperWash=ctx.createLinearGradient(0,0,0,h)
  paperWash.addColorStop(0,'#faf1db')
  paperWash.addColorStop(1,'#ded0ae')
  ctx.fillStyle=paperWash
  ctx.fillRect(0,0,w,h)
  const shade=ctx.createRadialGradient(x2,foot*.47,w*.03,x2,foot*.47,w*.49)
  shade.addColorStop(0,'#503034')
  shade.addColorStop(1,'#201c26')
  ctx.fillStyle=shade
  ctx.fillRect(sep,0,w-sep,h)
  for(let i=0;i<2;i++){
    const S=i?zoom:size, x=i?x2:x1, left=i?sep:0,right=i?w:sep
    const pale=i?'#ffe6b91c':'#60462724'
    for(let k=0;k*S/(H*10)<foot-top;k++){
      const y=foot-k*S/(H*10)
      line(left,y,right,y,pale,k%5?.5:1)
      line(left,y,left+(k%5?4:10),y,i?'#e6caa178':'#4c382878')
    }
    ctx.save()
    ctx.beginPath()
    ctx.rect(left,0,right-left,h)
    ctx.clip()
    const t=(at-first)/72*(+$('speed').value)
    const distance=(last-first+1)/72*(+$('speed').value)
    const pitch=distance/round(distance/.20)
    for(let k=-6;k<=6;k++){
      const u=x+(k*pitch-t%pitch)*S/H*s
      line(u,foot,u+S*.022*c,foot+6,i?'#d7bda063':'#58351166',1.4)
    }
    for(let side=0;side<2;side++){
      if(i&&$('leg').value!=='both'&&$('leg').value!==(side?'right':'left'))continue
      const {A,T}=landmarks(frame,H,side)
      const u=x+((A.x+T.x)*c+(A.z+T.z)*s)*.5*S/H
      const force=(side?frame.right:frame.left)/(take.report.mass*9.81)
      ctx.save()
      ctx.translate(u,foot)
      ctx.scale(.127*S,.018*S)
      const shadow=ctx.createRadialGradient(0,0,0,0,0,1)
      shadow.addColorStop(0,i?'#0a0608':'#513722')
      shadow.addColorStop(1,'#29170900')
      ctx.globalAlpha=.16+.64*min(1,force)
      ctx.fillStyle=shadow
      ctx.fillRect(-1,-1,2,2)
      ctx.restore()
      if(i&&force>.002){
        const half=min(1.65,force)*S*.047
        line(u-half,foot+7+side*4,u+half,foot+7+side*4,colours[side],3)
      }
    }
    ctx.restore()
  }
  surface.start(turn)
  const m=skin(frame)
  surface.draw(1,m,2*size/w,2*size/h,2*x1/w-1,1-2*foot/h,frame.offset,H,frame.fibres,sole(m,frame))
  detail(frame,take.materials,H,turn,[2*zoom/w/H,2*zoom/h/H,2*x2/w-1,1-2*foot/h],$('leg').value,take.calves,$('shape').value==='matched')
  readout(frame,w,d)
  torque(w,d)
  ctx.drawImage(layers,0,0,w,h)
  const pad=small?10:20, dark='#442d26', light='#fce6c9'
  label(small?'I   Surface':'I     Living surface',pad,small?22:30,dark,small?15:20,'left','Georgia')
  label(small?'II   Muscle & tendon':'II     Muscle & tendon',sep+pad,small?22:30,light,small?15:20,'left','Georgia')
  if(!small){
    const mode=$('drive').selectedOptions[0].text+'   /   '+$('tendon').selectedOptions[0].text
    label(mode.toUpperCase(),w-pad,29,'#ffb77d',12,'right')
  }
  const bottom=foot+24
  line(0,bottom,sep,bottom,'#53372150')
  line(sep,bottom,w,bottom,'#ffcb9350')
  label('Figure '+profile.name,pad,bottom+(small?21:32),dark,small?15:22,'left','Georgia')
  label(round(H*100)+' cm   /   '+$('speed').value+' m/s',pad,bottom+(small?39:56),dark,small?11:14)
  const start=sep+pad,end=w-pad,y0=h-(small?8:13),amp=small?22:38
  for(let j=0;j<2;j++){
    const x=start+j*(end-start)*.49
    const percent=round(100*frame.fibres[j].activation)
    label((j?'R':'L')+' calf  '+percent+'%',x,bottom+(small?16:23),colours[j],small?11:14)
    ctx.beginPath()
    for(let i=first;i<=last;i++)ctx.lineTo(start+(i-first)/(last-first)*(end-start),y0-amp*take.series[i].fibres[j].activation)
    ctx.strokeStyle=colours[j]
    ctx.lineWidth=small?1:1.5
    ctx.stroke()
  }
  const cursor=start+(at-first)/(last-first)*(end-start)
  line(cursor,y0-amp-2,cursor,y0+2,'#fff9ed')
  $('seek').value=at
  $('clock').textContent=((at-first)/72).toFixed(2)+' s · '+at
}
function share(){
  for(const id of fields)query.set(id,id==='angle'?angle:$(id).value)
  query.set('frame',at)
  query.set('play',+run)
  if(!archive)history.replaceState(null,'',url)
}
function play(on){
  run=!!on
  epoch=performance.now()
  $('play').textContent=run?'Pause':'Play'
}
function seek(n){
  play(false)
  at=first+((n-first)%(last-first+1)+last-first+1)%(last-first+1)
  draw()
  share()
}
function tick(time){
  if(run&&take){
    const period=1000/(72*+$('rate').value),steps=Math.floor((time-epoch)/period)
    if(steps>0){
      epoch+=steps*period
      at=first+(at-first+steps)%(last-first+1)
      draw()
    }
  }
  requestAnimationFrame(tick)
}
async function load(n){
  const id=++token
  const next=cast.find(p=>p.name===$('figure').value)
  if(profile!==next){
    const bytes=await (await get('walk/'+next.name+'.bin')).arrayBuffer()
    if(id!==token)return
    surface.install(bytes,next)
    profile=next
    sole=soleSkin(bytes)
    skin=bindFigure(profile,{free:true})
  }
  take=trial(profile,{kg:0,record:true,free:true,compliance:1.35,
    speed:+$('speed').value,contractileFraction:+$('drive').value,achilles:$('tendon').value,
    tensionOnly:$('fibre').value==='yield'})
  ;({first,last}=loopWindow(take.series))
  let peak=0
  for(let i=first;i<=last;i++)for(const c of take.series[i].calves)peak=max(peak,c.motorMoment,c.ankleMoment)
  take.range=max(25,Math.ceil(peak/25)*25)
  $('seek').min=first
  $('seek').max=last
  at=max(first,min(last,n))
  $('status').hidden=true
  epoch=performance.now()
  draw()
  share()
  paper.dataset.tendon=$('tendon').value
  paper.dataset.fibre=$('fibre').value
  paper.dataset.take=[profile.name,$('speed').value,$('drive').value].join('/')
}

function save(){
  const { materials,series,report }=take
  const graph={
    schema:'lucid-goose/walking-tissue/2',source:'lucid-goose/anatomy-graph/0.2',
    units:{length:'m',mass:'kg',time:'s',force:'N'},axes:'actor local, +x left, +y up, +z forward',
    figure:profile.name,height:profile.height,speed:+$('speed').value,frame:at,first,last,hz:72,
    tissues:materials.map((m,i)=>({...m,origin:m.id+'/origin',insertion:m.id+'/insertion',
      controller:m.id,sensor:'length-rate',model:'reduced series tendon'})),
    calfModel:{materials:take.calves,axes:'shin frame about ankle, +x outwards, +y to knee, +z anterior',
      soleusDrawing:{profile:$('shape').value,relativeRadii:$('shape').value==='matched'?lineTaper():undefined},
      paths:take.calves.map(({branches},side)=>{
        const id=materials[side].id
        return branches.map(b=>[id+'/'+b.id+'/origin',id+'/'+b.id+'/wrap',id+'/guide',id+'/insertion'])
      }),
      ankleArm:'dLength/dDorsiflexion',kneeArm:'-dLength/dFlexion',torqueUnit:'N m',
      timing:'calves before last integration, actor nodes on displayed pose, floor reaction averaged over frame'},
    report,
    samples:series.slice(first,last+1).map((f,i)=>{
      const nodes={},legs=[landmarks(f,profile.height,0),landmarks(f,profile.height,1)]
      materials.forEach(({id},k)=>{
        const [a,b]=legs[k%2].lines[k>>1]
        nodes[id+'/origin']=a.toArray()
        nodes[id+'/insertion']=b.toArray()
      })
      f.calves.forEach(({guide,branches},side)=>{
        const {toActor}=legs[side],id=materials[side].id
        nodes[id+'/guide']=toActor(guide).toArray()
        branches.forEach(({origin,wrap},j)=>{
          const name=id+'/'+take.calves[side].branches[j].id
          nodes[name+'/origin']=toActor(origin).toArray()
          nodes[name+'/wrap']=toActor(wrap).toArray()
        })
      })
      return {frame:first+i,nodes,leftN:f.left,rightN:f.right,fibres:f.fibres,calves:f.calves}
    }),
  }
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(graph)],{type:'application/json'}))
  a.download='Lucid-Goose-'+profile.name+'-stride.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}

async function init(){
  cast=await (await get('walk/cast.json')).json()
  for(const p of cast)$('figure').add(new Option(p.name,p.name))
  for(const key of fields){
    if(key==='figure')$('figure').value='Rest'
    const value=query.get(key)
    if(Array.from($(key).options).some(o=>o.value===value))$(key).value=value
    $(key).onchange=()=>{
      if(['speed','figure','drive','tendon','fibre'].includes(key))load(at).catch(fail)
      else{
        if(key==='angle')angle=+$('angle').value
        epoch=performance.now()
        draw()
        share()
      }
    }
  }
  if(query.has('angle')&&Number.isFinite(+query.get('angle')))angle=+query.get('angle')%360
  function angleMenu(){
    const menu=$('angle')
    menu.querySelector('[data-orbit]')?.remove()
    if(!Array.from(menu.options).some(o=>+o.value===angle)){
      const value=new Option(angle+'°',angle)
      value.dataset.orbit=''
      menu.add(value)
    }
    menu.value=String(angle)
  }
  angleMenu()
  surface=stage(layers)
  if(!surface)throw Error('WebGL 2 is unavailable')
  detail=dissect(layers.getContext('webgl2'))
  const initial=query.has('frame')?Math.trunc(+query.get('frame')):40
  const autoplay=query.has('play')?query.get('play')==='1':!matchMedia('(prefers-reduced-motion: reduce)').matches
  await load(Number.isFinite(initial)?initial:40)
  play(autoplay)
  share()
  $('save').onclick=save
  $('example').onclick=()=>{
    play(false)
    const sample={figure:'V',speed:'1.40',drive:'1',leg:'left',tendon:'independent',fibre:'yield'}
    for(const key in sample)$(key).value=sample[key]
    angle=155
    angleMenu()
    load(59).catch(fail)
  }
  const scrub=e=>{
    const box=plot.getBoundingClientRect()
    const t=(e.clientX-box.left-gutter)/(box.width-2*gutter)
    seek(first+round((last-first)*max(0,min(1,t))))
  }
  plot.onpointerdown=e=>{plot.setPointerCapture(e.pointerId);scrub(e)}
  plot.onpointermove=e=>{if(plot.hasPointerCapture(e.pointerId))scrub(e)}
  $('gap').onclick=()=>{
    let peak=-1, target=at
    for(let i=first;i<=last;i++){
      const f=take.series[i]
      for(let side=0;side<2;side++){
        const name=side?'right':'left'
        if(($('leg').value!=='both'&&$('leg').value!==name)||f[name]<80)continue
        const a=f.calves[side],error=Math.abs(a.ankleMoment-a.motorMoment)
        if(error>peak){peak=error;target=i}
      }
    }
    seek(target)
  }
  $('seek').oninput=()=>seek(+$('seek').value)
  $('back').onclick=()=>seek(at-1)
  $('next').onclick=()=>seek(at+1)
  $('play').onclick=()=>{play(!run);share()}
  let drag
  paper.onpointerdown=e=>{
    drag={x:e.clientX,angle}
    paper.setPointerCapture(e.pointerId)
  }
  paper.onpointermove=e=>{
    if(!drag)return
    angle=round(drag.angle+180*(e.clientX-drag.x)/paper.clientWidth)%360
    angleMenu()
    draw()
  }
  paper.onlostpointercapture=()=>{drag=null;share()}
  if(query.has('film'))window.expose=i=>{
    at=first+(i%(last-first+1))
    draw()
    return paper.toDataURL('image/jpeg',.975).split(',')[1]
  }
  new ResizeObserver(draw).observe(paper)
  requestAnimationFrame(tick)
}
init().catch(fail)
