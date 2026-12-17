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
  const fromRack=url.searchParams.get('rack')==='1'
  const fresh=()=>createDelivery({fromRack})
  let game=fresh(),paused=false,carry=0,then=0,stats,last=''
  const pips=Array.from({length:game.rounds},()=>$('#pips').appendChild(document.createElement('span')))
  const beats=Array.from(document.querySelectorAll('#beats a:not(#mode)'))
  const digits=[]
  if(fromRack){
    label($('h1'),'Off the rack')
    document.title='Off the rack · Lucid Goose'
    label($('#beats .label'),'Replay')
    label($('#mode'),'Five throws')
    $('#mode').href='delivery.html'
    label($('#data'),'Grip data ↓')
    $('#data').href='ape-pickup.json'
    for(const name of game.touch.names){
      const digit=$('#digits').appendChild(document.createElement('span'))
      label(digit,name[0].toUpperCase()+name.slice(1))
      digits.push(digit)
    }
    canvas.setAttribute('aria-label','Press Reach. When the hand is in position, press Grip. Then time the throw to the moving bot.')
    const stops=[['Reach','pickup=36'],['Close','pickup=125'],['Lift','throw=8'],['Landing','throw=56']]
    beats.forEach((el,i)=>{
      label(el,stops[i][0])
      el.href='?rack=1&camera='+(i===3?'follow':'hand')+'&'+stops[i][1]
    })
  }
  const follow=$('#follow'),hand=$('#hand'),step=$('#step')
  const camera=url.searchParams.get('camera')
  let close=camera==='follow'||camera==='hand'?camera:null
  // Direct links into the first throw run the ordinary simulation. No
  // poses are loaded from a recording and Resume can play the rest.
  let section=fromRack&&url.searchParams.has('pickup')?'pickup':'throw'
  let review=url.searchParams.has(section)?Number(url.searchParams.get(section)):null
  function pickupStep(){
    if(game.phase==='reach'&&game.cue)game.fire()
    game.step()
    sample(game)
  }
  function seek(){
    if(fromRack)game.fire()
    if(section==='throw'){
      for(let i=0;i<cfg.hz*6&&!(game.cue&&game.phase==='ready');i++)pickupStep()
      if(!game.cue||!game.fire())throw Error('Could not reach a throw cue')
    }
    for(let i=0;i<review;i++)pickupStep()
    paused=true
    carry=then=0
  }
  if(Number.isInteger(review)&&review>=0&&review<=144)seek()
  else review=null
  for(const beat of beats){
    const target=new URL(beat.href).searchParams
    const part=target.has('pickup')?'pickup':'throw'
    beat.dataset.part=part
    beat.dataset.frame='+'+target.get(part).padStart(2,'0')
    beat.onclick=e=>{
      if(e.altKey||e.ctrlKey||e.shiftKey||e.metaKey)return
      e.preventDefault()
      close=target.get('camera')
      url.searchParams.delete(section)
      section=part
      review=Number(target.get(part))
      game=fresh()
      seek()
      url.searchParams.set('camera',close)
      url.searchParams.set(section,String(review))
      history.replaceState(null,'',url)
      draw()
    }
  }
  function leaveReview(){
    if(review===null)return
    review=null
    url.searchParams.delete(section)
    history.replaceState(null,'',url)
  }
  function draw(){
    const {phase,cue,shot,results,score,arrival,rounds}=game
    const rack=phase==='rack',reach=phase==='reach',miss=phase==='miss'
    const ready=phase==='ready',done=phase==='done'||miss,wait=paused||done
    stats=render(game,close)
    if(ready)needle.style.left=(50+49*game.lead/cfg.travel)+'%'
    const gap=Math.round(1000*game.parcel.gap)
    const key=[phase,cue,shot,paused,close,paused?game.tick:0,review,section,reach?gap:0,game.touch?.mask].join()
    if(key===last)return
    last=key
    step.hidden=!paused
    $('#beats').hidden=review===null&&!(fromRack?rack:ready&&shot===0)&&!done
    for(const beat of beats){
      if(review!==null&&beat.dataset.part===section&&Number(beat.dataset.frame)===review)beat.setAttribute('aria-current','step')
      else beat.removeAttribute('aria-current')
    }
    follow.hidden=hand.hidden=done
    follow.setAttribute('aria-pressed',String(close==='follow'))
    hand.setAttribute('aria-pressed',String(close==='hand'))
    const normal=game.grasp!==undefined?'Rack · 1×':'Wide · 1×'
    label(follow,close==='follow'?normal:'Follow · ¼×')
    label(hand,close==='hand'?normal:'Hand · ¼×')
    if(miss)message('Grip missed','The parcel stayed on the rack. Tap to retry.')
    else if(done)message(score===rounds?fromRack?'Aboard!':'Perfect run':score+' of '+rounds+' aboard','Tap to play again')
    else $('#screen').hidden=true
    $('main').dataset.cue=String(cue&&!wait)
    const contactView=fromRack&&!done&&(!shot||phase==='swing')&&(!ready||paused)
    $('#timing').style.visibility=ready&&!wait||contactView?'visible':'hidden'
    $('#contacts').hidden=!contactView
    $('#aim').hidden=contactView
    if(contactView){
      label($('#count'),game.touch.count+' / 5 on bar')
      digits.forEach((digit,i)=>digit.classList.toggle('touch',game.touch.gaps[i]<=0))
    }
    button.setAttribute('aria-disabled',String(!wait&&!ready&&!rack&&!reach))
    label($('#throw span'),paused?'Resume':done?'Play again':rack?'Reach':reach?'Grip':ready?cue?'Now!':'Throw':'In play')
    label(pause,paused?'Resume':'Pause')
    pause.disabled=done
    label($('#score'),reach?gap+' mm to grip':score+' / '+rounds+' aboard')
    pips.forEach((p,i)=>p.className=i<results.length?(results[i].hit?'hit':'miss'):i===results.length?'next':'')
    let title=fromRack?'Handle secured':'Parcel '+(results.length+1)+' of '+rounds, hint='Throw when the marker enters the green zone.'
    if(rack){title='Take the parcel';hint='Reach for the handle. Wait for green before you grip.'}
    if(reach){title=cue?'Grip now':'Reaching';hint=cue?'Press Grip to close the hand.':'Wait until both sides of the hand reach the handle.'}
    if(phase==='grasp'){title='Closing the hand';hint='The thumb closes last. The rack still carries the load.'}
    if(ready&&cue)title='Throw now'
    if(phase==='swing'){title='Lifting';hint='Crumb swings the 2.5 kg parcel.'}
    if(phase==='air'){title='In flight';hint=Math.hypot(...game.launch.rate).toFixed(1)+' rad/s at release · Pause to step through the flight.'}
    if(phase==='return'||phase==='done'){
      title=arrival.hit?'Delivered':'Missed the deck'
      hint=Math.round(arrival.flight*1000)+' ms in flight · '+Math.round(Math.abs(arrival.z)*100)+' cm from the centre along the lane'
    }
    if(phase==='loading'){title='Next parcel';hint='Watch the marker.'}
    if(done&&!fromRack){title=score+' of '+rounds+' delivered';hint='The bot gets faster with each throw.'}
    if(miss){
      title=game.grasp?'Incomplete grip':'Too soon'
      hint=game.grasp?'The hand needs all five digits on the bar.':'Wait for the grip signal before closing the hand.'
    }
    if(paused){
      title=title+' · paused'
      const mark=review===null?'Tick '+game.tick:(section==='pickup'?'Reach +':'Throw +')+review
      hint=mark+' · '+(game.grasp!==undefined?gap+' mm to grip · '+Math.round(100*game.grasp)+'% closed':
        Math.hypot(...game.parcel.rate).toFixed(2)+' rad/s · '+Math.round(game.parcel.position[1]*100)+' cm above the quay')
    }
    label($('#status'),title)
    label($('#hint'),hint)
  }
  function reset(){
    leaveReview()
    game=fresh()
    carry=then=0
    last=''
    paused=false
    draw()
  }
  function toggle(){
    if(game.phase==='done'||game.phase==='miss')return
    leaveReview()
    paused=!paused
    then=0
    draw()
  }
  function fire(){
    if(paused)toggle()
    else if(game.phase==='done'||game.phase==='miss')reset()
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
    if(review!==null&&section==='pickup')pickupStep()
    else{game.step();sample(game)}
    if(review!==null){
      if(review>=144)leaveReview()
      else{
        url.searchParams.set(section,String(++review))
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
    if(!paused&&game.phase!=='done'&&game.phase!=='miss'){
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
