// A single continuous attempt. Each shot starts on a control tick.
// Below are [first frame, first tick, ticks per frame, lens].
export const shots=[
  [0,0,3,'reach'],[36,108,1,'close'],[66,138,2,'lift'],
  [102,210,3,'pass'],[172,420,3,'draw'],[202,510,1,'release'],
  [224,532,1,'flight'],[260,568,3,'deck']
]
export const frames=288
export function mark(i){
  const index=shots.findLastIndex(s=>i>=s[0])
  const [frame,tick,step,lens]=shots[index]
  const end=shots[index+1]?.[0]??frames
  return {tick:tick+(i-frame)*step,lens,u:(i-frame)/(end-frame)}
}
export function advance(game,sample,tick){
  while(game.tick<tick){
    if(game.tick===0||game.tick===116||game.tick===470){
      if((game.tick&&!game.cue)||!game.fire())throw Error('Missed input at '+game.tick)
    }
    if(game.phase==='done'||game.phase==='miss')throw Error('Take stopped early')
    game.step()
    sample(game)
  }
}

export function cameraFor({lens,u}){
  return (camera,game)=>{
    const [x,y,z]=game.parcel.position
    const [a,b,c]=game.ape.pad
    const frame=(px,py,pz,tx,ty,tz,fov)=>{
      camera.position.set(px,py,pz)
      camera.lookAt(tx,ty,tz)
      camera.fov=fov
      camera.updateProjectionMatrix()
    }
    switch(lens){
      case 'reach':return frame(2.15-.45*u,.91+.13*u,2.41,.56,1.045,.14,39)
      case 'close':return frame(1.06-.08*u,.72,1.046,.735,.845,.438,37)
      case 'lift':return frame(1.72+.12*u,.58+.23*u,1.21,.488,1.03,.23,52)
      case 'pass':return frame(-1.14+.46*u,1.96-.26*u,1.69,2.43,.83,0,39)
      case 'draw':return frame(1.83-.36*u,2.55,1.77,.592,1.064,.23,48)
      case 'release':return frame(c+.39,b+.22,1.17-a,c+.151,b+.29,-a,37)
      case 'flight':return frame(2.74+.25*u,.81+.15*u,5.38,2.16,1.054,.08,35)
      case 'deck':return frame(z+1.03-.67*u,1.04-.28*u,2.13-x,z,y+.18,-x,26)
    }
  }
}
