import { films, studies, lab, thumbnail } from './programme.mjs'
import { stage } from './stage.mjs'

const get=id=>document.getElementById(id)
const video=Object.assign(document.createElement('video'),{playsInline:true,loop:true,muted:true})
const drawer=get('programme'), viewer=get('viewer'), list=get('list')
const filters=document.querySelectorAll('[data-filter]')
let scene, current=0, seated=false, filter='films', timer, previous
function note(text){
  get('note').textContent=text
  clearTimeout(timer)
  timer=setTimeout(()=>get('note').textContent='',4800)
}
function save(link,film){
  link.href=film.url
  link.download=film.name
  link.textContent='↓ MP4'
  link.setAttribute('aria-label','Download '+film.title+' as MP4')
}
function closeDrawer(){
  if(drawer.hidden)return
  drawer.hidden=true
  get('browse').setAttribute('aria-expanded','false')
  for(const child of drawer.parentNode.children)child.inert=false
  previous?.focus({preventScroll:true})
}
function programme(tab) {
  // The projector can change the return tab while the previous
  // programme rows are still cached in the drawer.
  filter=tab
  if(drawer.hidden)previous=document.activeElement
  drawer.hidden=false
  get('browse').setAttribute('aria-expanded','true')
  for(const child of drawer.parentNode.children)child.inert=child!==drawer
  get('close').focus()
  if(list.dataset.section!==tab)populate(tab)
}
function element(parent,tag,text='',style=''){
  const el=document.createElement(tag)
  el.className=style
  el.textContent=text
  parent.append(el)
  return el
}
function populate(tab){
  filter=tab
  list.dataset.section=tab
  for(const b of filters)b.setAttribute('aria-pressed',String(b.dataset.filter===tab))
  list.replaceChildren()
  for(const [i,item] of ({films,studies,lab})[tab].entries()) {
    if(typeof item==='string'){
      element(list,'h3',item,'group')
      continue
    }
    const row=element(list,'div','','row')
    if(item.image){
      const img=element(row,'img')
      img.alt=''
      img.loading='lazy'
      img.src=thumbnail(item)
    }
    const link=element(row,item.external?'a':'button')
    row.onclick=e=>{
      if(e.target===row||e.target.tagName==='IMG'||e.target.classList.contains('open'))link.click()
    }
    element(link,'b',item.title)
    element(link,'small',item.description)
    if(tab==='lab'&&item.name){
      const download=element(row,'a','','save')
      save(download,item)
      link.onclick=()=>download.click()
    }else if(tab==='films'){
      element(link,'span','Play · '+item.time,'tag')
      save(element(row,'a','','save'),item)
      link.onclick=()=>sit(i)
    }else{
      element(row,'span',item.external?'↗':'→','open')
      if(item.external)Object.assign(link,{href:item.url,target:'_blank',rel:'noopener'})
      else link.onclick=()=>inspect(item)
    }
  }
  list.scrollTop=0
}
function inspect(item) {
  closeDrawer()
  video.pause()
  const source=get('source'), project=get('project')
  get('viewer-title').textContent=item.title
  source.href=item.url
  const study=get('study')
  study.hidden=!item.page
  if(item.name){
    save(source,item)
    study.onclick=()=>{
      dismiss()
      inspect({title:item.title+' · Study',url:'../'+item.page})
    }
    const reel=element(project,'video')
    Object.assign(reel,{controls:true,muted:true,autoplay:true,loop:true,playsInline:true,poster:item.image,src:item.url})
    if(video.currentTime)reel.currentTime=video.currentTime
  }else{
    source.removeAttribute('download')
    source.removeAttribute('aria-label')
    source.textContent='Open page'
    const frame=element(project,'iframe')
    frame.title=item.title
    frame.allow='fullscreen'
    // A film's Study link has a page URL but no catalogue id.
    if([
      '../05-figures/delivery.html',
      '../05-figures/gaze.html',
      '../05-figures/carriers.html',
      '../05-figures/landing.html',
      '../05-figures/entry.html'
    ].includes(item.url.split('?')[0])){
      frame.onload=()=>{
        // Keep Open page on the selected study view, camera and replay tick.
        // The study can navigate or update its URL in place while paused.
        const page=frame.contentDocument
        if(!page||!frame.isConnected||page.URL==='about:blank')return
        const sync=()=>{source.href=page.URL}
        page.addEventListener('studychange',sync)
        sync()
        frame.focus({preventScroll:true})
      }
    }
    frame.src=item.url
  }
  viewer.showModal()
}
function dismiss(back=false){
  const reel=document.querySelector('#project video')
  if(reel&&seated&&video.readyState)video.currentTime=reel.currentTime
  reel?.pause()
  get('project').replaceChildren()
  viewer.close()
  if(back)programme(filter)
}
viewer.oncancel=e=>{e.preventDefault();dismiss(true)}
get('exit').onclick=()=>dismiss()
get('back').onclick=()=>dismiss(true)
get('browse').onclick=()=>programme('films')
get('explore').onclick=()=>programme('studies')
get('close').onclick=closeDrawer
for(const b of filters)b.onclick=()=>populate(b.dataset.filter)
drawer.parentNode.onpointerdown=e=>{if(!drawer.hidden&&!drawer.contains(e.target))closeDrawer()}

function play(){
  video.play().catch(err=>{
    if(err.name!=='AbortError')note('Use Full film for the browser player, or save the MP4.')
  })
}
function sit(index,autoplay=true){
  closeDrawer()
  current=(index+films.length)%films.length
  const item=films[current]
  filter='films'
  if(!scene)return inspect(item)
  if(!seated)scene.move(true)
  seated=true
  get('arrival').hidden=true
  get('onstage').hidden=false
  get('title').textContent=item.title
  const number=n=>String(n).padStart(2,'0')
  get('billing').textContent='Film '+number(current+1)+' / '+number(films.length)+' · '+item.time+' · Loop'
  save(get('mp4'),item)
  get('view').dataset.projection='loading'
  video.src=item.url
  if(autoplay)play()
  get('toggle').focus({preventScroll:true})
}
function leave(){
  seated=false
  video.pause()
  scene.poster()
  scene.move(false)
  get('onstage').hidden=true
  get('arrival').hidden=false
  get('enter').focus()
}
function activate(){
  if(!seated)return sit(current)
  if(video.paused)play()
  else video.pause()
}
get('enter').onclick=activate
get('toggle').onclick=activate
get('prev').onclick=()=>sit(current-1)
get('next').onclick=()=>sit(current+1)
get('screen').onclick=()=>inspect(films[current])
get('leave').onclick=leave
video.onplay=()=>get('toggle').textContent='Pause'
video.onpause=()=>get('toggle').textContent='Play'
video.onerror=()=>note('This film did not load. Use the MP4 link or save the ZIP.')
document.addEventListener('keydown',e=>{
  if(viewer.open)return
  if(e.key==='Escape'){
    if(!drawer.hidden)closeDrawer()
    else if(seated)leave()
  }else if(drawer.hidden&&(e.target===get('view')||e.target===document.body)&&[' ','Enter'].includes(e.key)){
    e.preventDefault()
    activate()
  }
})

try {
  scene=stage(get('view'),video,{
    cover:films[0].image,seated:()=>seated,blocked:()=>!drawer.hidden||viewer.open,
    covered:()=>viewer.open,activate,next:()=>sit(current+1)
  })
}catch(error){console.warn('Heath view unavailable',error)}
function flatView(){
  scene=undefined
  video.pause()
  seated=false
  get('arrival').hidden=false
  get('onstage').hidden=true
  get('view').hidden=true
  get('enter').firstChild.nodeValue='Play a film '
  get('vr').hidden=true
}
if(!scene)flatView()
get('view').addEventListener('webglcontextlost',flatView)
get('vr').onclick=async()=>{
  if(!navigator.xr)return note('Open the Picture House in a WebXR headset browser to enter VR.')
  try{
    await scene.vr()
    if(!seated)sit(current)
  }catch{note('This browser could not start an immersive VR session.')}
}
const query=new URLSearchParams(location.search)
const study=studies.find(s=>s.id===query.get('study'))
const film=films.findIndex(f=>f.id===query.get('film'))
if(study){
  populate('studies')
  inspect(study)
}else if(film>=0)sit(film,false)
else if(query.has('programme'))programme(query.get('programme')==='studies'?'studies':'films')
