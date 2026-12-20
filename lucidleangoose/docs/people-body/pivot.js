// Orthographic views of two recordings. No tweening between physics frames.
const $ = selector => document.querySelector(selector)
const views = ['before','after']
const feet = ['Left','Right']
const points = ['heel','midsole','ball']
const slider = $('#step')
const walker = $('#walker')
const angle = $('#angle')
const zoom = $('#zoom')
let seed = 41, clips
const pressed = button => button.getAttribute('aria-pressed') === 'true'

function panel(id, frames, i, origin) {
  const el = $('#'+id), canvas = el.querySelector('canvas')
  const { world, support } = frames[i]
  const right = getComputedStyle(el).getPropertyValue('--ink')
  const left = '#708184', ink = '#273e42', paper = '#f6f0e1'
  const w = canvas.width = Math.round(canvas.clientWidth * devicePixelRatio)
  const h = canvas.height = Math.round(canvas.clientHeight * devicePixelRatio)
  const ctx = canvas.getContext('2d')
  const yaw = pressed(angle) ? Math.PI/3 : 0, pitch = yaw ? .21 : 0
  const c = Math.cos(yaw), s = Math.sin(yaw)
  const detail = pressed(zoom)
  const scale = Math.min(w/(detail ? 1550 : 1740),h/(detail ? 1320 : 2210))
  ctx.translate(w/2,h/2 + scale*(detail ? 440 : 875))
  ctx.scale(scale,scale)
  // Depth increases towards the viewer. Share the camera origin across panels.
  function project(x,y,z) {
    x -= origin[0]
    z -= origin[1]
    return [x*c-z*s, (z*c+x*s)*Math.sin(pitch)-y*Math.cos(pitch)]
  }
  const joint = (j,pose=world) => project(...pose.slice(3*j,3*j+3))
  function line(a,b,width,color) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(...a)
    ctx.lineTo(...b)
    ctx.stroke()
  }
  function disk(p,r,color) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(...p,r,0,Math.PI*2)
    ctx.fill()
  }
  // World-fixed floor, including a transverse tick every 250 mm in profile.
  for (let k=-4000;k<=7000;k+=250) {
    if (yaw) {
      line(project(k,0,-4000),project(k,0,7000),4,'#d7d4c4')
      line(project(-4000,0,k),project(7000,0,k),4,'#d7d4c4')
    } else {
      line(project(k,0,0),project(k,-32,0),5,'#adb1a6')
    }
  }
  if (!yaw) line(project(-4000,0,0),project(4000,0,0),5,'#adb1a6')
  ctx.lineCap = 'round'
  // One small dot per sample gives a time scale to the right toe's path.
  for (let k=1;k<=10 && k<=i;k++) {
    ctx.globalAlpha = 1-k/12
    disk(joint(17,frames[i-k].world),12,right)
  }
  ctx.globalAlpha = 1
  function limb(a,b,d,color) {
    line(joint(a),joint(b),d+10,paper)
    line(joint(a),joint(b),d,color)
  }
  function leg(j,color) {
    limb(j,j+1,78,color)
    limb(j+1,j+2,54,color)
    limb(j+2,j+3,38,color)
    for (let k=j;k<j+3;k++) disk(joint(k),12,paper)
  }
  function arm(j,color) {
    limb(j,j+1,44,color)
    limb(j+1,j+2,32,color)
    disk(joint(j+1),10,paper)
    disk(joint(j+2),28,color)
  }
  arm(4,left)
  leg(10,left)
  limb(0,1,104,ink)
  limb(10,14,62,ink)
  limb(1,3,57,ink)
  limb(4,7,60,ink)
  disk(joint(3),99,ink)
  disk(joint(0),22,paper)
  leg(14,right)
  arm(7,right)

  const readout = el.querySelector('.readout')
  readout.replaceChildren()
  support.forEach((foot,side) => {
    const row = document.createElement('span')
    const value = document.createElement('b')
    row.append(feet[side] + (foot ? ' '+points[foot.point] : ' foot'),value)
    if (foot) {
      const pos = project(foot.x,0,foot.z)
      if (foot.step !== null && i>0) {
        const last = frames[i-1].support[side]
        const start = project(last.x,0,last.z)
        line(start,pos,18,right)
        disk(start,15,right)
      }
      disk(pos,39,paper)
      disk(pos,32,ink)
      disk(pos,18,paper)
      value.textContent = (foot.step === null ? '—' : foot.step.toFixed(1)+' mm')+' · '+Math.round(100*foot.load)+'%'
    } else value.textContent = 'Below 2%'
    readout.append(row)
  })
}

function show() {
  if (!clips) return
  const clip = clips.find(c => c.seed === seed)
  const f = slider.valueAsNumber, i = f - clip.before[0].f
  const origin = [0,2].map(k => (clip.before[i].world[k]+clip.after[i].world[k])/2)
  for (const id of views) panel(id,clip[id],i,origin)
  $('#time').textContent = f+' · '+(f/72).toFixed(3)+' s'
  $('#cue').textContent = seed === 41
    ? 'Walker 41 · Move from 354 to 355. The right foot slides 112 mm in the original turn. In the new walk the left foot holds.'
    : 'Walker 23 · Compare frames 390 and 391. In the original turn the same point travels 35.7 mm under load.'
  walker.textContent = seed === 41 ? 'Show 23' : 'Show 41'
  for (const b of document.querySelectorAll('[data-frame]')) b.setAttribute('aria-pressed',b.dataset.frame === slider.value)
}

function go(f) {
  slider.valueAsNumber = f
  show()
}
walker.onclick = () => {
  seed = seed === 41 ? 23 : 41
  const events = seed === 41 ? [[354,'Before'],[355,'Slide'],[360,'Stop'],[378,'Later']]
    : [[360,'Stop'],[378,'Later'],[390,'Before'],[391,'Slide']]
  document.querySelectorAll('[data-frame]').forEach((b,i) => {
    const [f,label] = events[i]
    b.dataset.frame = f
    b.textContent = f+' · '+label
  })
  go(seed === 41 ? 355 : 391)
}
for (const button of [zoom,angle]) button.onclick = () => {
  button.setAttribute('aria-pressed',!pressed(button))
  show()
}
$('#prev').onclick = () => go(slider.valueAsNumber-1)
$('#next').onclick = () => go(slider.valueAsNumber+1)
slider.oninput = show
for (const b of document.querySelectorAll('[data-frame]')) b.onclick = () => go(+b.dataset.frame)
window.addEventListener('resize',show)
try {
  const response = await fetch('pivot-frames.json')
  if (!response.ok) throw new Error(response.statusText)
  clips = (await response.json()).clips
  show()
} catch (error) {
  $('#cue').textContent = 'Could not load the walks. Reload this page or use the frame data below.'
  console.error(error)
}
