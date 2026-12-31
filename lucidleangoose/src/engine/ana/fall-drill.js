// Fall and Get up are two intents during the same disturbance. Restart
// creates a new trial. Switching between them preserves any pending shove.
export function fallDrill(){
  let active=false, remaining=null
  function change(mode,down=()=>false){
    const next=mode==='fall'||mode==='rise'
    if(!next||down())remaining=null
    else if(!active)remaining=144
    active=next
  }
  return {
    change,
    restart(mode){active=false;change(mode)},
    // Consume before dispatch so an intent change during a GPU submission
    // cannot re-arm the event. Include user shoves in the disturbance.
    take(ticks,down,push,manual=false){
      if(remaining===null)return ticks
      if(manual){remaining=null;return ticks}
      if(remaining===0){
        remaining=null
        if(!down())push(-100,0)
        return ticks
      }
      const step=Math.min(remaining,ticks)
      remaining-=step
      return step
    }
  }
}
