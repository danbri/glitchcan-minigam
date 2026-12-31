// Quiet standing only. Read the completed solve, never write the policy.
// Positions and velocities are in reference-body units, loads in body weights.
// Paired values are right then left. Forward is +X in the starting stance.
const unit=x=>Math.max(0,Math.min(1,x))
const bell=x=>1/(1+x*x)
const degrees=180/Math.PI
const softKnee=d=>bell(Math.max(0,5-d,d-14)/6)
export function stanceFeedback(p,activation,seconds){
  const sides=[0,36]
  const calf=sides.map(i=>(activation(i+24)+activation(i+25)+activation(i+26))/3)
  const splenius=sides.map(i=>activation(i+35))
  const pitch=p.headPitch*degrees
  const knees=[p.kneeR*degrees,p.kneeL*degrees]
  const load=p.right+p.left
  const split=load>0?p.right/load:null
  // Approximate capture point for quiet stance. Pressure leading *forward*
  // motion can brake it. The same pressure during backwards drift amplifies it.
  const time=Math.sqrt(Math.max(0,p.com)/9.81)
  const dx=p.copX-time*p.vx,dz=p.copZ-time*p.vz
  const gate=unit(load/.8)*unit(Math.min(p.right,p.left)/.20)*
    unit(1-p.other/.05)*unit((p.com-.65)/.25)
  const pressure=gate*bell((split-.5)/.22)*bell(Math.hypot(dx,dz)/.055)
  const bend=gate*Math.sqrt(softKnee(knees[0])*softKnee(knees[1]))
  const head=gate*bell(pitch/18)
  // Recruitment is a conditional cost, never a target. Fade these hints
  // as the opening gives way to holding. Keep physical outcomes throughout.
  const opening=unit((.6-seconds)/.3)
  const excess=pair=>pair.reduce((s,a)=>s+unit((a-.04)/.16)/2,0)
  const calfCost=gate*opening*unit(dx/.08)*unit(-p.vx/.12)*excess(calf)
  const neckCost=gate*opening*unit((-pitch-8)/24)*excess(splenius)
  const bonus=.22*pressure+.14*bend+.10*head-.06*calfCost-.05*neckCost
  return {calf,splenius,split,pressure,bend,head,calfCost,neckCost,bonus}
}
