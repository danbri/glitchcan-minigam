// Each interval is [first frame, elapsed physics steps, stride, camera].
// The slowest section resolves the whole contact, one step per frame.
import { createVolley,volley } from '../../src/worlds/crumb-volley.js'
export const frames=168
export const shots=[
  [0,0,10,'serve'],[24,240,10,'eyes'],[48,480,5,'in'],
  [56,520,1,'contact'],[88,552,8,'out'],[112,744,15,'wide'],[132,1044,12,'deck']
]
export function mark(i){
  const index=shots.findLastIndex(s=>i>=s[0])
  const [frame,start,stride,lens]=shots[index]
  const end=shots[index+1]?.[0]??frames
  return {step:start+(i-frame)*stride,lens,u:(i-frame)/(end-frame)}
}

export function take(render){
  const game=createVolley()
  let step=0,i=0
  const advance=game.strike.step
  game.strike.step=(h,free)=>{
    // At this instant both objects are at time step/720. The load
    // will advance the ball before the stance solver moves the hand.
    if(i<frames&&mark(i).step===step){
      game.sampleBall()
      render(game,i,mark(i))
      i++
    }
    advance(h,free)
    step++
  }
  game.fire()
  return ()=>{
    if(game.tick===volley.replay&&!game.fire())throw Error('Missed input')
    if(game.phase==='done')throw Error('Shot ended early')
    game.step()
    if(i===frames&&game.score!==1)throw Error('Missed deck')
    return i
  }
}

export function cameraFor({lens,u}){
  return (camera,game)=>{
    const [x,y,z]=game.parcel.position
    const frame=(px,py,pz,tx,ty,tz,fov)=>{
      camera.position.set(px,py,pz)
      camera.lookAt(tx,ty,tz)
      camera.fov=fov
      camera.updateProjectionMatrix()
    }
    switch(lens){
      case 'serve':return frame(3.88-.72*u,.86+.32*u,2.23,1.64,1.01,.06,42)
      case 'eyes':return frame(1.71-.26*u,1.47-.07*u,1.52-.18*u,1.13-.21*u,1.46-.08*u,.16,42-8*u)
      case 'in':return frame(1.31-.08*u,1.25-.06*u,1.66-.24*u,.946,1.167,.41,42)
      case 'contact':return frame(1.22-.25*u,1.106-.15*u,1.22-.035*u,.949,1.091,.444,32.5)
      case 'out':return frame(1.44+.70*u,1.27+.11*u,1.867+.72*u,.955+.44*u,1.194+.26*u,.185,37)
      case 'wide':return frame(1.88+.94*u,1.09,5.32,2.11+.27*u,1.096,.11,36.5)
      case 'deck':return frame(5.54+.19*u,.96-.12*u,1.79,4.07+.44*u,.76-.18*u,.23,34)
    }
  }
}
