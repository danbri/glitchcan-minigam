import {chapters, frames, fps, offset} from './press-cut.js'

const el = id => document.getElementById(id)
const video = el('film'), slider = el('tick'), canvas = el('plot')
const buttons = [...el('choices').querySelectorAll('button')]
const query = new URLSearchParams(location.search)
const details = {
  reach: ['Right hand', 10, 'The left hand reaches. At the key moment both hands have gone light on the left screen. On the right screen Crumb still has 1,668 N under the right knuckles.'],
  release: ['Left hand', 7, 'The right hand lets go of the parcel at 6 seconds. The left hand loses support for 20 steps in the original take. Extra pressure keeps it above the threshold.'],
  hold: ['Distance to edge', 2, 'All three pads are loaded. Yet the body and parcel together spend 336 ms outside the triangle. With extra pressure that grows to 569 ms.'],
  reserve: ['Right hand', 10, 'The right hand unloads 15 steps sooner. Both hands fall below the threshold for 7 steps, or 9.7 ms. In the original take the centre is already outside the triangle, while that hand still carries weight.']
}
let index = 0, step = 0, rows, clock, requested = -1
let series, low, high
const filmFrame = el('frame')
const last = frames*chapters.length-1
function transport(frame) {
  filmFrame.value=frame
  const time=(frame/fps).toFixed(1)+' / '+(last+1)/fps+' s'
  el('time').textContent=time
  filmFrame.setAttribute('aria-valuetext',time)
}
const format = value => {
  if (value === null) return 'No triangle'
  if (rows[index].scene !== 'hold') return value.toLocaleString('en-GB') + ' N'
  return (Math.abs(value)/100).toFixed(2) + ' mm ' + (value<0?'out':'in')
}

function graph() {
  const w = canvas.clientWidth, h = canvas.clientHeight
  if (!w || !h) return
  if (canvas.width !== 2*w || canvas.height !== 2*h) {
    canvas.width = 2*w
    canvas.height = 2*h
  }
  const g = canvas.getContext('2d')
  g.setTransform(2,0,0,2,0,0)
  g.clearRect(0,0,w,h)
  const x = i => 7 + (w-14)*i/clock
  const y = value => 8 + (h-18)*(high-value)/(high-low)
  const n = step - rows[index].start
  g.lineWidth = 1
  g.strokeStyle = '#375461'
  g.beginPath()
  for (const j of [0,180,360,540,720]) {
    g.moveTo(x(j),0)
    g.lineTo(x(j),h)
  }
  g.moveTo(7,y(0)); g.lineTo(w-7,y(0))
  g.stroke()
  g.strokeStyle = '#ffc37c'
  g.beginPath(); g.moveTo(x(n),0); g.lineTo(x(n),h); g.stroke()
  for (const [k, color] of ['#fff2db','#7bf7d8'].entries()) {
    g.fillStyle = g.strokeStyle = color
    g.lineWidth = 1.8
    g.beginPath()
    const line = series[k]
    for (const [j,v] of line.entries()) {
      if (v===null) continue
      if (j===0 || line[j-1]===null) g.moveTo(x(j),y(v))
      else g.lineTo(x(j),y(v))
    }
    g.stroke()
    if (line[n]!==null) {
      g.beginPath(); g.arc(x(n),y(line[n]),4,0,2*Math.PI); g.fill()
    }
  }
}

function read(i,t) {
  const row = rows[i]
  const [title,field,story] = details[row.scene]
  if (index!==i || !series) {
    index = i
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
    el('quantity').textContent = title
    el('story').textContent = story
    slider.min = row.start
    slider.max = row.start+clock
    series = [row.plain,row.press].map(run=>run.trace.map(a=>a[field]))
    low = Math.min(0,...series.flat())
    high = Math.max(1,...series.flat())
  }
  step = t
  slider.value = step
  const time = (t/clock).toFixed(4)+' s'
  el('clock').textContent = time
  el('plain').textContent = format(series[0][t-row.start])
  el('press').textContent = format(series[1][t-row.start])
  el('prev').disabled = step===row.start
  el('next').disabled = step===row.start+clock
  el('take').textContent = row.top+' m/s · '+row.hz+' Hz · Step '+step+' · Picture at nearest film frame'
  slider.setAttribute('aria-valuetext',time+', '+title+', long shift '+el('plain').textContent+
    ', extra press '+el('press').textContent)
  el('pin').href = 'press.html?scene='+row.scene+'&tick='+step
  graph()
}

function seek(i,t) {
  const row = rows[i]
  if (!Number.isInteger(t) || t<row.start || t>row.start+clock) t = row.focus
  video.pause()
  read(i,t)
  let best = 0, gap = Infinity
  for (let f=0; f<frames; f++) {
    const d = Math.abs(row.start+offset(row,f)-t)
    if (d<gap) {gap=d; best=f}
  }
  requested = (i*frames+best+.25)/fps
  transport(i*frames+best)
  video.currentTime = requested
}
function follow(t) {
  const frame = Math.max(0,Math.min(last,Math.floor(t*fps+1e-5)))
  transport(frame)
  const i = Math.floor(frame/frames)
  read(i,rows[i].start+offset(rows[i],frame%frames))
}
function matrix(id, subset) {
  for (const r of subset) {
    const cell = document.createElement('i')
    cell.className = r.plain.ok ? r.press.ok?'pass':'loss' : r.press.ok?'gain':'fail'
    cell.title = r.top+' m/s · '+(r.side>0?'Left':'Right')+' · '+r.hz+' Hz · '+r.phase+
      ' stride · '+(r.plain.ok?'Pass':'Fail')+' → '+(r.press.ok?'Pass':'Fail')
    el(id).append(cell)
  }
}
async function start() {
  const response = await fetch('ape-press.json')
  if (!response.ok) throw Error('No data')
  const data = await response.json()
  clock = data.clock
  rows = chapters.map(scene=>data.results.find(r=>r.scene===scene))
  matrix('known',data.results.slice(0,data.known))
  matrix('reserve',data.results.slice(data.known))
  buttons.forEach((b,i)=>b.onclick=()=>seek(i,rows[i].focus))
  el('choices').hidden = el('levers').hidden = false
  slider.oninput = ()=>seek(index,Number(slider.value))
  el('prev').onclick = ()=>seek(index,step-1)
  el('next').onclick = ()=>seek(index,step+1)
  el('focus').onclick = ()=>seek(index,rows[index].focus)
  canvas.onclick = e=>{
    const f=(e.clientX-canvas.getBoundingClientRect().left-7)/(canvas.clientWidth-14)
    seek(index,rows[index].start+Math.round(clock*Math.min(1,Math.max(0,f))))
  }
  new ResizeObserver(graph).observe(canvas)
  // Leave a paused subframe selection intact until native playback resumes.
  if (video.requestVideoFrameCallback) {
    const paint = (_,m)=>{
      if (!video.paused) follow(m.mediaTime)
      video.requestVideoFrameCallback(paint)
    }
    video.requestVideoFrameCallback(paint)
  } else video.ontimeupdate=()=>{if (!video.paused) follow(video.currentTime)}
  video.onseeked=()=>{
    if (video.paused && Math.abs(video.currentTime-requested)>.001) follow(video.currentTime)
  }
  video.onplay=()=>{
    requested=-1
    el('play').textContent='Pause'
  }
  video.onpause=()=>{el('play').textContent='Play'}
  video.onended=()=>follow(video.duration)
  // Native controls cover the force labels on a paused frame. Move the
  // same operations underneath, retaining native playback in full screen.
  el('play').onclick=video.onclick=async()=>{
    if (document.fullscreenElement===video) return
    if (!video.paused) return video.pause()
    try { await video.play() } catch { video.controls=true }
  }
  filmFrame.max=last
  filmFrame.oninput=()=>{
    video.pause()
    requested=(Number(filmFrame.value)+.25)/fps
    follow(requested)
    video.currentTime=requested
  }
  el('full').onclick=async()=>{
    video.controls=true
    try {
      if (document.fullscreenEnabled) await video.requestFullscreen()
      else video.webkitEnterFullscreen()
    } catch { video.controls=true }
  }
  el('full').hidden=!document.fullscreenEnabled && !video.webkitEnterFullscreen
  document.addEventListener('fullscreenchange',()=>{video.controls=document.fullscreenElement===video})
  video.addEventListener('webkitendfullscreen',()=>{video.controls=false})
  const i = Math.max(0,chapters.indexOf(query.get('scene')))
  if (!video.paused) follow(video.currentTime)
  else seek(i,query.get('tick') ? Number(query.get('tick')) : rows[i].focus)
  el('playback').hidden=false
  video.controls=false
  video.dataset.transport='external'
}
start().catch(()=>{
  el('levers').hidden=true
  el('choices').hidden=true
  video.controls=true
  el('playback').hidden=true
  el('guide').append(' The force data could not load. You can still play or save the film.')
})
