// A rigid magnetic chuck supports the far cheek of the tilted load.
// The steel face retracts along the bar as the grip takes over. Each
// box bounds a part of the fixture, in the actor frame, in metres.
export function deliveryRack(origin, angle) {
  const [x,y,z]=origin, cos=Math.cos(angle), sin=Math.sin(angle)
  const boxes=[]
  function inline(s,half,moving=false){
    boxes.push({center:[x+cos*s,y+sin*s,z],half,angle,moving})
  }
  // The rubber boot stands 1 mm proud of the enamel and meets the head.
  inline(.202,[.044,.016,.016],true)
  inline(.137,[.022,.041,.041],true)
  inline(.318,[.09,.061,.069])
  const foot=x+cos*.345, top=y+sin*.345
  boxes.push({center:[foot,top/2,z],half:[.054,top/2,.058],angle:0},
    {center:[foot,.0215,z],half:[.135,.0215,.132],angle:0})
  const travel=[cos*.105,sin*.105,0]
  return {boxes,travel,slide}
  function slide(seconds){
    const t=Math.min(1,Math.max(0,seconds/.12))
    return t*t*(3-2*t)
  }
}

// Positive Z points out along the quay. Ramp to a constant speed in
// 400 ms, then brake beyond the transfer zone. Integrate the velocity
// exactly so the feeding position is independent of sample rate.
export function railFeed(){
  const rate=.06,ramp=.4,brake=2.7,centre=2.15
  const feed={z:0,speed:0,time:0,centre,move}
  function integral(t){
    if(t<=0)return 0
    if(t>=ramp)return t-ramp*.5
    const u=t/ramp
    return ramp*u*u*u*(1-u*.5)
  }
  function move(t){
    t=Math.min(brake+ramp,t)
    const u=Math.min(1,t/ramp),v=Math.min(1,Math.max(0,(t-brake)/ramp))
    feed.time=t
    feed.speed=rate*(u*u*(3-2*u)-v*v*(3-2*v))
    feed.z=rate*(integral(t)-integral(t-brake)+ramp*.5-centre)
  }
  move(0)
  return feed
}
