import { createDelivery, delivery as cfg } from '../../src/worlds/crumb-delivery.js'
import { createVolley, volley } from '../../src/worlds/crumb-volley.js'
import { makeScene } from './scene.mjs'
import { validShell } from './shell.mjs'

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
  const [response,face]=await Promise.all([fetch('ape.json'),fetch('ape-face.bin')
    .then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)])
  if(!response.ok)throw Error('Unable to read ape.json')
  const url=new URL(location.href)
  function share(){
    history.replaceState(null,'',url)
    document.dispatchEvent(new Event('studychange'))
  }
  const serve=url.searchParams.get('volley')==='1'
  const scene=makeScene(canvas,await response.json(),url.searchParams.get('view')==='shadow',validShell(face)?face:null,
    serve?volley.radius:undefined)
  const {render,sample}=scene
  const bench=new URLSearchParams(location.search).get('bench')==='1'
  const button=$('#throw'), pause=$('#pause'), restart=$('#restart'), needle=$('#needle')
  const moving=url.searchParams.get('moving')==='1'
  const loaded=moving||url.searchParams.get('carry')==='1'
  const fromRack=!serve&&(loaded||url.searchParams.get('rack')==='1')
  const fresh=serve?createVolley:()=>createDelivery({fromRack,carry:loaded,moving})
  let game=fresh(),paused=false,carry=0,then=0,stats,last=''
  const pips=Array.from({length:game.rounds},()=>$('#pips').appendChild(document.createElement('span')))
  const beats=Array.from(document.querySelectorAll('#beats a:not(#mode)'))
  const digits=[]
  if(serve){
    label($('h1'),'Return serve')
    document.title='Return serve · Lucid Goose'
    label($('#beats .label'),'Replay')
    label($('#mode'),'Parcel')
    $('#mode').href='?moving=1'
    canvas.setAttribute('aria-label','Serve the ball. Strike on green to return it to the moving bot.')
    $('#beats').setAttribute('aria-label','Replay the serve')
    label($('#aim .label'),'Strike on green')
    const left=(volley.green-.5)*100/56,right=(volley.last+.5)*100/56
    $('#bar').style.background='linear-gradient(to right,#23364e '+left+'%,#267a67 '+left+'% '+right+'%,#23364e '+right+'%)'
    const stops=[['Incoming',26,'face'],['Strike',54,'hand'],['Spin',65,'follow'],['Landing',111,'follow']]
    beats.forEach((el,i)=>{
      const [name,t,lens]=stops[i]
      label(el,name)
      el.href='?volley=1&camera='+lens+'&serve='+t
    })
  }else if(fromRack){
    const title=moving?'On the move':loaded?'Hold the weight':'Off the rack'
    label($('h1'),title)
    document.title=title+' · Lucid Goose'
    label($('#beats .label'),'Replay')
    label($('#mode'),moving?'Fixed rack':loaded?'Moving rack':'Five throws')
    $('#mode').href=moving?'?rack=1&carry=1':loaded?'?moving=1':'delivery.html'
    label($('#data'),moving?'Rail data ↓':loaded?'Load data ↓':'Grip data ↓')
    $('#data').href=moving?'ape-feed.json':loaded?'ape-carry.json':'ape-pickup.json'
    for(const name of game.touch.names){
      const digit=$('#digits').appendChild(document.createElement('span'))
      label(digit,name[0].toUpperCase()+name.slice(1))
      digits.push(digit)
    }
    canvas.setAttribute('aria-label','Press Reach. When the hand is in position, press Grip. Then time the throw to the moving bot.')
    const stops=moving?[['Close','pickup=94'],['Lift','pickup=147'],['Draw','throw=27'],['Landing','throw=100']]
      :loaded?[['Close','pickup=125'],['Lift','pickup=178'],['Draw','throw=27'],['Landing','throw=97']]
      :[['Reach','pickup=36'],['Close','pickup=125'],['Lift','throw=8'],['Landing','throw=56']]
    beats.forEach((el,i)=>{
      label(el,stops[i][0])
      el.href=(moving?'?moving=1':loaded?'?rack=1&carry=1':'?rack=1')+'&camera='+(i===3||loaded&&i===1?'follow':'hand')+'&'+stops[i][1]
    })
  }
  const follow=$('#follow'),hand=$('#hand'),head=$('#face'),step=$('#step')
  const camera=url.searchParams.get('camera')
  let close=['follow','hand','face'].includes(camera)?camera:null
  // Direct links into the first throw run the ordinary simulation. No
  // poses are loaded from a recording and Resume can play the rest.
  let section=serve?'serve':fromRack&&url.searchParams.has('pickup')?'pickup':'throw'
  let review=url.searchParams.has(section)?Number(url.searchParams.get(section)):null
  function pickupStep(){
    if(serve&&game.tick===volley.replay)game.fire()
    if(game.phase==='reach'&&game.cue)game.fire()
    game.step()
    sample(game)
  }
  function seek(){
    if(fromRack||serve)game.fire()
    if(section==='throw'){
      for(let i=0;i<cfg.hz*6&&!(game.cue&&game.phase==='ready');i++)pickupStep()
      if(!game.cue||!game.fire())throw Error('Could not reach a throw cue')
    }
    for(let i=0;i<review;i++)pickupStep()
    paused=true
    carry=then=0
  }
  const reviewLimit=()=>loaded&&section==='pickup'?288:144
  if(Number.isInteger(review)&&review>=0&&review<=reviewLimit())seek()
  else review=null
  for(const beat of beats){
    const target=new URL(beat.href).searchParams
    const part=serve?'serve':target.has('pickup')?'pickup':'throw'
    beat.dataset.part=part
    beat.dataset.frame='+'+target.get(part).padStart(2,'0')
    beat.setAttribute('aria-label',beat.textContent+' · '+part+' tick '+target.get(part))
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
      share()
      draw()
    }
  }
  function leaveReview(){
    if(review===null)return
    review=null
    url.searchParams.delete(section)
    share()
  }
  const effort=$('#effort')
  function draw(){
    const {phase,cue,shot,results,score,arrival,rounds}=game
    const rack=phase==='rack',reach=phase==='reach',miss=phase==='miss'
    const ready=phase==='ready',done=phase==='done'||miss,wait=paused||done
    stats=render(game,close)
    if(serve){
      effort.hidden=!game.peak
      if(game.peak)label(effort,Math.round(game.peak)+' N peak\n'+game.spin.toFixed(1)+' rad/s')
      needle.style.left=Math.min(99,Math.max(1,game.tick*100/56))+'%'
    }else if(loaded){
      const track=moving&&(reach||phase==='grasp')
      effort.hidden=!track&&game.parcel.state!=='held'
      if(track){
        const top=reach?game.timeLeft.toFixed(2)+' s left':Math.round(1000*game.feed.speed)+' mm/s rail'
        label(effort,top+'\n'+(game.parcel.relativeSpeed*1000).toFixed(1)+' mm/s slip')
      }else if(!effort.hidden)label(effort,game.rackTime.toFixed(2)+' s held\n'+game.parcel.coupleNm.toFixed(2)+' N·m grip')
    }
    if(ready&&!serve)needle.style.left=(50+49*game.lead/cfg.travel)+'%'
    const gap=Math.round(1000*game.parcel.gap)
    const key=[phase,cue,shot,paused,close,paused?game.tick:0,review,section,reach?gap:0,game.touch?.mask,game.canSwing,game.first].join()
    if(key===last)return
    last=key
    step.hidden=!paused
    $('#beats').hidden=review===null&&!(fromRack?rack:ready&&shot===0)&&!done
    for(const beat of beats){
      if(review!==null&&beat.dataset.part===section&&Number(beat.dataset.frame)===review)beat.setAttribute('aria-current','step')
      else beat.removeAttribute('aria-current')
    }
    follow.hidden=hand.hidden=head.hidden=done
    head.setAttribute('aria-pressed',String(close==='face'))
    follow.setAttribute('aria-pressed',String(close==='follow'))
    hand.setAttribute('aria-pressed',String(close==='hand'))
    const normal=serve?'Wide · ½×':game.atRack?'Rack · 1×':'Wide · 1×'
    label(follow,close==='follow'?normal:'Follow · ¼×')
    label(hand,close==='hand'?normal:'Hand · ¼×')
    label(head,close==='face'?normal:'Face · ¼×')
    const dropped=game.parcel.state==='slipped'
    if(dropped)message('Lost the grip','Tap to retry.')
    else if(miss)message('Grip missed','The parcel stayed on the rack. Tap to retry.')
    else if(done&&serve)message(score?'Aboard!':arrival.water?'Over the edge':game.peak?'Off target':'Untouched','Tap to play again')
    else if(done)message(score===rounds?fromRack?'Aboard!':'Perfect run':score+' of '+rounds+' aboard','Tap to play again')
    else $('#screen').hidden=true
    $('main').dataset.cue=String(cue&&!wait)
    const contactView=fromRack&&!done&&(!shot||phase==='draw'||phase==='swing')&&(!ready||paused)
    $('#timing').style.visibility=(ready||game.canSwing)&&!wait||contactView?'visible':'hidden'
    $('#contacts').hidden=!contactView
    $('#aim').hidden=contactView
    if(contactView){
      label($('#count'),game.touch.count+' / 5 on bar')
      digits.forEach((digit,i)=>digit.classList.toggle('touch',game.touch.gaps[i]<=0))
    }
    button.setAttribute('aria-disabled',String(!wait&&!ready&&!rack&&!reach&&!game.canSwing))
    label($('#throw span'),paused?'Resume':done?'Play again':serve?
      ready?'Serve':game.canSwing?cue?'Now!':'Strike':'In play':rack?'Reach':reach?'Grip':ready?cue?'Now!':'Throw':'In play')
    label(pause,paused?'Resume':'Pause')
    pause.disabled=done
    label($('#score'),reach?gap+' mm to grip':score+' / '+rounds+' aboard')
    pips.forEach((p,i)=>p.className=i<results.length?(results[i].hit?'hit':'miss'):i===results.length?'next':'')
    let title=fromRack?'Handle secured':'Parcel '+(results.length+1)+' of '+rounds, hint='Throw when the marker enters the green zone.'
    if(rack){title='Take the parcel';hint='Reach for the handle. Wait for green before you grip.'}
    if(rack&&moving){title='Catch the moving handle';hint='Reach starts the rail. Tap Grip on green before time runs out.'}
    if(reach){title=cue?'Grip now':'Reaching';hint=cue?'Press Grip to close the hand.':'Wait until both sides of the hand reach the handle.'}
    if(reach&&moving)hint=cue?'Close the hand while it matches the rail.':'Tracking the handle · '+gap+' mm to grip'
    if(phase==='grasp'){title='Closing the hand';hint='The thumb closes last. The rack still carries the load.'}
    if(phase==='lift'){title='Taking the weight';hint='The rack pulls away. Watch the grip resist the turn of the case.'}
    if(loaded&&ready){title='Holding 2.5 kg';hint='Throw on green. The hand keeps working as you wait.'}
    if(ready&&cue)title='Throw now'
    if(phase==='draw'){title='Winding up';hint='The hand lowers the load before the swing.'}
    if(phase==='swing'){title=loaded?'Swinging':'Lifting';hint='Crumb swings the 2.5 kg parcel.'}
    if(phase==='air'&&!serve){title='In flight';hint=Math.hypot(...game.launch.rate).toFixed(1)+' rad/s at release · Pause to step through the flight.'}
    if(phase==='return'||phase==='done'){
      title=arrival.hit?'Delivered':'Missed the deck'
      hint=Math.round(arrival.flight*1000)+' ms in flight · '+Math.round(Math.abs(arrival.z)*100)+' cm from the centre along the lane'
    }
    if(phase==='loading'){title='Next parcel';hint='Watch the marker.'}
    if(done&&!fromRack){title=score+' of '+rounds+' delivered';hint='The bot gets faster with each throw.'}
    if(miss){
      title=game.grasp?'Incomplete grip':'Too soon'
      hint=game.grasp?'The hand needs all five digits on the bar.':'Wait for the grip signal before closing the hand.'
      if(moving&&game.grasp)hint='Both pads must match the rail and all five digits must touch.'
      if(moving&&!game.grasp&&game.timeLeft<0){title='Too late';hint='Grip before the handle passes the transfer zone.'}
      if(dropped){title='Dropped';hint='The handle slipped out of reach.'}
    }
    if(serve){
      title=ready?'Serve from the bot':arrival?score?'Returned to the bot':'Missed the deck':
        game.peak?'Off the knuckles':game.canSwing?cue?'Strike now':'Incoming':game.swung>=0?'Swinging':'Out of reach'
      hint=ready?'Tap Serve, then Strike on green. The wide view runs at half speed.':
        arrival?score?Math.round(1000*(game.last-game.first))+' ms in contact · '+Math.round(100*Math.hypot(arrival.x,arrival.z))+' cm from centre':
        game.swung<0?'Strike as the ball starts to fall.':game.swung<volley.green?'Try a later swing.':'Try an earlier swing.':
        game.canSwing?'Strike as the marker enters the green zone.':'Watch where the ball lands.'
    }
    if(paused){
      title=title+' · paused'
      const mark=review===null?'Tick '+game.tick:(serve?'Serve +':section==='pickup'?'Reach +':'Throw +')+review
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
  for(const el of [button,pause,restart,follow,hand,head])el.disabled=false
  button.onclick=fire
  $('#stage').onclick=e=>{if(!e.target.closest('button'))fire()}
  for(const lens of [follow,hand,head])lens.onclick=()=>{
    close=close===lens.id?null:lens.id
    if(close)url.searchParams.set('camera',close)
    else url.searchParams.delete('camera')
    share()
    then=0
    draw()
  }
  step.onclick=()=>{
    if(!paused)return
    if(review!==null&&section!=='throw')pickupStep()
    else{game.step();sample(game)}
    if(review!==null){
      if(review>=reviewLimit())leaveReview()
      else{
        url.searchParams.set(section,String(++review))
        share()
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
    const mode=new URL($('#mode').href)
    if(bench)mode.searchParams.set('bench','1')
    if(scene.flat)mode.searchParams.set('view','shadow')
    else mode.searchParams.delete('view')
    $('#mode').href=mode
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
    share()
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
      if(then)carry+=Math.min(.1,(t-then)*.001)*cfg.hz*(close ? .25 : serve ? .5 : 1)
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
