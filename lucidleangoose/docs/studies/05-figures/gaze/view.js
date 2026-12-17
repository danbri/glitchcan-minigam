const $=id=>document.getElementById(id)
const shots={
  three:['Lift','Look at the bridge of the nose. The brow, nose and upper lip share a single surface.'],
  front:['Front','The parcel is below Crumb and to your left. Watch the pupils in both eyes.'],
  release:['Release','Four ticks after release, the case has cleared the fingers. The camera and hand match the original film.'],
  turn:['Turn','Compare the temples and the cheeks. Each cheek follows its own soft pad under the skin.'],
  reverse:['Reverse','Look back into the rim light. The short hairs along the crown move with the skull.']
}
const url=new URL(location.href)
const plates=Array.from($('plates').children)
let plate=url.searchParams.get('plate')
if(!plates.some(b=>b.dataset.plate===plate))plate='split'
let view=url.searchParams.get('view')
if(!Object.hasOwn(shots,view))view='three'
let data
for(const [id,[name]] of Object.entries(shots)){
  const button=document.createElement('button')
  button.dataset.view=id
  const thumb=document.createElement('img')
  thumb.src='gaze/after-'+id+'.jpg'
  thumb.alt=''
  const label=document.createElement('span')
  label.textContent=name
  button.append(thumb,label)
  $('angles').append(button)
  button.onclick=()=>{
    if(plate==='art')plate='split'
    view=id
    show()
  }
}
for(const button of plates)button.onclick=()=>{
  if(plate==='art'&&button.dataset.plate!=='art')view='release'
  plate=button.dataset.plate
  show()
}
function measure(){
  if(!data)return
  const shot=plate==='art'?'release':view
  const a=data.before.find(f=>f.view===shot),b=data.after.find(f=>f.view===shot)
  const format=n=>n.toLocaleString('en-GB')
  $('readout').textContent=plate==='art'?'ImageGen · film frame 222':
    'Tick '+a.tick+' · '+(plate==='split'?format(a.triangles)+' → '+format(b.triangles):format(plate==='before'?a.triangles:b.triangles))+' triangles'
}
function move(){
  const value=Number($('slide').value)
  $('picture').style.setProperty('--split',value+'%')
  $('slide').setAttribute('aria-valuetext',value+'% before')
  $('first').hidden=plate!=='split'||value<18
  $('second').hidden=plate==='split'&&value>82
}
$('slide').oninput=move
function show(){
  const split=plate==='split',art=plate==='art'
  const shot=art?'release':view
  const [name,note]=shots[shot]
  const image=kind=>'gaze/'+kind+'-'+shot+'.jpg'
  $('right').src=art?'gaze/concept.png':image(plate==='before'?'before':'after')
  $('right').alt=art?'Generated concept of Crumb watching the orange case clear his fingers':
    name+' · '+(plate==='before'?'earlier':'revised')+' render of Crumb at South Dock'
  $('left').hidden=$('slide').hidden=$('seam').hidden=!split
  if(split)$('left').src=image('before')
  $('second').textContent=art?'Generated concept':plate==='before'?'Before':'After'
  $('note').textContent=art?'An artist’s target generated from the release frame. Compare the brow, the light in the eyes and the direction of the fur with After.':(split?'Drag to compare. ':'')+note
  $('save').href=art?image('before'):$('right').src
  $('save').textContent=art?'Source frame ↓':plate==='before'?'Save before ↓':'Save after ↓'
  $('live').href=shot==='three'||shot==='front'?'delivery.html?carry=1&camera=face&pickup=192':'delivery.html?carry=1&camera=face&throw=48'
  for(const b of plates)b.setAttribute('aria-pressed',String(b.dataset.plate===plate))
  for(const b of $('angles').children)b.setAttribute('aria-pressed',String(b.dataset.view===shot))
  move()
  measure()
  url.searchParams.set('view',shot)
  url.searchParams.set('plate',plate)
  history.replaceState(null,'',url)
  document.dispatchEvent(new Event('studychange'))
}
show()
fetch('gaze/capture.json').then(r=>r.json()).then(d=>{data=d;measure()})
  .catch(()=>{$('readout').textContent='Camera data unavailable'})
