const el=id=>document.getElementById(id)
const takes=[...document.querySelectorAll('[data-take]')]
const shots=[...document.querySelectorAll('.steps button')]
const query=new URLSearchParams(location.search)
let id=query.get('take')==='original'?'original':'both'
let index=/^[0-5]$/.test(query.get('pose'))?Number(query.get('pose')):4
const labels={foreL:'Left hand',foreR:'Right hand',hindL:'Left foot',hindR:'Right foot'}
const weight=355*9.81
const button=el('turn'), canvas=el('display'), image=el('still'), orbit=el('orbit'), tilt=el('tilt')
const defaultHint=el('status').textContent
let data, pose, draw, painting=false, dirty=false, live=false
const number=x=>Math.round(x).toLocaleString('en-GB')
const sum=values=>values.reduce((a,b)=>a+b,0)
const total=row=>sum(row.map(p=>p.n))
const lift=p=>p.n>.01*weight

function chart(){
  const g=el('chart'), ctx=g.getContext('2d')
  const w=g.clientWidth,h=g.clientHeight
  g.width=w*2;g.height=h*2
  ctx.scale(2,2)
  const x=t=>44+(w-65)*t/216, y=n=>h-29-(h-63)*n/9000
  ctx.font='13px monospace'
  ctx.lineWidth=1
  for (const n of [0,3000,6000,9000]){
    ctx.fillStyle='#aec9c7'
    ctx.fillText(n/1000+' kN',0,y(n)+4)
    ctx.fillStyle='#344e56'
    ctx.fillRect(x(0),y(n),x(216)-x(0),1)
  }
  for (const t of [0,72,144,216]) {
    ctx.fillStyle='#aec9c7'
    ctx.fillText(Math.round(t/0.72)+' ms',x(t)-(t?25:0),h-6)
  }
  const tick=71
  ctx.fillStyle='#e9e0c8'
  ctx.fillRect(x(tick),y(9000),1,y(0)-y(9000))
  for(const [k,color,label,offset] of [['original','#ffc483','Original',0],['both','#7af1cd','Ease in',115]]){
    const samples=data[k].trace.force
    ctx.fillStyle=ctx.strokeStyle=color
    ctx.fillRect(44+offset,10,16,3)
    ctx.fillText(label,66+offset,16)
    ctx.beginPath()
    ctx.lineWidth=id===k?2.6:1.6
    samples.forEach((v,i)=>ctx.lineTo(x(i),y(sum(v))))
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(x(tick),y(sum(samples[tick])),4.5,0,2*Math.PI)
    ctx.fill()
  }
}

function show(){
  const r=data[id]
  pose=r.trace.poses[index]
  const isStop=pose.event==='stop', t=pose.tick/720
  const caption=[
    'The belt has stopped. Both controllers start with load on the same diagonal pair.',
    id==='original'?'The pads are close to the floor but all four reactions have fallen to zero.':
      'The left foot and right hand still carry weight as the other two pads settle.',
    id==='original'?'Both hands are unloaded. The feet alone carry the reaction.':
      'The left hand carries weight while the right hand rises.',
    'The grip closes. The parcel begins to pull on the right hand.',
    'The left hand and both feet support the body and the parcel.',
    'The parcel has landed. The right hand stays up after release.'
  ]
  shots.forEach((b,n)=>b.setAttribute('aria-pressed',n===index))
  takes.forEach(b=>b.setAttribute('aria-pressed',b.dataset.take===id))
  const file='plate-'+id+'-'+index+'.jpg'
  image.src=file
  image.alt='Crumb, '+(id==='both'?'revised':'original')+' transfer. '+caption[index]
  el('download').href=file
  el('time').textContent=(isStop?(1000*t).toFixed(1)+' ms after stop':
    t.toFixed(2)+' s into reach · '+(t+r.delay).toFixed(2)+' s after stop')
  el('total').textContent=number(total(pose.pads))+' N'
  const supports=pose.pads.filter(lift).length
  el('loaded').textContent=supports+' loaded pads'
  el('caption').textContent=caption[index]
  el('weight').textContent=pose.parcel?number(pose.parcel.force)+' N grip · '+pose.parcel.state:''
  const pads=el('pads')
  pads.replaceChildren()
  for(const name of Object.keys(labels)){
    const p=pose.pads.find(q=>q.name===name)
    const part=document.createElement('div')
    part.className=lift(p)?'pad':'pad off'
    part.innerHTML='<span class="label">'+labels[name]+'</span><b>'+number(p.n)+' N</b><div class="rail"><div class="fill"></div></div>'
    part.querySelector('.fill').style.width=Math.min(100,100*p.n/weight)+'%'
    pads.append(part)
  }
  const link='plate.html?take='+id+'&pose='+index
  el('pin').href=link
  chart()
  refresh()
}

// Render only on demand. A browser with a slow device can skip intermediate
// drag positions. Send at most one field job to the GPU at a time.
function flat(){
  live=false
  canvas.hidden=el('camera').hidden=el('angle').hidden=true
  image.hidden=button.hidden=false
  el('status').textContent=defaultHint
  button.disabled=false
  button.textContent='Turn in 3D'
}
function fail(){
  flat()
  button.hidden=true
  el('status').textContent='3D needs WebGPU. The twelve studio views and their measurements remain available.'
}
async function refresh(){
  if(!live)return
  dirty=true
  if(painting)return
  painting=true
  canvas.setAttribute('aria-busy','true')
  try{
    while(dirty && live){
      dirty=false
      await draw(pose,+orbit.value,+tilt.value,el('detail').value)
    }
    if(live){
      button.hidden=image.hidden=true
      el('angle').hidden=canvas.hidden=el('camera').hidden=false
      el('status').textContent=defaultHint
    }
  }catch{fail()}
  finally{painting=false;canvas.removeAttribute('aria-busy')}
}
button.onclick=async()=>{
  button.disabled=true
  button.textContent='Opening 3D…'
  el('status').textContent='Preparing the field renderer. The stills stay available while it loads.'
  try{
    const {openPlate}=await import('./room.js')
    draw??=await openPlate(canvas,fail)
    live=true
    await refresh()
  }catch{fail()}
}
el('flat').onclick=flat
el('detail').onchange=orbit.oninput=tilt.oninput=refresh
let drag
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId)
  drag=[e.clientX,e.clientY,+orbit.value,+tilt.value]
}
canvas.onpointermove=e=>{
  if(!drag || !canvas.hasPointerCapture(e.pointerId))return
  orbit.value=((drag[2]+(drag[0]-e.clientX)*270/canvas.clientWidth+540)%360)-180
  tilt.value=drag[3]+(e.clientY-drag[1])*120/canvas.clientHeight
  refresh()
}
canvas.onlostpointercapture=()=>{drag=null}
function mount(rows){
  data=Object.fromEntries(rows.filter(r=>r.trace).map(r=>[r.id,r]))
  for(const [key,name] of [['original','Original'],['still','Wait for balance'],['ease','Ease angles'],['both','Both']]){
    const batch=rows.filter(r=>r.id===key && [1.3,1.5,1.7,1.9].includes(r.top))
    const tr=el('results').insertRow()
    for(const v of [name,batch.filter(r=>r.ok).length,batch.filter(r=>r.low).length,
      Math.max(...batch.map(r=>r.max)).toFixed(2)+'×',Math.round(1000*sum(batch.map(r=>r.delay))/batch.length)+' ms'])
      tr.insertCell().textContent=v
  }
  takes.forEach(b=>b.onclick=()=>{id=b.dataset.take;show()})
  shots.forEach((b,n)=>b.onclick=()=>{index=n;show()})
  window.addEventListener('resize',chart)
  show()
  if(navigator.gpu)button.disabled=false
  else fail()
}
fetch('ape-handover.json').then(r=>r.json()).then(mount).catch(()=>{
  el('status').textContent='Measurements unavailable. Reload this page or open the arm study.'
})
