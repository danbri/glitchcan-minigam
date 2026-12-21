import {streetCast as cast} from './heath-presets.mjs'
import {plaza} from '../src/engine/characters/heath-plaza.js'
import {stateFloats,armsStart} from '../src/engine/characters/reflex-balance.js'
import {regionIds,regionDepths} from '../src/engine/characters/reflex-tissue.js'
import {drawStride} from './heath-visibility.mjs'
import {places,nearestPlace,market,purposes,services} from './heath-places.mjs'

export const names=cast.map(p=>p.source?p.id:p.name)
const field=(d,group,i)=>d.subarray(4*(plaza[group]+i),4*(plaza[group]+i+1))
const roles=['Walking','To the Tube','Descending','Ascending','Crossing the square','At rest','Meeting a friend','Stopping','Browsing','On shift','At the till','Returning to a till']
const point=(x,z)=>x.toFixed(1)+' / '+z.toFixed(1)+' m'
const rate=v=>Math.round(v*100)+'%'
const mapLink='https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/'

// These labels describe the same assignments as initialPlaza. Everything
// that changes (including whom they attend to) comes from a GPU snapshot.
function assignment(i,titan,party,names){
  if(i>=12)return (i%2?'Prepare orders':'Serve customers')+' at '+
    (titan?['Noodles','Fruit']:['Quay Coffee','Wharf Gifts'])[Math.floor((i-12)/2)]
  if(i===2||i===6)return 'Stay at the café with '+names[i===2?6:2]+'. Take turns gesturing.'
  if(i===3)return 'Meet Jules, pause, then walk on.'
  if(i===8)return titan?'Browse cloth and meet Ruth.':'Wait on the bench for Ruth.'
  if(titan)return 'Keep travelling until a suitable counter is free.'
  if(i===11)return 'Shop for gifts. Ride the Tube and alternate tills on return.'
  if(i===5)return 'Present the phone at Quay Coffee. Leave after 8.7 s if clear.'
  if((i===10&&party>=2)||(i===7&&party>=3)||(i===9&&party>=4))
    return 'Join Anya for coffee. '+(i===10?'Follow her into the plaza.':'Then head for the station.')
  return i===10?'Walk across the plaza.':'Take the down lane. Return on the up lane and cross the square.'
}

export function describePerson(d,i,titan,party,look,b,people=cast,labels=names){
  const p=people[i],list=places[titan?'titan':'wharf']
  const [x,z]=field(d,'people',i),[job,dwell,,visit]=field(d,'jobs',i)
  const [,gx,gz]=field(d,'paths',i)
  const [peer,risk,gull,event]=field(d,'report',i)
  const [support,gesture,,floor]=field(d,'activity',i)
  const [yaw,,,room]=field(d,'social',i)
  const [need,slot,wait,visits]=field(d,'agendas',i)
  const closed=d[4*plaza.access]>0
  const site=nearestPlace(list,x,z)
  const desk=Number(i>=14)
  const till=job===11?nearestPlace(list,gx,gz):list.find(p=>p.id===(i===11&&visit===0?'gifts':'coffee'))
  const target=job===1||job===2?'Station entrance':job===3?'Station exit':
    job===5||job===9?site.name:job===6?'Jules':job===10||job===11?till.name:
    slot?market[slot-1].name:job===7&&i===3?'Jules':job===7||job===8?nearestPlace(list,gx,gz).name:point(gx,gz)
  const stimulus=gull>.12?'Gull nearby':peer>=0?labels[peer]:'No social target'
  const reply=['','Waiting for a clear tread','Yielding before stepping','Phone within range','Scan accepted','Steering round the café'][event]
  const action=reply||((job===2||job===3)?'Riding a moving tread':support>0?'Seated':
    support===0?'Standing':risk>.38?'Slowing for another person':'Walking')
  const now=[
    ['Task',roles[job]+' · '+target],
    ['Response',action],
    ['Attention',stimulus+' · '+Math.round(yaw*180/Math.PI)+'°'],
    ['Closest site',site.name+' · '+site.use],
    ['Position X / Z',floor< -5?'Below the station':point(x,z)]
  ]
  if(!titan&&(job===9||job===10||job===11)){
    const k=job===9?desk:Number(till.id==='gifts')
    const [,since,paid,count]=field(d,'orders',k)
    now.push(['Till',paid?'Scan accepted':Math.round(since*1000)+' ms in range · '+count+' scans'])
  }
  const plan=[
    ['Assigned',assignment(i,titan,party,labels)],
    ['Timed',job===9?'Service gestures':job===5?'Gesture and response rhythm':
      (job===10||job===7)?dwell.toFixed(1)+' s until next decision':'Stride rhythm and destination sequence'],
    ['Steering',rate(risk)+' conflict signal · '+rate(room)+' pace input'],
    ['Motion cue',gesture.toFixed(2)+' arm request'],
    ['Map',list.map(site=>site.name).join(' · ')]
  ]
  if(need){
    const purpose=purposes[need]
    const options=market.filter(p=>services[need].includes(p.id)).map(p=>{
      const j=market.indexOf(p)+1
      if(j===1&&closed)return p.name+' closed'
      const booked=cast.findIndex((_,k)=>field(d,'agendas',k)[1]===j)
      if(booked>=0)return p.name+' · '+labels[booked]
      const nearby=cast.slice(0,12).some((_,k)=>{
        const [u,v]=field(d,'people',k)
        return k!==i&&Math.hypot(u-p.x,v-p.z)<1.35
      })
      return p.name+(nearby?' busy':' available')
    })
    const next=slot?'Reserved '+market[slot-1].name:'Check openings in '+wait.toFixed(1)+' s'
    plan.splice(0,1,['Goal',purpose],['Choice',next],['Options',options.join(' / ')],['Visits',String(visits)+' finished'])
    now.unshift(['Goal',purpose+' · '+next])
  }
  const body=[['Profile',p.kg+' kg · '+p.form+' mesh · '+look],
    ['Motor goals',p.pace.toFixed(3)+'× pace · '+p.swing.toFixed(2)+'× arm swing']]
  if(b){
    const load=l=>Math.round(b[l+32]+b[l+33])
    body.push(['Foot load','L '+load(stateFloats)+' N · R '+load(0)+' N'],
      ['Forward speed',b[31].toFixed(2)+' m/s relative to support'],
      ['Hip height',b[45].toFixed(3)+' m'],
      ['Right knee',b[62].toFixed(1)+' N·m muscle moment'])
  }
  body.push(['Tissue depth',regionIds.map((id,k)=>id+' '+(1000*regionDepths[k]*p.depth[id]).toFixed(1)).join(' · ')+' mm'],
    ['Source',p.form+' atlas · '+(p.source||p.id)+' · face '+(p.face??i)])
  if(b?.[11])now.unshift(['Balance','Lost support · simulation stopped'])
  return {now,plan,body}
}

// Project a conservative torso segment in CSS pixels. The picker can be
// ambiguous at silhouettes, so the full roster always remains selectable.
export function project(d,i,w,h){
  const [x,z]=field(d,'people',i),[seat,,,ground]=field(d,'activity',i)
  const dx=x-d[0],dz=z-d[2]
  if(ground< -5)return null
  const at=y=>{
    const dy=y+ground-d[1],dot=k=>dx*d[k]+dy*d[k+1]+dz*d[k+2]
    const depth=dot(12)
    return {x:w*.5*(1+dot(4)*d[7]/depth),y:h*.5*(1-dot(8)*d[11]/depth),depth}
  }
  const top=at((seat>0?1.47:1.83)+cast[i].shape[0]*.001),base=at(seat>0?.34:.16)
  if(top.depth<.15||base.depth<.15)return null
  return {top,base,r:Math.max(14,.14*h*d[11]/top.depth)}
}
export function pick(d,x,y,w,h){
  let best=Infinity,chosen=-1
  for(let i=0;i<cast.length;i++){
    const seg=project(d,i,w,h)
    if(!seg)continue
    const {top:a,base:b,r}=seg,dx=b.x-a.x,dy=b.y-a.y
    const t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/Math.max(1,dx*dx+dy*dy)))
    const miss=Math.hypot(x-a.x-dx*t,y-a.y-dy*t)/r
    const cost=miss+.025*a.depth
    if(miss<=1&&cost<best){best=cost;chosen=i}
  }
  return chosen
}


// Use the live state, never a second copy of the planner. No mapping while
// closed. At most one small asynchronous read is in flight while inspecting.
export function inspector({device,canvas,city,crowd,visible,current,invalidate,locate,cable}){
  const roster=crowd.map(c=>c.p)
  const names=roster.map(p=>p.source?p.id:p.name)
  const el=id=>document.getElementById(id)
  const drawer=el('inspector'),marker=el('marker'),menu=el('person'),grid=el('readings')
  const tabs=Array.from(drawer.querySelectorAll('[data-page]'))
  names.forEach((name,i)=>menu.add(new Option(name,String(i))))
  const argsOffset=plaza.size*16,bodyOffset=argsOffset+drawStride*cast.length
  const buffer=device.createBuffer({size:bodyOffset+8*stateFloats,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
  const params=new URLSearchParams(location.search)
  let selected=-1,page='now',tap=null,pending=false,next=0,epoch=0,snapshot=null
  const stats=params.get('stats')==='1'
  function select(i){
    selected=i;menu.value=String(i);marker.hidden=true;drawer.hidden=i<0
    el('roster').setAttribute('aria-expanded',String(i>=0))
    const url=new URL(location.href)
    if(i>=0)url.searchParams.set('person',roster[i].id.toLowerCase())
    else url.searchParams.delete('person')
    history.replaceState(null,'',url)
    grid.replaceChildren();drawer.scrollTop=0
    snapshot=null;tap=null;refresh()
  }
  function refresh(){next=0;epoch++;invalidate()}
  function update(){
    if(!snapshot||selected<0)return
    const {data,body,triangles,models,shadows}=snapshot
    const {titan,party,look,arm}=current(selected)
    const rows=describePerson(data,selected,titan,party,look,body,roster,names)[page]
    if(arm&&page==='body'){
      const flexion=-body[(arm<0?stateFloats:0)+armsStart+1]*180/Math.PI
      rows.splice(1,0,[arm<0?'Left elbow':'Right elbow',Math.round(flexion)+'° · AVBD muscle pair at 120 Hz'])
    }
    const seg=project(data,selected,canvas.clientWidth,canvas.clientHeight)
    if(seg&&canvas.clientWidth>690){
      const x=seg.top.x
      if(x>canvas.clientWidth-330)drawer.classList.add('left')
      else if(x<330)drawer.classList.remove('left')
    }
    marker.hidden=!seg||seg.top.x<0||seg.top.y<20||seg.top.x>canvas.clientWidth||seg.top.y>canvas.clientHeight
    if(!marker.hidden){
      marker.textContent=names[selected]
      marker.style.left=seg.top.x+'px';marker.style.top=seg.top.y+'px'
    }
    if(grid.children.length!==2*rows.length){
      grid.replaceChildren()
      for(const row of rows)grid.append(document.createElement('dt'),document.createElement('dd'))
    }
    rows.flat().forEach((value,i)=>{
      if(grid.children[i].textContent!==value)grid.children[i].textContent=value
    })
    el('work').textContent=models+' visible draws · '+shadows+' shadow draws · '+Math.round(triangles/1000)+'k triangles total'
    const strip=field(data,'strip',0),raised=strip[2]!==0||strip[3]!==0
    el('cable').hidden=page!=='body'
    el('cable').disabled=!raised&&field(data,'activity',selected)[0]>=0
    el('cable').textContent=raised?'Remove 32 mm ramp':'Place cable ramp ahead'
    el('find').disabled=field(data,'activity',selected)[3]< -5
  }
  el('cable').onclick=()=>{
    if(!snapshot)return
    const strip=field(snapshot.data,'strip',0)
    cable(selected,strip[2]!==0||strip[3]!==0)
  }
  menu.onchange=()=>select(+menu.value)
  el('find').onclick=()=>{
    if(!snapshot||selected<0)return
    const [x,z]=field(snapshot.data,'people',selected)
    const [seat,,,ground]=field(snapshot.data,'activity',selected)
    if(ground>=-5){locate(x,z,ground+(seat>0?.68:1));refresh()}
  }
  el('close').onclick=()=>select(-1)
  el('roster').onclick=()=>{
    const {titan,view}=current(0)
    select(selected>=0?-1:({coffee:5,gifts:11,cafe:2,entrance:titan?11:0}[view]??0))
  }
  for(const tab of tabs)tab.onclick=()=>{
    page=tab.dataset.page
    for(const t of tabs)t.setAttribute('aria-pressed',String(t===tab))
    el('basis').textContent={
      now:'The GPU reports an attention target. Eye direction can lag.',
      plan:'Goals and gestures are assigned. Open counters, neighbours and space to land affect decisions.',
      body:'Stance runs at 240 Hz. Tissue depth and clothing are preset.'
    }[page]
    update()
  }
  el('source').href=mapLink+'docs/people-body/heath-human.md#inside-a-person'
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&selected>=0)select(-1)})
  const initial=cast.findIndex((_,i)=>roster[i].id.toLowerCase()===params.get('person')?.toLowerCase())
  if(initial>=0)select(initial)
  return {
    refresh,
    tap(x,y){tap=[x,y];refresh()},
    encode(enc,now,force){
      if(pending||(!tap&&selected<0&&!stats)||(!force&&now<next))return
      const id=selected,rev=epoch
      pending=true;next=now+200
      enc.copyBufferToBuffer(city,0,buffer,0,argsOffset)
      enc.copyBufferToBuffer(visible.args,0,buffer,argsOffset,bodyOffset-argsOffset)
      if(id>=0)enc.copyBufferToBuffer(crowd[id].world.bodies,0,buffer,bodyOffset,8*stateFloats)
      return async()=>{
        try{
          await buffer.mapAsync(GPUMapMode.READ)
          if(rev!==epoch){invalidate();return}
          const range=buffer.getMappedRange()
          const data=new Float32Array(range,0,plaza.size*4).slice()
          const args=new Uint32Array(range,argsOffset,cast.length*10)
          let models=0,shadows=0,triangles=Number(canvas.dataset.triangles)*2
          for(let j=0;j<args.length;j+=10){
            models+=args[j+1];shadows+=args[j+6]
            triangles-=(2-args[j+1]-args[j+6])*args[j]/3
          }
          canvas.dataset.submitted=triangles;canvas.dataset.models=models;canvas.dataset.shadows=shadows
          if(tap){
            const i=pick(data,...tap,canvas.clientWidth,canvas.clientHeight)
            tap=null
            if(i>=0&&i!==id){select(i);return}
          }
          if(id<0)return
          snapshot={data,models,shadows,triangles,body:new Float32Array(range,bodyOffset,2*stateFloats).slice()}
          update()
        }finally{
          if(buffer.mapState==='mapped')buffer.unmap()
          pending=false
        }
      }
    }
  }
}
