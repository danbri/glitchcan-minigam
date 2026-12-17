import { illustrate } from './drive-plate.js'

const el = id => document.getElementById(id)
const left = el('left'), right = el('right'), play = el('play'), frame = el('frame')
const chart = el('chart'), query = new URLSearchParams(location.search)
const colours = ['#ffbf72', '#8ee7cd']
const cm = m => Math.max(0, Math.round(100 * m))
function drawChart(takes, tick, stop) {
  const width = chart.clientWidth, height = chart.clientHeight
  const small = width < 720
  const ctx = chart.getContext('2d')
  chart.width = 2 * width
  chart.height = 2 * height
  ctx.scale(2,2)
  const base = height-15, top = 17
  const x = i => 5+(width-10)*i/239, y = h => base-(base-top)*Math.max(0,h)/.72
  ctx.fillStyle = '#112d38'
  ctx.fillRect(x(stop),top,width-x(stop)-5,base-top)
  ctx.font = (small?'11':'13') + 'px monospace'
  ctx.fillStyle = '#a1bcbe'
  ctx.fillText('BELT STOPS',x(stop)+6,13)
  ctx.fillText('70 cm',5,13)
  ctx.fillText('0 cm',5,height-2)
  ctx.fillRect(x(stop),7,1,height-19)
  ctx.fillRect(5,base,width-10,.7)
  for (const i of [0,1]) {
    const take = takes[i]
    ctx.strokeStyle = colours[i]
    ctx.lineWidth = small?1.65:2.6
    ctx.beginPath()
    for (const [t,h] of take.height.entries()) ctx.lineTo(x(t),y(h))
    ctx.stroke()
  }
  ctx.fillStyle = '#e7e5d6'
  ctx.fillRect(x(tick)-.8,top,1.6,base-top)
  for (const i of [0,1]) {
    ctx.fillStyle=colours[i]
    ctx.beginPath()
    ctx.arc(x(tick),y(takes[i].height[tick]),4,0,Math.PI*2)
    ctx.fill()
  }
}

function mount({ choices, changes, stops }) {
  const traces = Object.fromEntries(changes.filter(r => r.trace).map(r => [r.id,r.trace]))
  const stop = traces.timed.belt.indexOf(0)
  let handle
  function pause() {
    cancelAnimationFrame(handle)
    handle = undefined
    play.textContent = +frame.value === 239 ? 'Replay' : 'Play'
  }
  function draw() {
    const tick = +frame.value
    const t = tick/60
    const keys = [left.value,right.value]
    const takes = keys.map(k => traces[k])
    for (const [i,key] of ['first','second'].entries()) {
      const trace = takes[i]
      illustrate(el(key).getContext('2d'), trace, tick, .46, choices[keys[i]].label, el(key).clientWidth<400)
      const caption = el(key+'Value')
      caption.style.color = colours[i]
      caption.textContent = cm(trace.height[tick])+' cm · '+Math.round(trace.force[tick])+' N'
    }
    el('time').textContent = t.toFixed(2)+' s'
    frame.setAttribute('aria-valuetext', t.toFixed(2)+' seconds')
    drawChart(takes, tick, stop)
    el('desc').textContent = tick < stop ? 'Belt speed '+takes[0].belt[tick].toFixed(2)+' m/s' :
      'Belt stopped '+((tick-stop)/60).toFixed(2)+' s ago. Right hand clearance is '+cm(takes[0].height[tick])+' cm in A and '+cm(takes[1].height[tick])+' cm in B.'
    el('pin').href = '?a='+keys[0]+'&b='+keys[1]+'&frame='+tick
  }
  function choose() {
    pause()
    for(const row of el('results').rows)
      row.dataset.picked = row.id===left.value?'left':row.id===right.value?'right':''
    draw()
  }
  for (const id of Object.keys(traces)) {
    const row = el('results').insertRow()
    row.id = id
    for (const select of [left,right]) select.add(new Option(choices[id].label,id))
    const button = document.createElement('button')
    button.textContent = choices[id].label
    button.onclick = () => {
      left.value = id
      choose()
      el('first').scrollIntoView()
    }
    row.insertCell().append(button)
    const trials = changes.filter(r => r.id === id)
    const max = k => Math.max(...trials.map(r => r.after[k]))
    const lifts = stops.filter(r => r.id === id)
    const cells = [ (100*max('clearance')).toFixed(1)+' cm', (max('stable')/720).toFixed(2)+' s',
      max('peakBW').toFixed(2)+'×', lifts.filter(r=>r.ok).length+'/'+lifts.length ]
    for (const text of cells) row.insertCell().textContent = text
  }
  left.value = Object.hasOwn(traces,query.get('a')) ? query.get('a') : 'timed'
  right.value = Object.hasOwn(traces,query.get('b')) ? query.get('b') : 'ease'
  const requested = Number(query.get('frame'))
  if(query.has('frame') && Number.isInteger(requested) && requested>=0 && requested<240) frame.value = requested
  for (const e of [play,left,right,frame]) e.disabled = false
  right.onchange = left.onchange = choose
  function seek(t) {
    frame.value=t
    pause()
    draw()
  }
  frame.oninput = () => seek(frame.value)
  el('halt').onclick = () => seek(stop)
  el('peak').onclick = () => {
    const a = traces[left.value].height.slice(stop)
    seek(stop+a.indexOf(Math.max(...a)))
  }
  chart.onclick = e => seek(Math.round((e.offsetX-5)/(chart.clientWidth-10)*239))
  play.onclick = () => {
    if(handle!==undefined) return pause()
    if(+frame.value >= 239) frame.value=0
    const start=performance.now()-frame.value/30*1000
    play.textContent='Pause'
    function step(now) {
      frame.value = Math.floor((now-start)*.03)
      draw()
      if(+frame.value===239) return pause()
      handle=requestAnimationFrame(step)
    }
    handle=requestAnimationFrame(step)
  }
  window.addEventListener('resize', draw)
  choose()
}
fetch('ape-swing.json').then(r => r.json()).then(mount).catch(e => {
  el('desc').textContent='The replay could not load. Try the MP4 above.'
  console.error(e)
})
