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
  function draw(){
    const {phase,cue,shot,results,score,arrival}=game
    const ready=phase==='ready',done=phase==='done',wait=paused||done
    stats=render(game)
    if(ready)needle.style.left=(50+49*game.lead/cfg.travel)+'%'
    const key=[phase,cue,shot,paused].join()
    if(key===last)return
    last=key
    if(paused)message('Paused','Tap to resume')
    else if(done)message(score===cfg.rounds?'Perfect run':score+' of '+cfg.rounds+' aboard','Tap to play again')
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
    if(phase==='air'){title='In flight';hint='The bot is still moving.'}
    if(phase==='return'||done){
      title=arrival.hit?'Delivered':'Missed the deck'
      hint=Math.round(arrival.flight*1000)+' ms in flight · '+Math.round(Math.abs(arrival.z)*100)+' cm from the centre along the lane'
    }
    if(phase==='loading'){title='Next parcel';hint='Watch the marker.'}
    if(done){title=score+' of '+cfg.rounds+' delivered';hint='The bot gets faster with each throw.'}
    if(paused){title='Paused';hint='Resume to continue this run.'}
    label($('#status'),title)
    label($('#hint'),hint)
  }
  function reset(){
    game=createDelivery()
    carry=then=0
    last=''
    paused=false
    draw()
  }
  function toggle(){
    if(game.phase==='done')return
    paused=!paused
    then=0
    draw()
  }
  function fire(){
    if(paused)toggle()
    else if(game.phase==='done')reset()
    else if(game.fire())draw()
  }
  for(const el of [button,pause,restart])el.disabled=false
  button.onclick=$('#stage').onclick=fire
  const view=$('#view')
  function viewLabel(){
    view.disabled=!scene.canSwitch
    label(view,!scene.canSwitch?'Shadow only':scene.flat?'3D view':'Shadow view')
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
    if(e.code==='Space'&&!e.target.matches('nav button:focus-visible,footer button:focus-visible')){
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
      if(then)carry+=Math.min(.1,(t-then)*.001)*cfg.hz
      const steps=Math.floor(carry)
      if(steps)advance(steps)
      carry-=steps
    }
    then=t
    requestAnimationFrame(frame)
  }
  if(bench)window.deliveryBench={advance,read:()=>({
    tick:game.tick,phase:game.phase,cue:game.cue,score:game.score,round:game.shot,paused,
    calls:stats.calls,triangles:stats.triangles
  })}
  else requestAnimationFrame(frame)
}
play().catch(e=>{
  console.error(e)
  $('canvas').style.background='center / cover url(delivery.jpg)'
  message('The quay is closed','The scene could not load. Check your connection and reload.')
})
