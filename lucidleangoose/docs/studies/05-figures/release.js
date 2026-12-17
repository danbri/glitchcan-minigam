// The centre and force come from the contact sample, after the last control decision.
const el = id => document.getElementById(id)
const stop = el('stop'), rule = el('rule'), tick = el('tick')
const ids = [...rule.options].map(o=>o.value)
const marks = ['free','lost','go']
const query = new URLSearchParams(location.search)
const ms = n => (n/0.72).toFixed(1)+' ms'
const green='#7af1cd', amber='#ffc483', dim='#afcaca'
const key = r => r.top===2 ? 'fast' : r.hz===60 ? 'slow' : 'left'
const px = (x,z) => [170-x*.24,172-z*.24]
const stretch=el('stretch')
let selected, rows, shifts
const windowTicks = () => tick.min==='0' ? selected.trace.ticks : selected.trace.late
const otherLoaded = t => !!(t[13] & (selected.side>0?4:2))

function footprint(t) {
  const [,,,,margin,x,z] = t, mask=t[13]
  const node=(dot,p)=>{
    dot.setAttribute('cx',p[0])
    dot.setAttribute('cy',p[1])
  }
  const points = [7,9,11].map(i=>px(t[i],t[i+1]))
  const hull=el('footprint')
  hull.setAttribute('points',points.join(' '))
  const colour = margin!==null && margin>=0 ? green : amber
  hull.setAttribute('stroke',mask===7?colour:'none')
  hull.setAttribute('fill',mask===7?colour+'22':'none')
  Array.from(el('nodes').children).forEach((dot,i)=>{
    node(dot,points[i])
    dot.setAttribute('stroke',colour)
    dot.setAttribute('fill',mask&(1<<i)?colour:'#102d36')
  })
  node(el('centre'),px(x,z))
  const message = margin===null ? 'Incomplete support' : margin===0 ? 'On the edge' :
    Math.abs(margin)+' mm '+(margin>0?'inside':'outside')
  el('edge').textContent=message
  el('map').setAttribute('aria-label','Support viewed from above. '+message)
}

function timeline() {
  const canvas=el('strip'), ctx=canvas.getContext('2d')
  const w=canvas.clientWidth, h=canvas.clientHeight
  canvas.width=2*w
  canvas.height=2*h
  ctx.scale(2,2)
  const start=8,end=w-8,x=i=>start+(end-start)*i/360
  ctx.font='14px system-ui'
  const samples=windowTicks(), n=Number(tick.value)-Number(tick.min)
  for (const [index,label,colour] of [[3,'Other hand loaded',green],[2,'Reaching hand loaded',green],[1,'Contact flag',amber],[0,'Reach command','#b1a4ff']]) {
    const top=(3-index)*42+15
    const active=t=>index===3?otherLoaded(t):t[index]
    ctx.fillStyle=dim
    ctx.fillText(label,0,top)
    ctx.fillStyle=active(samples[n])?colour:dim
    ctx.textAlign='right'
    ctx.fillText(active(samples[n])?'On':'Off',w,top)
    ctx.textAlign='left'
    ctx.fillStyle='#234550'
    ctx.fillRect(start,top+9,end-start,11)
    ctx.fillStyle=colour
    let a=null
    for(let i=0;i<=samples.length;i++){
      if(samples[i] && active(samples[i])) a??=i
      else if(a!==null) {
        ctx.fillRect(x(a),top+9,Math.max(1,x(Math.min(360,i))-x(a)),11)
        a=null
      }
    }
    ctx.fillStyle='#fff4d7'
    ctx.fillRect(x(n)-1,top+5,2,19)
  }
}

function seek(i) {
  const start=i>=1620?1620:0
  tick.min=start
  tick.max=start+360
  tick.value=i
  el('first').setAttribute('aria-pressed',start===0)
  el('late').setAttribute('aria-pressed',start!==0)
  draw()
}
function draw(){
  const i=Number(tick.value), t=windowTicks()[i-Number(tick.min)]
  el('clock').textContent=ms(i)
  el('hand').textContent=(selected.side>0?'Left':'Right')+' hand · '+t[3].toLocaleString('en-GB')+' N'
  tick.setAttribute('aria-valuetext',ms(i)+', '+t[3]+' N, '+(t[1]?'contact flag on':'contact flag off')+
    (t[0]?', reaching':', waiting')+(otherLoaded(t)?', other hand loaded':', other hand unloaded'))
  for (const m of marks) el(m).setAttribute('aria-pressed',selected[m]===i)
  footprint(t)
  timeline()
  el('moment').href='plate.html?stop='+stop.value+'&rule='+rule.value+'&tick='+i+(stretch.checked?'&shift=long':'')+'#release'
}
function choose(){
  selected=rows.find(r=>r.trace && r.id===rule.value && key(r)===stop.value)
  el('shift').hidden=rule.value!=='both' || !shifts
  if(el('shift').hidden) stretch.checked=false
  if(stretch.checked){
    const later=shifts.find(r=>r.late && key(r)===stop.value)
    selected={...selected,...later,trace:{...selected.trace,late:later.late},
      doubleLoss:later.gaps.reduce((sum,[a,b])=>sum+b-a,0)}
  }
  const r=selected
  el('plan').setAttribute('points',r.trace.target.map(([x,z])=>px(x*1000,z*1000)).join(' '))
  for (const m of marks){
    const b=el(m)
    b.querySelector('b').textContent=r[m]===null?'—':ms(r[m])
    b.disabled=r[m]===null||r[m]>360
    b.onclick=()=>seek(r[m])
  }
  for(const tr of el('policy').rows)tr.classList.toggle('active',tr.dataset.id===rule.value)
  const lag = r.go-r.free
  const order = lag===0 ? 'The load drops at the reach command.' :
    'The load drops '+ms(Math.abs(lag))+(lag>0?' before':' after')+' the reach command.'
  let outcome = r.ok ? 'The complete lift passes.' : 'The lift fails the support test.'
  if(r.bad[1])outcome+=' The hold fails on '+r.bad[1].toLocaleString('en-GB')+' of 2,160 samples.'
  else if(r.doubleLoss)outcome+=' Both hands are below the load threshold for a total of '+ms(r.doubleLoss)+' during the three-second approach.'
  el('diagnosis').textContent=order+' '+outcome
  const gap=el('gap')
  gap.replaceChildren()
  for (const [start,end] of r.gaps){
    if (start>360 && start<1620 || start>1980)continue
    const jump=document.createElement('button')
    jump.textContent='Both hands unloaded · '+ms(start)+'–'+ms(end)
    jump.onclick=()=>seek(start)
    gap.append(jump)
  }
  seek(Number(tick.value))
}
async function open(){
  try {
    const [response,timings]=await Promise.all([fetch('ape-release.json'),
      fetch('ape-shift.json').then(r=>r.ok?r.json():null).catch(()=>null)])
    if(!response.ok) throw Error('No release data')
    rows=await response.json()
    shifts=timings?.results.filter(r=>r.timing==='long')
    if(shifts) {
      const total=shifts.filter(r=>r.ok).length
      el('timingResult').textContent='With the longer shift and both tests, '+total+' of '+shifts.length+
        ' lifts passed. We tried three timings on the seven failures. The longest recovered four. When we replayed the other 161 stops, two failed at 1.55 m/s.'
    } else el('shiftNote').hidden=true
    for(const o of [...rule.options]){
      const set=rows.filter(r=>r.id===o.value)
      const tr=el('policy').insertRow()
      tr.dataset.id=o.value
      const count=(a,b)=>set.slice(a,b).filter(r=>r.ok).length
      for(const v of [o.text,count(0,72),count(72,120),count(120,168),set.filter(r=>r.free<r.go).length])
        tr.insertCell().textContent=v
    }
    if([...stop.options].some(o=>o.value===query.get('stop')))stop.value=query.get('stop')
    if(ids.includes(query.get('rule')))rule.value=query.get('rule')
    const wanted=Number(query.get('tick'))
    stretch.checked=query.get('shift')==='long'
    stretch.onchange=()=>{
      const i=Number(tick.value)
      choose()
      if(i<=360)seek(stop.value==='fast'?1764:1800)
    }
    el('first').onclick=()=>seek(selected.free)
    el('late').onclick=()=>seek(selected.gaps.find(([i])=>i>=1620 && i<=1980)?.[0]??1800)
    tick.oninput=draw
    stop.onchange=rule.onchange=choose
    el('instrument').hidden=false
    choose()
    if(query.has('tick') && Number.isInteger(wanted) &&
      ((wanted>=0 && wanted<=360) || (wanted>=1620 && wanted<=1980)))seek(wanted)
    el('pending').hidden=true
    if(location.hash==='#release' && el('release').getBoundingClientRect().top>12)el('release').scrollIntoView()
    window.addEventListener('resize',timeline)
  }catch{
    el('instrument').hidden=true
    el('pending').textContent='The hand measurements could not load. Reload to try again.'
  }
}
if (location.hash==='#release' || !('IntersectionObserver' in window)) open()
else {
  const observer = new IntersectionObserver(entries=>{
    if(entries.some(e=>e.isIntersecting)){observer.disconnect();open()}
  },{rootMargin:'250px'})
  observer.observe(el('release'))
}
