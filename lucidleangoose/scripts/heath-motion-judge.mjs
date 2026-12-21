// The observer gets sampled state only. No policy, intent, controller
// phase, character ID, landing count, playback speed, labels or camera.
export function observe(at,frames,hz,fractions,weight){
  let peak=0,rise=0,slip=0,pin=0,down=false,flight=0,landings=0
  const normal=[[],[]],armed=[false,false]
  const centre=t=>fractions.reduce((s,m,i)=>s+m*at(t,i,0),0)
  for(let t=0;t<=frames;t++){
    if(at(t,0,1)<.99||Math.abs(at(t,0,2))>.65||Math.abs(at(t,0,14))>.6)down=true
    for(let i=1;i<=10;i++)pin=Math.max(pin,at(t,i,12))
    for(let side=0;side<2;side++){
      const toe=19+2*side,heel=11+4*side
      let f=0
      for(const j of [heel,heel+1,heel+2,heel+3,toe,toe+1]){
        const load=-at(t,j,9)
        f+=load/weight
        if(t&&load>20&&-at(t-1,j,9)>20)
          slip=Math.max(slip,Math.hypot(at(t,j,12)-at(t-1,j,12),at(t,j,14)-at(t-1,j,14)))
      }
      normal[side].push(f)
      if(f<.02)armed[side]=true
      if(armed[side]&&f>.2){landings++;armed[side]=false}
      peak=Math.max(peak,f)
      if(t>=4)rise=Math.max(rise,(f-normal[side][t-4])*hz/4)
    }
    if(normal[0][t]+normal[1][t]<.02)flight++
  }
  return {down,landings,flight,speed:(centre(frames)-centre(hz))/(frames/hz-1),
    peak,rise,slipMM:slip*1000,pinMM:pin*1000}
}

// A mechanical screening score. Peak normal load and its rate of rise
// are impact proxies. We have no acoustic or perceptual model here.
export function safe(x){
  return Object.values(x).every(v=>typeof v==='boolean'||Number.isFinite(v))&&
    !x.down&&x.slipMM<1&&x.pinMM<1&&x.peak<2.45&&x.landings>=5&&x.speed>=.34
}
export function reward(x,intent){
  if(!safe(x))return -Infinity
  if(intent==='quiet')return -(x.rise/60+x.peak/2)
  if(intent==='hurry')return x.speed-.012*x.peak
  throw Error('Unknown movement objective')
}

// Pairwise identification on unseen episodes. Require the faster motion
// also to have a sharper impact. Return no decision if they disagree.
export function identify(a,b){
  if(!safe(a)||!safe(b))return null
  if(a.speed>b.speed+.04&&a.rise>b.rise+3)return ['hurry','quiet']
  if(b.speed>a.speed+.04&&b.rise>a.rise+3)return ['quiet','hurry']
  return null
}

// The second observer uses joint angles only. Pool left and right over
// the same time window and discard timestamps, contacts and translation.
// The two independent judges can disagree.
export function poseEnvelope(at,frames,hz){
  const features=[]
  for(const [child,parent] of [[1,0],[3,1],[5,3],[7,0],[9,7]]){
    let lo=Infinity,hi=-Infinity
    for(let t=hz;t<=frames;t++)for(let side=0;side<2;side++){
      const angle=at(t,child+side,2)-at(t,parent?parent+side:0,2)
      lo=Math.min(lo,angle);hi=Math.max(hi,angle)
    }
    features.push(lo,hi)
  }
  return features
}

export function fitJudge(examples,width=10){
  if(!examples.length)throw Error('Need labelled poses')
  const keys=['quiet','hurry']
  const avg=a=>a.reduce((s,x)=>s+x,0)/a.length
  const mean=rows=>rows[0].map((_,i)=>avg(rows.map(p=>p[i])))
  const all=examples.map(e=>e.pose)
  if(!all.every(p=>p.length===width&&p.every(Number.isFinite)))throw Error('Bad motion envelope')
  const centre=mean(all)
  const scale=centre.map((c,i)=>Math.max(.01,Math.sqrt(avg(all.map(p=>(p[i]-c)**2)))))
  const means=keys.map(label=>{
    const group=examples.filter(e=>e.label===label)
    if(!group.length)throw Error('Missing class '+label)
    return mean(group.map(e=>e.pose))
  })
  return pose=>{
    if(pose.length!==width||!pose.every(Number.isFinite))throw Error('Bad query pose')
    const [q,h]=means.map(m=>m.reduce((s,c,i)=>s+((pose[i]-c)/scale[i])**2,0))
    return q===h?null:keys[Number(q>h)]
  }
}

// Can an observer recognise how hard the person steps from trunk motion?
// Only vertical trunk velocity, without ground force, forward speed or phase.
// Keep the largest decelerations as well as the typical size of a reversal.
export function trunkMotion(at,frames,hz){
  const values=[]
  for(const lag of [1,4,10]){
    const a=[]
    for(let t=hz+lag;t<=frames;t++)a.push((at(t,0,5)-at(t-lag,0,5))*hz/lag)
    values.push(Math.max(...a),Math.min(...a),Math.sqrt(a.reduce((s,x)=>s+x*x,0)/a.length))
  }
  return values
}
