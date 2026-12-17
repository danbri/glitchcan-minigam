import { createDelivery, delivery as cfg } from '../../src/worlds/crumb-delivery.js'
import { makeScene } from './scene.mjs'

const $=s=>document.querySelector(s)
function label(el,t){
  if(el.textContent!==t)el.textContent=t
}
function message(title,detail){
  label($('#screen strong'),title)
  label($('#screen small'),detail)
  $('#screen').hidden=false
}
async function play(){
  const canvas=$('canvas')
  const response=await fetch('ape.json')
  if(!response.ok)throw Error('Unable to read ape.json')
  const url=new URL(location.href)
  const scene=makeScene(canvas,await response.json(),url.searchParams.get('view')==='shadow')
  const {render,sample}=scene
  const bench=new URLSearchParams(location.search).get('bench')==='1'
  const button=$('#throw'), pause=$('#pause'), restart=$('#restart'), needle=$('#needle')
  const pips=Array.from({length:cfg.rounds},()=>$('#pips').appendChild(document.createElement('span')))
  let game=createDelivery(),paused=false,carry=0,then=0,stats,last=''
  const follow=$('#follow'),hand=$('#hand'),step=$('#step')
  const camera=url.searchParams.get('camera')
  let close=camera==='follow'||camera==='hand'?camera:null
  // Direct links into the first throw run the ordinary simulation. No
  // poses are loaded from a recording and Resume can play the rest.
  let review=url.searchParams.has('throw')?Number(url.searchParams.get('throw')):null
  function seek(){
    while(!game.cue)game.step()
    game.fire()
    for(let i=0;i<review;i++){game.step();sample(game)}
    paused=true
    carry=then=0
  }
  if(Number.isInteger(review)&&review>=0&&review<=144)seek()
  else review=null
  const beats=Array.from(document.querySelectorAll('#beats a'))
  for(const beat of beats){
    const target=new URL(beat.href).searchParams
    beat.dataset.frame='+'+target.get('throw').padStart(2,'0')
    beat.onclick=e=>{
      if(e.altKey||e.ctrlKey||e.shiftKey||e.metaKey)return
      e.preventDefault()
      close=target.get('camera')
      review=Number(target.get('throw'))
      game=createDelivery()
      seek()
      url.searchParams.set('camera',close)
      url.searchParams.set('throw',String(review))
      history.replaceState(null,'',url)
      draw()
    }
  }
  function leaveReview(){
    if(review===null)return
    review=null
    url.searchParams.delete('throw')
    history.replaceState(null,'',url)
  }
  function draw(){
    const {phase,cue,shot,results,score,arrival}=game
    const ready=phase==='ready',done=phase==='done',wait=paused||done
    stats=render(game,close)
    if(ready)needle.style.left=(50+49*game.lead/cfg.travel)+'%'
    const key=[phase,cue,shot,paused,close,paused?game.tick:0,review].join()
    if(key===last)return
    last=key
    step.hidden=!paused
    $('#beats').hidden=review===null&&!(ready&&shot===0)&&!done
    for(const beat of beats){
      if(review!==null&&Number(beat.dataset.frame)===review)beat.setAttribute('aria-current','step')
      else beat.removeAttribute('aria-current')
    }
    follow.hidden=hand.hidden=done
    follow.setAttribute('aria-pressed',String(close==='follow'))
    hand.setAttribute('aria-pressed',String(close==='hand'))
    label(follow,close==='follow'?'Wide · 1×':'Follow · ¼×')
    label(hand,close==='hand'?'Wide · 1×':'Hand · ¼×')
    if(done)message(score===cfg.rounds?'Perfect run':score+' of '+cfg.rounds+' aboard','Tap to play again')
    else $('#screen').hidden=true
    $('main').dataset.cue=String(cue&&!wait)
    $('#timing').style.visibility=ready&&!wait?'visible':'hidden'
    button.setAttribute('aria-disabled',String(!wait&&!ready))
    label($('#throw span'),paused?'Resume':done?'Play again':ready?cue?'Now!':'Throw':'In play')
    label(pause,paused?'Resume':'Pause')
    pause.disabled=done
    label($('#score'),score+' / '+cfg.rounds+' aboard')
    pips.forEach((p,i)=>p.className=i<results.length?(results[i].hit?'hit':'miss'):i===results.length?'next':'')
    let title='Parcel '+(results.length+1)+' of '+cfg.rounds, hint='Throw when the marker enters the green zone.'
    if(ready&&cue)title='Throw now'
    if(phase==='swing'){title='Lifting';hint='Crumb swings the 2.5 kg parcel.'}
    if(phase==='air'){title='In flight';hint=Math.hypot(...game.launch.rate).toFixed(1)+' rad/s at release · Pause to step through the flight.'}
    if(phase==='return'||done){
      title=arrival.hit?'Delivered':'Missed the deck'
      hint=Math.round(arrival.flight*1000)+' ms in flight · '+Math.round(Math.abs(arrival.z)*100)+' cm from the centre along the lane'
    }
    if(phase==='loading'){title='Next parcel';hint='Watch the marker.'}
    if(done){title=score+' of '+cfg.rounds+' delivered';hint='The bot gets faster with each throw.'}
    if(paused){
      title=title+' · paused'
      hint=(review===null?'Tick '+game.tick:'Throw +'+review)+' · '+Math.hypot(...game.parcel.rate).toFixed(2)+' rad/s · '+Math.round(game.parcel.position[1]*100)+' cm above the quay'
    }
    label($('#status'),title)
    label($('#hint'),hint)
  }
  function reset(){
    leaveReview()
    game=createDelivery()
    carry=then=0
    last=''
    paused=false
    draw()
  }
  function toggle(){
    if(game.phase==='done')return
    leaveReview()
    paused=!paused
    then=0
    draw()
  }
  function fire(){
    if(paused)toggle()
    else if(game.phase==='done')reset()
    else if(game.fire())draw()
  }
  for(const el of [button,pause,restart,follow,hand])el.disabled=false
  button.onclick=fire
  $('#stage').onclick=e=>{if(!e.target.closest('button'))fire()}
  for(const lens of [follow,hand])lens.onclick=()=>{
    close=close===lens.id?null:lens.id
    if(close)url.searchParams.set('camera',close)
    else url.searchParams.delete('camera')
    history.replaceState(null,'',url)
    then=0
    draw()
  }
  step.onclick=()=>{
    if(!paused)return
    game.step()
    sample(game)
    if(review!==null){
      if(review>=144)leaveReview()
      else{
        url.searchParams.set('throw',String(++review))
        history.replaceState(null,'',url)
      }
    }
    carry=0
    if(game.phase==='done')paused=false
    draw()
  }
  const view=$('#view')
  function viewLabel(){
    view.disabled=!scene.canSwitch
    label(view,!scene.canSwitch?'Shadow only':scene.flat?'3D view':'Shadow view')
    for(const beat of beats){
      const to=new URL(beat.href)
      if(scene.flat)to.searchParams.set('view','shadow')
      else to.searchParams.delete('view')
      beat.href=to
    }
  }
  viewLabel()
  view.onclick=()=>{
    scene.switchView()
    viewLabel()
    if(scene.flat)url.searchParams.set('view','shadow')
    else url.searchParams.delete('view')
    history.replaceState(null,'',url)
    then=0
    draw()
  }
  pause.onclick=toggle
  restart.onclick=reset
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return
    if(e.code==='Space'&&!e.target.matches('button:not(#throw):focus-visible')){
      e.preventDefault()
      fire()
    } else if(e.code==='KeyP')toggle()
  })
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&!paused)toggle()
  })
  window.addEventListener('resize',draw)
  draw()
  function advance(ticks){
    if(!paused)for(let i=0;i<ticks;i++){
      game.step()
      sample(game)
    }
    draw()
  }
  function frame(t){
    if(!paused&&game.phase!=='done'){
      if(then)carry+=Math.min(.1,(t-then)*.001)*cfg.hz*(close ? .25 : 1)
      const steps=Math.floor(carry)
      if(steps)advance(steps)
      carry-=steps
    }
    then=t
    requestAnimationFrame(frame)
  }
  if(bench)window.deliveryBench={advance,read:()=>({
    tick:game.tick,phase:game.phase,cue:game.cue,score:game.score,round:game.shot,paused,
    close,calls:stats.calls,triangles:stats.triangles
  })}
  else requestAnimationFrame(frame)
}
play().catch(e=>{
  console.error(e)
  $('canvas').style.background='center / cover url(delivery.jpg)'
  message('The quay is closed','The scene could not load. Check your connection and reload.')
})
