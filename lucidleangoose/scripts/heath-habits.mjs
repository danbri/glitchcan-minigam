// Authored intent and reserve, independent of body measurements. The
// words name motion directions, not personality or clinical diagnoses.
// name, effort rate, tempo of variation, amount, arm scale, ankle cap
const directions={
  mira:['watchful',.93,.85,.75,.82,3000],
  leon:['eager',1.11,1.48,.84,1.08,3250],
  ana:['alert',1.15,1.32,.90,1.05,3400],
  ruth:['brisk',1.07,.92,.72,1.08,3300],
  eli:['unhurried',.89,.62,.48,.86,2750],
  anya:['restless',1.05,1.8,1,.96,2900],
  mira2:['measured',.85,.62,.52,.92,3400],
  omar:['reserved',.92,.76,.63,.68,3350],
  jules:['quick',1.13,1.17,.65,1.26,3200],
  ian:['tentative',.88,1.56,.94,.74,2850],
  alma:['purposeful',1.09,.82,.56,1.18,3050],
  finn:['ambling',.91,.74,.72,1.19,3050],
  dev:['hurried',1.16,1.35,.93,1.42,3350],
  anna:['buoyant',1.04,1.23,.86,1.35,2900],
  jane:['steady',1.,.58,.46,.84,2950],
  saleh:['fidgety',.97,1.97,1,.91,2700]
}
export function habit(p){
  const id=p.id.toLowerCase()
  const [description,paceScale,frequency,amount,arm,cap]=directions[id]??['steady',1,1,.65,1,3400]
  const seed=[...id].reduce((x,c)=>(x*31+c.charCodeAt(0))%65521,17)
  return {description,profile:[seed,frequency,amount],
    command:{paceScale,captureStep:true,adaptReach:true,armSwing:p.swing*arm,ankleLimits:Array(4).fill(cap)}}
}
// Different upper-body lengths, widths and masses for the four staff.
// Preserve the authored profiles for all named visitors.
export function fitStaff(p){
  if(!p.source)return p
  const [kg,rise,reach,waist,hips,limb]={
    dev:[71,-12,1.03,.99,1.04,.96],anna:[83,-61,.95,1.15,1.09,1.01],
    jane:[99,41,1.04,1.20,1.12,1.06],saleh:[89,87,1.105,.97,.96,1.03]
  }[p.id.toLowerCase()]
  const shape=p.shape.slice()
  shape[0]=rise;shape[1]=reach;shape[3]=hips;shape[4]=waist;shape[6]=limb
  return {...p,kg,shape}
}
